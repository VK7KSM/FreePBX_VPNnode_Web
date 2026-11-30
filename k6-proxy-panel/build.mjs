// 在开发机上运行：把代理面板打成 K6 上可以直接跑的一份产物，放在 k6-proxy-panel/dist/。
// 用的是部署 Worker 时同一条打包链路（wrangler deploy --dry-run），代码和线上 Worker 完全一致；
// _headers 按 wrangler 的规则（constructHeaders：路径原样作键、版本 2）转成 Miniflare 的 assetConfig.headers。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const DIST = path.join(HERE, 'dist');
const run = (cmd, args) => execFileSync(cmd, args, { cwd: REPO, stdio: 'inherit', shell: process.platform === 'win32' });

fs.rmSync(DIST, { recursive: true, force: true });
run('npm', ['run', '-s', 'build:assets']);
run('node', ['build-proxy-assets.mjs']);
run('npx', ['wrangler', 'deploy', '--config', 'wrangler.s.jsonc', '--dry-run', '--outdir', path.join(DIST, 'worker')]);
fs.cpSync(path.join(REPO, '.generated-assets-proxy'), path.join(DIST, 'assets'), { recursive: true });

export function parseHeadersFile(text) {
  const rules = {};
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) { current = raw.trim(); rules[current] = rules[current] || { set: {} }; continue; }
    if (!current) throw Error('_headers 里的头部没有所属路径：' + raw);
    const at = raw.indexOf(':');
    if (at < 0) throw Error('_headers 行格式不对：' + raw);
    rules[current].set[raw.slice(0, at).trim()] = raw.slice(at + 1).trim();
  }
  return { version: 2, rules };
}

const { unstable_getMiniflareWorkerOptions } = await import('wrangler');
const { workerOptions, main } = unstable_getMiniflareWorkerOptions(path.join(REPO, 'wrangler.s.jsonc'));
const headersPath = path.join(DIST, 'assets', '_headers');
const headers = fs.existsSync(headersPath) ? parseHeadersFile(fs.readFileSync(headersPath, 'utf8')) : undefined;
const entry = path.basename(main || 'worker-proxy.js');
if (!fs.existsSync(path.join(DIST, 'worker', entry))) throw Error('打包产物里找不到入口 ' + entry);

const options = {
  builtFrom: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: REPO }).toString().trim(),
  builtAt: new Date().toISOString(),
  entry,
  compatibilityDate: workerOptions.compatibilityDate,
  compatibilityFlags: workerOptions.compatibilityFlags || [],
  // PANEL_AUTH_MIRROR：panel/auth 由 runner.mjs 从 Cloudflare KV 单向同步，本地拒绝改密码（见 worker.js changeAdminPassword）
  bindings: { ...workerOptions.bindings, PANEL_AUTH_MIRROR: '1' },
  assets: {
    binding: workerOptions.assets.binding,
    run_worker_first: workerOptions.assets.run_worker_first,
    routerConfig: workerOptions.assets.routerConfig,
    assetConfig: { ...workerOptions.assets.assetConfig, ...(headers ? { headers } : {}) },
  },
};
fs.writeFileSync(path.join(DIST, 'options.json'), JSON.stringify(options, null, 2));
console.log('K6 产物已生成：', path.relative(REPO, DIST), '| 入口', entry, '| 构建自', options.builtFrom,
  '| _headers 规则', headers ? Object.keys(headers.rules).join(',') : '无');
