// K6 上的代理面板宿主：用 Cloudflare 官方本地运行时 Miniflare（内含 workerd）跑 dist/ 里打包好的 Worker，
// 只监听 127.0.0.1，经 cloudflared 隧道对外提供 s.elfradio.net。
// 另外每 5 分钟从 Cloudflare KV 单向拉取口令资料与用量快照（只读令牌），保证在 v.elfradio.net 改的密码这边也生效。
//
// 目录（以本文件所在目录为根）：
//   dist/            build.mjs 生成的产物（worker/、assets/、options.json）
//   data/            KV 与缓存的本地持久化（节点、订阅令牌都在这里，是代理面板数据的唯一副本）
//   logs/panel.log   运行日志，超过 1 MB 轮转，保留 3 份；不写任何令牌和口令内容
//   secrets/kv-read.json  {"account":"…","namespace":"…","token":"…"}，只读 KV 令牌，文件只有本机管理员与 SYSTEM 可读
//
// 用法：node runner.mjs            正常运行
//       node runner.mjs --import   本地缺 panel/proxy 时从 Cloudflare KV 导入一次（初次迁移用），然后照常运行
//       node runner.mjs --import-only  同上，导入后立即退出（初次部署时手动跑一次）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// K6 同时在 24 小时推流且有热降频：在启动 workerd 之前先把自己降到「低于正常」，子进程 workerd 继承这个优先级。
try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
const { Miniflare, Log, LogLevel } = await import('miniflare');

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const HOST = '127.0.0.1', PORT = Number(process.env.ELFPANEL_PORT || 8098);
const SYNC_MS = Number(process.env.ELFPANEL_SYNC_MS) || 5 * 60 * 1000;
const SYNC_KEYS = ['panel/auth', 'panel/cf-usage/v1'];   // 单向：Cloudflare KV → 本地
const IMPORT_KEYS = ['panel/proxy', ...SYNC_KEYS];      // --import 时本地缺才导入
const LOG_DIR = path.join(ROOT, 'logs'), LOG = path.join(LOG_DIR, 'panel.log');

fs.mkdirSync(LOG_DIR, { recursive: true });
function log(...parts) {
  const line = new Date().toLocaleString('sv-SE', { timeZone: 'Australia/Sydney' }) + ' ' + parts.join(' ') + '\n';
  try {
    if (fs.existsSync(LOG) && fs.statSync(LOG).size > 1024 * 1024) {
      for (let i = 2; i >= 1; i--) if (fs.existsSync(LOG + '.' + i)) fs.renameSync(LOG + '.' + i, LOG + '.' + (i + 1));
      fs.renameSync(LOG, LOG + '.1');
    }
    fs.appendFileSync(LOG, line);
  } catch { /* 写日志失败不能拖垮服务 */ }
  process.stdout.write(line);
}

const options = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'options.json'), 'utf8'));
const secretPath = path.join(ROOT, 'secrets', 'kv-read.json');
const remote = fs.existsSync(secretPath) ? JSON.parse(fs.readFileSync(secretPath, 'utf8')) : null;

// 用 Miniflare 4 正式版（package.json 锁定版本）；5.x 目前仍是 alpha/beta，接口在变，不用于常驻服务。
const mf = new Miniflare({
  host: HOST, port: PORT,
  modules: true,
  scriptPath: path.join(ROOT, 'dist', 'worker', options.entry),
  modulesRoot: path.join(ROOT, 'dist', 'worker'),
  compatibilityDate: options.compatibilityDate,
  compatibilityFlags: options.compatibilityFlags,
  bindings: options.bindings,
  kvNamespaces: { SUB_STORE_KV: 'SUB_STORE_KV' },
  kvPersist: path.join(ROOT, 'data', 'kv'),
  cachePersist: path.join(ROOT, 'data', 'cache'),   // 登录失败计数记在 Cache API 里，重启不清零
  assets: { ...options.assets, directory: path.join(ROOT, 'dist', 'assets') },
  cf: false,                       // 不联网下载 cf.json
  telemetry: { enabled: false },
  log: new Log(LogLevel.WARN),
});

async function remoteGet(key) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${remote.account}/storage/kv/namespaces/${remote.namespace}/values/${encodeURIComponent(key)}`;
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + remote.token }, signal: AbortSignal.timeout(20000) });
  if (r.status === 404) return null;
  if (!r.ok) throw Error('HTTP ' + r.status);
  return await r.text();
}

let lastSyncError = '';
async function syncOnce(kv, keys, onlyIfMissing = false) {
  if (!remote) { if (lastSyncError !== 'no-secret') log('同步跳过：缺少', secretPath); lastSyncError = 'no-secret'; return; }
  const changed = [];
  try {
    for (const key of keys) {
      if (onlyIfMissing && await kv.get(key) !== null) continue;
      const value = await remoteGet(key);
      if (value === null) continue;                     // 远端没有就保留本地，不删
      if (await kv.get(key) !== value) { await kv.put(key, value); changed.push(key); }
    }
    if (changed.length) log(onlyIfMissing ? '导入' : '同步更新', changed.join(','));
    if (lastSyncError) log('同步恢复正常');
    lastSyncError = '';
  } catch (error) {
    const message = String(error?.message || error);
    if (message !== lastSyncError) log('同步失败，继续使用本地副本：', message);   // 同样的错误只记一次
    lastSyncError = message;
  }
}

const url = await mf.ready;
log('代理面板已启动', url.href, '| 构建自', options.builtFrom, '| 进程', process.pid);
const kv = await mf.getKVNamespace('SUB_STORE_KV');
if (process.argv.includes('--import') || process.argv.includes('--import-only')) await syncOnce(kv, IMPORT_KEYS, true);
if (process.argv.includes('--import-only')) { await mf.dispose(); log('只导入模式结束'); process.exit(lastSyncError ? 1 : 0); }
await syncOnce(kv, SYNC_KEYS);
const timer = setInterval(() => syncOnce(kv, SYNC_KEYS), SYNC_MS);

async function shutdown(signal) {
  clearInterval(timer);
  log('收到', signal, '，正在退出');
  try { await mf.dispose(); } catch {}
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('uncaughtException', error => { log('未捕获异常，退出由守护重启：', error?.stack || error); process.exit(1); });
