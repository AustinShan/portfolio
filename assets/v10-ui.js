/* v10 · 线上增量增强（不依赖修改 pf.js 本体，幂等）
   - Hub：混剪改走 REEL_MAP 腾讯云直链；加入旗舰案例入口与导航
   - AI 分类页：加入旗舰案例入口；混剪先显示楼兰封面，点击播放，避免 GIGGLE 首帧抢排序 */
(function () {
  var W = window.WORKS, PF = window.PF;
  if (!W || !PF) return;
  var page = document.body.getAttribute('data-page');
  if (page !== 'hub' && page !== 'ai-video') return;
  var COS_HUB = 'https://portfolio-1461958818.cos.ap-beijing.myqcloud.com/assets/reels/reel-hub.mp4';

  function strip(href) {
    return '<a class="flagship-strip" href="' + href + '">' +
      '<span class="fs-k">FLAGSHIP CASE / 2026</span>' +
      '<span class="fs-t">49 条 AI 图书短视频，如何做成一条可复用的流水线<small>无堂 · 自营图书短视频 ｜ 选题拆解 / 首尾帧 / AI 生成 / 混剪 / 批量交付</small></span>' +
      '<span class="fs-go"><span>看案例</span><i></i></span></a>';
  }

  function enhanceHub() {
    var nav = document.querySelector('.top .nav');
    if (nav && !nav.querySelector('a[href="flagship/"]')) {
      var a = document.createElement('a');
      a.href = 'flagship/';
      a.textContent = '旗舰案例';
      nav.insertBefore(a, nav.firstChild);
    }
    var rw = document.querySelector('.reel-wrap');
    if (rw && !document.querySelector('.flagship-strip')) {
      rw.insertAdjacentHTML('beforebegin', strip('flagship/'));
    }
    var v = document.querySelector('.reel video');
    if (v) {
      var src = v.getAttribute('src') || '';
      if (src.indexOf('reels/reel-hub') >= 0) {
        var url = (W.REEL_MAP && W.REEL_MAP['reel-hub.mp4']) || COS_HUB;
        v.setAttribute('src', url + (url.indexOf('?') >= 0 ? '' : '?v=10'));
        v.load();
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }
    }
  }

  function enhanceAI() {
    if (document.querySelector('.detail')) return; // 详情页不处理
    var rw = document.querySelector('.reel-wrap');
    if (rw && !document.querySelector('.flagship-strip')) {
      rw.insertAdjacentHTML('beforebegin', strip('../flagship/'));
    }
    var reel = document.querySelector('.reel');
    if (!reel || reel.classList.contains('reel-poster')) return;
    var vid = reel.querySelector('video');
    if (!vid) return;
    var poster = vid.getAttribute('poster') || '';
    var src = vid.getAttribute('src') || '';
    reel.classList.add('reel-poster');
    vid.removeAttribute('autoplay');
    vid.autoplay = false;
    try { vid.pause(); } catch (e) {}
    vid.preload = 'none';
    vid.setAttribute('poster', poster);
    if (src) vid.setAttribute('src', src);
    try { vid.load(); } catch (e) {}
    vid.onclick = function () { if (this.paused) this.play(); else this.pause(); };
    vid.onplay = function () { this.parentNode.classList.add('playing'); };
    vid.onpause = function () { this.parentNode.classList.remove('playing'); };

    var tag = document.createElement('span');
    tag.className = 'reel-tag';
    tag.textContent = 'AI 作品混剪 · 点击播放';
    reel.appendChild(tag);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'reel-play';
    btn.innerHTML = '<i></i><span>播放混剪</span>';
    btn.onclick = function () {
      var p = vid.play();
      if (p && p.catch) p.catch(function () {});
    };
    reel.appendChild(btn);
  }

  function enhance() {
    if (page === 'hub') enhanceHub();
    else enhanceAI();
  }

  enhance();
  window.addEventListener('hashchange', function () { setTimeout(enhance, 0); });
})();