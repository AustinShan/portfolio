#!/usr/bin/env node
/* 腾讯云 COS 部署脚本：node tools/deploy-cos.cjs
 *
 * 需要环境变量（不要把密钥写进仓库）：
 *   COS_SECRET_ID / COS_SECRET_KEY
 * 可选：
 *   COS_BUCKET（默认 portfolio-1461958818）
 *   COS_REGION（默认 ap-beijing）
 *
 * 行为：
 *   - 上传 4 个页面 + 404.html + assets/*，并配置静态网站（index.html / 404.html）；
 *   - 扫描 3 个媒体目录，远端 MD5 一致的媒体自动跳过；
 *   - 核心页面/JS/CSS 每次都覆盖，Cache-Control: no-cache；
 *   - 媒体 Cache-Control: public, max-age=2592000。
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const COS = require('cos-nodejs-sdk-v5');

const ROOT = path.resolve(__dirname, '..');
const SecretId = process.env.COS_SECRET_ID;
const SecretKey = process.env.COS_SECRET_KEY;
const Bucket = process.env.COS_BUCKET || 'portfolio-1461958818';
const Region = process.env.COS_REGION || 'ap-beijing';
if (!SecretId || !SecretKey) {
  console.error('缺少环境变量: COS_SECRET_ID / COS_SECRET_KEY（腾讯云控制台 > 访问管理 > API 密钥管理，用完请删除临时密钥）');
  process.exit(1);
}
const cos = new COS({ SecretId, SecretKey, Timeout: 300000 });

const pages = ['index.html', '404.html', 'ai-video/index.html', 'ip-brand/index.html', 'motion-3d/index.html'].filter(f => fs.existsSync(path.join(ROOT, f)));
const assets = fs.readdirSync(path.join(ROOT, 'assets')).filter(f => fs.statSync(path.join(ROOT, 'assets', f)).isFile()).map(f => 'assets/' + f);
const mediaDirs = ['IP、品牌设计', '产品、包装设计', '媒体设计'];
function walk(rel) {
  let out = [];
  for (const ent of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    if (ent.name === '.DS_Store' || ent.name === 'Thumbs.db' || ent.name.startsWith('._')) continue;
    const r = rel + '/' + ent.name;
    if (ent.isDirectory()) out = out.concat(walk(r)); else out.push(r);
  }
  return out;
}
let media = [];
for (const d of mediaDirs) if (fs.existsSync(path.join(ROOT, d))) media = media.concat(walk(d));
const core = new Set([...pages, ...assets]);
const files = [...new Set([...pages, ...assets, ...media])];

function mimeOf(f) {
  const e = path.extname(f).toLowerCase();
  return ({
    '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
    '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
    '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.m4v': 'video/mp4',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
    '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
    '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8'
  })[e] || 'application/octet-stream';
}
function md5File(f) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('md5');
    const s = fs.createReadStream(path.join(ROOT, f));
    s.on('data', d => h.update(d));
    s.on('end', () => resolve(h.digest('hex')));
    s.on('error', reject);
  });
}
function listAll() {
  return new Promise((resolve, reject) => {
    let all = [], marker = '';
    const next = () => cos.getBucket({ Bucket, Region, Marker: marker, MaxKeys: 1000 }, (err, data) => {
      if (err) return reject(err);
      all = all.concat(data.Contents || []);
      if (String(data.IsTruncated) === 'true' && data.NextMarker) { marker = data.NextMarker; next(); }
      else resolve(all);
    });
    next();
  });
}
function putObject(f) {
  const abs = path.join(ROOT, f);
  const st = fs.statSync(abs);
  const cache = pages.includes(f) || f.startsWith('assets/') ? 'no-cache' : 'public, max-age=2592000';
  return new Promise((resolve, reject) => {
    cos.putObject({
      Bucket, Region, Key: f, Body: fs.createReadStream(abs), ContentLength: st.size,
      ContentType: mimeOf(f), CacheControl: cache, ACL: 'public-read'
    }, (err, data) => err ? reject(err) : resolve(data));
  });
}
function putWebsite() {
  if (!pages.includes('index.html')) return Promise.resolve();
  const WebsiteConfiguration = { IndexDocument: { Suffix: 'index.html' } };
  if (pages.includes('404.html')) WebsiteConfiguration.ErrorDocument = { Key: '404.html' };
  return new Promise((resolve) => {
    cos.putBucketWebsite({ Bucket, Region, WebsiteConfiguration }, (err, data) => {
      if (err) console.log('静态网站配置失败:', err.statusCode, err.code, err.message);
      else console.log('静态网站配置已更新');
      resolve(data);
    });
  });
}

(async () => {
  console.log(`目标：${Bucket} / ${Region} · 待处理 ${files.length} 个文件`);
  let remote = new Map();
  try {
    const list = await listAll();
    remote = new Map(list.map(o => [o.Key, { etag: String(o.ETag || '').replace(/"/g, ''), size: Number(o.Size) }]));
    console.log('远端现有对象:', list.length);
  } catch (e) { console.log('列取远端失败，将全量上传:', e.statusCode, e.code, e.message); }

  const todo = [];
  let skipped = 0;
  for (const f of files) {
    const st = fs.statSync(path.join(ROOT, f));
    if (!core.has(f)) {
      const r = remote.get(f);
      if (r && r.size === st.size) {
        const h = await md5File(f);
        if (r.etag === h) { skipped++; continue; }
      }
    }
    todo.push(f);
  }
  console.log('远端一致跳过:', skipped, ' 需要上传:', todo.length);

  let ok = 0, bytes = 0, idx = 0, failed = [];
  async function worker() {
    while (idx < todo.length) {
      const f = todo[idx++];
      const size = fs.statSync(path.join(ROOT, f)).size;
      let lastErr;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try { await putObject(f); lastErr = null; break; }
        catch (e) { lastErr = e; await new Promise(r => setTimeout(r, 1500 * attempt)); }
      }
      if (lastErr) { failed.push(f + ' → ' + (lastErr.code || '') + ' ' + (lastErr.message || '')); console.error('失败:', f, lastErr.statusCode, lastErr.code, lastErr.message); }
      else { ok++; bytes += size; if (ok % 25 === 0 || ok === todo.length) console.log(`进度 ${ok}/${todo.length}  ${(bytes / 1048576).toFixed(1)} MB`); }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  await putWebsite();
  console.log(`完成: 上传 ${ok}/${todo.length}, 跳过 ${skipped}, 失败 ${failed.length}, 上传体积 ${(bytes / 1048576).toFixed(1)} MB`);
  if (failed.length) { failed.forEach(x => console.error('  ' + x)); process.exit(1); }
})();