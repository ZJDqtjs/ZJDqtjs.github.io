/* =========================================================
   个人引导页 · 渲染与实时取数
   - 数据源：assets/data.json（本地快照）
   - GitHub 数据：浏览器直连 api.github.com（该接口允许跨域），失败自动回落到快照
   - B站 / 抖音：公开接口无跨域头且需签名，只能用快照值，缺失显示「待同步」
   ========================================================= */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };

  /* ---------- 图标 ---------- */
  var ICONS = {
    github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.2 11.39.6.11.82-.26.82-.58 0-.29-.01-1.04-.02-2.06-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.62-5.48 5.92.43.37.81 1.1.81 2.22 0 1.6-.01 2.9-.01 3.29 0 .32.22.69.83.58C20.57 22.29 24 17.8 24 12.5 24 5.87 18.63.5 12 .5Z"/></svg>',
    bilibili: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.81 4.65h-2.56V3.44c0-.65-.52-1.18-1.16-1.18h-1.6c-.64 0-1.16.53-1.16 1.18v1.21H8.75c-1.34 0-2.43 1.09-2.43 2.43v7.06c0 1.34 1.09 2.43 2.43 2.43h9.08c1.34 0 2.43-1.09 2.43-2.43V7.09c0-1.35-1.09-2.44-2.43-2.44zM11.13 5.7h1.57v1.21h-1.57V5.7zm-.5 7.62c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm5.24 0c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>',
    douyin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-4.36 1.87A2.59 2.59 0 0 1 9.85 12.4a2.6 2.6 0 0 1 .77-.12V9.69a5.68 5.68 0 0 0-.77-.05A5.67 5.67 0 1 0 15.54 15.3V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.28 4.28 0 0 1-3.24-1.48z"/></svg>',
    discord: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.32 4.37A19.8 19.8 0 0 0 15.89 3a13.9 13.9 0 0 0-.62 1.27 18.4 18.4 0 0 0-5.53 0A13.9 13.9 0 0 0 9.11 3a19.74 19.74 0 0 0-4.43 1.37C1.78 8.54 1.02 12.6 1.35 16.59a19.9 19.9 0 0 0 6.07 3.06c.49-.67.93-1.38 1.3-2.13-.71-.27-1.39-.6-2.03-.98.17-.13.34-.26.5-.4a14.2 14.2 0 0 0 11.6 0c.16.14.33.27.5.4-.64.39-1.32.72-2.03.99.37.75.81 1.46 1.3 2.13a19.86 19.86 0 0 0 6.07-3.06c.39-4.62-.79-8.63-3.36-12.22ZM8.68 14.09c-1.18 0-2.16-1.08-2.16-2.4 0-1.33.95-2.41 2.16-2.41 1.21 0 2.18 1.09 2.16 2.41 0 1.32-.96 2.4-2.16 2.4Zm6.64 0c-1.18 0-2.16-1.08-2.16-2.4 0-1.33.95-2.41 2.16-2.41 1.21 0 2.18 1.09 2.16 2.41 0 1.32-.95 2.4-2.16 2.4Z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.26 6.85.72-5.1 4.63 1.42 6.79L12 17.27 5.93 20.4l1.42-6.79-5.1-4.63 6.85-.72L12 2z"/></svg>'
  };

  /* ---------- 工具 ---------- */
  function trimZeros(s) {
    return s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
  }

  /* 数字格式化：>=1万 显示为「万」，>=1亿 显示为「亿」；null 一律返回 null */
  function fmt(n) {
    if (n === null || n === undefined || n === '') return null;
    /* 「90:10」「1.45×」这类非数值文本原样显示 */
    if (typeof n === 'string' && isNaN(Number(n))) return n;
    if (isNaN(Number(n))) return null;
    var v = Number(n);
    if (!isFinite(v)) return null;
    if (Math.abs(v) >= 100000000) return trimZeros((v / 100000000).toFixed(2)) + '亿';
    if (Math.abs(v) >= 10000) return trimZeros((v / 10000).toFixed(1)) + '万';
    return v.toLocaleString('en-US');
  }

  /* 头像：优先本地文件（B站 CDN 有防盗链，直接外链会裂图），失败再退回远程地址 */
  function setAvatar(sel, primary, fallback) {
    var img = $(sel);
    if (!img) return;
    img.onerror = function () {
      img.onerror = null;
      if (fallback && img.getAttribute('src') !== fallback) img.src = fallback;
    };
    if (primary) img.src = primary;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  /* 数据小卡：取不到值就显示「待同步」，绝不补 0 */
  function metricTile(label, value) {
    var tile = el('div', 'metric');
    var b = el('b');
    var shown = fmt(value);
    if (shown === null) {
      b.textContent = '待同步';
      b.className = 'is-pending';
    } else {
      b.textContent = shown;
    }
    tile.appendChild(b);
    tile.appendChild(el('span', null, label));
    return tile;
  }

  function setText(sel, text) {
    var node = $(sel);
    if (node) node.textContent = text;
  }

  /* ---------- 渲染 ---------- */
  function renderProfile(data) {
    var gh = data.github;

    var avatar = $('#ghAvatar');
    if (avatar && gh.avatar) setAvatar('#ghAvatar', gh.avatar, gh.avatarRemote);

    setText('#ghName', gh.name || gh.login);
    setText('#ghHandle', '@' + gh.login);
    setText('#ghBio', gh.bio || '');

    setText('#ghRepos', fmt(gh.repos) || '—');
    setText('#ghFollowers', fmt(gh.followers) || '—');
    setText('#ghFollowing', fmt(gh.following) || '—');

    var links = [
      { key: 'github', label: 'GitHub', href: gh.profile, icon: 'github' },
      { key: 'bilibili', label: 'Bilibili', href: data.bilibili && data.bilibili.profile, icon: 'bilibili' },
      { key: 'douyin', label: '抖音', href: data.douyin && data.douyin.profile, icon: 'douyin' },
      { key: 'discord', label: 'Discord', href: data.discord && data.discord.profile, icon: 'discord' },
      { key: 'project', label: 'StarStack', href: data.project && data.project.site, icon: 'star' }
    ];

    var box = $('#linkList');
    box.innerHTML = '';
    links.forEach(function (l) {
      if (!l.href) return;
      var a = el('a', 'link-chip');
      a.href = l.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.innerHTML = ICONS[l.icon];
      a.appendChild(el('span', null, l.label));
      box.appendChild(a);
    });

    setText('#ghMeta', 'GitHub 加入于 ' + (gh.joined || '—') + ' · 数据优先取 GitHub 公开接口');
  }

  function renderProject(data) {
    var p = data.project;
    if (!p) return;

    setText('#prjTitle', p.title);
    setText('#prjTagline', p.tagline);
    setText('#prjDesc', p.desc);

    var site = $('#prjSite');
    site.href = p.site;
    var console_ = $('#prjConsole');
    console_.href = p.console;

    var chips = $('#prjFeatures');
    chips.innerHTML = '';
    (p.features || []).forEach(function (f) {
      chips.appendChild(el('li', null, f));
    });

    var stats = $('#prjStats');
    stats.innerHTML = '';
    (p.highlights || []).forEach(function (h) {
      stats.appendChild(metricTile(h.label, h.value));
    });
    // Star / Fork 由实时接口填；取不到先占位，绝不写 0
    stats.appendChild(metricTile('Star', null));
    stats.appendChild(metricTile('Fork', null));

    var repo = $('#prjRepo');
    repo.innerHTML = '';
    if (p.repo) {
      repo.appendChild(el('span', null, '源码仓库暂未公开，恢复公开后此处自动出现 Star / Fork 实时数据'));
    }
  }

  function renderBilibili(data) {
    var b = data.bilibili;
    if (!b) return;

    var av = $('#biliAvatar');
    if (av && b.avatar) setAvatar('#biliAvatar', b.avatar, b.avatarRemote);

    setText('#biliName', b.name || 'Bilibili');
    setText('#biliSub', 'UID ' + b.uid + ' · Lv' + (b.level || '—') +
      (b.vip ? ' · ' + b.vip : '') + (b.region ? ' · ' + b.region : ''));
    setText('#biliSign', b.sign || '');

    var link = $('#biliLink');
    link.href = b.profile;

    var m = $('#biliMetrics');
    m.innerHTML = '';
    m.appendChild(metricTile('粉丝', b.stats && b.stats.fans));
    m.appendChild(metricTile('播放量', b.stats && b.stats.views));
    m.appendChild(metricTile('累计获赞', b.stats && b.stats.likes));
    m.appendChild(metricTile('投稿', b.stats && b.stats.archives));
    m.appendChild(metricTile('弹幕量', b.stats && b.stats.danmaku));
    m.appendChild(metricTile('关注', b.stats && b.stats.following));

    setText('#biliNote', b.note || '');
  }

  function renderDouyin(data) {
    var d = data.douyin;
    if (!d) return;

    var dav = $('#dyAvatar');
    if (dav && d.avatar) setAvatar('#dyAvatar', d.avatar, null);

    setText('#dyName', d.name || '抖音主页');
    setText('#dySub', (d.douyinId ? '抖音号 ' + d.douyinId : '昵称待确认') +
      (d.region ? ' · ' + d.region : ''));
    setText('#dySign', d.sign || '');

    var link = $('#dyLink');
    link.href = d.profile;

    var m = $('#dyMetrics');
    m.innerHTML = '';
    m.appendChild(metricTile('粉丝', d.stats && d.stats.fans));
    m.appendChild(metricTile('累计获赞', d.stats && d.stats.likes));
    m.appendChild(metricTile('关注', d.stats && d.stats.following));
    m.appendChild(metricTile('互关', d.stats && d.stats.mutual));
    m.appendChild(metricTile('私密作品', d.stats && d.stats.privateWorks));

    setText('#dyNote', d.note || '');
  }

  function renderFoot(data, live) {
    var parts = ['数据快照 ' + (data.updatedAt || '—')];
    parts.push(live ? 'GitHub 数据实时获取' : 'GitHub 实时接口不可用，显示本地快照');
    setText('#footStamp', parts.join(' · '));
  }

  /* ---------- GitHub 实时取数（该接口允许跨域） ---------- */
  function fetchGithub(data) {
    var gh = data.github || {};
    var headers = { Accept: 'application/vnd.github+json' };

    function getJSON(url) {
      return fetch(url, { headers: headers }).then(function (r) {
        if (!r.ok) return null;
        return r.json();
      }).catch(function () { return null; });
    }

    var tasks = [getJSON('https://api.github.com/users/' + gh.login)];
    if (gh.repoFullName) tasks.push(getJSON('https://api.github.com/repos/' + gh.repoFullName));
    else tasks.push(Promise.resolve(null));

    return Promise.all(tasks).then(function (res) {
      return { user: res[0], repo: res[1] };
    });
  }

  function applyGithubLive(data, live) {
    var gh = data.github || {};
    var changed = false;

    if (live.user) {
      var u = live.user;
      if (u.avatar_url) setAvatar('#ghAvatar', u.avatar_url, gh.avatar);
      if (u.name) setText('#ghName', u.name);
      if (u.bio) setText('#ghBio', u.bio);
      setText('#ghRepos', fmt(u.public_repos) || '—');
      setText('#ghFollowers', fmt(u.followers) || '—');
      setText('#ghFollowing', fmt(u.following) || '—');
      changed = true;
    }

    var tiles = $('#prjStats').querySelectorAll('.metric');
    if (live.repo) {
      var repoLine = $('#prjRepo');
      repoLine.innerHTML = '';
      var a = el('a', null, '源码 ' + live.repo.full_name);
      a.href = live.repo.html_url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      repoLine.appendChild(a);
      repoLine.appendChild(el('span', null, ' · ' + (live.repo.language || '') + ' · ' + (live.repo.license ? live.repo.license.spdx_id : '')));

      // 最后两块是 Star / Fork
      var star = tiles[tiles.length - 2];
      var fork = tiles[tiles.length - 1];
      if (star) { star.querySelector('b').textContent = fmt(live.repo.stargazers_count) || '0'; star.querySelector('b').className = ''; }
      if (fork) { fork.querySelector('b').textContent = fmt(live.repo.forks_count) || '0'; fork.querySelector('b').className = ''; }
      changed = true;
    }

    return changed;
  }

  /* ---------- 启动 ---------- */
  function boot(data) {
    renderProfile(data);
    renderProject(data);
    renderBilibili(data);
    renderDouyin(data);
    renderFoot(data, false);

    var panels = document.querySelectorAll('.panel');
    for (var i = 0; i < panels.length; i++) {
      panels[i].classList.add('fade-in');
      panels[i].style.animationDelay = (i * 0.08) + 's';
    }

    return fetchGithub(data).then(function (live) {
      var ok = applyGithubLive(data, live);
      if (ok) renderFoot(data, true);
      return ok;
    }).catch(function () { return false; });
  }

  fetch('assets/data.json', { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(boot)
    .catch(function (err) {
      var foot = $('#footStamp');
      if (foot) foot.textContent = '数据加载失败：' + err.message + '（请确认 assets/data.json 可访问）';
    });
})();
