<p align="center">
  <img src="docs/logo.png" alt="月见便利店的月亮猫 Logo" width="112" height="112">
</p>
<h1 align="center">Konbini-Simulator</h1>
<p align="center"><strong>月见便利店</strong></p>
<p align="center">雨夜街角联机版。在便利店、海岸铁路和海滨街区漫游，支持桌面键鼠与手机触屏。</p>

<p align="center">
  <a href="https://go.dev/"><img src="https://img.shields.io/badge/Go-00ADD8?style=for-the-badge&amp;logo=go&amp;logoColor=white" alt="Go"></a>
  <a href="https://threejs.org/"><img src="https://img.shields.io/badge/Three.js-222222?style=for-the-badge&amp;logo=threedotjs&amp;logoColor=white" alt="Three.js"></a>
  <a href="https://developer.mozilla.org/docs/Web/JavaScript"><img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&amp;logo=javascript&amp;logoColor=black" alt="JavaScript"></a>
  <a href="https://www.rfc-editor.org/rfc/rfc6455"><img src="https://img.shields.io/badge/WebSocket-40546B?style=for-the-badge&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS13aWR0aD0iMiIgZD0iTTQgOGgxNWwtNC00bTUgMTJINWw0IDQiLz48L3N2Zz4%3D" alt="WebSocket"></a>
  <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&amp;logo=docker&amp;logoColor=white" alt="Docker"></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/Code-AGPL--3.0--only-245F5D?style=for-the-badge" alt="Code: AGPL-3.0-only"></a>
  <a href="ASSETS_LICENSE.md"><img src="https://img.shields.io/badge/Assets-All%20Rights%20Reserved-805133?style=for-the-badge" alt="Assets: All Rights Reserved"></a>
  <a href="ASSETS_LICENSE.md"><img src="https://img.shields.io/badge/Brand%20%26%20Logo-Protected-5D4C80?style=for-the-badge" alt="Brand &amp; Logo: Protected"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-Welcome-336548?style=for-the-badge" alt="PRs Welcome"></a>
</p>

<p align="center">
  <a href="https://github.com/codkeep/Konbini-Simulator/stargazers"><img src="https://img.shields.io/github/stars/codkeep/Konbini-Simulator?style=flat-square&amp;label=Stars" alt="Stars"></a>
  <a href="https://github.com/codkeep/Konbini-Simulator/forks"><img src="https://img.shields.io/github/forks/codkeep/Konbini-Simulator?style=flat-square&amp;label=Forks" alt="Forks"></a>
  <a href="https://github.com/codkeep/Konbini-Simulator/graphs/contributors"><img src="https://img.shields.io/github/contributors/codkeep/Konbini-Simulator?style=flat-square&amp;label=Contributors" alt="Contributors"></a>
  <a href="https://github.com/codkeep/Konbini-Simulator/issues"><img src="https://img.shields.io/github/issues/codkeep/Konbini-Simulator?style=flat-square&amp;label=Open%20Issues" alt="Open Issues"></a>
  <a href="https://github.com/codkeep/Konbini-Simulator/releases"><img src="https://img.shields.io/github/v/release/codkeep/Konbini-Simulator?style=flat-square&amp;label=Latest%20Release" alt="Latest Release"></a>
  <a href="https://github.com/codkeep/Konbini-Simulator/commits/main/"><img src="https://img.shields.io/github/last-commit/codkeep/Konbini-Simulator/main?style=flat-square&amp;label=Last%20Commit" alt="Last Commit"></a>
  <a href="https://github.com/codkeep/Konbini-Simulator/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/codkeep/Konbini-Simulator/release.yml?style=flat-square&amp;label=CI%20Build&amp;branch=main" alt="CI Build"></a>
</p>

<p align="center">
  <a href="https://game.codkeep.com"><strong>在线体验</strong></a> ·
  <a href="#游戏实景">游戏实景</a> ·
  <a href="#操作">操作指南</a> ·
  <a href="#用-github-release-部署">部署</a> ·
  <a href="#从源码构建">源码构建</a> ·
  <a href="#授权--licensing">授权</a>
</p>

Go + WebSocket + Three.js。房间不设固定玩家人数上限，提供实时聊天、随机委托、金币、武器店、载具商店和仓库，支持手机触屏和桌面键鼠。账号、击杀积分与角色存档使用 bbolt 持久化。最后一名玩家离开且没有等待重连的角色后，房间重置共享战斗状态，保留个人存档和累计排名。

![月见便利店雨夜街角，店门前停着自行车和观光车](docs/screenshots/night-street.webp)

## 游戏实景

以下画面截自 `v1.0.44`。月见环线车厢采用游戏内第一人称视角，部分街景和设施采用自由镜头取景。

| 月见环线 · 第一人称车厢 | 赤羽武器店 · 雨夜外景 |
| --- | --- |
| ![月见环线车厢过道，窗外是西堤町站台](docs/screenshots/moon-loop-interior.webp) | ![雨夜中的赤羽武器店，后方是街区摩天轮](docs/screenshots/akabane-armory.webp) |
| **海风车行 · 载具展厅** | **月见仓库 · 载具交付区** |
| ![海风车行展厅内陈列着观光车等载具](docs/screenshots/seabreeze-showroom.webp) | ![月见仓库机库内标有车位的载具交付区](docs/screenshots/vehicle-delivery.webp) |

## 街区漫游

396 × 396 米的城市，面积约为原来的 8 倍。按 `V` 或点手机右上角的「全景」查看城市，点「返回」恢复原视角。长按视角键也可切换全景。以出生时面向店门为北，沿弯道与外环可前往南面的雾港、东面的星环庭、北面的金穗市集、西面的机巧堤，以及西北的南汐水库和东南的月影温室。

![游戏内城市全景，环线串联街区并经过跨海铁路桥](docs/screenshots/city-overview.webp)

- 按 `T` 或轻点手机右上角的视角键切换第一、第三人称。步行、骑车、驾驶和乘坐载具时均可切换。第一人称近战朝镜头正前方挥击，受伤后左上角显示剩余生命值，满血自动隐藏。
- 便利店门前的接驳站牌可直达西堤町站。月见环线的四节复古电车依次停靠西堤町、樱坂北口、星环东街、南汐海岸，到站鸣笛一次，每站停留 12 秒，发车时响铃。从星环东街前往南汐海岸时会经过跨海铁路桥。
- 等车门打开后按 `E` 或点互动键上车。用 `WASD` 或手机摇杆沿过道走动，穿过车厢连接处即可换车厢。靠近空座按互动键坐下，再按一次起身。到站后走到站台侧车门，开门时按互动键下车。
- 命中玩家或丧尸时会溅血，并飘出实际损失的生命值。附近丧尸的叫声随距离和方位变化。按 `M` 或点右上角的扬声器切换静音。

- 击杀其他玩家或丧尸各得 1 分，最后一击计分。开车或骑车撞死丧尸算驾驶者的分数，火箭误伤自己不计分。出生点左侧的击杀榜显示本服累计前三名（含离线玩家），顶部显示自己的累计积分和名次。同分按首次入场顺序排列。改名、退出和重启都保留积分。旧版本未存储的历史击杀无法补录。
- 平时丧尸约每 7 至 10 秒从城市边缘出现，上限 10 只。它们先沿街走向固定路口，只追逐 **20 米内视线未被遮挡**的玩家。跑出范围、绕到建筑或其他车辆后方、进入安全区都会立即中断追逐。再次被发现时才会重新追击。
- 便利店和门前出生区、武器店、车行、仓库、街区互动建筑和操作台、站台及接驳点周围都是**安全区**。地面边界用与白色道路标线同质感的绿色矩形标线标识，进入时顶部月相栏显示绿色「安全区」。平时丧尸不能进入，也不能隔着边界咬人。区内玩家与其他玩家之间互相免受近战、射击和火箭爆炸伤害，玩家仍可用武器攻击丧尸。
- 每 15 分钟进入持续 5 分钟的月圆。此时安全区暂时失效，边界标线隐藏，最多 40 只丧尸会全速追击，不受普通视野限制。丧尸会继续追逐地面载具，靠近时能咬到车上够得着的玩家。月圆结束时安全区立即恢复，区内丧尸退场，不计击杀。顶部计时显示下一次月圆或本次尸潮的剩余时间。建筑和载具不会受损。
- 便利店附近固定生成 2 辆观光车、2 辆装甲巴士和 2 架飞机。先拾取武器再上车，非驾驶位可转动视角攻击，驾驶员与骑车人不能攻击。地面车、电车、自行车和飞机上的玩家都可能受伤。机上乘客可俯瞄地面，驾驶员在空中阵亡时飞行器会失去操控并下落。

- 电脑按住 `Shift` 移动时奔跑，松开恢复步行。手机点摇杆上方的「奔跑」锁定，再点「已锁定」取消。
- 玩家之间、玩家与丧尸相撞时会轻轻弹开，擦肩时仍可沿侧面通过。电车过道内的站立乘客也会相互避让，已落座和倒地的角色不参与推挤。
- 背对店门向南走，穿过灯串是停车带，观光车可从南侧灯串下的车道驶出。再往南是两个停机坪，西面为双座直升机，东面为四座四旋翼机。
- 上机后 `R` 上升、`F` 下降，松开悬停。`W` / `S` 前后飞行，`A` / `D` 转向。手机驾驶位可按住右侧的升降箭头。最高 35 米，避开楼房、树冠与其他飞行器；在空旷地面或标有 H 的楼顶停机坪按住 `F` 降落，停稳后按 `E` 下机。可在同一屋顶步行和重新登机，驾驶员按 `R` 起飞。起飞后可先飞向两架飞行器后方的两栋楼，两座楼顶均有 H 标记。驾驶员离开或超过重连保留期后由下一位乘客接手。
- 西南练习场可用车撞动练习桶，也能步行推桶，场边发光台可复位。汽车和练习桶由服务器 Box2D 统一解算碰撞、回弹和滑移。
- 北部高架站召唤列车，东北乐园启动摩天轮，西部影院放映短片，东部广场开启喷泉，南岬灯塔点亮引航灯。走到发光操作台旁互动，效果全房间同步。

### 断线与恢复

- 在游戏中断网时，保留页面即可自动重试，也可选择「返回登录」。服务器检测到断线后为原角色保留 60 秒，停止旧输入、保留装备和座位。短线重连无需再次输入密码，服务器会更换临时重连凭据。
- 超时或服务重启后，客户端会尝试用本机记住的同一账号重新登录并读取存档。未记住密码或账号已变更时需手动登录。服务版本变化时会先刷新页面。主动刷新或重新打开游戏仍会先显示登录页。
- 服务器按秒保存有变化的位置、朝向、生命值等状态，并在断开时保存。击杀、拾取和委托进度会在下一次服务器更新时写入。异常停机只能恢复到最近一次成功写入的记录，部署时务必保留原数据库。
- 读档时优先在原地恢复，若被占用则在同一层找附近空位。购物篮、饮料罐、购买的装备和委托随账号恢复。私人载具出库后，其他玩家可乘坐或驾驶。载具停稳且无人乘坐时，车主可将其收回仓库。车主超时离场后，载具同样会在满足这两个条件时回库。借出的红伞、地面拾取的武器和列车座位仅在仍有空余时恢复，不会抢占其他玩家的物品或座位。

### 任务、商店与仓库

- 默认显示「登录」，新玩家可切换到「注册」创建账号。注册或登录成功后先显示账户信息，点击「进入游戏」才会加入房间。服务端使用 bcrypt 保存密码哈希，账号、昵称和个人存档写入 bbolt 数据库，公共快照不包含登录凭据或私人库存。
- 浏览器会在认证成功后将账号和密码保存在本机的 `localStorage`，下次打开自动回填。仅在可信设备上使用。在账户页选择「退出登录」会断开连接并清除游戏记住的账号密码。
- 便利店收银台后的店员美香会随机提供委托。委托包括拾取武器、回收空罐、核对仓库、巡访武器店或载具商店，以及月圆期间的僵尸巡逻。完成后回店领取金币；任务进度、奖励和重复领取检查都在服务器端完成。
- 东北方赤羽武器店可购买全部武器、出售未装备的库存武器。西北方海风车行在展厅和后场轮展所有在售车型，按原尺寸陈列，不提供试驾；概念摩托是非卖展品。两店的交易柜台都在正门内侧。
- 西南方月见仓库的存取终端在正门左侧。库内发光平台可交付两辆小车或一辆大型载具。飞行器先低空向南飞出拱廊，再爬升；平台被占用时请等前车驶离。离场、重连超时或放回仓库时会安全回收。
- PC 端按 E 互动，手机点互动键。靠近设施时会暂停移动和攻击，交易面板会显示金币、库存、装备状态和方向指引；出售武器需要再次确认，载具交付区被占用时不会强行生成重叠车体。

### 中心街区

- 每个新房间随机放置 100 件武器，6 种近战和 4 种远程各 10 件。便利店附近每种有 1 件，其余散落在各街区。按 `E` 拾取或换装，换下的武器落在脚下。按 `Q` 或锁定视角后按鼠标左键攻击，按 `G` 丢下；触屏点「攻击」「发射」或「丢下」。自己或其他玩家都可以在同一层重新拾取。所有人离开后重开房间会重新分布。
- 球棒横扫（26 点）、金属管快击（18 点）、扳手重砸（36 点）、木刀斜斩（23 点）、橡胶锤重击（40 点）、平底锅横拍（22 点）。远程有泡泡枪、花吹雪手枪、星咏自动步枪和雪凪火箭炮，可按住发射。火箭爆炸半径 4.8 米，伤害随距离衰减，近距离也会伤到自己。墙壁、关闭的门和实体车身会挡住弹道，射击可以穿过车窗和开放座位。
- 生命值为 100，受伤时昵称下显示血条。停止攻击和受击 6 秒后开始恢复，满血自动隐藏。生命归零时，手中武器留在受击地点，角色离开载具并返回便利店出生点。10 秒倒计时结束后满血复活，昵称亮边表示 2 秒保护期，主动出击提前解除保护。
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

直连地址为 `http://服务器IP:18276/`。默认向所有网络接口发布 TCP 18276，按需限制防火墙与安全组来源。进入游戏前必须完成账号登录；账号数据库文件默认位于容器的 `/data/tsukimi.db`，Compose 使用名为 `saves` 的持久化卷。请通过 HTTPS 反向代理保护登录凭据，不要在聊天或昵称中填写隐私信息。

正式部署建议在同机部署 HTTPS 反向代理。启动前在 `.env` 写 `BIND_IP=127.0.0.1`，将 [Nginx 示例](deploy/nginx.conf.example) 放入已有的 HTTPS `server` 块。可设置 `GAME_PORT=18276` 修改宿主端口；反代需保留原始 Host、Upgrade、Connection，根路径 `/` 和 `/ws` 必须同源。不要将同一房间扩成多个副本。

升级或回滚：换成对应 Release 的 `compose.yaml`，执行 `docker compose pull` 和 `docker compose up -d --wait`。重启会断开本局，建议先等玩家离开。停止：`docker compose down`。

## 从源码构建

`index.html` 是可直接编译进 Go 的前端产物，修改 `web/` 后需重新生成。Go 依赖已随 `vendor/` 提供。Docker 使用 BuildKit，测试在宿主架构的构建阶段运行，运行镜像中仅包含无特权的 Go 程序。

```sh
# 仅修改前端时需要 Node.js 24
npm ci --prefix web --ignore-scripts
node web/build.cjs
node --test web/sites.test.cjs web/navigation.test.cjs web/player-motion.test.cjs
# 在项目根目录运行
docker build --network=none -t tsukimi-online:local .
docker compose up -d --wait
```

也可以不用 Docker，执行 `go test -count=1 ./...` 后用 `go run . -listen 127.0.0.1:18276` 启动，访问 `http://127.0.0.1:18276/`。不要直接打开 HTML 文件。

三处设施的地块中心来自 `web/district.json` 的 `parcels`，局部图纸在 `web/sites.cjs`，正门朝 +Z。构建会将图纸写入 `web/line.json`，由 Go 和网页共同读取。修改地块、碰撞、台阶或交付位后需同时重新构建网页与服务端。参见[建筑多视角验收图](docs/facilities.jpg)。

### 部署版本的对应源码

游戏内版本号下方的 GitHub 仓库链接可用于获取源码。点击版本号可直接读取 GitHub Releases 的版本号和发布说明。官方镜像的 `/source` 会跳转至 GitHub 上对应构建提交的完整源码包。

自行构建或部署修改版时，请提供一个公开、免登录、免费的下载地址，内容须对应实际运行和分发的版本。归档应包含按 AGPL 要求提供的对应源码、第三方声明，以及构建、安装和运行所需的脚本与输入。保留程序逻辑与对应源码要求覆盖的地图和程序化美术数据。

- 直接运行二进制时，设置环境变量 `TSUKIMI_SOURCE_URL`。使用 Compose 时，可在 `.env` 中设置同名变量。
- 自行构建镜像时，也可用 `--build-arg SOURCE_URL=<公开源码包地址>` 设置镜像的默认值。
- 部署后从外部访问 `/source`，确认免登录即可下载，并核对源码与运行版本一致。

## 自动发布

每次 Git 提交使用中文标题与正文，正文列出本次更新内容。自动发布将上一版本以来的提交说明写入 GitHub Release。

[Release 工作流](.github/workflows/release.yml) 在推送到 `main` 或手动运行时触发：重建前端、执行 Go 测试、启动容器检查健康状态和嵌入页面，再推送 `ghcr.io/<owner>/<repo>` 的双架构镜像，创建 GitHub Release 并附上 `compose.yaml`、`nginx.conf.example` 和 `SHA256SUMS`。配置自动部署后，发布成功会继续执行 Docker 服务器更新。

每次推送到 `main` 会自动生成一个版本号 `v1.0.x`，其中 `x` 来自 GitHub Actions 工作流运行号；同一次运行重试会沿用同一个版本号。另提供 `sha-<12位提交号>` 和指向主分支的 `latest` 标签。仓库需启用 Actions，允许工作流令牌写入 `contents` 和 `packages`。不需要在项目中保存个人令牌。未配置自动部署时，部署到服务器仍由管理员执行。

以后发布新版本只需要提交并推送 `main`：

```sh
git add .
git commit -m "更新游戏内容"
git push origin main
```

推送完成后，GitHub Actions 会自动构建镜像、创建版本 Release；如果 `DEPLOY_ENABLED=true`，随后还会自动更新 Docker 服务器。

### 发布后自动部署到 Docker 服务器

自动部署默认关闭。要启用它，在仓库的 **Settings -> Secrets and variables -> Actions** 中创建仓库变量 `DEPLOY_ENABLED=true`，再配置以下 Secrets：

- `DEPLOY_HOST`：服务器域名或 IP。
- `DEPLOY_USER`：可执行 Docker 命令的 SSH 用户。该用户应已加入 `docker` 组，部署流程不使用远程 `sudo`；由于 Docker 权限等同于较高的主机控制权限，建议使用专用部署账号。
- `DEPLOY_SSH_KEY`：仅用于该部署账号的 SSH 私钥，不要复用个人登录密钥。
- `DEPLOY_KNOWN_HOSTS`：服务器的固定 SSH 主机指纹，例如在可信机器执行 `ssh-keyscan -H your-server.example.com` 后人工核对的输出。工作流严格校验指纹，不使用不安全的自动接受。
- `DEPLOY_PORT`：可选，SSH 端口，默认 `22`。
- `DEPLOY_PATH`：可选，部署目录，默认 `/opt/tsukimi-online`。
- `DEPLOY_REGISTRY_USERNAME`：可选，访问私有 GHCR 包的 GitHub 用户名，默认使用仓库所有者。
- `DEPLOY_REGISTRY_TOKEN`：可选，具有 `read:packages` 权限的只读令牌。公开 GHCR 包不需要这两个 Registry 配置。

服务器需要安装 Docker Engine、Docker Compose v2 和 `curl`，并提前创建部署目录。例如：

```sh
sudo install -d -o deploy -g docker /opt/tsukimi-online
docker compose version
curl --version
```

如果需要 HTTPS 反向代理，可在部署目录的 `.env` 中设置 `BIND_IP=127.0.0.1` 和所需的 `GAME_PORT`；自动部署会复用该配置。每次发布成功后，工作流下载刚创建的、已经固定镜像 digest 的 Release `compose.yaml`，通过 SSH 上传到服务器，执行 `docker compose pull`、`docker compose up -d --wait`，并确认 `/healthz` 返回当前版本。部署目录会保留 `compose.yaml.previous`；启动或健康检查失败时会自动恢复它。部署脚本位于 [deploy/remote-deploy.sh](deploy/remote-deploy.sh)。

启用前请先用相同的 SSH 用户手动确认 `docker ps` 可用，并把服务器公钥指纹加入 `DEPLOY_KNOWN_HOSTS`。游戏重启会断开当前房间连接，建议在低峰期发布。若要手动回滚，把目标 Release 的 `compose.yaml` 放回部署目录后执行 `docker compose pull && docker compose up -d --wait`。

## 操作

手机进入房间后自动显示触控 HUD。左下摇杆控制方向与速度，右手单指拖动镜头，双指捏合缩放。靠近物品时点右下方亮起的动作键。左上角打开聊天，右上角可切换视角、复位镜头、静音、全屏、打开设置和查看版本信息；设置内容与 PC 端一致，可调整画质、自动画质、光效、反射、雨面涟漪、音量和视角移动速度。拖动视角速度滑块可在 25%–200% 间调整鼠标与触屏转向速度，默认 100%，设置保存在当前浏览器。骑车或驾驶时前后推杆控制油门和倒车，左右转向；右侧按住刹车，点车铃或喇叭，点「下车」离开座位。非驾驶位可使用已装备的武器。

- 登录只需用户名和密码，注册还需填写或随机生成昵称。密码至少 8 个字符，昵称为 1 至 12 个可见字符，房间内不能重名。
- 账户页显示用户名、金币余额、武器和载具数量。修改昵称后可以选择「保存昵称」留在账户页，或「保存并进入」直接入场。重名时可在原页修改后重试。
- 按 `J` 或点左上角金币与委托区，打开街区导览。可单独选择地点，也可用「追踪委托」恢复当前目标。远处显示方向与距离，步行靠近时沿薄荷色箭头前进；到达光圈后按 `E` 或点手机互动键。便利店关门时先引到门口，开门后继续指路。
- 拾取委托会改指仍可拾取的武器；回收先找贩卖机，拿到饮料后再找回收箱。巡逻路口只建议行走方向，不计入击杀；敌人显形后才标出位置。目标达成后自动收起路线，保留「回店领奖」提醒。需要指路时，在街区导览点「追踪委托」返回美香处领取金币。
- 提车后，走到自己的交付位、靠近载具可上车时或上车后，提车导航结束。离开车位或下车不会重新指路，找车时可在街区导览中选择「我的载具」。
- `W A S D` 移动，按住 `C` 蹲下并以半速移动，松开站起。步行时按空格跳跃，落地时仍按住 `C` 会恢复蹲姿。手机点「蹲下」或「站起」切换姿势，点「跳跃」起跳。
- `E` 互动或上下车，`B` 按车铃或鸣笛，骑车和驾驶时空格刹车。三辆新车在左侧车位，原车在店门口，右侧街道停放观光车。
- 持有武器时按鼠标左键（锁定后）或 `Q` 攻击，按 `G` 将武器放到身前的安全位置；触屏会在持有武器时显示对应按钮。拿起汽水泡泡枪后，屏幕中央会显示小准心，转动镜头可调整水平射击方向。
- 观光车优先分配驾驶位，其余玩家按座位顺序乘坐。乘客等停稳再下车；司机掉线后车辆会刹车，司机下车、离场或重连超时后驾驶位允许其他玩家接手。
- `Enter` 开始聊天，再按 `Enter` 发送，`Esc` 取消。每条最多 80 个字符，气泡保留约 6.5 秒。
- 桌面端加入游戏时会请求锁定并隐藏光标，移动鼠标即可转动镜头。按 `Esc` 释放鼠标，单击游戏画面重新锁定。打开聊天、进入全景或切出窗口也会释放鼠标。若浏览器不允许锁定，仍可拖动转向。滚轮缩放，`V` 切换模型全景，`Home` 复位，`M` 静音。

![触屏驾驶（横屏）](docs/mobile-driving.png)

[查看竖屏下的店门交互](docs/mobile-door.png)

![观光车联机实测](docs/net-fleet-crew.png)

服务端每秒分发 25 帧完整房间快照，客户端插值显示。`main.go` 处理 HTTP 和同源 WebSocket；`room.go` 管理房间、聊天与共享物件；`world.go` 和 `vehicles.go` 处理移动、碰撞和驾驶权限。浏览器端源码位于 `web/`。

## 授权 / Licensing

**代码开源不代表游戏素材及品牌标识也采用开源授权。** 代码采用 AGPL-3.0-only，允许学习、修改、二次开发、部署及商业使用，相关的对应源码提供义务依协议执行。项目有权独立授权的原创游戏素材与品牌标识保留全部权利，第三方资源沿用原授权。已有合法授权继续有效。

**Open-source code does not mean open-source game assets or branding.** The code is licensed under AGPL-3.0-only for study, modification, deployment and commercial use, subject to the license’s Corresponding Source obligations. The project reserves its rights in independently licensable original assets and branding. Third-party resources retain their original terms, and valid prior grants remain in effect.

[代码协议 / Code License](LICENSE) · [素材与品牌 / Assets & Branding](ASSETS_LICENSE.md) · [贡献规则 / Contributing](CONTRIBUTING.md)

## Star History · Star 增长趋势

<p align="center">
  <a href="https://www.star-history.com/?repos=codkeep%2FKonbini-Simulator&amp;type=date">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=codkeep/Konbini-Simulator&amp;type=Date&amp;theme=dark">
      <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=codkeep/Konbini-Simulator&amp;type=Date">
      <img src="https://api.star-history.com/svg?repos=codkeep/Konbini-Simulator&amp;type=Date" alt="Konbini-Simulator 的 GitHub Star 历史增长趋势" width="680">
    </picture>
  </a>
</p>
