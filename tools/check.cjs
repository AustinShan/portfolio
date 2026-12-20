#!/usr/bin/env node
/* 作品集自检：node tools/check.cjs
   检查数据完整性 + 每个媒体文件在磁盘上是否存在（并校验大小写，GitHub Pages 区分大小写）。 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets', 'data.js'), 'utf8'), sandbox, { filename: 'assets/data.js' });
const PF = sandbox.window.PF;
if (!PF) { console.error('✗ data.js 没有导出 window.PF'); process.exit(1); }

const errors = [];
const warns = [];
const dirCache = new Map();
function listDir(dir) {
  if (!dirCache.has(dir)) {
    try { dirCache.set(dir, new Set(fs.readdirSync(dir))); }
    catch { dirCache.set(dir, null); }
  }
  return dirCache.get(dir);
}
/* 逐段检查路径大小写是否与磁盘完全一致 */
function checkFile(rel) {
  const parts = rel.split('/');
  let cur = ROOT;
  for (let i = 0; i < parts.length; i++) {
    const names = listDir(cur);
    if (!names || !names.has(parts[i])) {
      // Windows 大小写不敏感：如果忽略大小写能找到，说明大小写写错了
      const loose = names && [...names].find(n => n.toLowerCase() === parts[i].toLowerCase());
      if (loose) return { ok: false, reason: `大小写不一致：应为 "${loose}"` };
      return { ok: false, reason: '文件不存在' };
    }
    cur = path.join(cur, parts[i]);
  }
  return { ok: true };
}

const projectIds = Object.keys(PF.projects || {});
const allFiles = new Set();
let mediaCount = 0;

for (const id of projectIds) {
  const p = PF.projects[id];
  if (!p.title) errors.push(`[${id}] 缺少 title`);
  if (!p.cover) errors.push(`[${id}] 缺少 cover`);
  else {
    const r = checkFile(p.cover);
    if (!r.ok) errors.push(`[${id}] 封面 ${p.cover} → ${r.reason}`);
    allFiles.add(p.cover);
  }
  for (const f of [...(p.videos || []), ...(p.images || [])]) {
    mediaCount++;
    allFiles.add(f);
    const r = checkFile(f);
    if (!r.ok) errors.push(`[${id}] ${f} → ${r.reason}`);
  }
  for (const v of p.videos || []) {
    if (!PF.VIDEO_META || !PF.VIDEO_META[v]) {
      const base = v.replace(/\.(mp4|mov|webm)$/i, '');
      const hit = PF.VIDEO_META && Object.keys(PF.VIDEO_META).find(k => k.replace(/\.(mp4|mov|webm)$/i, '') === base || k.toLowerCase() === v.toLowerCase());
      warns.push(`[${id}] VIDEO_META 缺少 ${v}${hit ? `（但有近似条目 ${hit}）` : ''} → 卡片角标与详情信息不完整`);
    }
  }
}

/* 三个方向 */
const modes = PF.modes || {};
const dirs = ['ai-video', 'ip-brand', 'motion-3d'];
for (const d of dirs) {
  if (!modes[d]) errors.push(`modes 缺少方向 ${d}`);
  if (!fs.existsSync(path.join(ROOT, d, 'index.html'))) errors.push(`缺少页面 ${d}/index.html`);
}
for (const [mk, m] of Object.entries(modes)) {
  if (!Array.isArray(m.works) || !m.works.length) { errors.push(`modes.${mk} 没有 works`); continue; }
  const seen = new Set();
  for (const w of m.works) {
    if (w.wip) continue;
    if (!PF.projects[w.id]) errors.push(`modes.${mk} 引用了不存在的作品 ${w.id}`);
    if (seen.has(w.id)) errors.push(`modes.${mk} 重复登记作品 ${w.id}`);
    seen.add(w.id);
    const tags = new Set((m.filters || []).map(f => f.id));
    if (!tags.has(w.tag)) errors.push(`modes.${mk} 作品 ${w.id} 的 tag "${w.tag}" 不在 filters 中`);
  }
  const counted = {};
  for (const f of m.filters || []) counted[f.id] = f.id === 'all' ? m.works.length : m.works.filter(w => w.tag === f.id).length;
  console.log(`· ${mk.padEnd(10)} ${m.works.length} 件  ${Object.entries(counted).map(([k, v]) => `${k}:${v}`).join('  ')}`);
}

/* 根页面与核心资源 */
for (const rel of ['index.html', 'assets/hub.css', 'assets/site.css', 'assets/app.js', 'assets/data.js']) {
  const r = checkFile(rel);
  if (!r.ok) errors.push(`${rel} → ${r.reason}`);
}

/* 页面里硬编码的相对资源（如 hero 视频/海报） */
const pages = [['', 'index.html'], ['ai-video/', 'ai-video/index.html'], ['ip-brand/', 'ip-brand/index.html'], ['motion-3d/', 'motion-3d/index.html']];
let inlineCount = 0;
for (const [base, rel] of pages) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const re = /(?:src|href|data-src|poster)="(\.\.?\/[^"#?]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    const ref = decodeURIComponent(m[1]);
    const target = path.posix.normalize(path.posix.join(base || '.', ref));
    inlineCount++;
    if (ref.endsWith('/')) { // 目录链接 → 检查该目录下的 index.html
      if (fs.existsSync(path.join(ROOT, target, 'index.html'))) continue;
      errors.push(`${rel} 目录链接 ${m[1]} → 缺少 index.html`);
      continue;
    }
    const r = checkFile(target);
    if (!r.ok) errors.push(`${rel} 引用 ${m[1]} → ${r.reason}`);
  }
}

console.log(`\n作品 ${projectIds.length} 个 · 媒体引用 ${mediaCount} 次（去重 ${allFiles.size} 个文件）`);
if (warns.length) { console.log(`\n提醒（${warns.length}）：`); warns.forEach(w => console.log('  ! ' + w)); }
if (errors.length) {
  console.log(`\n✗ 发现 ${errors.length} 个问题：`);
  errors.forEach(e => console.log('  - ' + e));
  process.exit(1);
}
console.log('\n✓ 自检通过：数据引用、媒体文件与页面均完整。');