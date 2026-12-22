package main

import (
	"encoding/json"
	"sort"

	bolt "go.etcd.io/bbolt"
)

// Only Name and Score are part of the public podium. Never expose account keys.
type standing struct {
	Name        string
	Score       int
	first, rank int
}

type standings struct {
	accounts map[string]*standing
	ordered  []*standing
	next     int
}

// Build the index once at startup, not on every room reset or snapshot.
func (s *standings) load(tx *bolt.Tx) error {
	s.accounts = make(map[string]*standing)
	err := tx.Bucket(profiles).ForEach(func(key, data []byte) error {
		var row struct {
			Nickname         string
			Score, FirstJoin int
		}
		if err := json.Unmarshal(data, &row); err != nil {
			return err
		}
		if row.FirstJoin > 0 {
			s.add(string(key), row.Nickname, row.Score, row.FirstJoin)
		}
		return nil
	})
	sort.Slice(s.ordered, func(i, j int) bool { return s.ordered[i].ahead(s.ordered[j]) })
	for i, row := range s.ordered {
		row.rank = i + 1
	}
	return err
}

func (r *standing) ahead(other *standing) bool {
	return r.Score > other.Score || r.Score == other.Score && r.first < other.first
}

func (s *standings) add(account, name string, score, first int) {
	row := &standing{Name: name, Score: score, first: first, rank: len(s.ordered) + 1}
	s.accounts[account] = row
	s.ordered = append(s.ordered, row)
	if first > s.next {
		s.next = first
	}
}

func (s *standings) podium() []*standing {
	if len(s.ordered) > 3 {
		return s.ordered[:3]
	}
	return s.ordered
}

// Scores only increase. New accounts start at the end of the zero-point group.
func (w *world) rankAccount(p *player) {
	s := w.standings
	row := s.accounts[p.account]
	if row == nil {
		s.add(p.account, p.Name, p.Score, p.Inventory.FirstJoin)
		row = s.accounts[p.account]
	}
	row.Score = p.Score
	i := row.rank - 1
	for i > 0 && row.ahead(s.ordered[i-1]) {
		s.ordered[i] = s.ordered[i-1]
		s.ordered[i].rank = i + 1
		i--
	}
	s.ordered[i], row.rank = row, i+1
	for _, peer := range w.Players {
		peer.Rank = s.accounts[peer.account].rank
	}
	w.Podium = s.podium()
}
