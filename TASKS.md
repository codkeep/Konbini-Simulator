# 任务记录

## 2026-12-23 - 更新 README 游戏实景

- 目标：用当前发布版的实机画面更新 GitHub README 的项目介绍。
- 变更文件：`README.md`、`docs/screenshots/` 下 6 张 WebP 截图、`TASKS.md`。
- 变更内容：替换雨夜街角封面，新增月见环线车厢、赤羽武器店、海风车行、月见仓库交付区与城市全景。街景和设施用本地自由镜头取景，车厢用原版第一人称视角。
- PC 端：在本地 `v1.0.44` 房间通过注册和正常游戏操作入场、接驳、上车，验证第一人称车厢与城市全景的截取。文档变更不涉及游戏交互。
- 手机端：本次不涉及触控或手机游戏功能。
- 物理/碰撞检查：本次不涉及。
- 验证：检查 6 张截图的画面、尺寸、文件可解码性和 README 相对路径，执行 `git diff --check`。
- 未完成事项或风险：无。
- 提交：`docs: showcase v1.0.44 gameplay screenshots`。

## 2026-12-22 - 修复地面反射延迟并补齐手机画质设置

- 目标：解决优化后地面/水面倒影刷新卡顿和延迟感，并让手机端具备与 PC 端一致的设置面板。
- 变更文件：`web/viewer.js`、`web/ground.js`、`web/touch.html`、`web/touch.css`、`web/settings.js`、`web/render-quality.test.cjs`、`README.md`、`TASKS.md`、`index.html`。
- 变更内容：反射刷新间隔从 54/92/140ms 收紧到 17/24/34ms，缩小相机移动和旋转的复用阈值；流畅档保留反射但使用更低分辨率，反射贴图关闭 mipmap 生成并改用线性采样，减少更新延迟和刷新开销。手机右上角新增设置入口，复用 PC 端同一面板、状态、本地存储和画质控制，打开设置时释放触控摇杆/驾驶输入。
- PC 端：保留原有设置入口和画质行为，反射开关仍可单独关闭。
- 手机端：触控 HUD 的设置入口可打开高/均衡/流畅、自动画质、光效与泛光、水面反射、雨面涟漪、总音量和静音，横竖屏共用同一套状态。
- 物理/碰撞检查：本次只调整客户端反射渲染和 UI 输入，不改变服务端物理、车辆、武器或网络协议。
- 验证：最终 `node web/build.cjs` 生成 `index.html`（1714150 字节）；`node --test web/*.test.cjs` 18 项全部通过；`go test -mod=vendor -count=1 ./...` 通过（127.662s）；`go vet -mod=vendor ./...`、`go build -mod=vendor -trimpath -buildvcs=false .` 和 `git diff --check` 通过。
- 未完成事项或风险：尚未在真实低端手机上长时间运行，未推送或部署。
- 提交：`fix: smooth reflections and expose mobile settings`

## 2026-12-22 - 收缩便利店载具并优化 FPS 与动态抗锯齿

- 目标：便利店附近只保留 2 辆观光车、2 辆装甲巴士和 2 架飞机；改善横屏或持续游玩时的 FPS 下滑与严重锯齿。
- 变更文件：`web/district.json`、`web/motors.js`、`web/seabreeze.js`、`web/viewer.js`、`web/weather.js`、`web/render-quality.test.cjs`、`vehicles_test.go`、`README.md`、`index.html`、`TASKS.md`。
- 变更内容：服务端与网页包的便利店车队统一收缩为 6 辆；第二辆观光车复用已烘焙模型并按规格缩放。离屏主画面关闭无效 MSAA，加入最终合成阶段 FXAA；自适应画质按持续帧率分级调节内部渲染分辨率、反射、雨滴和后处理，并降低反射刷新频率及低画质反射尺寸，减少横竖屏切换和动态分辨率变化时的锯齿与 GPU 压力。
- PC 端：桌面渲染路径保留画质设置、自动画质和 FPS 面板，低于 45 FPS 连续压力窗口才降级，高于 58 FPS 持续恢复，避免频繁抖动。
- 手机端：沿用同一套 `viewer.js`/`weather.js` 渲染与画质策略，按屏幕尺寸和 `devicePixelRatio` 计算渲染预算，横竖屏都能重新分配内部缓冲区；未改变触控、网络和玩法协议。
- 物理/碰撞检查：车队配置和客户端显示数量与服务器 `district.Fleet` 一致；`vehicles_test.go` 新增车型数量断言，全量 Go 测试覆盖车辆碰撞、道路和飞行器回归。
- 验证：`go test -mod=vendor -count=1 ./...` 通过（121.821s）；`go vet -mod=vendor ./...`、`go build -mod=vendor -trimpath -buildvcs=false .`、`node --test web/*.test.cjs`（18 项）和 `git diff --check` 通过；最终 `node web/build.cjs` 生成 `index.html`，大小 1713551 字节。
- 未完成事项或风险：未在真实低端手机和生产环境长时间横屏运行，后台浏览器标签会被页面按设计暂停渲染，因此没有把后台标签的 FPS 当作可视化验收证据；未推送或部署。
- 提交：`perf: reduce convenience fleet and stabilize rendering`

## 2026-12-22 - 拓宽进店第三人称视野并移开前景遮挡

- 目标：解决手机竖屏在赤羽武器店内只能透过招牌和屋顶的小孔看到角色的问题，同步处理海风车行和月见仓库。
- 变更文件：`web/site-view.js`、`web/architecture.js`、`web/viewer.js`、`web/build.cjs`、`web/sites.test.cjs`、`index.html`、`TASKS.md`。
- 变更内容：复用建筑轮廓和入口计算进店过渡，第三人称按宽高比拓宽视角并抬高默认机位；只对当前建筑的上部和朝向镜头的外墙带做剖视，保留独立柜台、展品和室外景观。离开恢复，第一人称、全景和反射不使用剖视。期间安全区改动已另行提交为 `bdd852b`，最终在其上重新打包验证。
- PC 端：Chrome 1152×720 检查三处设施的正面、侧面、转身、高俯角、第一人称及 E 打开柜台，赤羽键盘出店再返回，视角由 55° 回到街道 46°，进店后重新展开。
- 手机端：Chrome 触控模拟 390×870、844×390，复现赤羽招牌遮挡并对比相同俯角和缩放；检查三栋建筑的转向、触摸视角切换、全景返回、横竖屏及打开柜台。赤羽摇杆进出后竖屏视角在 52.9° 和 77.7° 之间切换，叠加安全区提示后复测通过。
- 物理/碰撞检查：只读当前角色与建筑图纸，不改变服务端碰撞、交易、武器或载具逻辑。覆盖入口、贴墙、弧形转角、倒地、异层、飞越和退回大厅，复测设施通行与安全区相关用例。
- 验证：独立副本全量 `go test -mod=vendor -count=1 ./...` 通过。最终 `node web/build.cjs`（1713004 字节）、17 项前端测试、Go 针对性测试和构建、Playwright 双端画布像素和截图检查、`git diff --check` 通过。本机 127.0.0.1:18719 健康检查 200，首页与最终构建逐字节相同。测试出生点仅在隔离服使用。
- 未完成事项或风险：未测手机真机和室内断网重连，未推送或部署。
- 提交：`fix: open up third-person views inside town showrooms and hangar`

## 2026-12-22 - 非月圆安全区与视野追逐

- 目标：保护便利店和交互建筑周边，普通时段只追击视野内的玩家，保留月圆尸潮。
- 变更文件：`district.go`、`railway.go`、`sites.go`、`room.go`、`safezones.go`、`zombies.go`、`safezones_test.go`、`zombies_test.go`、`web/moon.css`、`web/online.js`、`web/zombies.js`、`index.html`、`README.md`、`TASKS.md`。
- 变更内容：服务端按建筑轮廓、操作台、站台和接驳点生成丧尸禁入区。普通丧尸从外围朝固定街口移动，发现玩家后仅追击 20 米内无遮挡且在区外的目标，失去视野或进区当帧停追。月圆取消限制，结束时区内丧尸退场且不计击杀。两端月相栏按本人快照显示绿色「安全区」。
- PC 端：Chrome 1152×720 注册入场，键盘连续两次走出并返回便利店前，核对 WebSocket 坐标、保护标记、计时及断线恢复。截图和画布像素变化正常。
- 手机端：Chrome 触控模拟 390×844 和 844×390，摇杆两次跨界、横竖屏切换、断线恢复，提示与服务器状态一致，截图检查未遮挡操作键。保护自动生效，离区自动取消，不新增输入或存档；另测生成保护和失去目标。
- 物理/碰撞检查：仅对丧尸寻路、移动、推挤和击退作禁入扫掠，不增加玩家或车辆碰撞体。测试覆盖三类体型、斜穿边角、武器与高速撞击、店前冲刺、台阶和站台、墙体及车辆遮挡、多人换目标、旧目标隔界撕咬和月圆恢复。网页回归包含窄路和延迟快照。
- 验证：独立导出本次修改并执行 `node web/build.cjs`、15 项 Node 测试、`go test -mod=vendor -count=1 ./...`、Go 构建、`go vet -mod=vendor ./...` 和 Playwright 双端检查；追加连续进出测试后重跑 9 项丧尸与月圆测试并复查 vet，均通过。`git diff --check` 通过。
- 未完成事项或风险：未测手机真机及生产部署。执行期间出现另一组建筑视角及测试改动，保留在原工作区；本次网页包从独立副本构建，未混入这些改动。
- 提交：`feat: protect interactive sites and limit zombie pursuit outside full moons`

## 2026-12-22 - 结束提车与已完成委托的导航

- 目标：抵达本人交付位、达成委托或领取奖励后不再重复显示导航箭头。
- 变更文件：`web/economy.js`、`web/navigation.js`、`web/navigation.test.cjs`、`index.html`、`README.md`、`TASKS.md`。
- 变更内容：进入对应交付位、出现本人车辆互动或已上车时结束找车路线；打开已追踪的柜台、收车、放弃或完成委托时清除对应路线、标记和光效。保留完成动画与回店领奖提醒，街区导览仍可手动找车、追踪回店路线。
- PC 端：Chrome 1152×720，键盘走到仓库按 E 核对库存、取出自行车、步行到车位、上下车，按 J 手动恢复回店路线，领奖后断线重连。到位时可见箭头由 2 变为 0，离开、下车和重连后无残留。
- 手机端：Chrome 触控模拟 390×844 和 844×390，摇杆步行、触摸互动、取敞篷车、转屏、上下车、金币区手动追踪、领奖及重连通过。两端均确认领奖后金币由 200 变为 340，完成动画保留。
- 物理/碰撞检查：仅读取现有车位、楼层、载具归属、乘坐和互动状态，不改变碰撞、驾驶或任务结算。回归覆盖三个车位、错位与异层、其他玩家载具、延迟交付、手动重追踪、部分进度和取消。
- 验证：`node web/build.cjs`、`node --test web/navigation.test.cjs web/player-motion.test.cjs web/sites.test.cjs`（15 项）、`go test -mod=vendor -count=1 ./...`、`go vet -mod=vendor ./...`、Go 构建、脚本语法与 `git diff --check` 通过。Playwright 检查双端画布像素变化、截图、可见箭头数与目标标记。隔离服预置委托、载具和测试位置，交易使用实际 WebSocket。
- 未完成事项或风险：未测真机；未推送、未部署。
- 提交：`fix: end navigation on vehicle arrival and quest completion`

## 2026-12-22 - 重划三处商业地块，独立重建赤羽、海风和月见机库

- 目标：移除原有 5×4 米的商店主体和路口占地，按实际外轮廓把首层面积分别扩大至 50、80、90 平方米，保持既有交易、委托和资产逻辑，将私人载具交付移入库内。
- 变更文件：`web/district.json`、`web/sites.cjs`、`web/build.cjs`、`web/line.json`、`web/architecture.js`、`web/akabane.js`、`web/seabreeze.js`、`web/hangar.js`、`web/city.js`、`web/district.js`、`web/economy.js`、`web/nav-route.js`、`web/navigation.js`、`web/play.js`、`web/viewer.js`、`web/weather.js`、`web/sites.test.cjs`、`web/navigation.test.cjs`、`index.html`、`district.go`、`railway.go`、`sites.go`、`flight.go`、`ground.go`、`projectile.go`、`garage.go`、`sites_test.go`、`economy_test.go`、`README.md`、`docs/facilities.jpg`、`TASKS.md`。
- 变更内容：按道路与人行道重新划地，调整摩天轮和绿化，留出独立广场、步道和机库车道。赤羽采用双层错落折顶和悬挑收藏橱窗，内设 10 种武器的模型及名价牌；海风采用变截面波浪顶和弧形幕墙，展厅及后场按原尺寸轮展 18 种在售载具，概念摩托为非卖品，无试驾。月见采用正面全开的拱形桁架、双天窗和发光交付平台。同步更新交互点、导航、遮雨、碰撞和交付坐标。
- PC 端：Chrome 实测切换视角、E 打开、关闭再开三个柜台；武器购买和二次确认出售、购车和金币不足、最大飞行器取出和放回通过。用隔离的测试出生点和库存驱动正常网页与 WebSocket 交易，未改正式出生点或初始库存。
- 手机端：Chrome 触控模拟 844×390 和 390×844，点击切换视角、互动、横竖屏切换、关闭重开和上述交易流程通过；检查了画布像素变化、面板和交付后视角。
- 物理/碰撞检查：客户端与服务端共用地块图纸，按分段玻璃、墙柱、展柜和花坛碰撞，屋面参与飞行及弹道扫掠。复核渲染包围盒、占地多边形、道路半宽外 0.75 米人行道及邻楼边界；修正展台、座椅间距和交付环前缘。测试双人步行与冲刺进店、台阶、玻璃阻挡、三柜台互通、双轻型车位与大型机位互斥、旋翼转向和屋顶阻挡，逐一模拟 14 种机动车及飞行器、4 种自行车从库内通行至南侧道路，飞行器出库后可爬升。
- 验证：`node web/build.cjs`（Packed 1707723 bytes）、`node --test web/sites.test.cjs web/navigation.test.cjs web/player-motion.test.cjs`（13 项）、`go test -mod=vendor -count=1 ./...`、`go vet -mod=vendor ./...`、`go build -mod=vendor -trimpath -buildvcs=false`、`git diff --check` 通过。Playwright 检查实际游戏的俯视、近景、室内、夜景及单色剪影，见[验收图](docs/facilities.jpg)。本机正常游戏服务 `127.0.0.1:18668` 首页和健康检查返回 200。
- 未完成事项或风险：二层收藏橱窗仅用于展示；尚未做手机真机、低端 GPU 性能及交易中人为断网、弱网复测。未推送、未部署。
- 提交：`feat: rebuild town showrooms and move delivery into the open hangar`

## 2026-12-22 - 重构海滨小镇商店与仓库建筑

- 目标：同步此前留在工作区的商店、车行和仓库建筑改动，让可见建筑、内部展示和可通行入口保持一致，同时不改变现有经济系统、任务系统和交互逻辑。
- 变更文件：`web/city.js`、`web/play.js`、`index.html`、`TASKS.md`。
- 变更内容：为武器店、车行和仓库分别加入战术画廊、海滨展厅和月光交付仓的建筑语言；增加橱柜、武器展示、载具展台、玻璃墙、招牌、品牌装饰、植物、采光顶和交付区细节；将设施碰撞从整块实体改为保留广场侧开放入口的后墙与侧墙，方便玩家进入并与可见结构对应。
- PC 端：沿用原有键盘/鼠标交互、商店购买出售、仓库出入库和任务导航；建筑入口保持开放，设施内部可从广场读取。
- 手机端：沿用原有触摸互动和响应式经济界面；本次建筑与碰撞修改使用同一份生成场景，不新增端侧分支。
- 物理/碰撞检查：设施保留后墙和两侧墙体阻挡，广场朝向不再生成整块不可见空气墙；碰撞墙按设施旋转方向布置，并继续与导航和设施交互点使用同一地图坐标。
- 验证：`node web/build.cjs`（Packed 1681592 bytes）、`node --test web/navigation.test.cjs web/player-motion.test.cjs`（9 项）、`go test -mod=vendor -count=1 ./...`、`go build -mod=vendor -trimpath -buildvcs=false`、`node --check web/city.js`、`node --check web/play.js` 和 `git diff --check` 均通过。
- 未完成事项或风险：未做手机真机性能测试；建筑美术细节仍需在生产部署后的真实设备上观察低端 GPU 的透明材质表现。
- 提交：`feat: expand town facility architecture and access`

## 2026-12-22 - 海滨小镇委托导航与悬浮 HUD

- 目标：在不改变任务、奖励和交互判定的前提下，按可通行路径引导玩家并提供空间目标反馈。
- 既有修改：开始时本地 main 领先 origin/main 一个提交，`web/city.js` 已有未提交的商店建筑修改。保留原文件，不将该建筑修改混入导航提交。
- 变更文件：`web/nav-route.js`、`web/nav-effects.js`、`web/navigation.js`、`web/navigation.test.cjs`、`web/economy.js`、`web/economy.html`、`web/economy.css`、`web/online.js`、`web/viewer.js`、`web/build.cjs`、`index.html`、`README.md`、`TASKS.md`。
- 变更内容：按任务快照选取交互点、可拾取武器、已显形敌人或建议巡逻路口。步行使用限域 A*、线段扫掠、门板和车辆重规划；远处显示投影标记，近处切换实例化倒角箭头、旋转光圈、光柱和星光，区分目标达成与实际领奖。独立显示金币、标题和进度，保留导览与原交互。
- PC 端：实测注册、J 切换目的地、转向、第一人称、全景、断线恢复；键盘步行和 E 完成开门、接单、贩卖机、回收、回店领奖，200 变为 300 金币。
- 手机端：Chrome 触控模拟 390×844 和 844×390，点击金币区、切换地点、视角、重连；用键盘驱动位移，触屏互动键开门、对话、取饮料和投罐，弹窗领取 100 金币。检查名牌避让与按钮对比度。
- 物理/碰撞检查：仅客户端读取物理尺寸，不改变服务端移动或碰撞；覆盖薄墙、货架、店门、三处设施、街道路口、车辆阻断、不可达终点与敌人伪装。无安全路线不绘制穿墙直线；乘载具、上下层或全景只保留目标提示。
- 验证：`node web/build.cjs`、`node --test web/navigation.test.cjs web/player-motion.test.cjs`（9 项）、`go test -mod=vendor -count=1 ./...`、`go build -mod=vendor -trimpath -buildvcs=false`、Playwright 双端画布像素变化与截图、`git diff --check`、`git diff --cached --check` 通过。本地隔离预览 127.0.0.1:18643 健康检查正常。
- 未完成事项或风险：未做手机真机性能测试，未逐项实机跑完所有随机委托，未发布。工作过程中另有商店入口改动出现在 `web/play.js`；导航提交从独立暂存副本生成网页包，保留工作区两份商店修改及其在 `index.html` 中的生成差异。
- 提交：`7c2592d feat: guide town quests with walkable 3D trails and floating markers`

## 2026-12-22 - 累计击杀榜和断线续玩

- 目标：玩家离开、空房间重置和服务器重启后保留击杀排名；断线自动接回角色，保留位置、道具、任务和资产。
- 变更文件：`standings.go`、`checkpoint.go`、`reconnect.go`、`reconnect_test.go`、`persistence.go`、`economy.go`、`combat.go`、`main.go`、`room.go`、`web/scoreboard.js`、`web/online.js`、`web/lobby.js`、`web/lobby.html`、`web/lobby.css`、`index.html`、`README.md`、`TASKS.md`。
- 变更内容：bbolt 按账号记录累计击杀和首次入场顺序；仅公开前三名昵称和积分，支持离线排名及改名。游戏掉线时保留角色 60 秒，凭私有随机凭据接回同一角色并更换凭据；旧连接不能继续操作。超时或重启后尝试用同一账号自动读档，版本变化先刷新。主动退出或取消重试仍可手动登录。
- PC 端：Chrome 键鼠移动后模拟断网、恢复、重启测试服、取消后再入场及版本变化刷新；均核对角色位置、手持球棒、红伞、购物篮、饮料、金币、委托 1/2、离线前三及本人名次。
- 手机端：Chrome 触控模拟验证摇杆移动、竖屏断网、横屏重连、重启恢复及取消再登录；另实际离线 62.5 秒，保留期结束后自动登录并从存档恢复。桌面与手机均检查截图和场景像素变化。
- 物理/碰撞检查：断线停止旧输入，保留原角色、车体和座位；超时释放。恢复时复用行走、门板、交通及屋顶碰撞检查，避开玩家、道具与丧尸；测试覆盖门、货架、车辆、边界、桥面、屋顶、车厢、私人自行车及多人占位。未更改速度或碰撞解算。
- 验证：新增四组服务端回归，覆盖掉线、失效凭据、延迟关闭、到期清理、共享物品不抢占、重启与排名；`go test -mod=vendor -count=1 ./...`、`go vet -mod=vendor ./...`、`node web/build.cjs`、三个改动脚本的 `node --check`、`node --test web/player-motion.test.cjs`、Playwright 双端回归及 `git diff --check` 通过。
- 未完成事项或风险：未部署，未验证手机真机。旧版未保存的历史击杀无法补录。异常停机恢复到最近成功写入的存档；保留期外私人载具回库、共享物品及座位仅在空闲时恢复。本机未记住同一账号时需手动登录。
- 提交：`feat: persist kill rankings and resume disconnected players`

## 2026-12-22 - 分离登录、注册与入场，支持在账户页改名

- 目标：默认显示登录页，可切换注册；认证后先查看账户信息，按需保存昵称或进入游戏。
- 变更文件：`main.go`、`room.go`、`economy_test.go`、`room_test.go`、`web/lobby.html`、`web/lobby.css`、`web/lobby.js`、`web/online.js`、`web/build.cjs`、`index.html`、`README.md`、`TASKS.md`。
- 变更内容：登录仅需用户名和密码，注册另填昵称。认证成功后私下返回用户名、昵称、金币、武器和载具数量。支持单独保存或保存并进入、重名重试、退出登录并清除本机凭据；账户页保持连接，阻止同账号并发写存档，保存失败保留原昵称。修复中文输入法组合期间误提交。
- PC 端：Chrome 键鼠验证切换、注册、密码错误重试、登录回填、改名、注销、断线恢复及重新入场。停留账户页 16.5 秒无房间快照，入场后昵称及移动正常。
- 手机端：Chrome 触控模拟验证相同流程、屏幕旋转、横屏双列、小屏布局、触摸摇杆与重新入场；检查桌面和手机截图、控件边界及场景像素变化。两端均验证重名、中文组合事件及重复提交。
- 物理/碰撞检查：未修改移动或碰撞逻辑；验证登录和改名均不生成角色，确认入场后才使用原有出生点检查。
- 验证：`go test -mod=vendor -count=1 ./...`、`go vet -mod=vendor ./...`、`node web/build.cjs`、两个改动脚本的 `node --check`、`node --test web/player-motion.test.cjs`、Playwright 桌面与触控回归、`git diff --check` 均通过。服务端覆盖未认证入场、重复登录、非法操作、数据库写入失败和重启读档。
- 未完成事项或风险：未做手机真机验证，未部署。沿用本机 `localStorage` 明文记忆密码，仅在可信设备使用；部署需同时更新内嵌页面和服务端并启用 HTTPS。
- 提交：`feat: separate login and registration from game entry`

## 2026-12-22 - 记住登录凭据并让昵称仅在注册时填写

- 目标：成功登录后自动记住账号密码；注册时填写昵称，后续登录不再要求昵称。
- 变更文件：`persistence.go`、`economy.go`、`main.go`、`web/lobby.html`、`web/online.js`、`index.html`、`economy_test.go`
- 变更内容：账号存档持久化注册昵称，兼容旧账号迁移；登录校验不再依赖客户端昵称；浏览器本地存储成功认证后的账号密码并自动回填；注册与登录分别校验昵称要求。
- PC 端：登录按钮只要求用户名和密码，注册按钮额外要求昵称。
- 手机端：复用同一套登录表单与服务端协议，保持输入和持久化行为一致。
- 物理/碰撞检查：本次不涉及物理与碰撞变更。
- 验证：`go test -mod=vendor -count=1 ./...`、`go vet -mod=vendor ./...`、`node web/build.cjs`、`node --test web/player-motion.test.cjs` 和 `git diff --check` 均通过。
- 未完成事项或风险：浏览器本地存储包含登录密码，仅应在受信设备并通过 HTTPS 使用。
- 提交：`feat: remember login credentials and persist registration nickname`

## 2026-12-22
- 目标：加入登录账号、持久化个人存档、便利店随机委托金币奖励、武器/载具商店、仓库出入库和私人载具。
- 变更文件：服务端认证与存档、经济系统、仓库与车库、地图配置、客户端界面、测试、部署配置、生成的 index.html 和 README.md。
- 变更内容：账号通过同源 WebSocket 登录关卡验证；bbolt + bcrypt 保存账号、金币、任务、收藏、购买的武器和载具；商店权限、重复购买、余额、出售确认、出库/回库和任务领取均由服务端校验。新增美香 NPC、三栋实体建筑、黄色交付区、动态 Box2D 私人车辆和全部车型目录。
- PC 端：登录/注册、E 互动、J 导览、商店/仓库弹窗、购买/出售/出库/回库和方向指引。
- 手机端：同一套服务端协议与业务状态，触摸互动键、触摸交易按钮、竖屏/横屏安全区适配；账号输入保留输入法组合事件。
- 物理/碰撞检查：新增建筑 footprint 与服务端同源地图数据；交付区检查道路、建筑、车辆、玩家、僵尸、道具和武器占位；动态车体使用 Box2D 实体，断线/回库销毁实体，避免重叠、残留和穿模。
- 验证：go test -mod=vendor -count=1 ./...、go vet -mod=vendor ./...、node web/build.cjs、node --test web/player-motion.test.cjs 和 git diff --check 均通过；Playwright 桌面/手机实际注册登录、画布像素变化和便利店店员弹窗通过；错误密码、重启读档和未完成委托恢复通过。
- 未完成事项或风险：未在生产服务器部署；Compose 运行时需保留 /data 持久化卷并通过 HTTPS 保护账号登录。私人载具在玩家离线时自动收回仓库，这是当前设计行为。
- 提交：ce52c22 feat: add persistent economy and vehicle shops。

本文件记录项目每次任务的目标、变更、验证和 Git 提交。最新任务追加在文件顶部。

## 2026-12-22 - 建立项目开发规则与任务记录

- 目标：为项目建立统一的任务收尾、远程同步、跨端一致性和物理碰撞检查规则。
- 变更文件：`PROJECT_RULES.md`、`TASKS.md`
- 变更内容：新增项目开发规则；规定每次任务记录变更并提交 Git；规定远程同步前检查工作区遗漏；规定 PC 网页端与手机端保持功能语义一致并进行合理适配；规定检查空气墙、穿模和高速物体连续碰撞等物理问题。
- PC 端：本次不涉及游戏功能变更。
- 手机端：本次不涉及游戏功能变更。
- 物理/碰撞检查：本次不涉及游戏物理变更；规则已纳入空气墙、穿模、碰撞体、边界、高速移动和多人场景检查要求。
- 验证：已检查 Git 工作区初始状态；已检查新增 Markdown 文件内容；`git diff --cached --check` 已通过；规则提交已创建，待保存本条记录后进行最终工作区复核。
- 未完成事项或风险：无。
- 提交：`dcf52e7 docs: add project development rules and task log`
## 2026-12-22 - 修复场景空气墙与低空误挡

- 目标：修复场景中由布局包围盒、低矮互动标记和网页端重复碰撞定义造成的空气墙，保持可见底座、建筑、货架、地标和飞行净空一致。
- 变更文件：`district.go`、`flight.go`、`collision_test.go`、`web/collision.cjs`、`web/build.cjs`、`web/district.json`、`web/play.js`、`web/nav-route.js`、`web/line.json`、`index.html`、`TASKS.md`。
- 变更内容：特殊地标改用可见底座尺寸，不再使用更大的 type 7 布局包围盒；网页端和生成的碰撞表统一包含店内实体、货架、街区建筑、地标底座、树木和设施；互动点按低矮物体处理，飞机在 0.9 米以上不再被交互标记阻挡；郊区房屋净空阈值收敛到实际屋顶高度。
- PC 端：服务端权威步行、载具、飞行碰撞保持一致；桌面网页包使用生成碰撞表和 Octree。
- 手机端：沿用同一份生成的 `index.html`、碰撞表和服务器物理，不增加端侧分支；触控移动和驾驶协议未改变。
- 物理/碰撞检查：覆盖六个外围地标可见底座边界、低矮篮球/烟花/喷泉交互点、桥梁层、设施通行和飞行扫掠；保留建筑、货架、树木、道路、载具和桥栏的实际阻挡。
- 验证：`node web/build.cjs`（1,759,525 字节）；`node --test web/*.test.cjs`（18 项通过）；`go test -mod=vendor -count=1 ./...`（通过）；`go vet -mod=vendor ./...`、`go build -mod=vendor -trimpath -buildvcs=false .`、专项 Go 碰撞测试和 `git diff --check` 通过。
- 未完成事项或风险：未在真实手机和生产部署环境长时间运行，未推送远程。
- 提交：`bfbf705 fix: remove invisible scene collision walls`

## 2026-12-23 - 仅飞机乘员享有载具免伤

- **目标** 取消陆地车、电车和自行车的乘员免伤，飞机驾驶员与乘客在停地和飞行时均保留免伤。
- **变更文件** `combat.go`、`combat_test.go`、`projectile.go`、`vehicle_combat_test.go`、`zombies.go`、`zombies_test.go`、`safezones_test.go`、`physics.go`、`world.go`、`web/online.js`、`index.html`、`README.md`、`TASKS.md`。
- **变更内容** 服务端统一受击判定，地面乘员可受到近战、射击、火箭爆炸与够得着的丧尸撕咬。倒地的陆地车驾驶员和骑车玩家停止操控。复活保护继续按现有计时处理。
- **PC 端** 键鼠射击的瞄准计算纳入可受伤的载具乘员，生命值通过原有房间状态显示。
- **手机端** 触控发射使用同一瞄准与服务端伤害逻辑，生成包与 PC 端一致。
- **物理/碰撞检查** 弹道可通过开放座位和车窗高度范围，车身低部、车顶及建筑继续提供掩护。近战和撕咬仍检查距离与障碍物。
- **验证** `go test -mod=vendor -count=1 ./...`、`go vet -mod=vendor ./...`、`go build -mod=vendor -trimpath -buildvcs=false -o <临时文件> .`、`node web/build.cjs`（1,759,693 字节）、`node --check web/online.js`、`node --test web/*.test.cjs`（18 项）以及 `git diff --check` 均通过。专项覆盖地面车司机、巴士乘客、骑车人、电车站立和就座乘员、飞机停地与飞行免伤、离开飞机后的伤害和电车车身掩护。
- **未完成事项或风险** 浏览器双人对局和手机真机验证待覆盖。当前交付为本地提交。
- **提交** `fix: limit vehicle damage immunity to aircraft`

## 2026-12-23 - 完善项目授权与 README 首页

- **目标** 为代码、可独立授权的原创素材与品牌、第三方资源和贡献制定授权说明，完善 GitHub 首页并提供对应源码入口。
- **变更文件** `LICENSE`、`ASSETS_LICENSE.md`、`CONTRIBUTING.md`、`README.md`、`docs/logo.png`、`main.go`、`room_test.go`、`web/lobby.html`、`web/lobby.css`、`web/touch.html`、`web/touch.css`、`index.html`、`Dockerfile`、`.dockerignore`、`compose.yaml`、`.github/workflows/release.yml`、`TASKS.md`。
- **变更内容** 引入完整的 AGPL-3.0 正文，说明代码的 AGPL-3.0-only 授权、素材与品牌权利、历史合法授权、第三方许可和原创素材贡献的书面转让规则。README 导出既有游戏 Logo，添加三行徽章、双语授权与深浅色 Star History。Release 构建以提交 SHA 配置 `/source`，镜像收录原始许可声明，自建实例可配置 `TSUKIMI_SOURCE_URL`。
- **PC 端** 登录页与游戏设置包含对应源码入口，通过可免登录访问的 `/source` 提供源码下载链接。
- **手机端** 复用登录页和触控设置的对应源码入口，生成同一份网页包。触控交互沿用原有逻辑。
- **物理/碰撞检查** 本次涉及授权、文档和 HTTP 源码入口，物理与碰撞检查不适用。
- **验证** 完整 AGPL 正文与 SPDX 的 AGPL-3.0-only 文本一致，README 的原介绍、截图、玩法和部署内容均保留。核验 16 枚 Shields.io 徽章及两种主题的 Star History SVG。Go 全量测试、`go vet`、18 项网页测试、Compose 配置和 `git diff --check` 通过。本地 Docker 验证健康检查、两处源码链接、`/source` 免登录重定向和 10 个许可或声明文件。
- **未完成事项或风险** 需确认 `codkeep` 对应的正式法律主体、现有素材权属和贡献转让的签署条款。线上源码入口随包含该变更的版本部署生效。仓库当前仅一个项目 README。
- **提交** `docs: add project licensing and refresh README`

## 2026-12-23 - 在游戏版本下方显示 GitHub 仓库地址

- **目标** 让玩家从游戏版本号下方打开官方仓库。
- **变更文件** `web/touch.html`、`index.html`、`TASKS.md`。
- **变更内容** 两处版本号下方均显示 GitHub 仓库地址，点击后在新标签页打开 `codkeep/Konbini-Simulator`。
- **PC 端** 入口位于游戏说明的制作方信息中，链接沿用现有键盘焦点和悬停样式。
- **手机端** 入口位于顶部游戏信息菜单，链接沿用现有触控高度，地址可在窄屏换行。
- **物理/碰撞检查** 本次只修改界面链接，此项不适用。
- **验证** 网页构建、Go 全量测试、18 项网页测试和 `git diff --check` 通过。解析模板与构建产物，确认两端链接均紧跟版本行，且目标地址和新标签页属性正确。
- **未完成事项或风险** 浏览器实际点击和手机真机未验证。
- **提交** `ui: link to repository below game version`

## 2026-12-23 - 更新载具战斗、复活与版本记录

- **目标** 取消飞机乘员免伤，阵亡后回便利店倒计时，开放私人载具的乘坐与驾驶，并新增版本更新弹窗。
- **变更文件** `checkpoint.go`、`combat.go`、`economy.go`、`flight.go`、`garage.go`、`physics.go`、`projectile.go`、`room.go`、`vehicles.go`、对应的 Go 测试、`web/` 界面及交互、`index.html`、`README.md`、`TASKS.md`。
- **战斗与复活** 飞行器开放舱窗可受射击，机身和舱顶保留掩护。死亡立即退出载具，将地面武器掉落留在原处，返回便利店出生区域，10 秒后满血复活。
- **飞行与载具共享** 驾驶员阵亡后飞机下落，遇到障碍时可移向附近可着陆位置。仍存活的乘员可在落地后下机。其他玩家可使用私人载具的空座或驾驶位，车主在停车且无人乘坐时可收回。
- **PC 端** 游戏说明中的版本号可打开共享历史更新弹窗，点击历史版本可前往 GitHub Release。阵亡倒计时显示在画面中。
- **手机端** 游戏信息菜单中的版本号打开同一弹窗，触控状态下沿用同一套乘驾和复活规则。源码通过版本号下方的 GitHub 仓库链接获取，登录页和设置页已移除独立源码按钮。
- **物理/碰撞检查** 专项测试覆盖舱窗命中、空中驾驶员阵亡、乘客安全下机、建筑上方受阻的迫降与私人载具延迟回库，以及死亡记录恢复时的座位释放。
- **验证** Go 全量测试、`go vet`、18 项网页测试、网页包构建、弹窗 DOM 行为和 `git diff --check` 均通过。历史记录与 GitHub 发布标签核对。
- **未完成事项或风险** 浏览器和手机真机实操待验证。本轮交付为本地提交。
- **提交** `feat: update vehicle combat, respawn and release history`

## 2026-12-23 - 修复手机端最近聊天遮挡任务栏

- **目标** 保持左上角任务信息可见，并在最后一条新消息到达 5 秒后收起最近聊天。
- **变更文件** `web/online.js`、`web/touch.css`、`web/economy.css`、`web/economy.html`、`web/chat-history.test.cjs`、`index.html`、`TASKS.md`。
- **变更内容** 新消息显示浮层并重新计时。重复房间快照维持当前状态。入房及重连的首个快照只缓存历史，打开输入框可持续查看最近 5 条。
- **PC 端** 保留左下角位置，采用同一套消息计时和历史查看规则。
- **手机端** 最近聊天随任务栏和完成提示纵向排列，适配步行、乘驾和横竖屏。输入时，历史可在任务栏与输入框之间的可用空间内滚动。
- **物理/碰撞检查** 本次为聊天界面调整，此项不适用。
- **验证** `node web/build.cjs`、21 项网页测试、Go 聊天专项测试及 `git diff --check` 通过。Chromium 局部布局用例覆盖 4 种手机尺寸、2 种桌面尺寸，并模拟手机软键盘占位。
- **未完成事项或风险** 手机真机和真实输入法待验证。横屏软键盘若占用空间过多，输入期间可能暂时没有可显示历史的空间。
- **提交** `fix: keep mobile chat clear of quest HUD`

## 2026-12-23 - 安全区禁止玩家互相伤害

- **目标** 让现有安全区保护玩家免受其他玩家的武器攻击，区内玩家也不能攻击其他玩家。
- **变更文件** `combat.go`、`projectile.go`、`safezones.go`、`room.go`、`zombies.go`、`combat_test.go`、`safezones_test.go`、`score_test.go`、`README.md`、`TASKS.md`。
- **变更内容** 近战、瞄准辅助、弹丸命中和火箭范围伤害统一使用服务端安全区状态。近战按命中时的位置判断，弹丸保留发射时的安全区限制，并检查目标命中时的位置。武器仍可攻击丧尸，满月阶段沿用安全区关闭规则。
- **PC 端与手机端** 复用现有安全区提示及服务端战斗协议，两端共享保护逻辑，无需重建网页包。
- **物理/碰撞检查** 沿用现有区域、实际墙壁和载具高度判定，保留弹丸连续检测及火箭物理效果。验证了跨边界近战、弹丸飞行中进出安全区和爆炸范围保护。
- **验证** Go 全量测试通过（69.526 秒），安全区专项测试、Go vet、21 项网页测试及 Git 差异检查通过。
- **未完成事项或风险** 真实多人联机和手机真机待验证。
- **提交** `fix: prevent player damage in safe zones`

## 2026-12-23 - 规范中文提交并自动同步版本更新记录

- **目标** 每次 Git 提交记录实际更新内容，并让游戏读取 GitHub 上的版本及发布说明。
- **变更文件** `PROJECT_RULES.md`、`README.md`、`.github/workflows/release.yml`、`web/changelog.js`、`web/lobby.html`、`web/touch.css`、`web/changelog.test.cjs`、`main.go`、`room_test.go`、`index.html`、`TASKS.md`。
- **变更内容** 规定提交标题和正文使用中文，正文逐项列出实际更新；发布流程获取完整 Git 历史，生成前一版本以来的提交说明并附上原部署信息。游戏弹窗按需读取 GitHub Release 的版本标签和正文，支持分页与失败重试。
- **PC 端与手机端** 两处版本入口共用弹窗和真实发布数据，正文可换行滚动。DOM 使用文本节点展示远端内容，页面安全策略允许连接公开 GitHub API。
- **物理/碰撞检查** 本次不涉及。
- **验证** 网页构建、23 项网页测试、Go 全量测试（70.614 秒）、Go vet 和 Git 差异检查通过。公开 Release API 返回 HTTP 200 并允许跨域请求。本地临时 Git 仓库验证了中文标题正文、多提交、重跑发布和同提交再次发布的说明生成逻辑。
- **未完成事项或风险** 历史 Release 正文沿用 GitHub 已发布内容，其中部分版本只有部署说明。实际 GitHub Actions 发布尚待推送后核实，手机真机待验证。
- **提交** `规范中文提交并自动同步版本更新记录`

## 2026-12-23 - 增加安全区发光边框动画

- **目标** 玩家可直接观察安全区范围，并识别安全区开启与关闭状态。
- **变更文件** `safezones.go`、`safezones_test.go`、`main.go`、`room_test.go`、`web/safezone-effects.js`、`web/safezone-effects.test.cjs`、`web/online.js`、`web/build.cjs`、`index.html`、`README.md`、`TASKS.md`。
- **变更内容** 服务端计算现有安全区的合并外边界，通过入房和重连消息同步。客户端沿地面生成细窄青绿色光带与低矮渐隐光效，使用缓慢呼吸和流动动画。满月期间关闭显示，安全区恢复后重新显示。
- **PC 端与手机端** 共用边界网格和着色器，单网格绘制，避开反射渲染通道，支持系统减少动态效果设置。
- **物理/碰撞检查** 保留原有安全区判定、地形与碰撞逻辑。验证重叠区域合并后没有内部边线，真实地图边框两侧的保护状态一致于可见边缘。
- **验证** 网页构建、25 项网页测试、Go 全量测试（65.893 秒）、Go vet 和 Git 差异检查通过。Chromium WebGL 局部场景验证高视角和低视角均能显示边框，动画产生像素变化，关闭边框后恢复原画面。
- **未完成事项或风险** 全场景实际游玩和手机真机性能待验证。
- **提交** `增加安全区发光边框动画`


## 2026-12-23 - 将安全区边界改为路面喷漆

- **目标** 提高安全区范围的辨识度，让边界融入道路和人行道。
- **变更文件** `web/safezone-effects.js`、`web/safezone-effects.test.cjs`、`index.html`、`README.md`、`TASKS.md`。
- **变更内容** 沿真实边界生成约 0.9 米宽的青绿色磨砂喷漆，配浅色双线、人字斜纹和细微磨损。采样地面高度，转角连贯衔接，满月时隐藏，安全区恢复时重新显示。
- **PC 端与手机端** 共用单网格和同一着色器，避开湿地反射通道。局部 WebGL 场景覆盖桌面日间视角、手机横竖屏夜间低视角和标线显隐。
- **物理/碰撞检查** 本次仅修改客户端渲染，服务端安全区判定及碰撞体未变。回归测试覆盖贴地、短转角衔接和网格更换。
- **验证** 网页构建、26 项网页测试、Go 全量测试（73.045 秒）、Go vet、Go 构建和 Git 差异检查通过。
- **未完成事项或风险** 完整地图实玩及手机真机性能待验证。
- **提交** `将安全区边界改为路面喷漆`


## 2026-12-24 - 将安全区喷漆改为绿色道路实线

- 以便利店周围的白色道路标线为参照，将安全区改成约 28 厘米宽的绿色实线。标线使用路面颗粒纹理表现细微磨损和略不规则的漆边。
- 更新 `web/safezone-effects.js`、`index.html`、`README.md` 和 `TASKS.md`。
- 桌面与手机使用同一材质和边界网格。实际便利店场景的本地渲染用于和白色斑马线、车道线对照。独立 WebGL 场景覆盖日间、夜间、手机横竖屏和满月显隐。
- 安全区边界及碰撞判定沿用服务端数据。边界居中、贴地和转角衔接均通过回归测试。
- 网页构建、26 项网页测试、Go 全量测试、Go vet、Go 构建和 Git 差异检查通过。手机真机待验证。
- 提交 `将安全区喷漆改为绿色道路实线`。


## 2026-12-24 - 用绿色矩形重画安全区标线

- **目标** 让安全区边界呈现白色斑马线的质感，使用边缘整齐的绿色矩形。
- **变更文件** `web/ground.js`、`web/safezone-effects.js`、`web/safezone-effects.test.cjs`、`index.html`、`README.md`、`TASKS.md`。
- **变更内容** 沿服务端边界铺设等宽矩形，使用与白色道路标线相同的路面材质。标线用绿色漆，按实际边界拼接直角。
- **PC 端与手机端** 两端共用标线网格和路面材质。用服务端的实际边界数据渲染便利店场景，分别检查桌面日间和手机竖屏夜间效果。
- **物理/碰撞检查** 标线沿原保护边界采样地面高度。测试覆盖矩形尺寸、短线段、直角和显隐。
- **验证** 26 项网页测试、Go 全量测试、Go vet、Go 构建、网页构建、Git 差异检查通过。
- **未完成事项** 手机真机游玩待验证。
- **提交** `用绿色矩形重画安全区标线`


## 2026-12-24 - 增加视角移动速度滑块

- 在设置的「操作」区加入视角移动速度滑块，范围为 25%–200%，步进 5%，默认 100%。拖动时实时更新速度和百分比，松手后保存到当前浏览器，恢复默认时回到 100%。
- 更新 `web/settings.js`、`web/viewer.js`、`web/touch.html`、`web/touch.css`、`web/settings.test.cjs`、`index.html`、`README.md` 和 `TASKS.md`。
- 电脑鼠标锁定及拖动、手机单指拖动共用设定。短屏幕上的设置面板保持在可视区内并可滚动。
- 改动仅涉及镜头旋转输入和设置界面，物理与碰撞检查不适用。
- 28 项网页测试通过。Chromium 本地测试覆盖桌面鼠标及手机横竖屏拖动、即时更新和刷新后恢复。Go 全量测试、Go vet、Go 构建及 Git 差异检查通过。
- 手机真机游玩待验证。
- 提交 `增加视角移动速度滑块`。
