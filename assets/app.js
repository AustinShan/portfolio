/* =========================================================================
   单广龄 · 作品集 2026 — 三个方向子站共享交互
   ========================================================================= */
(function () {
  'use strict';

  const PF = window.PF;
  if (!PF || !PF.modes) return;
  const html = document.documentElement;
  const root = html.getAttribute('data-root') || '';
  const modeKey = html.getAttribute('data-mode');
  const M = PF.modes[modeKey];
  if (!M) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MEDIA_BASE = 'https://portfolio-1461958818.cos.ap-beijing.myqcloud.com';
  const mediaUrl = f => {
    if (/^https?:\/\//.test(f)) return f;
    const rel = f.split('/').map(encodeURIComponent).join('/');
    return MEDIA_BASE + '/' + rel;
  };
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const fmtDur = sec => { const s = Math.max(0, Math.round(sec)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
  const aspectWord = (w, h) => { const r = w / h; return r > 2.05 ? '超宽画幅' : r > 1.2 ? '横屏' : r < 0.8 ? '竖屏' : '方屏'; };

  const CAT = {
    'ai-video': { commercial: '商业项目', motion: '动态设计', film: '短片实验' },
    'ip-brand': { ip: 'IP 形象', brand: '品牌视觉', pack: '包装设计' },
    'motion-3d': { ip: '角色 · IP', product: '产品 · 包装', space: '空间 · 影像' }
  }[modeKey] || {};

  /* ---------------------------------------------------------------------
     顶栏 · 滚动进度 · 移动菜单
     --------------------------------------------------------------------- */
  const topbar = $('#topbar');
  const progress = $('#scrollProgress');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || 0;
      if (topbar) topbar.classList.toggle('scrolled', y > 24);
      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      }
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  if (menuBtn && mobileMenu) {
    const setMenu = open => {
      document.body.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      mobileMenu.setAttribute('aria-hidden', String(!open));
    };
    menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    $$('a', mobileMenu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------------------------------------------------------------------
     跑马灯：保证两组无缝
     --------------------------------------------------------------------- */
  $$('.ticker-track').forEach(track => {
    const groups = $$('.ticker-group', track);
    if (!groups.length) return;
    while (groups.length < 2) {
      const clone = groups[0].cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
      groups.push(clone);
    }
  });

  /* ---------------------------------------------------------------------
     揭示动画
     --------------------------------------------------------------------- */
  const revealEls = new WeakSet();
  const reveal = el => {
    if (revealEls.has(el)) return;
    revealEls.add(el);
    el.classList.add('in');
  };
  const io = ('IntersectionObserver' in window && !reduceMotion)
    ? new IntersectionObserver(entries => {
        entries.forEach(en => {
          if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 })
    : null;
  const watchReveal = el => { if (el.classList.contains('in')) return; if (io) io.observe(el); else reveal(el); };

  /* ---------------------------------------------------------------------
     数字滚动
     --------------------------------------------------------------------- */
  const countEls = $$('[data-count]');
  const runCount = el => {
    const target = parseFloat(el.getAttribute('data-count'));
    const suffix = el.getAttribute('data-suffix') || '';
    const dur = 1100;
    const start = performance.now();
    const step = now => {
      const t = Math.min(1, (now - start) / dur);
      const v = Math.round(target * (1 - Math.pow(1 - t, 3)));
      el.innerHTML = `${v}${suffix ? `<sup>${suffix}</sup>` : ''}`;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (countEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      // 保持静态最终值
    } else {
      countEls.forEach(el => {
        el.innerHTML = `0${el.getAttribute('data-suffix') ? `<sup>${el.getAttribute('data-suffix')}</sup>` : ''}`;
        const ob = new IntersectionObserver(entries => {
          entries.forEach(en => { if (en.isIntersecting) { runCount(el); ob.unobserve(el); } });
        }, { threshold: 0.5 });
        ob.observe(el);
      });
    }
  }

  /* ---------------------------------------------------------------------
     Hero 视频（AI 竖屏墙） & 视差（IP 拼贴 / 3D 视口）
     --------------------------------------------------------------------- */
  const heroVideos = $$('.reel video[data-src]');
  if (heroVideos.length && !reduceMotion && window.innerWidth > 760) {
    heroVideos.forEach(v => {
      const card = v.closest('.reel');
      const show = () => card && card.classList.add('is-playing');
      v.addEventListener('playing', show);
      v.addEventListener('error', () => card && card.classList.remove('is-playing'));
      if (!v.getAttribute('src')) {
        v.src = mediaUrl(v.getAttribute('data-src'));
        const p = v.play();
        if (p && p.then) p.then(show).catch(() => {});
      }
    });
  }

  const bindParallax = (el, host) => {
    if (!el || reduceMotion || !finePointer) return;
    let raf = 0, tx = 0, ty = 0;
    const apply = () => { raf = 0; el.style.setProperty('--mx', tx.toFixed(3)); el.style.setProperty('--my', ty.toFixed(3)); };
    host.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      if (!raf) raf = requestAnimationFrame(apply);
    });
    host.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(apply); });
  };
  $$('.collage').forEach(el => bindParallax(el, el));
  $$('.stage3d').forEach(el => bindParallax(el, el));

  /* ---------------------------------------------------------------------
     跟随光标
     --------------------------------------------------------------------- */
  const cursor = $('#cursor');
  if (cursor && finePointer && !reduceMotion) {
    const label = $('span', cursor);
    let x = window.innerWidth / 2, y = window.innerHeight / 2, cx = x, cy = y, active = false;
    window.addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      if (!active) { active = true; cursor.classList.add('visible'); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { active = false; cursor.classList.remove('visible'); });
    const loop = () => {
      cx += (x - cx) * 0.22; cy += (y - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    document.addEventListener('pointerover', e => {
      const labelled = e.target.closest('[data-cursor]');
      const plain = e.target.closest('a, button, .c-card, .s-card, .reel, .tool, .cap, .cross-card');
      if (labelled) {
        cursor.classList.add('big'); cursor.classList.remove('hover');
        label.textContent = labelled.getAttribute('data-cursor') || '查看';
      } else if (plain) {
        cursor.classList.remove('big'); cursor.classList.add('hover');
      } else {
        cursor.classList.remove('big', 'hover'); label.textContent = '';
      }
    });
  }

  /* ---------------------------------------------------------------------
     作品网格
     --------------------------------------------------------------------- */
  const grid = $('#worksGrid');
  const filterBox = $('#filters');
  const totalEl = $('#worksTotal');
  if (!grid) return;

  const visibleWorks = M.works.filter(w => !w.wip);
  const total = visibleWorks.length;
  const totalAll = M.works.length;

  const cardHTML = (w, i) => {
    const p = PF.projects[w.id];
    if (!p) return '';
    const no = pad(i + 1);
    const dur = p.videos.reduce((a, v) => a + ((PF.VIDEO_META[v] && PF.VIDEO_META[v].d) || 0), 0);
    const badge = p.videos.length ? `<span class="card-badge"><i></i>${p.videos.length} 段影像${dur ? ` · ${fmtDur(dur)}` : ''}</span>` : '';
    const preview = p.preview || (p.videos.length ? p.videos[0] : null);
    const showPreview = (modeKey === 'ai-video') && preview;
    const cls = ['pcard'];
    if (w.feature) cls.push('is-feature');
    if (modeKey === 'ip-brand' && w.span === 6) cls.push('is-wide');
    const style = [ `--d:${Math.min(i, 8) * 55}ms` ];
    if (modeKey === 'ip-brand') style.push(`--span:${w.span || 2}`, `--ratio:${w.ratio || '3 / 4'}`);
    const pos = w.pos || p.coverPos || 'center';
    return `
      <article class="${cls.join(' ')}" data-id="${p.id}" data-tag="${w.tag}" ${w.wide ? 'data-wide="1"' : ''} data-reveal style="${style.join(';')}">
        <button class="pcard-btn" type="button" data-open="${p.id}" data-cursor="查看" aria-label="查看项目：${esc(p.title)}">
          <div class="card-media">
            <img class="card-img" src="${mediaUrl(p.cover)}" alt="${esc(p.title)} 封面" loading="lazy" decoding="async" style="object-position:${esc(pos)}">
            ${showPreview ? `<video class="card-video" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" data-preview-src="${mediaUrl(preview)}"></video>` : ''}
            <span class="card-idx">${no}</span>
            ${badge}
            <span class="card-view">查看项目 <span>→</span></span>
          </div>
          <div class="card-meta">
            <div class="card-top"><span class="card-cat">${esc(CAT[w.tag] || '')}</span><span class="card-no">${no} / ${pad(total)}</span></div>
            <div class="card-title-row"><h3 class="card-title">${esc(p.title)}</h3><span class="card-arrow">↗</span></div>
            <p class="card-summary">${esc(p.summary)}</p>
            ${modeKey === 'ip-brand' ? `<p class="card-en">${esc(p.en)}</p>` : ''}
          </div>
        </button>
      </article>`;
  };

  const wipHTML = () => {
    const bars = Array.from({ length: 26 }, (_, i) => {
      const h = 22 + Math.round(Math.abs(Math.sin(i * 0.9 + 0.6)) * 66);
      return `<i style="--h:${h}%;animation-delay:${(-(i % 7) * 0.19).toFixed(2)}s"></i>`;
    }).join('');
    return `
      <article class="wip-card" data-tag="commercial" data-reveal>
        <div class="wip-inner">
          <span class="wip-top"><i></i>NOW · 2026.08 — 至今 · 杭州无堂网络</span>
          <h3>商业 AI 短视频 <em>/ 图书口播成片</em></h3>
          <p>公司自营图书短视频项目：前半段以 AI 生成画面建立情境，后半段用图书素材混剪承接信息，口播形式贯穿全片。负责 AI 素材制作、口播配音、字幕包装、图书混剪与批量出片。</p>
          <div class="wip-tags"><span>AI 生成画面</span><span>口播 · 配音 · 字幕</span><span>图书混剪</span><span>批量出片</span></div>
          <p class="wip-note">↳ 项目成片整理中 · 近期商业作品将在下一版更新，可面试现场演示</p>
        </div>
        <div class="wip-visual" aria-hidden="true">${bars}</div>
      </article>`;
  };

  let order = 0;
  grid.innerHTML = M.works.map(w => {
    if (w.wip) return wipHTML();
    return cardHTML(w, order++);
  }).join('');

  $$('[data-reveal]', grid).forEach(watchReveal);
  if (totalEl) totalEl.innerHTML = `共 <b>${pad(totalAll)}</b> 件作品 · 持续更新`;

  // 筛选
  if (filterBox) {
    const countOf = id => id === 'all' ? M.works.length : M.works.filter(w => w.tag === id).length;
    filterBox.innerHTML = M.filters.map(f => {
      const n = f.id === 'all' ? M.works.length : M.works.filter(w => w.tag === f.id).length;
      return `<button class="filter${f.id === 'all' ? ' active' : ''}" type="button" data-filter="${f.id}" aria-pressed="${f.id === 'all'}">${esc(f.label)}<small>${pad(n)}</small></button>`;
    }).join('');
    filterBox.addEventListener('click', e => {
      const btn = e.target.closest('.filter');
      if (!btn) return;
      const id = btn.dataset.filter;
      $$('.filter', filterBox).forEach(b => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      grid.classList.toggle('is-filtered', id !== 'all');
      $$('.pcard, .wip-card', grid).forEach(card => {
        const show = id === 'all' || card.dataset.tag === id;
        card.hidden = !show;
        if (show) reveal(card);
      });
    });
  }

  // 悬停静音预览
  if (modeKey === 'ai-video' && finePointer) {
    $$('.pcard-btn', grid).forEach(btn => {
      const video = $('.card-video', btn);
      const media = $('.card-media', btn);
      if (!video || !media) return;
      const play = () => {
        if (!video.getAttribute('src')) video.src = video.dataset.previewSrc;
        media.classList.add('is-playing');
        const p = video.play();
        if (p && p.catch) p.catch(() => {});
      };
      const stop = () => {
        media.classList.remove('is-playing');
        video.pause();
        try { video.currentTime = 0; } catch (e) {}
      };
      btn.addEventListener('pointerenter', play);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('focus', play);
      btn.addEventListener('blur', stop);
    });
  }

  /* ---------------------------------------------------------------------
     项目详情 Dialog
     --------------------------------------------------------------------- */
  const dialog = $('#projectDialog');
  if (!dialog) return;
  const dLabel = $('.dialog-bar-label', dialog);
  const dCount = $('.dialog-count', dialog);
  const dScroll = $('.dialog-scroll', dialog);
  const dContent = $('.dialog-content', dialog);
  let list = M.works.filter(w => !w.wip);
  let cur = -1;

  const cleanName = (file, i, kind) => {
    let base = file.split('/').pop().replace(/\.[^.]+$/, '');
    base = base
      .replace(/_?\d*_?画板\s*\d+/g, '')
      .replace(/[_\- ]*副本\s*\d*/g, '')
      .replace(/《|》/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const generic = !base ||
      /^[\d\s._-]+$/.test(base) ||
      /^(视频|片段|未命名|output|render|final|video|clip|export)/i.test(base) ||
      base.length < 2 || base.length > 14 || /[0-9_\\/]/.test(base) ||
      (/^[a-z0-9\s.-]+$/i.test(base) && base.length <= 3);
    if (generic) return kind === 'video' ? `片段 ${pad(i + 1)}` : `作品图 ${pad(i + 1)}`;
    return base;
  };

  const videoHTML = (file, i) => {
    const meta = PF.VIDEO_META[file];
    const name = cleanName(file, i, 'video');
    const info = meta ? `${fmtDur(meta.d)} · ${aspectWord(meta.w, meta.h)}` : '';
    return `
      <figure class="d-video">
        <div class="d-video-frame">
          <video src="${mediaUrl(file)}" controls playsinline preload="metadata"></video>
        </div>
        <figcaption><span>${esc(name)}</span><span>${esc(info)}</span></figcaption>
      </figure>`;
  };

  const renderDialog = () => {
    const w = list[cur];
    const p = PF.projects[w.id];
    const next = list[(cur + 1) % list.length];
    const np = PF.projects[next.id];
    const cat = CAT[w.tag] || '';
    if (dLabel) dLabel.innerHTML = `CASE <b>${pad(cur + 1)}</b> / ${pad(list.length)} · ${esc(modeKey === 'ip-brand' ? 'IP · BRAND · PACKAGING' : M.en)}`;
    if (dCount) dCount.textContent = `${pad(cur + 1)} / ${pad(list.length)}`;
    const cover = mediaUrl(p.cover);
    dContent.innerHTML = `
      <header class="d-head">
        <span class="d-kicker">${esc(cat)} — ${esc(M.short)}</span>
        <h2 class="d-title">${esc(p.title)}<em>${esc(p.en)}</em></h2>
        <p class="d-summary">${esc(p.summary)}</p>
        <p class="d-intro">${esc(p.intro)}</p>
        <dl class="d-meta">
          <div><dt>我的分工 / SCOPE</dt><dd>${esc(p.scope)}</dd></div>
          <div><dt>关键词 / KEYWORDS</dt><dd class="d-kw">${p.keywords.map(k => `<span>${esc(k)}</span>`).join('')}</dd></div>
        </dl>
      </header>
      ${p.videos.length ? `
        <section class="d-section">
          <div class="d-sec-title"><strong>动态影像</strong><small>MOTION · ${pad(p.videos.length)} PIECES</small></div>
          <div class="d-videos${p.videos.length === 1 ? ' is-single' : ''}">${p.videos.map(videoHTML).join('')}</div>
        </section>` : ''}
      ${p.images.length ? `
        <section class="d-section">
          <div class="d-sec-title"><strong>作品图集</strong><small>STILLS · ${pad(p.images.length)} PIECES</small></div>
          <div class="d-images">
            ${p.images.map((f, i) => `<figure><img src="${mediaUrl(f)}" alt="${esc(p.title)} 作品图 ${i + 1}" loading="lazy" decoding="async"></figure>`).join('')}
          </div>
        </section>` : ''}
      <div class="d-end">
        ${list.length > 1 ? `
          <button class="d-next" type="button" data-step="1">
            <small>下一个项目 / NEXT</small>
            <strong>${esc(np.title)} ↗</strong>
            <span>${esc(CAT[next.tag] || '')}</span>
          </button>` : '<span></span>'}
        <span class="d-close-text">← → 切换项目<br>ESC 关闭</span>
      </div>`;

    // 记录当前封面供分享 / 调试
    dialog.dataset.project = p.id;
    dialog.setAttribute('aria-label', `${p.title} 项目详情`);
    dScroll.scrollTop = 0;
  };

  const openDialog = (id, push = true) => {
    const idx = list.findIndex(w => w.id === id);
    if (idx < 0) return;
    cur = idx;
    // 暂停网格预览
    $$('.card-video', grid).forEach(v => { try { v.pause(); } catch (e) {} });
    renderDialog();
    document.body.classList.add('modal-open');
    if (!dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => requestAnimationFrame(() => dialog.classList.add('is-open')));
    }
    if (push) {
      try { history.replaceState(null, '', `#work/${id}`); } catch (e) { location.hash = `work/${id}`; }
    }
  };

  const closeDialog = () => {
    if (!dialog.open) return;
    dialog.classList.remove('is-open');
    $$('video', dContent).forEach(v => v.pause());
    const finish = () => {
      if (dialog.open) dialog.close();
    };
    if (reduceMotion) finish(); else setTimeout(finish, 260);
    document.body.classList.remove('modal-open');
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  };

  const stepDialog = delta => {
    if (!dialog.open) return;
    cur = (cur + delta + list.length) % list.length;
    renderDialog();
    const id = list[cur].id;
    try { history.replaceState(null, '', `#work/${id}`); } catch (e) {}
  };

  grid.addEventListener('click', e => {
    const btn = e.target.closest('[data-open]');
    if (!btn) return;
    // 若筛选生效，切换时按当前可见作品轮播更符合直觉
    const visible = $$('.pcard', grid).filter(c => !c.hidden).map(c => ({ id: c.dataset.id, tag: c.dataset.tag }));
    list = visible.length ? visible : M.works.filter(w => !w.wip);
    openDialog(btn.dataset.open);
  });

  dContent.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (step) stepDialog(parseInt(step.dataset.step, 10));
  });
  $('[data-dialog-prev]', dialog).addEventListener('click', () => stepDialog(-1));
  $('[data-dialog-next]', dialog).addEventListener('click', () => stepDialog(1));
  $('[data-dialog-close]', dialog).addEventListener('click', closeDialog);
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeDialog(); });
  dialog.addEventListener('click', e => { if (e.target === dialog) closeDialog(); });
  document.addEventListener('keydown', e => {
    if (!dialog.open) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepDialog(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepDialog(1); }
  });

  // 关闭后清空视频，释放内存
  dialog.addEventListener('close', () => {
    dContent.innerHTML = '';
    document.body.classList.remove('modal-open');
    cur = -1;
  });

  // 深链 #work/<id>
  const openFromHash = () => {
    const m = location.hash.match(/^#work\/([a-z0-9-]+)$/i);
    if (!m) return;
    if (!PF.projects[m[1]]) return;
    if (M.works.some(w => w.id === m[1] && !w.wip)) {
      list = M.works.filter(w => !w.wip);
      openDialog(m[1], false);
    }
  };
  openFromHash();
  window.addEventListener('hashchange', () => {
    if (!dialog.open) openFromHash();
  });

  /* ---------------------------------------------------------------------
     微信复制
     --------------------------------------------------------------------- */
  $$('[data-copy-wechat]').forEach(btn => {
    const original = $('strong', btn);
    const text = original ? original.textContent : PF.profile.wechat;
    let timer = 0;
    const done = () => {
      btn.classList.add('copied');
      if (original) original.textContent = '已复制：' + text;
      clearTimeout(timer);
      timer = setTimeout(() => { btn.classList.remove('copied'); if (original) original.textContent = text; }, 1800);
    };
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
      done();
    };
    btn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallback);
      } else fallback();
    });
  });

  /* ---------------------------------------------------------------------
     其余静态 reveal 元素
     --------------------------------------------------------------------- */
  $$('[data-reveal]').forEach(el => { if (!el.closest('#worksGrid')) watchReveal(el); });
  onScroll();
})();