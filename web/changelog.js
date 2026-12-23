// Published release numbers and summaries from the changes between their tags.
const releaseHistory = [
  [48, '在桌面与手机的游戏信息中加入 GitHub 仓库链接。'],
  [47, '更新开源授权说明与项目首页，增加对应源码入口。'],
  [46, '调整载具伤害规则，地面车、电车与自行车乘员可受伤。'],
  [45, '更新项目首页的游戏实景截图。'],
  [44, '移除场景中阻碍通行的隐形碰撞。'],
  [43, '改善反射画面，增加手机端设置入口。'],
  [42, '减少便利店附近的载具数量并改善渲染稳定性。'],
  [41, '调整车行、展厅和机库内的第三人称镜头。'],
  [40, '增加场所安全区，调整非满月时的丧尸追击。'],
  [39, '抵达载具或完成委托时自动结束导航。'],
  [38, '重建街区展厅，将载具交付区迁入开放机库。'],
  [37, '扩建街区设施，改善设施出入口。'],
  [36, '分离登录、注册和进入游戏流程。'],
  [35, '支持记住登录信息并保存昵称。'],
  [34, '加入持久化金币经济、商店和私人载具。'],
  [33, '增加项目开发规则与任务记录。'],
  [32, '修正发布部署脚本的 SCP 端口参数。'],
  [31, '添加发布后的自动部署流程。'],
  [30, '发布飞行器起飞修复。'],
  [29, '修复飞行器起飞时与自身碰撞的问题。'],
  [28, '修复启动与起飞问题，调整桌面聊天显示和反射。'],
  [27, '增加桌面端设置面板。'],
  [26, '增加实时击杀排行榜。'],
  [25, '移除持续遮挡画面的聊天历史浮层。'],
  [24, '修复载具高速移动时穿过碰撞体的问题。'],
  [23, '调整丧尸数量与伪装机制。'],
  [22, '改进手机端攻击操作。'],
  [21, '允许车辆越过较低的台阶。'],
  [20, '增加联机同步的昼夜循环和海岸加载画面。'],
  [19, '改善通过较低台阶时的移动过渡。'],
  [18, '改造海岸和通勤铁路，调整射击并恢复手机全景视角。'],
  [17, '加入第一人称战斗、命中特效、丧尸空间音效和可乘坐的海岸铁路。'],
  [16, '扩建城市，加入满月尸潮、枪械与多座载具。'],
  [15, '改进奔跑步态，让音效与脚步落地同步。'],
  [14, '加入蹲下、跳跃、鼠标视角、远程瞄准、手机全屏和倒地倒计时。'],
  [13, '重做联机战斗，加入七种武器、地面掉落与血量显示。'],
  [12, '断开连接后自动刷新。'],
  [11, '加入玩家近战武器。'],
  [10, '在出生点附近加入四辆载具。'],
  [9, '支持屋顶停机和向上调整镜头。'],
  [8, '加入桌面端游戏说明。'],
  [7, '移除固定房间人数上限。'],
  [6, '在手机端隐藏桌面的驾驶说明。'],
  [5, '支持飞行器屋顶着陆和抬头查看。'],
  [4, '在右下角显示驾驶按键。'],
  [3, '修复载具刹车抓地力。'],
  [1, '扩建雨夜街区，加入八项联机互动。'],
  [0, '项目首个发布版本。'],
];

{
  const dialog = document.getElementById('game-changelog');
  const versionLabel = document.getElementById('game-changelog-version');
  const historyList = document.getElementById('game-changelog-history');
  const repository = 'https://github.com/codkeep/Konbini-Simulator';

  function populateReleaseHistory() {
    const entries = document.createDocumentFragment();
    for (const [patch, summary] of releaseHistory) {
      const version = `v1.0.${patch}`;
      const item = document.createElement('li');
      const link = document.createElement('a');
      const description = document.createElement('p');
      link.href = `${repository}/releases/tag/${version}`;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.textContent = version;
      description.textContent = summary;
      item.append(link, description);
      entries.append(item);
    }
    historyList.append(entries);
  }

  for (const button of document.querySelectorAll('[data-game-changelog]')) {
    button.addEventListener('click', () => {
      if (dialog.open) return;
      if (!historyList.childElementCount) populateReleaseHistory();
      versionLabel.textContent = `当前${button.textContent.trim()}`;
      desktopLook.release();
      dialog.showModal();
      clearCommands();
      dialog.querySelector('.game-changelog-scroll').scrollTop = 0;
    });
  }
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
}
