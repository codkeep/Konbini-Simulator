package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"hash/crc32"
	"log"
	"strings"
	"time"
	"unicode/utf8"

	bolt "go.etcd.io/bbolt"
	"golang.org/x/crypto/bcrypt"
)

// Usernames are private keys. Only the independent nickname enters the room.
type profileStore struct {
	db        *bolt.DB
	workers   chan struct{}
	standings standings
}

var accounts = []byte("accounts")
var profiles = []byte("profiles")
var duplicateName = errors.New("username taken")

func openProfileStore(path string) (*profileStore, error) {
	db, err := bolt.Open(path, 0600, &bolt.Options{Timeout: 2 * time.Second})
	if err != nil {
		return nil, err
	}
	err = db.Update(func(tx *bolt.Tx) error {
		if _, err := tx.CreateBucketIfNotExists(accounts); err != nil {
			return err
		}
		_, err := tx.CreateBucketIfNotExists(profiles)
		return err
	})
	if err != nil {
		db.Close()
		return nil, err
	}
	s := &profileStore{db: db, workers: make(chan struct{}, 4)}
	if err := db.View(s.standings.load); err != nil {
		db.Close()
		return nil, err
	}
	return s, nil
}

// Run the expensive password check outside both the simulation lock and Bolt transactions.
func (s *profileStore) authenticate(m command) (string, string) {
	name := strings.ToLower(strings.TrimSpace(m.Username))
	if clean(name, 24) != name || utf8.RuneCountInString(name) < 3 || strings.Contains(name, " ") || utf8.RuneCountInString(strings.TrimSpace(m.Password)) < 8 || len(m.Password) > 72 {
		return "", "用户名需 3 至 24 个非空白字符，密码至少 8 个字符且不超过 72 字节"
	}
	select {
	case s.workers <- struct{}{}:
		defer func() { <-s.workers }()
	default:
		return "", "登录繁忙，请稍后再试"
	}
	key, pass := []byte(name), []byte(m.Password)
	var err error
	if m.Register {
		nickname := clean(m.Name, 12)
		if nickname == "" {
			return "", "注册时请输入 1 至 12 个字符的游戏昵称"
		}
		var hash []byte
		hash, err = bcrypt.GenerateFromPassword(pass, bcrypt.DefaultCost)
		if err == nil {
			err = s.db.Update(func(tx *bolt.Tx) error {
				users := tx.Bucket(accounts)
				if users.Get(key) != nil {
					return duplicateName
				}
				if err := users.Put(key, hash); err != nil {
					return err
				}
				profile := newInventory()
				profile.Nickname = nickname
				return tx.Bucket(profiles).Put(key, encodeProfile(profile))
			})
		}
		if err == duplicateName {
			return "", "用户名已注册，请直接登录"
		}
	} else {
		var hash []byte
		err = s.db.View(func(tx *bolt.Tx) error {
			hash = append(hash, tx.Bucket(accounts).Get(key)...)
			return nil
		})
		if err == nil && bcrypt.CompareHashAndPassword(hash, pass) != nil {
			return "", "用户名或密码错误"
		}
	}
	if err != nil {
		log.Print("account storage: ", err)
		return "", "账号服务暂不可用"
	}
	return name, ""
}

func fallbackNickname(account string) string {
	if nickname := clean(account, 12); nickname != "" {
		return nickname
	}
	return fmt.Sprintf("P%010x", crc32.ChecksumIEEE([]byte(account)))
}

func encodeProfile(inv *playerInventory) []byte {
	data, err := json.Marshal(inv)
	if err != nil {
		panic(err)
	} // Only strings, integers and slices of strings.
	return data
}
func (s *profileStore) load(name string) (*playerInventory, error) {
	var inv playerInventory
	err := s.db.View(func(tx *bolt.Tx) error { return json.Unmarshal(tx.Bucket(profiles).Get([]byte(name)), &inv) })
	return &inv, err
}
func (s *profileStore) save(name string, data []byte) error {
	return s.db.Update(func(tx *bolt.Tx) error { return tx.Bucket(profiles).Put([]byte(name), data) })
}
