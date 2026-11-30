# 代理面板（s.elfradio.net）局域网 K6 部署套件

2026-11-30 起，代理面板不再跑在 Cloudflare Workers 上。原因：Workers 版本一上传就被 Cloudflare 按代码内容以 Network abuse 处置，两次都是这样（`s-elfradio-net`、`edge-ui`）。现在改为跑在局域网的 K6 电脑上，经 web-dev 专用的 Cloudflare 隧道对外，域名仍是 `s.elfradio.net`。

## 组成

| 路径（K6 上为 `C:\elfpanel\`） | 作用 |
| --- | --- |
| `node\node.exe` | 独立的 Node，不依赖、也不改动 K6 上 scoop 装的 Node 和系统 PATH |
| `node_modules\` | 由 `package.json` 锁定的 Miniflare 4 正式版（内含 workerd）；不用 5.x 的 alpha/beta |
| `dist\` | `build.mjs` 生成的产物：`worker\`（与部署 Worker 同一条打包链路）、`assets\`、`options.json` |
| `runner.mjs` | 宿主：只监听 `127.0.0.1:8098`；每 5 分钟从 Cloudflare KV 单向同步 `panel/auth`、`panel/cf-usage/v1` |
| `supervise.ps1` | 守护：退出即重启，连续 5 次 1 分钟内退出就歇 10 分钟 |
| `install-task.ps1` | 注册并启动计划任务「elfRemote Proxy Panel」（开机启动，LOCAL SERVICE，任务优先级 7） |
| `data\` | 本地 KV 与缓存。**节点、订阅令牌只在这里**，是代理面板数据的唯一副本 |
| `logs\` | `panel.log`（1 MB 轮转 3 份）、`supervisor.log`、`stderr.log` |
| `secrets\kv-read.json` | 只读 KV 令牌（仅 `Workers KV Storage Read`），只有管理员、SYSTEM、LOCAL SERVICE 可读 |

## 约定

- 进程身份为 `LOCAL SERVICE`，优先级「低于正常」（workerd 继承），`--max-old-space-size=160`。K6 在 24 小时推流，而且会热降频。
- 口令以 v.elfradio.net 为准：K6 上的产物带 `PANEL_AUTH_MIRROR=1`，在代理面板里改密码会被拒绝（409），并提示去设备管理的全局设置里修改。同步失败时继续用本地副本，不会把人锁在外面。
- 改代码后的更新方式：开发机上 `node k6-proxy-panel/build.mjs`，再把 `dist\` 整个替换到 K6，然后重启计划任务。**不要在本 Cloudflare 账户部署任何代理面板 Worker**，见 `wrangler.s.jsonc` 顶部。

## 运维命令（在 K6 上，以管理员身份）

```powershell
Get-ScheduledTask -TaskName 'elfRemote Proxy Panel' | Get-ScheduledTaskInfo
Stop-ScheduledTask -TaskName 'elfRemote Proxy Panel'; Get-CimInstance Win32_Process -Filter "name='node.exe'" | ? CommandLine -like '*elfpanel*runner.mjs*' | % { Stop-Process -Id $_.ProcessId }
Start-ScheduledTask -TaskName 'elfRemote Proxy Panel'
Get-Content C:\elfpanel\logs\panel.log -Tail 20
```

隧道服务名 `Cloudflared`（Windows 服务，远程管理配置），只有一条规则：`s.elfradio.net → http://127.0.0.1:8098`。

## 初次部署步骤（2026-11-30 实际执行过的顺序）

1. 开发机：`node k6-proxy-panel/build.mjs`；把 `dist\`、`runner.mjs`、`supervise.ps1`、`install-task.ps1`、`package*.json`、`npm install --omit=dev` 得到的 `node_modules\`、`node\node.exe`、`cloudflared\cloudflared.exe`、`secrets\kv-read.json` 打成 tgz，限速拷到 K6 后解压到 `C:\`。
2. 权限：`C:\elfpanel` 断开继承，只给管理员和 SYSTEM 完全控制、LOCAL SERVICE 读取与执行；子项一律 `/reset` 改为继承（不要对文件加带 `(OI)(CI)` 的授权，那样文件会变成空权限）；`data\`、`logs\` 给 LOCAL SERVICE 修改权限；`secrets\` 断开继承，LOCAL SERVICE 只读。
3. 导入：`node\node.exe runner.mjs --import-only`。
4. `powershell -ExecutionPolicy Bypass -File C:\elfpanel\install-task.ps1`。
5. 隧道：API 建远程管理隧道 `k6-proxy-panel`，ingress 只有 `s.elfradio.net → http://127.0.0.1:8098`，再 `cloudflared.exe service install <隧道令牌>`。
6. DNS：删除 `s.elfradio.net` 的 Worker 自定义域，新建代理状态的 CNAME 指向 `<隧道 ID>.cfargotunnel.com`。约 1 分钟后生效。
