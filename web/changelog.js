{
  const dialog = document.getElementById('game-changelog');
  const versionLabel = document.getElementById('game-changelog-version');
  const historyList = document.getElementById('game-changelog-history');
  const status = document.getElementById('game-changelog-status');
  const repository = 'https://github.com/codkeep/Konbini-Simulator';
  const releasesAPI = 'https://api.github.com/repos/codkeep/Konbini-Simulator/releases';
  let loading = false;

  async function loadReleaseHistory() {
    if (loading) return;
    loading = true;
    historyList.replaceChildren();
    status.hidden = false;
    status.textContent = '正在获取 GitHub 版本记录…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const entries = document.createDocumentFragment();
      const pageSize = 100;
      for (let page = 1; ; page++) {
        const response = await fetch(`${releasesAPI}?per_page=${pageSize}&page=${page}`, {
          credentials: 'omit', cache: 'no-cache', signal: controller.signal
        });
        if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`);
        const releases = await response.json();
        if (!Array.isArray(releases)) throw new Error('Invalid release list');
        for (const release of releases) {
          if (release.draft || typeof release.tag_name !== 'string' || !release.tag_name) continue;
          const item = document.createElement('li');
          const link = document.createElement('a');
          const description = document.createElement('p');
          link.href = `${repository}/releases/tag/${encodeURIComponent(release.tag_name)}`;
          link.target = '_blank';
          link.rel = 'noreferrer';
          link.textContent = release.tag_name;
          description.className = 'game-release-notes';
          description.textContent = typeof release.body === 'string' && release.body.trim()
            ? release.body : '此版本暂无发布说明。';
          item.append(link, description);
          entries.append(item);
        }
        if (releases.length < pageSize) break;
      }
      historyList.append(entries);
      status.hidden = historyList.childElementCount > 0;
      if (!status.hidden) status.textContent = 'GitHub 暂无已发布版本。';
    } catch {
      status.textContent = '获取版本记录失败，请重新打开窗口重试，或前往 GitHub Releases 查看。';
    } finally {
      clearTimeout(timeout);
      loading = false;
    }
  }

  for (const button of document.querySelectorAll('[data-game-changelog]')) {
    button.addEventListener('click', () => {
      if (dialog.open) return;
      versionLabel.textContent = `当前${button.textContent.trim()}`;
      desktopLook.release();
      dialog.showModal();
      clearCommands();
      dialog.querySelector('.game-changelog-scroll').scrollTop = 0;
      loadReleaseHistory();
    });
  }
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
}
