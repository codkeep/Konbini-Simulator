package main

import (
	"fmt"
	"math"
	"math/rand"
)

type taskState struct {
	Kind, Title, Detail    string
	Goal, Progress, Reward int
	Completed              bool
}
type playerInventory struct {
	Nickname              string
	Score, FirstJoin      int
	Coins                 int
	Prizes, Baskets, Toys int
	Weapons, Vehicles     []string
	ActiveWeapon          string
	Task                  taskState
	Checkpoint            *checkpoint `json:",omitempty"`
}

func newInventory() *playerInventory { return &playerInventory{Coins: 200} }

type marketItem struct {
	ID, Name, Shop string
	Price          int
	variant        int
}

func catalog() []marketItem {
	var items []marketItem
	for i, s := range district.Weapons {
		items = append(items, marketItem{s.ID, s.Name, "weaponShop", 100 + 60*i, i})
	}
	for i, name := range []string{"橙色自行车", "薄荷绿自行车", "樱粉色自行车", "晴空蓝自行车"} {
		items = append(items, marketItem{fmt.Sprintf("bike-%d", i), name, "vehicleShop", 100, -1 - i})
	}
	for i, s := range district.Fleet {
		items = append(items, marketItem{fmt.Sprintf("motor-%d", i), s.Name, "vehicleShop", 300 + i*80, i})
	}
	return items
}
func hasItem(items []string, id string) bool {
	for _, v := range items {
		if id == v {
			return true
		}
	}
	return false
}

var jobs = []taskState{
	{Kind: "collect", Title: "街角寻物", Detail: "附近掉了一件武器，帮我在街上拾起任意一件吧。", Goal: 1, Reward: 120},
	{Kind: "recycle", Title: "空罐回收", Detail: "从店外左侧的自动售货机取一罐饮料，把空罐投进旁边的回收箱。", Goal: 1, Reward: 100},
	{Kind: "warehouse", Title: "核对库存", Detail: "去西南方的仓库查一次库存，空仓也记得回来告诉我。", Goal: 1, Reward: 140},
	{Kind: "vehicleShop", Title: "新车到货", Detail: "去西北方的载具商店看看今天的车型，不用花钱。", Goal: 1, Reward: 150},
	{Kind: "weaponShop", Title: "夜间巡店", Detail: "替我去东北方的武器店确认一下营业情况。", Goal: 1, Reward: 150},
	{Kind: "kill", Title: "月夜巡逻", Detail: "在街区消灭两只僵尸，注意安全。", Goal: 2, Reward: 260},
}

func advanceTask(p *player, kind string) {
	if p.Inventory == nil {
		return
	}
	t := &p.Inventory.Task
	if !t.Completed && t.Kind == kind && t.Progress < t.Goal {
		t.Progress++
	}
}
func (w *world) facilityAt(p *player, id string) bool {
	a, ok := district.Facilities[id]
	if !ok || p.HP <= 0 || w.Tick < p.stunUntil || p.swing != nil || p.Deck != 0 || w.car(p.ID) != nil || w.mount(p.ID) != nil || p.inside() != (id == "taskNpc") {
		return false
	}
	if id == "taskNpc" && p.Z < -2.5 {
		return false
	}
	return math.Hypot(p.X-a[0], p.Z-a[1]) <= a[2]+.12
}
func (w *world) useFacility(p *player, id string) string {
	if !w.facilityAt(p, id) {
		return "请在柜台或入口前步行互动"
	}
	a := district.Facilities[id]
	p.facing = math.Atan2(a[0]-p.X, a[1]-p.Z)
	p.Reach = .35
	advanceTask(p, id)
	return ""
}
func (w *world) economyCommand(p *player, m command) string {
	if !w.facilityAt(p, m.Target) {
		return "请靠近对应的柜台或入口"
	}
	inv := p.Inventory
	if m.Target == "taskNpc" {
		t := &inv.Task
		switch m.Action {
		case "accept":
			if t.Kind != "" && !t.Completed {
				return "已有进行中的委托"
			}
			for _, i := range rand.Perm(len(jobs)) {
				if jobs[i].Kind != t.Kind {
					*t = jobs[i]
					return ""
				}
			}
		case "claim":
			if t.Kind != "" && !t.Completed && t.Progress == t.Goal {
				t.Completed = true
				inv.Coins += t.Reward
				return ""
			}
			return "还没有可以结算的委托"
		case "cancel":
			if !t.Completed && t.Progress < t.Goal {
				*t = taskState{}
				return ""
			}
		}
		return "无效的委托操作"
	}
	for _, item := range catalog() {
		if m.Item != item.ID {
			continue
		}
		owned := &inv.Weapons
		if item.Shop == "vehicleShop" {
			owned = &inv.Vehicles
		}
		have := hasItem(*owned, item.ID)
		if m.Target == item.Shop && m.Action == "buy" {
			if have {
				return "已拥有这件物品"
			}
			if inv.Coins < item.Price {
				return "金币不足"
			}
			inv.Coins -= item.Price
			*owned = append(*owned, item.ID)
			return ""
		}
		if !have {
			return "仓库中没有这件物品"
		}
		if m.Target == "weaponShop" && item.Shop == m.Target && m.Action == "sell" {
			if inv.ActiveWeapon == item.ID {
				return "请先将装备中的武器放回仓库"
			}
			for i, id := range inv.Weapons {
				if id == item.ID {
					inv.Weapons = append(inv.Weapons[:i], inv.Weapons[i+1:]...)
					inv.Coins += item.Price / 2
					return ""
				}
			}
		}
		if m.Target != "warehouse" {
			break
		}
		if item.Shop == "weaponShop" {
			if m.Action == "take" {
				if p.Weapon != "" {
					return "请先放回或丢下当前武器"
				}
				inv.ActiveWeapon, p.Weapon = item.ID, item.ID
				return ""
			}
			if m.Action == "put" && inv.ActiveWeapon == item.ID {
				w.releaseWeapon(p)
				return ""
			}
		} else {
			if m.Action == "take" {
				if p.activeVehicle != "" {
					return "请先收回已出库的载具"
				}
				return w.dispatch(p, item)
			}
			if m.Action == "put" && p.activeVehicle == item.ID {
				if !w.recall(p) {
					return "请等载具停稳且所有乘员离开后再收回"
				}
				return ""
			}
		}
		break
	}
	return "物品或操作不适用于这里"
}
