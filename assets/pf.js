/* 单广龄 · 作品集 v6 — 渲染脚本（Hub + 三个方向页 + 封面网格 + 作品详情）
   分类页只展示作品封面；点击封面进入 #work/<id> 完整作品档案，返回时恢复滚动位置 */
(function () {
  var W = window.WORKS, PF = window.PF;
  var page = document.body.getAttribute('data-page');
  var app = document.getElementById('app');
  var inDir = page && page !== 'hub';
  var siteBase = inDir ? '../' : '';

  function enc(u) { return encodeURI(u); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function media(p) {
    if (!p) return '';
    var s = String(p);
    if (/^https?:\/\//i.test(s)) return encodeURI(s);
    if (s.indexOf('local:') === 0) return enc(siteBase + s.slice(6));
    return enc(W.MEDIA_BASE + s);
  }
  function sketchUrl(f) { var u = (W.SKETCH_MAP && W.SKETCH_MAP[f]) || (W.SKETCH_BASE + f); return enc(u) + (u.indexOf('?') >= 0 ? '' : '?v=10'); }
  function reelUrl(f) { var u = (W.REEL_MAP && W.REEL_MAP[f]) || (W.REEL_BASE + f); return enc(u) + (u.indexOf('?') >= 0 ? '' : '?v=7'); }
  function pad(n, w) { return ('000' + n).slice(-w); }

  var order = ['ai-video', 'ip-brand', 'motion-3d'];

  /* ---------------- topbar ---------------- */
  function topbar(cur) {
    var dark = cur ? ' dark' : '';
    var links = order.map(function (k) {
      var m = W.modes[k];
      return '<a class="' + (k === cur ? 'on' : '') + '" href="' + (cur ? '../' : '') + k + '/">' + m.num + ' ' + m.short + '</a>';
    }).join('');
    return '<header class="top' + dark + '">' +
      '<div class="cell">单广龄 / GUANGLING SHAN</div>' +
      '<div class="cell mid">作品集 2026</div>' +
      '<div class="cell nav">' + (cur
        ? '<a href="../">首页</a>' + links
        : '<a href="#index">分类</a><a href="#contact">联系</a>') +
      '</div></header>';
  }

  /* ---------------- footer ---------------- */
  function foot() {
    return '<footer class="foot" id="contact">' +
      '<div class="row"><span>AI 视频剪辑 · IP 品牌视觉 · 三维动效</span></div>' +
      '<div class="big"><b>LET’S TALK.</b><span>136 7419 3337　/　870273495@qq.com<br>微信 asd870273495</span></div>' +
      '</footer>';
  }

  /* ---------------- REEL ---------------- */
  function reelBlock(src, poster) {
    return '<div class="reel">' +
      '<video muted loop playsinline autoplay preload="metadata" poster="' + (poster || '') + '" src="' + src + '" onerror="this.parentNode.querySelector(\'.empty\').style.display=\'flex\';this.style.display=\'none\'"></video>' +
      '<div class="empty" style="display:none">混剪加载中</div></div>';
  }

  /* ---------------- HUB ---------------- */
  function hub() {
    var firstP = PF.projects[W.modes['ai-video'].works[0].id];
    var items = order.map(function (k) {
      var m = W.modes[k];
      return '<li><a href="' + k + '/">' +
        '<span class="no">' + m.num + '</span>' +
        '<span class="ti">' + m.short + '</span>' +
        '<span class="en">' + m.en + '<small>' + m.works.length + ' 件作品</small></span>' +
        '<span class="go"><span>进入</span><i></i></span>' +
        '</a></li>';
    }).join('');

    return topbar('') +
      '<main class="wrap">' +
      '<section class="hub-hero">' +
      '<h1 class="mega">GUANGLING<br>SHAN<span class="cn">单广龄 · 设计作品集</span></h1>' +
      '<div class="statement">' +
      '<h2>用 AI 造境，用剪辑落地。<br>先找到母题，再让形象长出来。<br>给想象建模，让光线落地。</h2>' +
      '<p>设计学（数字媒体艺术方向）硕士，鲁迅美术学院数字媒体艺术本科。曾在 WWAT 完成 <b>GIGGLE</b> 空间媒体、<b>粮仓</b> 产业园 IP 与导视、<b>HEAVEN</b> 品牌全案；2026 年 8 月至今在无堂负责自营图书短视频的 AI 剪辑与成片。<br>作品按 <b>AI 视频剪辑</b>、<b>IP 品牌视觉</b>、<b>三维动效</b> 分类，每一类各有独立混剪、作品封面与完整档案。</p>' +
      '</div>' +
      '<div class="reel-wrap">' + reelBlock(enc('reels/reel-hub.mp4') + '?v=6', media(firstP.cover)) + '</div>' +
      '</section>' +
      '<ol class="index" id="index" style="margin-top:clamp(26px,4vw,56px)">' + items + '</ol>' +
      '</main>' + foot();
  }

  /* ---------------- COVER CARD ---------------- */
  function coverCard(k, w) {
    var m = W.modes[k];
    var p = PF.projects[w.id] || { images: [], videos: [], cover: '' };
    var img = w.coverImg || p.cover || (p.images && p.images[0]) || '';
    var pos = w.coverPos || 'center center';
    var title = p.title || w.id;
    return '<a class="work-cover rv" href="#work/' + enc(w.id) + '" data-work="' + esc(w.id) + '">' +
      '<div class="wc-bar">' +
      '<span class="wc-no">' + esc(w.no) + '</span>' +
      '<span class="wc-cat">' + esc(w.role || m.short) + '</span>' +
      '<span class="wc-yr">' + esc(w.year || '') + '</span>' +
      '</div>' +
      '<div class="wc-pic"><img src="' + media(img) + '" alt="' + esc(title) + ' 封面" loading="lazy" style="object-position:' + esc(pos) + '"></div>' +
      '<div class="wc-info">' +
      '<h3 class="wc-title">' + esc(title) + '</h3>' +
      '<div class="wc-en">' + esc(p.en || '') + '</div>' +
      '<div class="wc-go"><span>查看作品</span><i></i></div>' +
      '</div>' +
      '</a>';
  }

  /* ---------------- DIRECTION (cover grid) ---------------- */
  function direction(k) {
    var m = W.modes[k];
    var nextK = order[(order.indexOf(k) + 1) % order.length];
    var nextM = W.modes[nextK];
    var firstP = PF.projects[m.works[0].id];
    var covers = m.works.map(function (w) { return coverCard(k, w); }).join('');
    var count = pad(m.works.length, 2);

    return topbar(k) +
      '<main class="wrap">' +
      '<section class="dhead">' +
      '<div class="nums"><span>单广龄 · 作品集 2026</span><span>' + m.num + ' / 03</span></div>' +
      '<div class="big"><div class="no">' + m.num + '</div><div><h1>' + m.cn + '</h1><div class="en">' + m.en + '</div></div></div>' +
      '</section>' +
      '<div class="reel-wrap">' + reelBlock(reelUrl(m.reel), media(firstP.cover)) + '</div>' +
      '<div class="grid-bar" id="works"><span>' + count + ' 件作品</span><span>点击封面 · 查看完整作品</span></div>' +
      '<section class="cover-grid" aria-label="' + esc(m.cn) + '作品封面">' + covers + '</section>' +
      '<a class="nextdir" href="../' + nextK + '/"><small>下一类</small><b>' + nextM.num + ' — ' + nextM.cn + '</b></a>' +
      '</main>' + foot();
  }

  /* ---------------- DETAIL ---------------- */
  function galleryList(p, w) {
    var images = p.images || [];
    var cover = p.cover || images[0];
    var rest = images.filter(function (x) { return x !== cover; });
    var need = w.gallery || 3;
    var pics = [];
    if (rest.length) {
      if (rest.length <= need) pics = rest;
      else {
        for (var i = 0; i < need; i++) pics.push(rest[Math.round(i * (rest.length - 1) / (need - 1))]);
      }
    }
    return pics.filter(function (x, i, a) { return a.indexOf(x) === i; });
  }

  function workBlock(k, w, idx) {
    var m = W.modes[k];
    var p = PF.projects[w.id] || { images: [], videos: [], cover: '' };
    var images = p.images || [], videos = p.videos || [];
    var poster = w.coverImg || p.cover || (images[0] || '');
    var detailPoster = poster;

    var hero;
    if (w.video != null && videos[w.video]) {
      hero = '<figure class="cover video"><video controls playsinline preload="metadata" poster="' + media(detailPoster) + '" src="' + media(videos[w.video]) + '"></video></figure>';
    } else {
      hero = '<figure class="cover"><img src="' + media(detailPoster) + '" alt="' + esc(p.title || w.id) + '" loading="lazy"></figure>';
    }

    var tools = (w.tools || []).map(function (t) {
      if (Array.isArray(t)) return '<li><b>' + esc(t[0]) + '</b><span>' + esc(t[1]) + '</span></li>';
      return '<li><b>' + esc(t) + '</b><span></span></li>';
    }).join('');
    var bio = '<div class="bio">' +
      '<section class="b-intro"><h4>简介<span>INTRO</span></h4>' +
      '<p class="lead">' + esc(w.lead || '') + '</p>' +
      '<p>' + esc(w.intro || '') + '</p></section>' +
      '<section class="b-tools"><h4>使用工具<span>TOOLS</span></h4><ul class="tools">' + tools + '</ul></section>' +
      '<section class="b-idea"><h4>思路<span>APPROACH</span></h4><p>' + esc(w.idea || '') + '</p></section>' +
      '</div>';

    var pics = galleryList(p, w);
    var gal = pics.length ? '<div class="gal-h"><span>作品图集</span><span>' + pad(pics.length, 2) + ' 张</span></div><div class="gallery">' + pics.map(function (g) {
      return '<figure><img src="' + media(g) + '" alt="" loading="lazy"></figure>';
    }).join('') + '</div>' : '';

    var sketch = '<div class="sketch">' +
      '<div class="sk-h"><span>手写推导</span><span>' + esc(w.no) + '　' + esc(w.sketchWords || '') + '</span></div>' +
      '<div class="sk-b"><img src="' + sketchUrl(w.sketch) + '" alt="' + esc(w.sketchWords || '推导手稿') + '" loading="lazy" ' +
      'onerror="this.parentNode.innerHTML=\'<div class=&quot;missing&quot;>手稿生成中 · ' + esc(w.sketchWords || '') + '</div>\'"></div>' +
      '</div>';

    var total = pad(m.works.length, 3);
    return '<article class="work rv" id="' + esc(w.id) + '">' +
      '<div class="bar"><span class="no">' + esc(w.no) + ' / ' + total + '</span><span>' + esc(w.role || '') + '</span></div>' +
      '<h2>' + esc(p.title || w.id) + '</h2>' +
      '<div class="sub"><span class="en">' + esc(p.en || '') + '</span><span class="yr">' + esc(w.year || '') + '</span></div>' +
      hero + bio + gal + sketch +
      '</article>';
  }

  function detail(k, w, idx) {
    var m = W.modes[k];
    var prev = idx > 0 ? m.works[idx - 1] : null;
    var next = idx < m.works.length - 1 ? m.works[idx + 1] : null;
    var prevP = prev ? (PF.projects[prev.id] || {}) : null;
    var nextP = next ? (PF.projects[next.id] || {}) : null;
    var pager = '<nav class="pager">' +
      (prev
        ? '<a href="#work/' + enc(prev.id) + '"><small>← 上一件</small><b>' + esc(prevP.title || prev.id) + '</b></a>'
        : '<span class="pager-empty"></span>') +
      (next
        ? '<a href="#work/' + enc(next.id) + '"><small>下一件 →</small><b>' + esc(nextP.title || next.id) + '</b></a>'
        : '<span class="pager-empty"></span>') +
      '</nav>';

    return topbar(k) +
      '<main class="wrap detail">' +
      '<div class="dnav"><a class="dback" href="#works">← 返回 ' + esc(m.short) + '</a><span class="dcount">' + esc(w.no) + ' / ' + pad(m.works.length, 3) + '</span></div>' +
      workBlock(k, w, idx) +
      pager +
      '<div class="dback-row"><a class="dback" href="#works">← 返回全部 ' + esc(m.short) + '作品</a></div>' +
      '</main>' + foot();
  }

  /* ---------------- ROUTER ---------------- */
  function workIdFromHash(h) {
    var mm = String(h || '').match(/^#work\/(.+)$/);
    if (!mm) return '';
    try { return decodeURIComponent(mm[1]); } catch (e) { return mm[1]; }
  }
  function currentWork() {
    if (page === 'hub') return null;
    var id = workIdFromHash(location.hash);
    if (!id) return null;
    var m = W.modes[page];
    for (var i = 0; i < m.works.length; i++) {
      if (m.works[i].id === id) return { w: m.works[i], idx: i };
    }
    return null;
  }

  var savedScroll = 0;
  var lastWorkId = '';
  function bindReveal() {
    var rvs = document.querySelectorAll('.rv');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      rvs.forEach(function (el) { io.observe(el); });
    } else {
      rvs.forEach(function (el) { el.classList.add('in'); });
    }
  }

  function render() {
    if (page === 'hub') {
      app.innerHTML = hub();
    } else {
      var hit = currentWork();
      if (hit) app.innerHTML = detail(page, hit.w, hit.idx);
      else app.innerHTML = direction(page);
    }
    bindReveal();
  }

  render();
  lastWorkId = currentWork() ? currentWork().w.id : '';

  window.addEventListener('hashchange', function () {
    var hit = currentWork();
    var newId = hit ? hit.w.id : '';
    var opening = !!newId && newId !== lastWorkId;
    var leaving = !newId && !!lastWorkId;
    if (opening && !lastWorkId) savedScroll = window.scrollY;
    render();
    if (opening) {
      window.scrollTo(0, 0);
    } else if (leaving) {
      window.scrollTo(0, savedScroll || 0);
    } else if (newId && newId !== lastWorkId) {
      window.scrollTo(0, 0);
    }
    lastWorkId = newId;
  });
})();
