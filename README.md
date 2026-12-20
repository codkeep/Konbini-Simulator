# Konbini-Simulator

月见便利店 · 雨夜街角联机版

Go + WebSocket + Three.js。房间不设固定玩家人数上限，提供实时聊天、商店交互、4 辆自行车、4 辆多人汽车和 2 架飞行器。一个进程一个房间，最后一人离开或服务重启后重置。无需数据库，支持手机触屏和桌面键鼠。

![雨夜街区](docs/district.png)

## 街区漫游

140 × 140 米的正方形城市，保留原来的 28 米中心街区。按 `V` 或点手机右上角的立方体看全景。以下方位以出生时面向店门为准，新店铺在街边操作，便利店仍可进店。

- 背对店门向南走，穿过灯串是停车带：双座敞篷车、三座嘟嘟车和四座小巴。观光车可从南侧灯串下的车道驶出。再往南是两个停机坪，西面为双座直升机，东面为四座四旋翼机。
- 上机后 `R` 上升、`F` 下降，松开悬停。`W` / `S` 前后飞行，`A` / `D` 转向。手机驾驶位可按住右侧的升降箭头。最高 35 米，避开楼房、树冠与其他飞行器；在空旷地面或标有 H 的楼顶停机坪按住 `F` 降落，停稳后按 `E` 下机。可在同一屋顶步行和重新登机，驾驶员按 `R` 起飞。起飞后可先飞向两架飞行器后方的两栋楼，两座楼顶均有 H 标记。驾驶员在空中掉线时由下一位乘客接手。
- 西南练习场可用车撞动练习桶，也能步行推桶，场边发光台可复位。汽车和练习桶由服务器 Box2D 统一解算碰撞、回弹和滑移。
- 北部高架站召唤列车，东北乐园启动摩天轮，西部影院放映短片，东部广场开启喷泉，南岬灯塔点亮引航灯。走到发光操作台旁互动，效果全房间同步。

### 中心街区

- 北街：钱汤旁的夜鸣拉面提供 30 秒步行加速。星空街机厅门前可以抓金兔、收集 6 种扭蛋。
- 西巷：条纹雨棚下的唱片机可为附近玩家播放音乐。
- 东侧：穿过鸟居摇铃求签，或在锦鲤池西岸投喂。
- 南侧：球场地面金色标记处可以投篮，樱花灯串前的小箱可以点燃三连发烟花。

抓娃娃和投篮时，等指针进入绿色区域按 `E` 或点手机动作键。移动、拖动或缩放可结束特写。每位玩家的命中、娃娃和扭蛋收集进度仅在本次连接期间保留。地图坐标由浏览器与 Go 共用 `web/district.json`。

## 用 GitHub Release 部署

从 [GitHub Releases](https://github.com/codkeep/Konbini-Simulator/releases) 下载目标版本的 [compose.yaml](https://github.com/codkeep/Konbini-Simulator/releases/latest/download/compose.yaml)。该文件已固定 GHCR 镜像 `ghcr.io/codkeep/konbini-simulator` 的版本和多架构镜像摘要，适用 Linux AMD64 和 ARM64。**仓库根目录的同名文件默认使用本地镜像，二者用途不同。**

在服务器的部署目录执行以下命令。私有包需要有读取权限的 GitHub 账户，登录密码提示处输入具有 `read:packages` 权限的 classic PAT。不要把令牌写入 Compose、仓库、聊天或命令行参数。公开包可跳过登录。

```sh
docker login ghcr.io -u YOUR_GITHUB_LOGIN
docker compose pull
docker compose up -d --wait
docker compose ps
curl -fsS http://127.0.0.1:18276/healthz
```

直连地址为 `http://服务器IP:18276/`。默认向所有网络接口发布 TCP 18276，按需限制防火墙与安全组来源。游戏昵称不是身份验证，持有链接者均可加入。请勿在聊天或昵称中填写隐私信息。

正式部署建议在同机部署 HTTPS 反向代理。启动前在 `.env` 写 `BIND_IP=127.0.0.1`，将 [Nginx 示例](deploy/nginx.conf.example) 放入已有的 HTTPS `server` 块。可设置 `GAME_PORT=18276` 修改宿主端口；反代需保留原始 Host、Upgrade、Connection，根路径 `/` 和 `/ws` 必须同源。不要将同一房间扩成多个副本。

升级或回滚：换成对应 Release 的 `compose.yaml`，执行 `docker compose pull` 和 `docker compose up -d --wait`。重启会断开本局，建议先等玩家离开。停止：`docker compose down`。

## 从源码构建

`index.html` 是可直接编译进 Go 的前端产物，修改 `web/` 后需重新生成。Go 依赖已随 `vendor/` 提供。Docker 使用 BuildKit，测试在宿主架构的构建阶段运行，运行镜像中仅包含无特权的 Go 程序。

```sh
# 仅修改前端时需要 Node.js 24
npm ci --prefix web --ignore-scripts
node web/build.cjs
# 在项目根目录运行
docker build --network=none -t tsukimi-online:local .
docker compose up -d --wait
```

也可以不用 Docker，执行 `go test -count=1 ./...` 后用 `go run . -listen 127.0.0.1:18276` 启动，访问 `http://127.0.0.1:18276/`。不要直接打开 HTML 文件。

## 自动发布

[Release 工作流](.github/workflows/release.yml) 在推送到 `main` 或手动运行时触发：重建前端、执行 Go 测试、启动容器检查健康状态和嵌入页面，再推送 `ghcr.io/<owner>/<repo>` 的双架构镜像，创建 GitHub Release 并附上 `compose.yaml`、`nginx.conf.example` 和 `SHA256SUMS`。

首次运行使用 `v1.0.0`，之后按工作流运行号递增，同一次重跑沿用原版本号。另提供 `sha-<12位提交号>` 和指向主分支的 `latest` 标签。仓库需启用 Actions，允许工作流令牌写入 `contents` 和 `packages`。不需要在项目中保存个人令牌。部署到服务器由管理员执行，不会自动重启游戏。

## 操作

手机进入房间后自动显示触控 HUD。左下摇杆控制方向与速度，右手单指拖动镜头，双指捏合缩放。靠近物品时点右下方亮起的动作键。左上角打开聊天，右上角可切换全景、复位镜头和静音。骑车或驾驶时前后推杆控制油门和倒车，左右转向；右侧按住刹车，点车铃或喇叭，点「下车」离开座位。乘客只能看风景、聊天和停车后下车。

- 接受自动生成的昵称、点骰子换名或手动填写。昵称为 1 至 12 个可见字符，房间内不能重名。
- `W A S D` 移动，`E` 互动或上下车，`B` 按车铃或鸣笛，空格刹车。三辆新车在左侧车位，原车在店门口，右侧街道停放观光车。
- 观光车优先分配驾驶位，其余玩家按座位顺序乘坐。乘客等停稳再下车；司机下车或掉线后车辆会停车，驾驶位允许其他玩家接手。
- `Enter` 开始聊天，再按 `Enter` 发送，`Esc` 取消。每条最多 80 个字符，气泡保留约 6.5 秒。
- 桌面端按住鼠标拖动旋转镜头，向上拖动可仰视正上方，滚轮缩放，`V` 切换模型全景，`Home` 复位，`M` 静音。

![触屏驾驶（横屏）](docs/mobile-driving.png)

[查看竖屏下的店门交互](docs/mobile-door.png)

![观光车联机实测](docs/net-fleet-crew.png)

服务端每秒分发 25 帧完整房间快照，客户端插值显示。`main.go` 处理 HTTP 和同源 WebSocket；`room.go` 管理房间、聊天与共享物件；`world.go` 和 `vehicles.go` 处理移动、碰撞和驾驶权限。浏览器端源码位于 `web/`。
