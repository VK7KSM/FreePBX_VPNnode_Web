// 设备页共用视觉基准；仅约束排版，不改变状态、能力或操作流程。
const devicesUiStyle = `
body{--device-ui-text:#d4deec;--device-ui-muted:#94a3b8;--device-ui-border:#334155;--device-ui-control:#334155;--device-ui-green:#059669;--device-ui-red:#782f3a}
.devices-heading h3,.remote-head h3,.ops-head h3{font-size:15px;font-weight:600;line-height:20px;color:var(--device-ui-text)}
.devices-heading{min-height:46px}.devices-heading h3{white-space:nowrap}
.dev-name,.remote-device,.ops-head-left>.muted{font-size:12px;line-height:18px;font-weight:400}
.ops-grid>.kv .k{font-size:11px;line-height:18px;color:var(--device-ui-muted)}
.ops-grid>.kv .v{font-size:12px;font-weight:400;line-height:18px;color:var(--device-ui-text)}
.ops-head-left{align-items:center}.report-feedback{font-size:12px;line-height:18px}
.fn-menu .fn-btn{height:36px;min-height:36px;padding:5px 10px;font-size:12px;font-weight:500;line-height:18px;border-radius:7px;gap:7px}
.fn-menu .fn-ico{width:18px;height:18px}
.devices-heading .btn-add,.ops-head-actions .device-action,.remote-title .device-action,#devOps .fn-page .terminal-actions button,#devOps .fn-page .monitor-heading>button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;min-height:30px;width:auto;min-width:0;padding:0 10px;border:0;border-radius:6px;font-family:inherit;font-size:12px;font-weight:500;line-height:18px;white-space:nowrap}
#devOps .fn-page{font-size:12px;line-height:1.8;color:var(--device-ui-text);padding:16px 18px}
#devOps .fn-page :is(.function-content,.system-content,.file-manager-page,.trajectory-panel){font-size:12px;line-height:1.8;color:var(--device-ui-text)}
#devOps .fn-page :is(h4,.system-setting-section h4){font-family:inherit;font-size:12px;font-weight:400;line-height:20px;color:#aebcce}
#devOps .fn-page .muted{font-size:12px;line-height:1.8;color:var(--device-ui-muted)}
#devOps .fn-page button:where(:not(.btn-close,.traffic-link,.trajectory-point)){box-sizing:border-box;font-family:inherit;font-size:12px;font-weight:400;line-height:18px;height:30px;min-height:30px;padding:5px 10px;border-radius:6px;white-space:nowrap}
#devOps .fn-page button:disabled{opacity:.45;cursor:default}
#devOps .fn-page .btn-green{background:var(--device-ui-green);color:#fff}
#devOps .fn-page .btn-green:disabled{background:var(--device-ui-control);color:var(--device-ui-text)}
#devOps .fn-page .monitor .btn-red{background:var(--device-ui-red);color:#fff}
#devOps .fn-page .monitor .adb-connecting:disabled{background:var(--device-ui-green);color:#fff;opacity:1}
#devOps .fn-page .btn-gray:not(.active){background:var(--device-ui-control);color:var(--device-ui-text)}
#devOps .fn-page .system-tabs .btn-gray{height:34px;min-height:34px;padding:8px 10px}
#devOps .fn-page .system-tabs .btn-gray:not(.active){background:transparent;color:#aebcce}
#devOps .fn-page :is(.file-tool,.trajectory-presets button:not(.active),.trajectory-playbar button:not(.traffic-link)){background:var(--device-ui-control);color:var(--device-ui-text);border-color:var(--device-ui-border)}
#devOps .fn-page .file-delete{background:var(--device-ui-red);color:#fff;border-color:var(--device-ui-red)}
#devOps .fn-page :is(input.inp,select.inp){box-sizing:border-box;font-family:inherit;font-size:12px;line-height:18px;height:34px;padding:6px 10px;border-radius:6px;background:#0f172a;color:var(--device-ui-text);border:1px solid var(--device-ui-border)}
#devOps .fn-page textarea.inp{font-family:inherit;font-size:12px;line-height:1.8;padding:8px 10px;border-radius:6px}
#devOps .fn-page .adb-row input.adb-cmd{height:30px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;padding:4px 6px;border:0;border-radius:0;background:transparent}
#devOps .fn-page .traffic-link{font-family:inherit;font-size:12px;line-height:18px}
#devOps .fn-page :is(th,td){font-size:12px;font-weight:400;line-height:1.8}
#devOps .fn-page th{color:var(--device-ui-muted)}
#devOps .fn-page .ops-actions{gap:8px}
`;

import {authenticate as mcpAuthenticate,createToken as mcpCreateToken,revokeToken as mcpRevokeToken,revokeByLink as mcpRevokeByLink,listTokens as mcpListTokens,allows as mcpAllows,tokenHash as mcpTokenHash,noteUsage as mcpNoteUsage,flushUsage as mcpFlushUsage,serverName as mcpServerName,claimSession as mcpClaimSession,touchSession as mcpTouchSession,releaseSession as mcpReleaseSession,deviceSession as mcpDeviceSession,releaseDevice as mcpReleaseDevice,SCOPES as MCP_SCOPES,TTL_PRESETS as MCP_TTL_PRESETS} from './mcp-tokens.js';
import {dispatch as mcpDispatch} from './mcp-server.js';
import mcpGuide from './mcp-guide-source.js';
import { RELEASE_CHANNELS, releaseChannel, releaseKey, releaseListKey, manifestChannel, validateReleaseManifest, deviceReleaseChannel, deviceUpdateAvailable, isAssetChannel, releaseVariant, RELEASE_VARIANTS, preferredRelease } from './release-channels.js';
import {isGateway,gatewayProductFields,gatewayReportGuard,gatewayStatus,pixelRuntimeStatus,proxyRuntimeStatus,mobileNetworkStatus,proxyNodeList,installedAppList,proxyAppList} from './gateway-product.js';
import {D31_RECOMMENDATION_KEY, publicD31Recommendation, setD31Recommendation, followD31Recommendation, rememberD31Update} from './d31-auto-follow.js';
import {releaseRetentionPlan,retireReleases,cleanupRetiredReleases} from './release-retention.js';
import mediaClientSource from './media-client-source.js';
import desktopClientSource from './desktop-client-source.js';
import {shareSessionSource} from './share-session.js';
import shareClientSource from './share-client-source.js';
import {mediaModes,mediaCapabilityFields,applyMediaCapabilities,mediaCapabilitiesSource} from './media-capabilities.js';
import {normalizeLocationState} from './location-state.js';
import faultClientSource from './fault-client-source.js';
import {systemSettingAllowed} from './system-settings.js';
import {isNetworkTask,holdNetworkTask,grantNetworkConfirmation,cancelNetworkTask,networkAcceptanceAllowed} from './network-confirmation.js';
import {panelLifecycleSource} from './panel-lifecycle.js';
import {cfUsageResponse,scheduleCfUsage} from './cf-usage.js';
import {cfUsageMarkup,cfUsageStyle,cfUsageClientSource} from './cf-usage-client.js';
// =========================================================================
// elfRemote Manager - Cloudflare Workers 设备管理与电话管理面板 v2.5.0
// 升级：通话组 + 网关账户 + 分级分机目录
// =========================================================================

import { LOGO_PNG_B64 } from "./logo.js";
import { AdbRelay } from "./adb-relay.js";
import { AdbTunnelRelay } from "./adb-tunnel-relay.js";
import {normalizeSipTargets,applySipRegistrations,publicSipAccounts,checkSipTarget,sipAllowed} from './sip-accounts.js';
import {sipDirectory,managedSipParams} from './sip-provisioning.js';
import { terminalScript,terminalCss } from "./terminal-assets.js";
import { isPrivateIp, pickLocation, parseGeoCache } from "./remote-location.js";
import { googleLocation } from "./google-geolocation.js";
import { cnLocation, mainland } from "./cn-geolocation.js";
// control-plane.js is imported below; keep this file on the deploy path filter.
// 2026-09-05: inflight stages may jump to rollback if installer is killed.
// 2026-09-06: 远程Shell buttons then plain status text.
import {
  isControlPlaneOnline,
  contactState,
  normalizePairCode,
  makePairCode,
  tokenSha256HexLooksValid,
  pairCodeRequiredMessage,
  PAIR_CODE_TTL_MS,
  shouldOfferUpdate,
  applyUpdateProgress,
  updateStateLabel,
  enqueueRepairTask,
  queueSipRestore,
  queueZelloRestore,
  queueSystemRestore,
  repairHistory,
  findRepairTask,
  shouldOfferRepair,
  applyRepairProgress,
  publicRepair,
  repairOfferPayload,
  normalizeAlarm,
  normalizeLostMode,
  prepareWipe, authorizeWipe, isLostSafety, mergeLostMode,
  CONFIG_TYPES, PROXY_TASK_TYPES, LOST_MESSAGE_TASK_TYPES, PIXEL_COMPANION_TASK_TYPE,
  repairExpired, reclaimStaleRepair, taskCapable } from "./elfRemote/control-plane.js";
import devicesClientSource from "./devices-client-source.js";
import sipClientSource from "./sip-client-source.js";
import { adminRpc, authJson, handleAdminAuth, migratePanelAuth, isMachineRoute, trustedOrigin, unknownDeviceRoute, verifyPasswordAgainst } from "./admin-auth.js";
import { PROXY_ROLE_PATHS, singleStoreRead, storeAuthenticates, KV_INDEPENDENT, outerDeviceRoute } from "./route-table.js";
import { PANEL_GROUPS,panelEnabled,panelGroup,panelRead,panelWrite,kvJson } from './panel-kv.js';
import { adminSessionSource } from "./admin-session.js";
import {queryTrajectoryMedia} from './trajectory-media.js';
import {retentionSweep,runRetention,LAST_RUN_KEY as RETENTION_LAST_KEY} from './retention.js';
import { appendLocationHistory, queryLocationHistory } from "./location-history.js";
import { deviceModelKey, registrationModel, normalizeDeviceIdentity, restoreDeviceIdentity } from "./device-identity.js";
import { queryDailyTraffic } from "./daily-traffic.js";
import { saveTaskLog, downloadTaskLog } from "./task-artifacts.js";
import { saveReleaseApk, streamReleaseApk } from "./update-artifacts.js";
import { pushState, pushHttp, isPushHttp, acknowledgeStatus, pendingStatus, statusNotification } from "./push-control.js";
import { recoveryContact, prepareRecovery, runRecovery } from "./report-recovery.js";
import { fileMetadata, fileHttp, validateFileTask, cleanupFiles, cleanupDeliveredFile } from "./file-transfer.js";
import {evidenceDataSource} from './evidence-data.js';
import {evidenceClientSource} from './evidence-client.js';
import fileHashSource from './file-hash-source.js';
import {photoMetadata,photoHttp,cleanupPhotos} from './report-photo.js';
import {MediaRelay} from './media-relay.js';
import {DesktopRelay,desktopAllowed,turnFetcher} from './desktop-relay.js';
import {shareCookieToken,shareCookie,validate as shareValidate,login as shareLogin,logout as shareLogout,createLink as shareCreateLink,listLinks as shareListLinks,updateLink as shareUpdateLink,revokeLink as shareRevokeLink,revokeDevice as shareRevokeDevice,observerLocked as shareObserverLocked,shareUrl,ttlFromInput,normalizeToken} from './device-share.js';
import {shareVerdict,observerVerdict,requestDeviceId,sanitizeDeviceUpdate,sameOwner,ownerOf} from './share-scope.js';
import {PanelEvents,panelKey,panelRefreshDelay} from './panel-events.js';
import {panelEventsSource} from './panel-events-client.js';
import {recordingMetadata,recordingHttp,cleanupRecordings} from './media-recordings.js';
import {returnMetadata,returnHttp,returnParams,cleanupReturns} from './file-return.js';
import {proxyConfigureParams,proxyConfigHttp,proxyConfigMetadata,publicProxyConfig,proxyOfferGrant} from './proxy-config.js';
import {acknowledgeStaleGatewayRollbackReport} from './gateway-stale-report.js';
import {summarizeStore,planLegacyMerge,applyLegacyMerge,currentStoreSnapshot} from './legacy-import.js';

const DEFAULT_USER = "admin";
const DEFAULT_TOKEN = "d31";

function storeDefaults(key) {
  const defaults = {
    admin_user: DEFAULT_USER,
    sub_token: DEFAULT_TOKEN,
    cf_preferred_ip: "104.16.80.80",
    nodes: []
  };
  return defaults[key] !== undefined ? defaults[key] : null;
}

function parseStoreVal(val) {
  if (val == null) return null;
  try { return JSON.parse(val); } catch (e) { return val; }
}

// 代理面板（订阅生成与节点池页面）只在 s.elfradio.net 那个 Worker 上注册。
// 用注册而不是直接 import：worker.js 一旦 import 了 proxy-panel.js，那些字段就会被打进
// 管理面板的产物里，运行时再怎么判断也去不掉。这里保持单向依赖，v 的包里彻底没有这段代码。
let proxyPanel = null;
export function registerProxyPanel(panel) { proxyPanel = panel; }

function elfDoStub(env) {
  if (!env || !env.ELF_DO) return null;
  return env.ELF_DO.get(env.ELF_DO.idFromName("main"));
}

// 只读路径不写存储：KV 里也没有的键只在内存里记一次，避免读取请求在额度耗尽时被写入拒绝。
const legacyChecked = new Set();
/**
 * 改管理密码的唯一实现：先验当前密码，再改。代理面板（s）与电话/设备管理（v）的「全局设置」都走这里，
 * 任一个 Worker 被封，另一个仍能改密码。账号只有一个（KV 权威时在 panel/auth），改一处三个面板一起生效。
 * 在外层 Worker 执行，没有 __storage，口令资料按登录同样的来源取：KV 权威读 panel/auth，否则经 DO 读 admin_auth。
 */
export async function changeAdminPassword(env, request, data) {
  // 2026-11-30 起代理面板跑在局域网 K6 上，panel/auth 每 5 分钟从 Cloudflare KV 单向同步过来（k6-proxy-panel/runner.mjs）。
  // 在那里改的密码会被下一次同步覆盖，所以只读副本上一律拒绝，指去设备管理改；v 不设这个变量，行为不变。
  if (env.PANEL_AUTH_MIRROR === "1") return authJson({ ok: false, msg: "代理面板的密码由设备管理同步，请到 v.elfradio.net 右上角的全局设置里修改" }, 409);
  if (!data || typeof data.new_password !== "string" || !data.new_password) return authJson({ ok: false, msg: "缺少新密码" }, 400);
  const auth = panelEnabled(env) ? await kvJson(env, "panel/auth", { request, fresh: true }) : await getStore(env, "admin_auth");
  if (!await verifyPasswordAgainst(auth, data.current_password)) return authJson({ ok: false, msg: "当前密码不正确，未修改" }, 403);
  return adminRpc(env, request, "password", { password: data.new_password });
}

export async function getStore(env, key) {
  if(panelEnabled(env)&&(panelGroup(key)||key.startsWith('geo_')))return panelRead(env,key);
  if (env.__storage) {
    const value = await env.__storage.get(key);
    if (value !== undefined && value !== null) return value;
    if (!legacyChecked.has(key) && !await env.__storage.get("legacy_done:" + key)) {
      const raw = await env.SUB_STORE_KV?.get(key);
      if (raw != null) {
        const parsed = parseStoreVal(raw);
        await env.__storage.put(key, parsed);
        await env.__storage.put("legacy_done:" + key, true);
        return parsed;
      }
      legacyChecked.add(key);
    }
    return storeDefaults(key);
  }
  const stub = elfDoStub(env);
  if (stub) {
    const res = await stub.fetch("https://elf-store/" + encodeURIComponent(key));
    if (!res.ok) throw new Error("数据存储不可用");
    if (res.ok) {
      const parsed = await res.json();
      if (parsed !== null) return parsed;
    }
  }
  if (env && env.SUB_STORE_KV) {
    const val = await env.SUB_STORE_KV.get(key);
    if (val !== null) {
      const parsed = parseStoreVal(val);
      if (stub) {
        try {
          await stub.fetch("https://elf-store/" + encodeURIComponent(key), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsed)
          });
        } catch (e) { /* hydrate optional */ }
      }
      return parsed;
    }
  }
  return storeDefaults(key);
}

export async function setStore(env, key, value) {
  if(panelEnabled(env)){
    if(panelGroup(key))return panelWrite(env,{[key]:value});
    if(key.startsWith('geo_'))return env.SUB_STORE_KV.put('panel/cache/'+key,JSON.stringify(value),{expirationTtl:7*86400});
  }
  if (env.__storage) {
    if(panelGroup(key)&&await env.__storage.get('panel_kv_authority'))throw Error('配置正在切换到KV，请稍后重试');
    await env.__storage.put(key, value);
    await env.__storage.put("legacy_done:" + key, true);
    return;
  }
  const stub = elfDoStub(env);
  if (stub) {
    const result = await stub.fetch("https://elf-store/" + encodeURIComponent(key), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value)
    });
    if (!result.ok) throw new Error("数据保存失败");
    return;
  }
  if (env && env.SUB_STORE_KV) {
    await env.SUB_STORE_KV.put(key, typeof value === "object" ? JSON.stringify(value) : String(value));
  }
}

const TOKEN_CACHE_MS = 60000;
let tokenCache = { at: 0, val: "" };

async function heartbeatToken(env) {
  if (tokenCache.val && (Date.now() - tokenCache.at) < TOKEN_CACHE_MS) return tokenCache.val;
  tokenCache.val = (await getStore(env, "sip_heartbeat_token")) || "";
  tokenCache.at = Date.now();
  return tokenCache.val;
}

function contactFingerprint(contacts) {
  const cs = contacts || [];
  const parts = [];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (!c || !c.ext) continue;
    const on = String(c.status || "").toLowerCase() === "avail" ? "1" : "0";
    parts.push(String(c.ext) + ":" + on);
  }
  parts.sort();
  return parts.join(",");
}

export class ElfStore {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.adb = new AdbRelay();
    this.adbTunnel = new AdbTunnelRelay();
    this.desktop = new DesktopRelay({iceServers:turnFetcher(env)});
    this.media = new MediaRelay(env,{authorizePhoto:async(deviceId,reportId)=>{
      const key='manual-photo/'+deviceId+'/'+reportId,expires=Date.now()+86400000;
      await this.ctx.storage.put({[key]:{received_at:new Date().toISOString(),expires_at:expires},['manual-photo-expiry/'+String(expires).padStart(13,'0')+'/'+reportId]:key});
    }});
    this.events = new PanelEvents(ctx);
  }
  webSocketMessage(socket,message) { this.events.message(socket,message); }
  webSocketClose(socket,code) { this.events.close(socket,code); }
  webSocketError(socket) { this.events.close(socket,1011); }
  async fetch(request) {
    const url = new URL(request.url);
    if(url.pathname==='/api/devices/events') {
      if(request.method!=='GET')return authJson({ok:false},405);
      if(!trustedOrigin(request))return authJson({ok:false,msg:'请求来源不匹配'},403);
      const share=await this.ctx.blockConcurrencyWhile(()=>shareValidate(this.ctx.storage,shareCookieToken(request)));
      if(!share){
        const auth=await this.ctx.blockConcurrencyWhile(async()=>{
          const authEnv=await this.ctx.storage.get('panel_kv_authority')?{...this.env,PANEL_KV_ENABLED:'1'}:this.env;
          return handleAdminAuth(this.ctx.storage,authEnv,new Request('https://elf-store/__auth/session',{headers:request.headers}));
        });
        if(!auth.ok)return auth;
      }
      if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return authJson({ok:false,msg:'需要WebSocket连接'},426);
      const pair=new WebSocketPair();this.events.accept(pair[1],share);
      return new Response(null,{status:101,webSocket:pair[0]});
    }
    // 外层 Worker 自己处理的路由（文件、照片、录音等）用这两个内部接口取分享上下文与旁观锁。
    if(url.pathname==='/__share/session'&&request.method==='GET'){
      const share=await this.ctx.blockConcurrencyWhile(()=>shareValidate(this.ctx.storage,shareCookieToken(request)));
      return json({ok:!!share,context:share||null});
    }
    if(url.pathname==='/__share/link'&&request.method==='GET'){
      const token=normalizeToken(url.searchParams.get('token')||'');
      const link=token?await this.ctx.blockConcurrencyWhile(()=>this.ctx.storage.get('share/link/'+token)):null;
      return json({ok:true,active:!!link&&!link.revoked_at&&(link.expires_at===null||link.expires_at>Date.now())});
    }
    if(url.pathname==='/__share/locked'&&request.method==='GET'){
      const deviceId=url.searchParams.get('device_id')||'';
      return json({ok:true,locked:!!deviceId&&await this.ctx.blockConcurrencyWhile(()=>shareObserverLocked(this.ctx.storage,deviceId))});
    }
    if(url.pathname==='/__geolocation' && request.method==='POST') {
      const raw=await request.text();
      if(raw.length>8192)return json({ok:false},400);
      let data;try{data=JSON.parse(raw);}catch{return json({ok:false},400);}
      if(typeof data.deviceId!=='string'||data.deviceId.length>100)return json({ok:false},400);
      return this.ctx.blockConcurrencyWhile(async()=>json(await googleLocation(
        {...this.env,__storage:this.ctx.storage,__googleLocal:true},data.deviceId,{radio:data.radio})));
    }
    if(url.pathname.startsWith('/api/elfremote/desktop/')) {
      const gate=await this.panelGate(request,url);if(gate instanceof Response)return gate;const ctx=gate;
      try {
        if(url.pathname==='/api/elfremote/desktop/session'&&request.method==='DELETE'){
          const raw=await request.text();if(raw.length>4096)return json({ok:false},400);
          const {session_id}=JSON.parse(raw);const session=this.desktop.sessions.get(session_id);
          if(session&&!sameOwner(session.owner,ctx))return json({ok:false,msg:'此会话不属于当前登录'},403);
          if(session)this.desktop.close(session,'远程桌面已取消');return json({ok:true});
        }
        if(url.pathname==='/api/elfremote/desktop/session'&&request.method==='GET') {
          const deviceId=url.searchParams.get('device_id');
          if(!deviceId||!/^[A-Za-z0-9_-]{1,96}$/.test(deviceId))return json({ok:false,msg:'设备编号无效'},400);
          return json({ok:true,...this.desktop.status(deviceId)});
        }
        if(url.pathname==='/api/elfremote/desktop/session'&&request.method==='POST') {
          const raw=await request.text();if(raw.length>4096)return json({ok:false},400);
          const data=JSON.parse(raw);
          if(!data||typeof data!=='object'||Array.isArray(data))return json({ok:false,msg:'远程桌面请求无效'},400);
          const d=(await loadDevices({...this.env,__storage:this.ctx.storage})).find(d=>d.id===data.device_id);
          if(!d)return json({ok:false,msg:'未找到设备'},404);
          try{const created=await this.desktop.create(d,data.quality||'wifi',{w:data.display_w,h:data.display_h});const s=this.desktop.sessions.get(created.session_id);if(s&&!s.owner)s.owner=ownerOf(ctx);if(s&&!sameOwner(s.owner,ctx))return json({ok:false,msg:'该设备的远程桌面正由其他登录使用'},409);return json(created);}catch(error){return json({ok:false,msg:error.message},400);}
        }
        const role=url.pathname==='/api/elfremote/desktop/browser'?'browser':url.pathname==='/api/elfremote/desktop/device'?'device':null;
        if(!role||request.method!=='GET')return json({ok:false},404);
        if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({ok:false},426);
        const s=this.desktop.get(url.searchParams.get('session_id'),role,(request.headers.get('Authorization')||'').replace(/^Bearer /,''));
        if(role==='browser'&&!sameOwner(s.owner,ctx))return json({ok:false,msg:'此会话不属于当前登录'},403);
        const pair=new WebSocketPair();this.desktop.attach(s,role,pair[1]);return new Response(null,{status:101,webSocket:pair[0]});
      }catch(error){return json({ok:false,msg:error.message},400);}
    }
    if(url.pathname.startsWith('/api/elfremote/media/')) {
      const gate=await this.panelGate(request,url);if(gate instanceof Response)return gate;const ctx=gate;
      try {
        if(url.pathname==='/api/elfremote/media/session'&&request.method==='DELETE'){
          const raw=await request.text();if(raw.length>4096)return json({ok:false},400);
          const {session_id}=JSON.parse(raw);const session=this.media.sessions.get(session_id);
          if(session&&!sameOwner(session.owner,ctx))return json({ok:false,msg:'此会话不属于当前登录'},403);
          if(session)this.media.close(session,'通信已取消');return json({ok:true});
        }
        if(url.pathname==='/api/elfremote/media/session'&&request.method==='GET') {
          const deviceId=url.searchParams.get('device_id');
          if(!deviceId||!/^[A-Za-z0-9_-]{1,96}$/.test(deviceId))return json({ok:false,msg:'设备编号无效'},400);
          if(!(await loadDevices({...this.env,__storage:this.ctx.storage})).some(d=>d.id===deviceId))return json({ok:false,msg:'未找到设备'},404);
          const active=[...this.media.sessions.values()].find(s=>s.deviceId===deviceId&&!s.closed);
          return json({ok:true,active:!!active,session:active?{mode:active.mode,created_at:active.created,started_at:active.started}:null});
        }
        if(url.pathname==='/api/elfremote/media/session'&&request.method==='POST') {
          const raw=await request.text();if(raw.length>4096)return json({ok:false},400);
          const data=JSON.parse(raw);
          if(!data||typeof data!=='object'||Array.isArray(data))return json({ok:false,msg:'通信请求无效'},400);
          return await this.ctx.blockConcurrencyWhile(async()=>{
            let created=null,phase='load';const writtenKeys=[];
            // 拒绝必须在并发回调内转为响应；异常逃出会让生产DO重置。
            try {
              const d=(await loadDevices({...this.env,__storage:this.ctx.storage})).find(d=>d.id===data.device_id);
              phase='create';const result=this.media.create(d,data.mode,data.camera);created=result.session_id;{const s=this.media.sessions.get(created);if(s)s.owner=ownerOf(ctx);}phase='save';
              if(data.mode==='photo'){
                const key='manual-photo/'+d.id+'/'+result.session_id,expires=Date.now()+86400000;
                writtenKeys.push(key,'manual-photo-expiry/'+String(expires).padStart(13,'0')+'/'+result.session_id);
                await this.ctx.storage.put(key,{received_at:new Date().toISOString(),expires_at:expires});
                await this.ctx.storage.put(writtenKeys[1],key);
              }
              return json(result);
            }catch(error){
              if(created){const session=this.media.sessions.get(created);if(session)this.media.close(session,'通信创建失败');}
              for(const key of writtenKeys)try{await this.ctx.storage.delete(key);}catch{console.error('media_create_cleanup_pending');}
              return json({ok:false,msg:phase==='create'?error.message:'通信服务暂不可用'},phase==='create'?400:503);
            }
          });
        }
        const role=url.pathname==='/api/elfremote/media/browser'?'browser':url.pathname==='/api/elfremote/media/device'?'device':null;
        if(!role||request.method!=='GET')return json({ok:false},404);
        if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({ok:false},426);
        const s=this.media.get(url.searchParams.get('session_id'),role,(request.headers.get('Authorization')||'').replace(/^Bearer /,''));
        if(role==='browser'&&!sameOwner(s.owner,ctx))return json({ok:false,msg:'此会话不属于当前登录'},403);
        const pair=new WebSocketPair();this.media.attach(s,role,pair[1]);return new Response(null,{status:101,webSocket:pair[0]});
      }catch(error){return json({ok:false,msg:error.message},400);}
    }
    if(url.pathname.startsWith('/api/elfremote/adb-tunnel/')) {
      const gate=await this.panelGate(request,url);if(gate instanceof Response)return gate;const ctx=gate;
      try {
        if(url.pathname==='/api/elfremote/adb-tunnel/session') {
          if(request.method==='GET') {
            const id=url.searchParams.get('session_id')||'';
            if(!/^[a-f0-9-]{36}$/.test(id))return json({ok:false,msg:'ADB隧道会话编号无效'},400);
            return json(this.adbTunnel.status(id));
          }
          const raw=await request.text();if(raw.length>4096)return json({ok:false,msg:'请求过大'},400);
          const data=JSON.parse(raw||'{}');
          if(request.method==='POST') {
            return await this.ctx.blockConcurrencyWhile(async()=>{
              try{
                const device=(await loadDevices({...this.env,__storage:this.ctx.storage})).find(value=>value.id===data.device_id);
                const origin=new URL(this.env.ELF_BASE_URL||request.url).origin;
                const created=this.adbTunnel.create(device,origin);{const s=this.adbTunnel.sessions.get(created.session_id);if(s)s.owner=ownerOf(ctx);}return json(created);
              }catch(error){return json({ok:false,msg:error.message},400);}
            });
          }
          if(request.method==='DELETE') {
            const session=this.adbTunnel.sessions.get(data.session_id);
            if(session&&!sameOwner(session.owner,ctx))return json({ok:false,msg:'此会话不属于当前登录'},403);
            if(session)this.adbTunnel.close(session,'admin_closed',1000);
            return json({ok:true,active:false,session_id:data.session_id||null});
          }
          return json({ok:false},405);
        }
        const role=url.pathname==='/api/elfremote/adb-tunnel/host'?'host'
          :url.pathname==='/api/elfremote/adb-tunnel/device'?'device':null;
        if(!role||request.method!=='GET')return json({ok:false},404);
        if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({ok:false,msg:'需要WebSocket连接'},426);
        if(!trustedOrigin(request))return json({ok:false,msg:'请求来源不匹配'},403);
        const authorization=request.headers.get('Authorization')||'';
        const presented=authorization.startsWith('Bearer ')?authorization.slice(7):'';
        const session=this.adbTunnel.get(url.searchParams.get('session_id'),role,presented);
        const pair=new WebSocketPair();this.adbTunnel.attach(session,role,pair[1]);
        return new Response(null,{status:101,webSocket:pair[0]});
      }catch(error){return json({ok:false,msg:error.message},400);}
    }
    if(url.pathname.startsWith('/api/elfremote/adb/')) {
      const gate=await this.panelGate(request,url);if(gate instanceof Response)return gate;const ctx=gate;
      try {
        if(url.pathname==='/api/elfremote/adb/session'&&request.method==='POST') {
          const raw=await request.text();if(raw.length>4096)return json({ok:false,msg:'请求过大'},400);
          const data=JSON.parse(raw);
          return await this.ctx.blockConcurrencyWhile(async()=>{
            try{const created=this.adb.create((await loadDevices({...this.env,__storage:this.ctx.storage})).find(d=>d.id===data.device_id));{const s=this.adb.sessions.get(created.session_id);if(s)s.owner=ownerOf(ctx);}return json(created);}
            catch(error){return json({ok:false,msg:error.message},400);}
          });
        }
        if(url.pathname==='/api/elfremote/adb/observer'&&request.method==='GET'){
          // 管理员只读旁观：按设备找当前会话；分享用户不能旁观。
          if(ctx.kind!=='admin')return json({ok:false,msg:'仅总后台可旁观'},403);
          if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({ok:true,...this.adb.observeStatus(url.searchParams.get('device_id')||'')});
          const target=this.adb.byDevice(url.searchParams.get('device_id')||'');
          if(!target)return json({ok:false,msg:'用户尚未打开 ADB'},404);
          const pair=new WebSocketPair();this.adb.attachObserver(target,pair[1]);
          return new Response(null,{status:101,webSocket:pair[0]});
        }
        const role=url.pathname==='/api/elfremote/adb/browser'?'browser':url.pathname==='/api/elfremote/adb/device'?'device':null;
        if(!role||request.method!=='GET')return json({ok:false},404);
        if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({ok:false,msg:'需要WebSocket连接'},426);
        const session=this.adb.get(url.searchParams.get('session_id'),role,(request.headers.get('Authorization')||'').replace(/^Bearer /,''));
        if(role==='browser'&&!sameOwner(session.owner,ctx))return json({ok:false,msg:'此会话不属于当前登录'},403);
        const pair=new WebSocketPair();this.adb.attach(session,role,pair[1]);
        return new Response(null,{status:101,webSocket:pair[0]});
      }catch(error){return json({ok:false,msg:error.message},400);}
    }
    if(url.pathname==='/__release_cleanup'&&request.method==='POST'){
      return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(async storage=>json({ok:true,...await cleanupRetiredReleases(storage,this.env.ELF_ARTIFACTS)})));
    }
    if(url.pathname==='/__proxy_config'&&request.method==='POST'){
      const raw=await request.text();if(raw.length>8192)return json({ok:false,msg:'代理配置元数据过大'},400);
      return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(storage=>{
        const scoped={...this.env,__storage:storage};
        return proxyConfigMetadata(storage,new Request(request.url,{method:'POST',body:raw}),
          ()=>loadDevices(scoped),list=>saveDevices(scoped,list));
      }));
    }
    if(url.pathname==='/__returns'&&request.method==='POST'){
      const raw=await request.text();if(raw.length>8192)return json({ok:false},400);
      return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(async storage=>{
        if(JSON.parse(raw).action==='expired')try{await cleanupRetiredReleases(storage,this.env.ELF_ARTIFACTS);}catch{console.error('release_cleanup_pending');}
        return returnMetadata(storage,new Request(request.url,{method:'POST',body:raw}),()=>loadDevices({...this.env,__storage:storage}));
      }));
    }
    if(url.pathname==='/__release'&&request.method==='POST'){
      const raw=await request.text();if(raw.length>16384)return json({ok:false},400);const data=JSON.parse(raw);
      try {
        return await this.ctx.blockConcurrencyWhile(()=>this.events.transaction(async storage=>{
          const response=await handleElfReleasePublish({...this.env,__storage:storage,__uploadedArtifactKey:data.apk_key},new Request(request.url,{method:'POST',body:raw}));
          if(!response.ok)throw response;
          return response;
        }));
      }catch(error){if(error instanceof Response)return error;throw error;}
    }
    if(url.pathname==='/__media_records'&&request.method==='POST'){
      const raw=await request.text();if(raw.length>8192)return json({ok:false},400);
      return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(storage=>recordingMetadata(storage,new Request(request.url,{method:'POST',body:raw}),()=>loadDevices({...this.env,__storage:storage}))));
    }
    // 设备列表的合并读与拆分写：外层 Worker 的机器路由走这里，一次 RPC 完成。
    if(url.pathname==='/__devices'){
      if(request.method==='GET'){
        return this.ctx.blockConcurrencyWhile(async()=>json(await loadDevices({...this.env,__storage:this.ctx.storage})));
      }
      if(request.method==='POST'){
        const raw=await request.text();
        // 整表上限放宽到 4 MB：拆键前整表已 100 KB，拆键后索引小得多，这只是防呆。
        if(raw.length>4*1024*1024)return json({ok:false,msg:'设备列表过大'},413);
        let list;try{list=JSON.parse(raw);}catch{return json({ok:false,msg:'设备列表格式错误'},400);}
        if(!Array.isArray(list))return json({ok:false,msg:'设备列表格式错误'},400);
        return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(async storage=>{
          await saveDevices({...this.env,__storage:storage},list);
          return json({ok:true});
        }));
      }
      return json({ok:false},405);
    }
    if(url.pathname==='/__retention'&&request.method==='POST'){
      // 数据保留清理：小批量、在 DO 自己的串行队列里做，不和设备上报抢。
      return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(async storage=>json({ok:true,...await retentionSweep(storage)})));
    }
    if(url.pathname==='/__photos'&&request.method==='POST'){
      const raw=await request.text();if(raw.length>8192)return json({ok:false},400);
      return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(storage=>{
        const scoped={...this.env,__storage:storage};
        return photoMetadata(storage,new Request(request.url,{method:'POST',body:raw}),()=>loadDevices(scoped),list=>saveDevices(scoped,list));
      }));
    }
    if (url.pathname === '/__files' && request.method === 'POST') {
      const raw=await request.text();
      if(raw.length>8192)return json({ok:false,msg:'文件元数据过大'},400);
      return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(storage=>fileMetadata(storage,
        new Request(request.url,{method:'POST',body:raw}),()=>loadDevices({...this.env,__storage:storage}))));
    }
    if (url.pathname === "/__recovery" && request.method === "POST") {
      return this.ctx.blockConcurrencyWhile(() => this.events.transaction(async storage => {
        const scoped = { ...this.env, __storage: storage };
        const devices = await loadDevices(scoped),before=JSON.stringify(devices);
        const outgoing = await prepareRecovery(storage, devices);
        if(JSON.stringify(devices)!==before)await saveDevices(scoped, devices);
        if(!outgoing.length)await storage.put('report_recovery_run',{started_at:new Date().toISOString(),completed_at:new Date().toISOString(),prepared:0,accepted:0,failed:0});
        return json({ok:true,outgoing});
      }));
    }
    if (url.pathname.startsWith("/__auth/")) {
      return this.ctx.blockConcurrencyWhile(async () => handleAdminAuth(this.ctx.storage,
        await this.ctx.storage.get('panel_kv_authority')?{...this.env,PANEL_KV_ENABLED:'1'}:this.env,request));
    }
    if(url.pathname==='/__dump'&&request.method==='GET'){
      // 仅供同一 Worker 内的数据找回调用：整份存储转储。
      return json(await currentStoreSnapshot(this.ctx.storage));
    }
    if(url.pathname==='/__snapshot'&&request.method==='GET'){
      // 设备列表快照：由定时任务写入 KV，额度耗尽时外层用它应答只读的设备列表。
      const response=await app.fetch(new Request('https://elf-store/api/devices'),{...this.env,__storage:this.ctx.storage});
      if(!response.ok)return response;
      const data=await response.json();
      return json({snapshot_at:Date.now(),devices:data.devices,unpaired:data.unpaired,models:data.models});
    }
    if(url.pathname==='/__legacy_store'){
      // 旧 Worker 的 ElfStore 数据找回：GET 只读汇总，POST 合并（默认试运行）。
      if(url.searchParams.get('mode')==='current'){
        if(request.method!=='GET')return json({ok:false},405);
        return json({ok:true,source:'current',...summarizeStore(await currentStoreSnapshot(this.ctx.storage))});
      }
      const legacy=this.env.ELF_DO_LEGACY;
      if(!legacy)return json({ok:false,msg:'旧存储未绑定'},503);
      let dump;
      try{
        const res=await legacy.get(legacy.idFromName('main')).fetch('https://legacy-store/__dump');
        if(!res.ok)throw Error('HTTP '+res.status);
        dump=await res.json();
        if(!dump||typeof dump!=='object'||Array.isArray(dump))throw Error('转储格式无效');
      }catch(error){return json({ok:false,msg:'读取旧存储失败：'+error.message},502);}
      if(request.method==='GET')return json({ok:true,source:'legacy',...summarizeStore(dump)});
      if(request.method!=='POST')return json({ok:false},405);
      const raw=await request.text();if(raw.length>4096)return json({ok:false},400);
      const opts=raw?JSON.parse(raw):{};
      return this.ctx.blockConcurrencyWhile(()=>this.events.transaction(async storage=>{
        const keys=[...(await storage.list()).keys()];
        const plan=planLegacyMerge(dump,await storage.get('remote_devices'),await storage.get('remote_enrolls'),keys);
        if(opts.dry_run!==false)return json({ok:true,dry_run:true,...plan.summary});
        const result=await applyLegacyMerge(storage,dump,plan);
        return json({ok:true,dry_run:false,...result,...plan.summary});
      }));
    }
    if(url.pathname==='/__panel_migrate'&&request.method==='POST'){
      return this.ctx.blockConcurrencyWhile(async()=>{
        const storage=this.ctx.storage,existing=await storage.get('panel_kv_authority');
        if(existing)return json({ok:true,...existing});
        if(!this.env.SUB_STORE_KV?.put)return json({ok:false,msg:'KV绑定不可用'},503);
        const scoped={...this.env,__storage:storage,PANEL_KV_ENABLED:'0'},bundles={};
        await loadSipBundle(scoped);
        for(const [group,keys] of Object.entries(PANEL_GROUPS)){
          bundles[group]={};for(const key of keys)bundles[group][key]=await getStore(scoped,key);
        }
        const backup={at:new Date().toISOString(),auth:await storage.get('admin_auth'),sessions:[...await storage.list({prefix:'auth/session/'})],bundles};
        await storage.put('panel_kv_backup',backup);
        for(const [group,bundle] of Object.entries(bundles))await this.env.SUB_STORE_KV.put('panel/'+group,JSON.stringify(bundle));
        const auth=await migratePanelAuth(storage,this.env),result={prepared_at:backup.at,sessions:auth.sessions,groups:Object.keys(bundles)};
        await storage.put('panel_kv_authority',result);return json({ok:true,...result});
      });
    }
    if (url.pathname.startsWith("/__push/")) {
      const raw = await request.text();
      return this.ctx.blockConcurrencyWhile(async () => {
        try {
          const result=await this.events.transaction(storage => pushState(storage,
            new Request(request.url, { method: "POST", body: raw }),
            () => loadDevices({ ...this.env, __storage: storage })));
          // 仅凭据认证成功的设备同步可领取邀请，不等待完整报告与定位。
          if(result.ok&&url.pathname==='/__push/sync'){
            const data=JSON.parse(raw),body=await result.json();
            body.media_session=this.media.offer(data.device_id,'https://'+new URL(this.env.ELF_BASE_URL||'https://v.elfradio.net').host);
            const device=(await loadDevices({...this.env,__storage:this.ctx.storage})).find(d=>d.id===data.device_id);
            body.adb_session=device?.enabled!==false&&device?.managed_adb_session===true
              ?this.adb.offer(data.device_id,'https://'+new URL(this.env.ELF_BASE_URL||'https://v.elfradio.net').host):null;
            body.adb_tunnel=device?.enabled!==false&&device?.managed_adb_tunnel_v1===true
              ?this.adbTunnel.offer(data.device_id,'https://'+new URL(this.env.ELF_BASE_URL||'https://v.elfradio.net').host):null;
            body.desktop_session=desktopAllowed(device)?this.desktop.offer(data.device_id,'https://'+new URL(this.env.ELF_BASE_URL||'https://v.elfradio.net').host):null;
            if(isGateway(device))addManagedTaskOffer(body,device,device,Date.now());
            return json(body,result.status);
          }
          return result;
        } catch { return authJson({ ok: false, msg: "推送状态保存失败" }, 503); }
      });
    }
    if (url.pathname.startsWith("/api/")) {
      const raw = request.method === "GET" ? undefined : await request.text();
      // 上报体是唯一没有长度上限的入口（其余接口都有 4–16 KB 的门）。
      // 一份异常上报（比如几千个应用）会直接把设备记录撑大，拆键也扛不住无上限。
      if (raw !== undefined && raw.length > REPORT_BODY_LIMIT && DEVICE_BODY_ROUTES.has(url.pathname))
        return json({ ok: false, msg: "上报内容过大" }, 413);
      return this.ctx.blockConcurrencyWhile(async () => {
        try {
          return await this.events.transaction(async storage => {
            let ctx={kind:'admin'};
            if(url.pathname==='/api/share/login'&&request.method==='POST'){
              if(!trustedOrigin(request))throw authJson({ok:false,msg:'请求来源不匹配'},403);
              return await this.shareApi(storage,null,url,request,raw);
            }
            if(url.pathname==='/api/share/session'&&request.method==='GET'){
              // 未登录也返回 200，页面据此决定是否提交免密登录；不暴露任何设备信息。
              const probe=await this.resolveContext(storage,request);
              return await this.shareApi(storage,probe instanceof Response?null:probe,url,request,raw);
            }
            if(!isMachineRoute(url.pathname,request.method)) {
              if(!trustedOrigin(request))throw authJson({ok:false,msg:'请求来源不匹配'},403);
              ctx=await this.resolveContext(storage,request);
              if(ctx instanceof Response)throw ctx;
              const denied=await this.applyVerdicts(storage,ctx,url,request.method,raw);
              if(denied)throw denied;
            }
            if(url.pathname.startsWith('/api/share/'))return await this.shareApi(storage,ctx,url,request,raw);
            const replay = new Request(request.url, { method: request.method, headers: request.headers, body: raw });
            const response = await app.fetch(replay, { ...this.env, __storage: storage,
              __requestCf: request.cf, __requestIp: request.headers.get("CF-Connecting-IP") || "", __adb:this.adb,
              __adbTunnel:this.adbTunnel,__media:this.media,__desktop:this.desktop,__ctx:ctx });
            if (!response.ok) throw response;
            if(url.pathname==='/api/devices'&&request.method==='GET')return await this.decorateDeviceList(storage,ctx,response);
            return response;
          });
        } catch (error) {
          if (error instanceof Response) return error;
          console.error("store_request_failed", request.method, url.pathname, error?.message);
          if (isQuotaError(error)) return quotaUnavailable();
          return json({ ok: false, msg: "设备数据保存失败" }, 503);
        }
      });
    }
    const key = decodeURIComponent(url.pathname.slice(1));
    if (request.method === "GET") {
      const v = await this.ctx.storage.get(key);
      return new Response(JSON.stringify(v === undefined ? null : v), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    return this.rawStore(request,key);
  }
  async rawStore(request,key){
    if (request.method === "GET") {
      const v = await this.ctx.storage.get(key);
      return new Response(JSON.stringify(v === undefined ? null : v), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    if (request.method === "PUT") {
      if(panelGroup(key)&&await this.ctx.storage.get('panel_kv_authority'))return json({ok:false,msg:'配置正在切换到KV，请稍后重试'},503);
      const v = await request.json();
      await this.ctx.storage.put(key, v);
      if(panelKey(key))this.events.changed();
      return new Response("{\"ok\":true}", {
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
    return new Response("{\"ok\":false}", { status: 405 });
  }
}

// ---------- 单设备分享：上下文、范围裁决与分享接口（挂到 ElfStore 原型，避免改动类体） ----------
ElfStore.prototype.resolveContext=async function(storage,request){
  const share=await shareValidate(storage,shareCookieToken(request));
  if(share)return share;
  const authEnv=await storage.get('panel_kv_authority')?{...this.env,PANEL_KV_ENABLED:'1'}:this.env;
  const auth=await handleAdminAuth(storage,authEnv,new Request('https://elf-store/__auth/session',{headers:request.headers}));
  return auth.ok?{kind:'admin'}:auth;
};
ElfStore.prototype.applyVerdicts=async function(storage,ctx,url,method,raw){
  const verdict=shareVerdict(ctx,url.pathname,method,url,raw);
  if(verdict)return authJson({ok:false,msg:verdict.msg},verdict.status);
  if(ctx.kind==='admin'){
    const targetId=requestDeviceId(url.pathname,method,url,raw);
    if(targetId&&await shareObserverLocked(storage,targetId)){
      const denied=observerVerdict(url.pathname,method,raw);
      if(denied)return authJson({ok:false,msg:denied.msg,share_locked:true},denied.status);
      if(url.pathname==='/api/devices/update'){let body=null;try{body=JSON.parse(raw||'{}');}catch{}const check=sanitizeDeviceUpdate(body);if(!check||check.error)return authJson({ok:false,msg:check?.error||'请求无效'},400);}
    }
  }
  return null;
};
// 实时会话路由在事务外处理：单独过门（阻塞式串行读取分享会话）。
ElfStore.prototype.panelGate=async function(request,url){
  if(isMachineRoute(url.pathname,request.method))return {kind:'machine'};
  if(!trustedOrigin(request))return authJson({ok:false,msg:'请求来源不匹配'},403);
  const raw=request.method==='GET'?undefined:await request.clone().text();
  return this.ctx.blockConcurrencyWhile(async()=>{
    // 这些路由的管理员鉴权已在外层 Worker 完成，这里只区分身份并做范围裁决，
    // 不再重复做一次管理员校验：DO 与外层的鉴权模式可能不同，重复校验会误判为未登录。
    const share=await shareValidate(this.ctx.storage,shareCookieToken(request));
    const ctx=share||{kind:'admin'};
    const denied=await this.applyVerdicts(this.ctx.storage,ctx,url,request.method,raw);
    return denied||ctx;
  });
};
// 新独立登录/会话结束时按归属关闭该设备上其他登录建立的实时会话。
ElfStore.prototype.closeOwned=function(deviceId,keep){
  for(const s of this.media.sessions.values())if(s.deviceId===deviceId&&!sameOwner(s.owner,keep))this.media.close(s,'设备已由其他登录接管');
  for(const s of this.adb.sessions.values())if(s.deviceId===deviceId&&!sameOwner(s.owner,keep))this.adb.close(s,'设备已由其他登录接管');
  for(const s of this.adbTunnel.sessions.values())if((s.deviceId||s.device?.id)===deviceId&&!sameOwner(s.owner,keep))this.adbTunnel.close(s,'admin_closed',1000);
  for(const s of this.desktop.sessions.values())if(s.deviceId===deviceId&&!sameOwner(s.owner,keep))this.desktop.close(s,'设备已由其他登录接管');
};
ElfStore.prototype.decorateDeviceList=async function(storage,ctx,response){
  const body=await response.json();
  if(ctx.kind==='share'){
    body.devices=(body.devices||[]).filter(d=>d.id===ctx.device_id);body.unpaired=[];body.share=true;
    for(const d of body.devices)d.share_locked=false;
  }else for(const d of body.devices||[]){d.share_locked=await shareObserverLocked(storage,d.id);if(d.share_locked)d.adb_observable=this.adb.observeStatus(d.id).active;}
  // 独立页与总后台都要看到「MCP 使用中」，两个提示可以同时出现。
  for(const d of body.devices||[])d.mcp_session=mcpDeviceSession(mcpSessions,d.id);
  return json(body);
};
ElfStore.prototype.shareApi=async function(storage,ctx,url,request,raw){
  const origin='https://'+new URL(this.env.ELF_BASE_URL||'https://v.elfradio.net').host;
  const method=request.method;let body={};if(raw){if(raw.length>8192)return json({ok:false,msg:'请求过大'},400);try{body=JSON.parse(raw);}catch{return json({ok:false,msg:'请求格式错误'},400);}}
  const withUrl=l=>({...l,url:shareUrl(origin,l.token)});
  try{
    if(url.pathname==='/api/share/login'&&method==='POST'){
      const peer=request.headers.get('CF-Connecting-IP')||'local';
      const result=await shareLogin(storage,{token:body.token,password:body.password,peer});
      // 需要密码/密码错误用 200 返回，避免页面的 401 拦截把它当成会话失效。
      if(!result.ok)return json({ok:false,msg:result.msg,needs_password:!!result.needs_password},result.status===401?200:result.status);
      const me={kind:'share',session_id:result.session_id,generation:result.generation};
      this.closeOwned(result.device_id,me);
      if(result.kicked)this.events.revoke(result.device_id,result.kicked.session_id,'kicked');else this.events.changed();
      const device=(await loadDevices({...this.env,__storage:storage})).find(d=>d.id===result.device_id);
      return json({ok:true,device_id:result.device_id,device_name:device?.name||'',session_id:result.session_id},200,{'Set-Cookie':shareCookie(result.cookie,30*86400)});
    }
    if(url.pathname==='/api/share/logout'&&method==='POST'){
      if(ctx?.kind==='share'){await shareLogout(storage,shareCookieToken(request));this.closeOwned(ctx.device_id,{kind:'admin'});this.events.revoke(ctx.device_id,ctx.session_id,'logout');}
      return json({ok:true},200,{'Set-Cookie':shareCookie('',0)});
    }
    if(url.pathname==='/api/share/session'&&method==='GET'){
      if(ctx?.kind!=='share')return json({ok:true,kind:ctx?.kind||'none'});
      const device=(await loadDevices({...this.env,__storage:storage})).find(d=>d.id===ctx.device_id);
      return json({ok:true,kind:'share',device_id:ctx.device_id,device_name:device?.name||'',login_at:ctx.login_at,link_token:ctx.link_token});
    }
    const deviceId=method==='GET'?url.searchParams.get('device_id'):body.device_id;
    if(url.pathname==='/api/share/links'&&method==='GET'){
      if(!deviceId)return json({ok:false,msg:'设备编号无效'},400);
      const list=await shareListLinks(storage,deviceId);
      return json({ok:true,links:list.links.map(withUrl),session:list.session,current_session_id:ctx?.kind==='share'?ctx.session_id:null,server_time:Date.now()});
    }
    if(url.pathname==='/api/share/links'&&method==='POST'){
      const device=(await loadDevices({...this.env,__storage:storage})).find(d=>d.id===deviceId);
      if(!device)return json({ok:false,msg:'未找到设备'},404);
      const ttlMs=ttlFromInput(body.ttl);
      const {link}=await shareCreateLink(storage,{deviceId,ttlMs,password:body.password||null,source:ctx?.kind==='share'?'share':'admin'});
      this.events.changed();
      return json({ok:true,link:withUrl({token:link.token,created_at:link.created_at,expires_at:link.expires_at,has_password:!!link.password,source:link.source})});
    }
    if(url.pathname==='/api/share/links/update'&&method==='POST'){
      const link=await shareUpdateLink(storage,{token:body.token,password:body.password,ttl:body.ttl},ctx);
      this.events.changed();
      return json({ok:true,link:withUrl(link)});
    }
    if(url.pathname==='/api/share/links/delete'&&method==='POST'){
      const token=normalizeToken(body.token);if(!token)return json({ok:false,msg:'链接无效'},400);
      const link=await storage.get('share/link/'+token);
      const result=await shareRevokeLink(storage,token,ctx);
      // 收回访问就一起收回钥匙：否则链接没了，由它生成的 MCP 令牌还能继续操作这台设备。
      if(link?.device_id)await mcpRevokeByLink(storage,link.device_id,token);
      if(result.kicked&&link){this.closeOwned(link.device_id,{kind:'admin'});this.events.revoke(link.device_id,result.kicked.session_id,'revoked');}else this.events.changed();
      return json({ok:true,kicked:!!result.kicked});
    }
    return json({ok:false,msg:'接口不存在'},404);
  }catch(error){return json({ok:false,msg:error.message},400);}
};

// singleStoreRead / storeAuthenticates 由 route-table.js 派生（store:'read' / store:'auth'）。

// 数据找回期间的临时机器凭证：仅对旧存储找回接口生效，删除 MIGRATION_TOKEN 密钥后即失效。
async function migrationTokenOk(env,request,pathname){
  if(pathname!=='/api/admin/legacy-store')return false;
  const expected=String(env.MIGRATION_TOKEN||''),given=String(request.headers.get('X-Migration-Token')||'');
  if(expected.length<32||expected.length!==given.length)return false;
  const enc=new TextEncoder();
  return crypto.subtle.timingSafeEqual(enc.encode(expected),enc.encode(given));
}

// KV 模式的登录走一趟 DO，让失败计数落盘（admin-auth.js loginThrottle 的 auth/failures），
// 实例回收不再清零。DO 额度冷却期内、或这一趟本身撞上额度，退回实例内计数——
// 登录不能因为 DO 不可用而失灵，那是额度耗尽时唯一还能进面板的门。
async function kvLogin(env, request) {
  const text = await request.text();
  if (env.ELF_DO && Date.now() >= (quotaCooldown.get(env.ELF_DO) || 0)) {
    try {
      const headers = new Headers(request.headers); headers.delete('Content-Length');
      const viaStore = await elfDoStub(env).fetch(new Request('https://elf-store/__auth/login', { method: 'POST', headers, body: text }));
      if (viaStore.status !== 503) return viaStore;
    } catch (error) { if (isQuotaError(error)) markQuotaUnavailable(env); else console.error('login_store_unavailable', error?.message); }
  }
  let body = {}; try { body = JSON.parse(text) || {}; } catch {}
  return adminRpc(env, request, 'login', body);
}
const quotaCooldown=new WeakMap();
function isQuotaError(error){return /Exceeded allowed (volume of requests|rows (written|read)|storage)[^.]*Durable Objects free tier/i.test(error?.message||'');}
function markQuotaUnavailable(env){const now=Date.now(),reset=(Math.floor(now/86400000)+1)*86400000;quotaCooldown.set(env.ELF_DO||env,Math.min(now+60000,reset));}
const DEVICES_SNAPSHOT_KEY='panel/cache/devices-snapshot';
// 每 5 分钟把设备列表写入 KV；DO 额度耗尽时列表仍可只读查看。
async function refreshDevicesSnapshot(env,stub){
  if(!stub||!env.SUB_STORE_KV?.put)return;
  const response=await stub.fetch('https://elf-store/__snapshot');
  if(!response.ok)throw Error('snapshot '+response.status);
  await env.SUB_STORE_KV.put(DEVICES_SNAPSHOT_KEY,await response.text());
}
async function devicesSnapshotResponse(env,request){
  if(!trustedOrigin(request))return null;
  const session=await adminRpc(env,request,'session');
  if(!session.ok)return session;
  const raw=await env.SUB_STORE_KV?.get(DEVICES_SNAPSHOT_KEY);
  if(!raw)return null;
  return new Response(raw,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Elf-Read-Only':'quota'}});
}
function quotaUnavailable(){
  const now=Date.now(),reset=(Math.floor(now/86400000)+1)*86400000;
  return authJson({ok:false,code:'storage_quota_exceeded',msg:'服务器额度暂时用尽，正在等待恢复',retry_at:reset},503,{'Retry-After':String(Math.max(1,Math.min(900,Math.ceil((reset-now)/1000))))});
}

// Worker 自己渲染的那几页（分享页、结束页、MCP 说明）与静态页面用同一套安全头；
// 静态页面那份在 build-static-assets.mjs 的 _headers 里，两处要保持一致。
const HTML_SECURITY_HEADERS = Object.freeze({
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy-Report-Only": "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdn.tailwindcss.com; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; img-src 'self' data: blob: https://*.tile.openstreetmap.org https://cdn.jsdelivr.net; font-src 'self' data:; connect-src 'self' https: wss:; worker-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"
});

const app = {
  async scheduled(event, env, ctx) {
    // 用量采集独立于设备 DO；设备存储额度耗尽也不能阻止统计更新。
    const usage=scheduleCfUsage(event,env,ctx);
    try {
      const stub=elfDoStub(env);
      const minute=Math.floor(Number(event.scheduledTime ?? 0)/60000);
      // 数据保留清理整点跑一次：每次最多 400 个键，存量分日清完，稳态占写入额度约 3%。
      const jobs=[runRecovery,cleanupFiles,...(minute%5===0?[refreshDevicesSnapshot]:[]),...(minute%15===0?[cleanupPhotos,cleanupReturns,cleanupRecordings]:[]),...(minute%60===0?[runRetention]:[])];
      for(const work of jobs) {
        try { await work(env,stub); } catch(error) {
          console.error('scheduled_task_failed',work.name);
          if(isQuotaError(error)){markQuotaUnavailable(env);break;}
        }
      }
    } finally { await usage; }
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method;
    env={...env,__panelReads:{}};
    if(pathname==='/terminal.js'||pathname==='/terminal.css')return new Response(pathname.endsWith('.js')?terminalScript:terminalCss,{headers:{'Content-Type':pathname.endsWith('.js')?'application/javascript; charset=utf-8':'text/css; charset=utf-8','Cache-Control':'public, max-age=3600'}});
    if(pathname==='/file-hash.js')return new Response(fileHashSource,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=3600'}});

    if(pathname==='/panel-events.js')return new Response(panelEventsSource,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-cache'}});
    if(pathname==='/panel-lifecycle.js')return new Response(panelLifecycleSource,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-cache'}});
    if(pathname==='/cf-usage.js')return new Response(cfUsageClientSource,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-cache'}});
    if (pathname === "/admin-session.js") {
      return new Response(adminSessionSource, { headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-store" } });
    }
    if(!env.__storage && singleStoreRead(pathname,method)) {
      const stub=elfDoStub(env);return stub?stub.fetch(request):authJson({ok:false,msg:'设备存储不可用'},503);
    }
    // /api/mcp 自带 Bearer 令牌，算机器路由，不走管理员会话，直接落 DO。
    if(!env.__storage && pathname==='/api/mcp') {
      const stub=elfDoStub(env);return stub?stub.fetch(request):json({ok:false,msg:'设备存储不可用'},503);
    }
    if (!env.__storage && pathname.startsWith("/api/") && !isMachineRoute(pathname, method)) {
      // 路径根本没注册就不是鉴权问题，别拿「请先登录」去答一个不存在的接口。
      if (unknownDeviceRoute(pathname)) return authJson({ ok: false, msg: "接口不存在" }, 404);
      if (!trustedOrigin(request)) return authJson({ ok: false, msg: "请求来源不匹配" }, 403);
      const action = { "/api/login": "login", "/api/logout": "logout", "/api/session": "session" }[pathname];
      if (action) {
        if (method !== (action === "session" ? "GET" : "POST")) return authJson({ ok: false }, 405);
        return action==='login'&&panelEnabled(env)?kvLogin(env,request):adminRpc(env, request, action);
      }
      if(!storeAuthenticates(pathname,method)&&!(await migrationTokenOk(env,request,pathname))){
        const session = await adminRpc(env, request, "session");
        if (!session.ok) {
          if(!shareCookieToken(request))return session;
          // 分享会话由 DO 裁决；外层自处理的路由先取上下文。
          const stub=elfDoStub(env);const probe=stub?await (await stub.fetch('https://elf-store/__share/session',{headers:request.headers})).json().catch(()=>null):null;
          if(!probe?.ok)return session;
          env.__ctx=probe.context;
          const verdict=shareVerdict(probe.context,pathname,method,url,method==='GET'?undefined:await request.clone().text());
          if(verdict)return authJson({ok:false,msg:verdict.msg},verdict.status);
        }else if(method!=='GET'&&outerDeviceRoute(pathname)){
          const bodyText=await request.clone().text();const targetId=requestDeviceId(pathname,method,url,bodyText);
          const stub=targetId?elfDoStub(env):null;
          const locked=stub?await (await stub.fetch('https://elf-store/__share/locked?device_id='+encodeURIComponent(targetId))).json().catch(()=>({locked:false})):{locked:false};
          if(locked.locked){const denied=observerVerdict(pathname,method,bodyText);if(denied)return authJson({ok:false,msg:denied.msg,share_locked:true},denied.status);}
        }
      }
    }
    // 令牌管理的鉴权（管理员或分享，且分享只能碰自己那台）已在上面完成，这里只负责转发。
    if(!env.__storage && (pathname==='/api/elfremote/mcp-tokens'||pathname==='/api/elfremote/mcp-tokens/delete'||pathname==='/api/elfremote/mcp-tokens/release')) {
      const stub=elfDoStub(env);return stub?stub.fetch(request):json({ok:false,msg:'设备存储不可用'},503);
    }
    if(pathname==='/api/admin/legacy-store'){
      if(method!=='GET'&&method!=='POST')return authJson({ok:false},405);
      const stub=elfDoStub(env);if(!stub)return authJson({ok:false,msg:'设备存储不可用'},503);
      return stub.fetch('https://elf-store/__legacy_store'+url.search,{method,body:method==='POST'?await request.text():undefined});
    }
    if(pathname==='/api/cf-usage')return method==='GET'?cfUsageResponse(env):authJson({ok:false},405);
    if(pathname==='/api/admin/prepare-kv'&&method==='POST')return elfDoStub(env).fetch('https://elf-store/__panel_migrate',{method:'POST'});
    if (!env.__storage && (pathname==='/api/elfremote/file-download' || pathname==='/api/elfremote/files' || pathname.startsWith('/api/elfremote/files/'))) {
      const stub=elfDoStub(env);
      return stub?fileHttp(env,request,stub):json({ok:false,msg:'设备存储不可用'},503);
    }
    if(!env.__storage&&((pathname==='/api/elfremote/proxy-config'&&method==='POST')
      ||(method==='GET'&&/^\/api\/elfremote\/proxy-config\/[A-Za-z0-9-]{1,96}$/.test(pathname)))){
      const stub=elfDoStub(env);return stub?proxyConfigHttp(env,request,stub):json({ok:false,msg:'设备存储不可用'},503);
    }
    if(!env.__storage&&pathname==='/api/elfremote/releases/upload'&&method==='PUT'){
      try{
        // 上传方自带这份清单与签名（构建时随 APK 一起交付的 .sig）。
        // 服务端只做「签名是否有效、字节是否与清单相符」这类挡误操作的检查——
        // 真正的防线在设备上：装包前用内置公钥验清单签名、要求 APK 实际证书等于已安装证书、
        // 并拒绝过期清单。服务端失守之后它自己的任何检查都由攻击者说了算，所以不能指望这里。
        const encoded=request.headers.get('X-Elf-Manifest')||'',sig=request.headers.get('X-Elf-Signature')||'';
        if(encoded.length>12000||sig.length>2048)throw Error('清单过大');
        const raw=new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
        if(!await verifyUpdateSig(raw,sig))throw Error('清单签名无效');
        const manifest=JSON.parse(raw);validateReleaseManifest(manifest);
        const key=await streamReleaseApk(env,manifest,request),stub=elfDoStub(env);if(!stub)throw Error('设备存储不可用');
        const published=await stub.fetch('https://elf-store/__release',{method:'POST',body:JSON.stringify({manifest_raw:raw,signature:sig,apk_key:key,publish_only:request.headers.get('X-Elf-Publish-Only')==='1'})});
        if(published.ok)try{await stub.fetch('https://elf-store/__release_cleanup',{method:'POST'});}catch{console.error('release_cleanup_pending');}
        return published;
      }catch(error){return json({ok:false,msg:error.message},400);}
    }
    if(!env.__storage&&pathname==='/api/elfremote/media-recordings'){
      const stub=elfDoStub(env);return stub?recordingHttp(env,request,stub):json({ok:false},503);
    }
    if(!env.__storage&&pathname==='/api/elfremote/report-photo'){
      const stub=elfDoStub(env);return stub?photoHttp(env,request,stub):json({ok:false},503);
    }
    if(!env.__storage&&['/api/elfremote/file-return','/api/elfremote/file-return/received'].includes(pathname)){
      const stub=elfDoStub(env);return stub?returnHttp(env,request,stub):json({ok:false},503);
    }
    if(!env.__storage&&['/api/elfremote/releases/prune','/api/elfremote/releases'].includes(pathname)&&method==='POST'){
      const stub=elfDoStub(env);if(!stub)return json({ok:false},503);
      const response=await stub.fetch(request);if(!response.ok)return response;const result=await response.json();
      if(result.applied||pathname==='/api/elfremote/releases'){try{const cleaned=await stub.fetch('https://elf-store/__release_cleanup',{method:'POST'});if(!cleaned.ok)throw Error('清理失败');Object.assign(result,await cleaned.json());}catch{result.cleanup_pending=true;}}
      return json(result);
    }
    if (!env.__storage && isPushHttp(pathname)) {
      const stub = elfDoStub(env);
      if (!stub) return authJson({ ok: false, msg: "设备存储不可用" }, 503);
      return pushHttp(env, request, stub);
    }
    if (env.__storage && pathname === "/api/devices/status-request" && method === "GET") {
      return pushState(env.__storage, new Request("https://elf-store/__push/read", {
        method: "POST", body: JSON.stringify({device_id:url.searchParams.get("device_id")})
      }), () => loadDevices(env));
    }
    if (!env.__storage && (pathname.startsWith("/api/devices") || pathname === "/api/device-models"
        || pathname.startsWith("/api/elfremote/") || pathname.startsWith("/api/share/"))) {
      const stub = elfDoStub(env);
      if (!stub) return json({ ok: false, msg: "设备存储不可用" }, 503);
      if(method==='POST'&&pathname==='/api/elfremote/task-progress'){
        const response=await stub.fetch(request);if(!response.ok)return response;
        const result=await response.clone().json();
        if(result.task?.type==='send_file'&&result.task.state==='success'&&result.task.params?.transfer_id){
          try{await cleanupDeliveredFile(env,stub,result.task.params.transfer_id);}catch{console.error('file_cleanup_pending');}
        }
        return response;
      }
      if (method === "POST" && ["/api/elfremote/task","/api/elfremote/assign","/api/elfremote/adb/session",
          "/api/elfremote/adb-tunnel/session","/api/elfremote/media/session","/api/elfremote/desktop/session"].includes(pathname)) {
        const payload = await request.clone().json().catch(() => null);
        const saved = await stub.fetch(request);
        if (!saved.ok || !payload?.device_id) return saved;
        const result = await saved.json();
        if (result.duplicate && result.task && ["success","failed","rejected","expired"].includes(result.task.state)) return json(result,saved.status);
        try {
          const notified = await pushHttp(env, new Request(new URL("/api/devices/request-status", request.url), {
            method:"POST", headers:request.headers, body:JSON.stringify({device_id:payload.device_id})
          }), stub, {wakeKey:result.session_id?(pathname==='/api/elfremote/media/session'?'media:'+result.session_id
            :pathname==='/api/elfremote/adb/session'?'adb:'+result.session_id
            :pathname==='/api/elfremote/adb-tunnel/session'?'adb_tunnel:'+result.session_id
            :pathname==='/api/elfremote/desktop/session'?'desktop:'+result.session_id:undefined):undefined});
          const notice = await notified.json();
          result.notification = notice.request || null;
        } catch { result.notification = null; }
        return json(result, saved.status);
      }
      return stub.fetch(request);
    }
    if (pathname === "/api/devices/recovery" && method === "GET") return json({ok:true,run:await getStore(env,"report_recovery_run")});
    if (pathname === "/api/devices/traffic" && method === "GET") {
      try { return json(await queryDailyTraffic(env.__storage,url)); }
      catch(error) { return json({ok:false,msg:error.message},400); }
    }
    if(pathname==='/api/devices/trajectory-media'&&method==='GET'){
      try{return json(await queryTrajectoryMedia(env.__storage,url));}catch(error){return json({ok:false,msg:error.message},400);}
    }
    if (pathname === "/api/devices/history" && method === "GET") {
      try { return json(await queryLocationHistory(env.__storage, url)); }
      catch (error) { return json({ ok: false, msg: error.message }, 400); }
    }

    if (pathname === "/api/elfremote/task-log" && method === "GET") return downloadTaskLog(env,url);

    if (pathname === "/logo.png" || pathname === "/favicon.ico") {
      return logoResponse();
    }

    // 订阅下发：只有代理面板 Worker（s.elfradio.net）注册了这个模块，
    // 管理面板这边 proxyPanel 永远是 null，连同整页代码都不会被打包进来。
    if (proxyPanel && pathname.startsWith("/sub")) {
      return proxyPanel.handleSubscription(request, url, env);
    }

    // API 路由
    // 节点池的读写只属于代理面板，跟着页面一起搬去 proxy-panel.js。
    if (proxyPanel && pathname === "/api/data" && method === "GET") return proxyPanel.readSettings(env);
    if (proxyPanel && pathname === "/api/save" && method === "POST") return proxyPanel.saveSettings(env, request);
    // 电话管理、设备管理页的「全局设置」只改密码：代理面板所在的 Worker 被封时，这里仍是改密码的入口。
    if (pathname === "/api/admin/password" && method === "POST") {
      let data = null; try { data = await request.json(); } catch {}
      return changeAdminPassword(env, request, data);
    }

    if (pathname === "/api/devices/sip-directory" && method === "GET") {
      return json({ok:true,accounts:sipDirectory(await loadSipBundle(env))});
    }

    if (pathname === "/api/sip" && method === "GET") {
      const bundle = await loadSipBundle(env);
      const osaka = await fetchOsakaStatus(env);
      let status = osaka.status;
      if (status && status.bans) status = Object.assign({}, status, { bans: sipBanView(status.bans, bundle, ctx) });
      const geo = await geoForStatus(env, status);
      const config_rev = (await getStore(env, "sip_config_rev")) || 0;
      const applied_rev = (status && status.applied_rev) || 0;
      return json({
        ok: true,
        extensions: bundle.extensions,
        groups: bundle.groups,
        gateways: bundle.gateways,
        status,
        geo,
        stale: isSipStale(status) || !!osaka.err,
        sync: {
          config_rev,
          applied_rev,
          pending: Number(config_rev) !== Number(applied_rev),
          error: (status && status.apply_error) || osaka.err || ""
        }
      }, 200, { "Cache-Control": "no-store" });
    }

    if (pathname === "/api/sip/ban" && method === "POST") {
      try {
        const data = await request.json();
        if (!/^[0-9]{3,6}$/.test(String(data.ext || "")) || !["ban", "unban"].includes(data.action) || typeof data.ip !== "string") {
          return json({ok:false,msg:"无效封禁操作"},400);
        }
        const bundle = await loadSipBundle(env);
        if (!bundle.extensions.some(x => String(x.ext) === String(data.ext))) return json({ok:false,msg:"分机不存在"},404);
        const response = await fetch("https://api.elfradio.net/api/sip/ban", {
          method:"POST", headers:{"Content-Type":"application/json","X-Heartbeat-Token":await heartbeatToken(env)},
          body:JSON.stringify({ext:String(data.ext),action:data.action,ip:data.ip}),
          signal:AbortSignal.timeout(15000)
        });
        const result = await response.json();
        return json(result,response.status);
      } catch {
        return json({ok:false,msg:"无法确认服务器操作结果，请刷新封禁状态后重试"},502);
      }
    }

    if (pathname === "/api/sip/firewall" && method === "POST") {
      try {
        const data = await request.json();
        const ip = typeof data.ip === "string" ? data.ip.trim() : "";
        if (data.action !== "unban" || !/^(?:\d{1,3}(?:\.\d{1,3}){3}|[0-9a-fA-F:]{2,39})$/.test(ip)) {
          return json({ok:false,msg:"无效防火墙操作"},400);
        }
        const response = await fetch("https://api.elfradio.net/api/sip/firewall", {
          method:"POST", headers:{"Content-Type":"application/json","X-Heartbeat-Token":await heartbeatToken(env)},
          body:JSON.stringify({action:"unban",ip}),
          signal:AbortSignal.timeout(15000)
        });
        const result = await response.json();
        return json(result,response.status);
      } catch {
        return json({ok:false,msg:"无法确认服务器操作结果，请刷新防火墙状态后重试"},502);
      }
    }

    if (pathname === "/api/sip/live" && method === "GET") {
      const osaka = await fetchOsakaStatus(env, true);
      let status = osaka.status;
      if (status) {
        status = Object.assign({}, status);
        delete status.cdr;
        delete status.history;
        if (status.bans) status.bans = sipBanView(status.bans, await loadSipBundle(env), ctx);
      }
      return json({
        ok: true,
        status,
        stale: isSipStale(status) || !!osaka.err,
        sync: {
          applied_rev: (status && status.applied_rev) || 0,
          error: (status && status.apply_error) || osaka.err || ""
        }
      }, 200, { "Cache-Control": "no-store" });
    }

    if (pathname === "/api/sip/pull" && method === "GET") {
      const token = request.headers.get("X-Heartbeat-Token") || "";
      const expected = await heartbeatToken(env);
      if (!expected || token !== expected) {
        return json({ ok: false, msg: "heartbeat token 无效" }, 401);
      }
      const config_rev = (await getStore(env, "sip_config_rev")) || 0;
      const applied = parseInt(url.searchParams.get("applied") || "0", 10) || 0;
      const pending = Number(config_rev) !== Number(applied);
      const resp = { ok: true, config_rev, applied_rev: applied, pending };
      if (pending) {
        const bundle = await loadSipBundle(env);
        resp.extensions = withPasswords(bundle.extensions, bundle.secrets);
        resp.groups = bundle.groups;
        resp.gateways = withPasswords(bundle.gateways, bundle.secrets);
      }
      return json(resp);
    }

    if (pathname === "/api/sip/save" && method === "POST") {
      try {
        const data = await request.json();
        if (!Array.isArray(data.extensions) || !Array.isArray(data.groups) || !Array.isArray(data.gateways)) {
          return json({ ok: false, msg: "extensions、groups、gateways 都必须是数组" }, 400);
        }
        const secrets = Object.assign({}, (await getStore(env, "sip_secrets")) || {});
        const gwSet = {};
        const gateways = [];
        for (let i = 0; i < data.gateways.length; i++) {
          const src = data.gateways[i] || {};
          const ext = String(src.ext || "").trim();
          if (!/^[0-9]{3,6}$/.test(ext)) {
            return json({ ok: false, msg: "网关分机号必须是 3 到 6 位数字" }, 400);
          }
          if (gwSet[ext]) return json({ ok: false, msg: "网关分机号重复: " + ext }, 400);
          gwSet[ext] = true;
          const item = publicGateway(src, secrets);
          if (src.password) secrets[ext] = String(src.password);
          if (src.clear_password) delete secrets[ext];
          gateways.push(stripSecretFlag(item));
        }
        if (!gateways.length) {
          return json({ ok: false, msg: "至少需要一个网关账户" }, 400);
        }
        const groups = symmetrizeGroups((data.groups || []).map(publicGroup).filter(function (g) { return !!g.id; }));
        const groupIds = {};
        for (let i = 0; i < groups.length; i++) groupIds[groups[i].id] = true;
        const cleaned = [];
        const extSet = {};
        for (let i = 0; i < data.extensions.length; i++) {
          const src = data.extensions[i] || {};
          const ext = String(src.ext || "").trim();
          if (!/^[0-9]{3,6}$/.test(ext)) {
            return json({ ok: false, msg: "分机号必须是 3 到 6 位数字" }, 400);
          }
          if (gwSet[ext]) return json({ ok: false, msg: "分机号与网关重复: " + ext }, 400);
          if (extSet[ext]) return json({ ok: false, msg: "分机号重复: " + ext }, 400);
          extSet[ext] = true;
          const item = publicExtension(src, secrets);
          if (item.group_id && !groupIds[item.group_id]) item.group_id = "";
          if (src.password) secrets[ext] = String(src.password);
          if (src.clear_password) delete secrets[ext];
          cleaned.push(stripSecretFlag(item));
        }
        for (let i = 0; i < groups.length; i++) {
          if (groups[i].gateway && !gwSet[groups[i].gateway]) groups[i].gateway = "";
        }
        const gwFwdErr = validateGatewayForwards(gateways, cleaned);
        if (gwFwdErr) return json({ ok: false, msg: gwFwdErr }, 400);
        const keep = Object.assign({}, gwSet, extSet);
        Object.keys(secrets).forEach(function (k) { if (!keep[k]) delete secrets[k]; });
        const prevRev = (await getStore(env, "sip_config_rev")) || 0;
        const patch={sip_extensions:cleaned,sip_groups:groups,sip_gateways:gateways,sip_secrets:secrets,sip_config_rev:prevRev+1};
        if(panelEnabled(env))await panelWrite(env,patch);else for(const [key,value] of Object.entries(patch))await setStore(env,key,value);
        return json({ ok: true, config_rev: prevRev + 1 });
      } catch(e) {
        return json({ ok: false, msg: e.message }, 400);
      }
    }

    if (pathname === "/api/device-models" && method === "GET") {
      return json({ ok: true, models: await loadDeviceModels(env) });
    }
    if (pathname === "/api/device-models" && method === "POST") {
      return handleDeviceModelSave(env, request);
    }
    if (pathname === "/api/devices" && method === "GET") {
      const models=await loadDeviceModels(env),registered=await loadDevices(env);
      const devices = await loadDevicesHydrated(env,models,registered);
      const enrollRows = Object.entries(purgeEnrolls(await loadEnrolls(env), Date.now()))
        .filter(([, row]) => row && !row.paired && !registered.some(d => d.token_sha256 === row.token_sha256));
      const unpaired = [];
      for (const [code, row] of enrollRows) {
        if (await enrollTokenRetired(env, row)) continue;
        unpaired.push([code, row]);
      }
      const unpairedList = unpaired
        .map(([code, row]) => ({ name: row.device_name || row.model_hint || "未命名设备",
          pairable: Date.parse(row.expires_at) > Date.now(),
          app_version: row.app_version, last_seen: row.last_seen || row.created_at,
          model_hint: row.model_hint, expires_at: row.expires_at }));
      return json({ ok: true, devices, unpaired: unpairedList, models, refresh_after_ms:panelRefreshDelay(registered,unpairedList) });
    }
    if (pathname === "/api/devices" && method === "POST") {
      return handleDeviceCreate(env, request);
    }
    if (pathname === "/api/devices/update" && method === "POST") {
      return handleDeviceUpdate(env, request);
    }
    if (pathname === "/api/devices/delete" && method === "POST") {
      return handleDeviceDelete(env, request);
    }
    if (pathname === "/api/devices/enroll" && method === "POST") {
      return handleDeviceEnroll(env, request);
    }
    if (pathname === "/api/devices/enroll-status" && method === "GET") {
      return handleDeviceEnrollStatus(env, url);
    }
    if (pathname === "/api/devices/report" && method === "POST") {
      return handleDeviceReport(env, request);
    }
    if (pathname === "/api/devices/proxy-config/offer" && method === "POST") {
      return handleProxyConfigOffer(env, request);
    }
    if (pathname === "/api/devices/media-native/offer" && method === "POST") {
      return handleMediaNativeOffer(env, request);
    }
    if (pathname === "/api/devices/share-link" && method === "POST") {
      try{
        const data=await request.json();
        const deviceId=String(data.device_id||'').trim(),token=String(data.token||'');
        if(!deviceId||!token)return json({ok:false,msg:'缺少设备凭证'},400);
        const matched=(await loadDevices(env)).find(d=>d.id===deviceId);
        if(!matched)return json({ok:false,pairing_required:true,msg:'设备已解除配对'},404);
        if(!matched.token_sha256||matched.token_sha256!==await sha256Hex(token))return json({ok:false,msg:'设备凭证无效'},401);
        if(matched.enabled===false)return json({ok:false,msg:'设备已停用'},403);
        const requestId=typeof data.request_id==='string'&&/^[A-Za-z0-9_.:-]{1,96}$/.test(data.request_id)?data.request_id:null;
        const {link,duplicate}=await shareCreateLink(env.__storage,{deviceId,ttlMs:ttlFromInput(undefined),source:'device',requestId});
        const origin='https://'+new URL(env.ELF_BASE_URL||'https://v.elfradio.net').host;
        return json({ok:true,duplicate,token:link.token,url:shareUrl(origin,link.token),expires_at:link.expires_at,qr_text:shareUrl(origin,link.token).toUpperCase()});
      }catch(error){return isQuotaError(error)?json({ok:false,msg:'云端额度已用尽，请稍后再试'},503):json({ok:false,msg:'链接生成失败'},400);}
    }
    if(pathname==='/api/elfremote/releases/prune'&&method==='POST'){
      try{const data=await request.json(),read=k=>getStore(env,k),devices=await loadDevices(env);
        if(data.action==='retry')return json({ok:true,applied:true});
        if(!['plan','apply'].includes(data.action))return json({ok:false,msg:'清理操作无效'},400);
        const plan=data.action==='apply'?await retireReleases(env.__storage,read,devices,data.digest):await releaseRetentionPlan(read,devices);
        return json({ok:true,applied:data.action==='apply',...plan});
      }catch(e){return json({ok:false,msg:e.message},409);}
    }
    if (pathname === "/api/elfremote/releases" && method === "POST") {
      return handleElfReleasePublish(env, request);
    }
    if (pathname === "/api/elfremote/releases" && method === "GET") {
      return handleElfReleaseList(env,url);
    }
    if (pathname === "/api/admin/store-size" && method === "GET") {
      return handleStoreSize(env);
    }
    if (pathname === "/api/admin/health" && method === "GET") {
      return handleAdminHealth(env);
    }
    if (pathname === "/api/mcp" && (method === "POST" || method === "DELETE")) {
      return handleMcp(env, request, method);
    }
    if (pathname === "/api/elfremote/mcp-tokens" && (method === "GET" || method === "POST")) {
      return handleMcpTokens(env, request, url, method);
    }
    if (pathname === "/api/elfremote/mcp-tokens/delete" && method === "POST") {
      return handleMcpTokenDelete(env, request);
    }
    if (pathname === "/api/elfremote/mcp-tokens/release" && method === "POST") {
      return handleMcpRelease(env, request);
    }
    if (pathname === "/api/elfremote/assign" && method === "POST") {
      return handleElfAssign(env, request);
    }
    if (pathname === "/api/elfremote/update-progress" && method === "POST") {
      return handleElfUpdateProgress(env, request);
    }
    if (pathname === "/api/elfremote/task" && method === "POST") {
      return handleElfEnqueueTask(env, request);
    }
    if (pathname === "/api/elfremote/tasks" && method === "GET") {
      const device = (await loadDevices(env)).find(d => d.id === url.searchParams.get("device_id"));
      if (!device) return json({ok:false,msg:"未找到该设备"},404);
      const id = url.searchParams.get("task_id");
      if (id) {
        const task = await findRepairTask(env.__storage, device, id);
        return task ? json({ok:true,task:publicRepair(task)}) : json({ok:false,msg:"未找到该任务"},404);
      }
      return json({ok:true,tasks:[device.safety_task,device.task,...await repairHistory(env.__storage,device.id)].filter(Boolean).map(publicRepair)});
    }
    if (pathname === "/api/elfremote/task-progress" && method === "POST") {
      return handleElfTaskProgress(env, request);
    }
    if (pathname.startsWith("/api/elfremote/apk/") && method === "GET") {
      return handleElfApk(env, pathname);
    }
    if (pathname === "/api/devices/pair" && method === "POST") {
      return handleDevicePair(env, request);
    }
    if(pathname==="/fault-client.js")return new Response(faultClientSource,{headers:{"Content-Type":"application/javascript; charset=utf-8","Cache-Control":"no-store"}});
    if(pathname==="/evidence-client.js")return new Response(evidenceDataSource+'\n'+evidenceClientSource,{headers:{"Content-Type":"application/javascript; charset=utf-8","Cache-Control":"no-store"}});
    // MCP 说明：弹窗底部那个链接指到这里。用 <pre> 原样呈现，
    // 不引任何 Markdown 渲染库——这份文档的价值在内容，不在排版。
    if(pathname==="/mcp-guide"){
      const escaped=mcpGuide.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
      return new Response('<!doctype html><meta charset="utf-8"><title>elfRemote MCP 操作说明</title>'
        +'<style>body{margin:0;padding:28px;background:#0b1424;color:#e2e8f0;'
        +'font:14px/1.7 ui-monospace,Consolas,monospace}pre{white-space:pre-wrap;word-break:break-word;margin:0;max-width:900px}</style>'
        +'<pre>'+escaped+'</pre>',
        {headers:{...HTML_SECURITY_HEADERS,"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
    }
    if(pathname==="/share-client.js")return new Response(shareClientSource,{headers:{"Content-Type":"application/javascript; charset=utf-8","Cache-Control":"no-store"}});
    if(pathname==="/share-session.js")return new Response(shareSessionSource,{headers:{"Content-Type":"application/javascript; charset=utf-8","Cache-Control":"no-store"}});
    if(pathname==="/desktop-client.js")return new Response(desktopClientSource,{headers:{"Content-Type":"application/javascript; charset=utf-8","Cache-Control":"no-store"}});
    if(pathname==="/media-client.js")return new Response(mediaCapabilitiesSource+"\n"+mediaClientSource,{headers:{"Content-Type":"application/javascript; charset=utf-8","Cache-Control":"no-store"}});
    if (pathname === "/devices-client.js") {
      return new Response(devicesClientSource, {
        headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-store" }
      });
    }

    if (pathname === "/sip" || pathname === "/sip/") {
      return new Response(renderSipHtml(), {
        headers: {...HTML_SECURITY_HEADERS,"Content-Type": "text/html; charset=utf-8" }
      });
    }

    if (pathname === "/devices" || pathname === "/devices/") {
      return new Response(renderDevicesHtml(), {
        headers: {...HTML_SECURITY_HEADERS,"Content-Type": "text/html; charset=utf-8" }
      });
    }
    if (pathname === '/m/ended') return new Response(renderShareEndedHtml(url), {headers:{...HTML_SECURITY_HEADERS,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
    // 路径段大小写都收：设备本机二维码用的是整条链接的大写形式（二维码字母数字模式不收小写），
    // 扫出来就是 /M/<TOKEN>；只匹配小写会把扫码的人丢到普通管理后台登录页。
    if (/^\/[mM]\/[A-Za-z0-9]{12}$/.test(pathname)) {
      // 单设备管理页：同一份页面模板加分享上下文；GET 不登录、不踢人，由页面脚本显式提交登录。
      const token=(normalizeToken(pathname.slice(3))||'').toUpperCase();
      // 已删除/到期的链接直接进结束页，不再渲染设备页；探测失败（如额度问题）时照常渲染，由页面登录时再判定。
      try{const stub=elfDoStub(env);const probe=stub?await (await stub.fetch('https://elf-store/__share/link?token='+token)).json():null;if(probe&&probe.ok&&!probe.active)return new Response(renderShareEndedHtml(new URL('/m/ended?r=invalid',url)),{status:410,headers:{...HTML_SECURITY_HEADERS,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});}catch{}
      let html=renderDevicesHtml().replace('<meta name="elf-panel-version"','<meta name="elf-share" content="'+token+'"><meta name="elf-panel-version"').replace('<script src="/admin-session.js"><\/script>','<script src="/admin-session.js"><\/script><script src="/share-session.js"><\/script>');
      html=html.replace(/<a href="[^"]*" style="margin-left:\.6rem[^]*?设备管理<\/a>/,'<span id="shareDeviceName" style="margin-left:.6rem">设备</span><span class="share-brand-sub">elfRemote Manager</span>')
        .replace(/<div style="display:flex;align-items:center;gap:12px">[^]*?<button class="btn-gray" style="color:#f87171" onclick="logout\(\)">退出<\/button><\/div>/,'<div style="display:flex;align-items:center;gap:12px"><button class="btn-green" onclick="ElfShare.open()">设置</button><button class="btn-gray" style="color:#f87171" onclick="logout()">退出</button></div>')
        .replace(/<a href="\/" style="display:flex;align-items:center;gap:\.55rem;text-decoration:none;color:inherit">([^]*?)<span style="font-weight:700;font-size:1\.05rem;white-space:nowrap">elfRemote Manager<\/span><\/a>/,'<span style="display:flex;align-items:center;gap:.55rem">$1</span>');
      return new Response(html,{headers:{...HTML_SECURITY_HEADERS,"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"strict-origin-when-cross-origin"}});
    }

    if (pathname.startsWith("/api/")) return json({ ok: false, msg: "接口不存在" }, 404);
    // 首页：代理面板 Worker 渲染自己的节点页；管理面板没有首页，直接进设备管理。
    if (proxyPanel) return new Response(proxyPanel.renderHtml(), {
      headers: {...HTML_SECURITY_HEADERS,"Content-Type": "text/html; charset=utf-8" }
    });
    return Response.redirect(new URL("/devices", url).toString(), 302);
  }
};
// 从被封禁的旧 Worker 转移过来的 ElfStore 命名空间，只用于数据找回，代码与 ElfStore 相同。
export class ElfStoreLegacy extends ElfStore {}

// 代理角色放行的路径见 route-table.js（PROXY_ROLE_PATHS）；这里转口一份，worker-proxy.js 与测试都从本文件取。
export { PROXY_ROLE_PATHS };
export function proxyRoleBlocked(env, pathname) {
  if (env?.PANEL_ROLE !== 'proxy') return false;
  return !pathname.startsWith('/sub') && !PROXY_ROLE_PATHS.includes(pathname);
}

export default {
  ...app,
  async fetch(request,env,ctx){
    const path=new URL(request.url).pathname;
    // 角色闸门要放在最前面：被挡掉的路径连存储都不该碰。
    if(proxyRoleBlocked(env,path))return new Response('Not Found',{status:404});
    const independent=panelEnabled(env)&&KV_INDEPENDENT.has(path);
    const snapshotRead=path==='/api/devices'&&request.method==='GET';
    // 冷却期内一律不再触碰 DO：设备列表改用 KV 快照只读应答，其余直接 503，避免额度耗尽后继续消耗。
    if(path.startsWith('/api/')&&!independent&&Date.now()<(quotaCooldown.get(env.ELF_DO||env)||0)){
      if(snapshotRead&&env.SUB_STORE_KV){
        try{const fallback=await devicesSnapshotResponse(env,request);if(fallback)return fallback;}
        catch(error){console.error('devices_snapshot_failed',error?.message);}
      }
      return quotaUnavailable();
    }
    let response;
    try{response=await app.fetch(request,env,ctx);}
    catch(error){if(!isQuotaError(error))throw error;markQuotaUnavailable(env);response=quotaUnavailable();}
    if(snapshotRead&&response.status===503&&env.SUB_STORE_KV){
      try{const fallback=await devicesSnapshotResponse(env,request);if(fallback)return fallback;}
      catch(error){console.error('devices_snapshot_failed',error?.message);}
    }
    return response;
  }
};

function defaultSipExtensions() {
  const rows = [
    ["101", "Yealink 1", true, true],
    ["102", "Yealink 2", true, false],
    ["103", "Ricky Song", true, false],
    ["104", "Pixel 5", true, false],
    ["105", "D31-Chengdu", true, false],
    ["106", "iPhone XR", true, false],
    ["107", "JiMaMu", true, false],
    ["108", "Elvin Sydney", true, false],
    ["201", "D22-BB", true, false],
    ["202", "D22-JJ", true, false],
    ["203", "H13", true, false]
  ];
  return rows.map(function (r) {
    return publicExtension({
      ext: r[0],
      name: r[1],
      outbound: r[2],
      sms: r[3]
    }, {});
  });
}

function defaultSipGateways() {
  return [publicGateway({
    ext: "300",
    name: "Pixel3 GSM Gateway",
    public_number: "",
    inbound_fwd: "101",
    sms_fwd: "101"
  }, {})];
}

function publicExtension(x, secrets) {
  const ext = String((x && x.ext) || "").trim();
  const ring = parseInt(x && x.ringtimer, 10);
  return {
    ext: ext,
    name: String((x && x.name) || "").trim(),
    outbound: (x && x.outbound) !== false,
    sms: (x && x.sms) != null ? !!x.sms : ext === "101",
    group_id: String((x && x.group_id) || "").trim(),
    cf: String((x && x.cf) || "").trim(),
    cf_busy: String((x && x.cf_busy) || "").trim(),
    cf_noreply: String((x && x.cf_noreply) || "").trim(),
    ringtimer: ring > 0 ? ring : 60,
    has_password: !!(secrets && secrets[ext])
  };
}

function validateGatewayForwards(gateways, extensions) {
  const byExt = {};
  for (let i = 0; i < extensions.length; i++) byExt[String(extensions[i].ext)] = extensions[i];
  for (let i = 0; i < gateways.length; i++) {
    const g = gateways[i];
    const inn = String(g.inbound_fwd || "").trim();
    const sms = String(g.sms_fwd || "").trim();
    if (inn && !byExt[inn]) return "呼入转发目标不是内网分机: " + inn;
    if (sms && !byExt[sms]) return "短信转发目标不是内网分机: " + sms;
    if (inn && sms && inn !== sms) {
      const g1 = String(byExt[inn].group_id || "");
      const g2 = String(byExt[sms].group_id || "");
      if (g1 !== g2) return "网关 " + g.ext + " 的呼入和短信转发必须在同一通话组";
    }
    if (sms && !byExt[sms].sms) return "短信转发目标分机 " + sms + " 需要先打开短信权限";
  }
  return "";
}

function publicGateway(x, secrets) {
  const ext = String((x && x.ext) || "").trim();
  return {
    ext: ext,
    name: String((x && x.name) || "").trim(),
    public_number: String((x && x.public_number) || "").trim(),
    inbound_fwd: String((x && x.inbound_fwd) || "").trim(),
    sms_fwd: String((x && x.sms_fwd) || "").trim(),
    has_password: !!(secrets && secrets[ext])
  };
}

function publicGroup(x) {
  const pol = (x && x.internal) || "self";
  const internal = (pol === "peers" || pol === "all" || pol === "self") ? pol : "self";
  const peers = Array.isArray(x && x.peers) ? x.peers.map(function (id) { return String(id || "").trim(); }).filter(Boolean) : [];
  return {
    id: String((x && x.id) || "").trim(),
    name: String((x && x.name) || "").trim(),
    internal: internal,
    peers: peers,
    gateway: String((x && x.gateway) || "").trim()
  };
}

function stripSecretFlag(item) {
  const o = Object.assign({}, item);
  delete o.has_password;
  delete o.password;
  return o;
}

function symmetrizeGroups(groups) {
  const byId = {};
  for (let i = 0; i < groups.length; i++) byId[groups[i].id] = groups[i];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (g.internal !== "peers") {
      g.peers = [];
      continue;
    }
    const next = [];
    for (let j = 0; j < g.peers.length; j++) {
      const pid = g.peers[j];
      if (!pid || pid === g.id || !byId[pid]) continue;
      next.push(pid);
      const o = byId[pid];
      o.internal = "peers";
      if (o.peers.indexOf(g.id) < 0) o.peers.push(g.id);
    }
    g.peers = next;
  }
  return groups;
}

async function loadSipBundle(env) {
  const secrets = (await getStore(env, "sip_secrets")) || {};
  let raw = await getStore(env, "sip_extensions");
  if (!Array.isArray(raw)) raw = defaultSipExtensions();
  let groups = await getStore(env, "sip_groups");
  let gateways = await getStore(env, "sip_gateways");
  let persist = false;
  if (!Array.isArray(gateways)) {
    gateways = [];
    const kept = [];
    for (let i = 0; i < raw.length; i++) {
      const x = raw[i];
      if (String(x.ext) === "300") {
        gateways.push({
          ext: "300",
          name: x.name || "Pixel3 GSM Gateway",
          public_number: "",
          inbound_fwd: "101",
          sms_fwd: "101"
        });
      } else kept.push(x);
    }
    raw = kept;
    persist = true;
  }
  if (!Array.isArray(groups)) {
    groups = [];
    persist = true;
  }
  const gwSet = {};
  gateways = gateways.map(function (g) { return publicGateway(g, secrets); });
  for (let i = 0; i < gateways.length; i++) gwSet[gateways[i].ext] = true;
  raw = raw.filter(function (x) { return !gwSet[String(x.ext)]; });
  groups = symmetrizeGroups(groups.map(publicGroup).filter(function (g) { return !!g.id; }));
  const extensions = raw.map(function (x) { return publicExtension(x, secrets); });
  if (persist) {
    const patch={sip_extensions:extensions.map(stripSecretFlag),sip_groups:groups,sip_gateways:gateways.map(stripSecretFlag)};
    if(panelEnabled(env))await panelWrite(env,patch);else for(const [key,value] of Object.entries(patch))await setStore(env,key,value);
  }
  return { extensions: extensions, groups: groups, gateways: gateways, secrets: secrets };
}

function withPasswords(list, secrets) {
  return list.map(function (item) {
    const o = Object.assign({}, item);
    const pw = secrets[o.ext];
    if (pw) o.password = pw;
    delete o.has_password;
    return o;
  });
}

async function fetchOsakaStatus(env, isLive = false) {
  const token = await heartbeatToken(env);
  try {
    const url = isLive ? "https://api.elfradio.net/status?live=1" : "https://api.elfradio.net/status";
    const headers = {
      "X-Heartbeat-Token": token,
      "User-Agent": "sip-panel/1.0",
      "Accept-Encoding": "gzip"
    };
    if (isLive) headers["X-Live"] = "1";
    const r = await fetch(url, { headers });
    if (!r.ok) return { status: null, err: "大阪接口 HTTP " + r.status };
    const txt = await r.text();
    const safe = txt.replace(/:\s*-?Infinity\b/g, ":null").replace(/:\s*NaN\b/g, ":null");
    const st = JSON.parse(safe);
    if (!st || st.ok === false) return { status: null, err: (st && st.msg) || "大阪接口返回失败" };
    return { status: st, err: "" };
  } catch (e) {
    return { status: null, err: "无法连接大阪隧道: " + (e && e.message ? e.message : e) };
  }
}

function isSipStale(status) {
  if (!status || !status.received_at) return true;
  const t = Date.parse(status.received_at);
  if (!t) return true;
  return (Date.now() - t) > 45000;
}

function countOnlineContacts(contacts) {
  let n = 0;
  const cs = contacts || [];
  for (let i = 0; i < cs.length; i++) {
    if (cs[i] && String(cs[i].status || "").toLowerCase() === "avail") n++;
  }
  return n;
}

function attachHistory(prev, body) {
  const hist = Array.isArray(prev.history) ? prev.history.slice() : [];
  const t0 = Date.parse(prev.received_at || "") || 0;
  const t1 = Date.parse(body.received_at || "") || Date.now();
  const dt = (t1 - t0) / 1000;
  let rxBps = 0;
  let txBps = 0;
  if (dt > 0.5 && prev.rx_bytes != null && body.rx_bytes != null) {
    rxBps = Math.max(0, (Number(body.rx_bytes) - Number(prev.rx_bytes)) / dt);
    txBps = Math.max(0, (Number(body.tx_bytes) - Number(prev.tx_bytes)) / dt);
  } else if (prev.rx_bps != null) {
    rxBps = Number(prev.rx_bps) || 0;
    txBps = Number(prev.tx_bps) || 0;
  }
  const online = countOnlineContacts(body.contacts);
  hist.push({
    t: body.received_at,
    cpu: Number(body.cpu_pct) || 0,
    mem: Number(body.mem_pct) || 0,
    disk: Number(body.disk_pct) || 0,
    rx: rxBps,
    tx: txBps,
    online: online,
    calls: Number(body.active_calls) || 0
  });
  body.history = hist.length > 120 ? hist.slice(hist.length - 120) : hist;
  body.rx_bps = rxBps;
  body.tx_bps = txBps;
  body.online_count = online;
}

// 防火墙封禁的多是扫号器，地址每天几十个且一小时后解封，归属地只放隔离内存，不写 KV。
// 实时轮询路径不等外部接口：缺的归属地交给 waitUntil 在后台查，下一次轮询再带上。
const SIP_BAN_GEO = new Map();          // ip -> 归属地；"" 表示查过但没查到
const SIP_BAN_GEO_PENDING = new Set();
function sipBanGeoLookup(ip) {
  if (SIP_BAN_GEO.has(ip) || SIP_BAN_GEO_PENDING.has(ip)) return null;
  SIP_BAN_GEO_PENDING.add(ip);
  const looked = isPrivateIp(ip) ? Promise.resolve({label: "内网"})
    : Promise.race([fetchIpGeo(ip), new Promise(resolve => setTimeout(resolve, 5000, null))]);
  return looked.catch(() => null).then(g => {
    if (SIP_BAN_GEO.size >= 500) SIP_BAN_GEO.delete(SIP_BAN_GEO.keys().next().value);
    SIP_BAN_GEO.set(ip, (g && g.label) || "");
  }).finally(() => SIP_BAN_GEO_PENDING.delete(ip));
}

// 分机目录只显示现有分机；防火墙卡片的关联分机来自同一份映射，并标出是否存在。
function sipBanView(bans, bundle, ctx) {
  const valid = new Set([...bundle.extensions.map(x => String(x.ext)), ...bundle.gateways.map(g => String(g.ext))]);
  const view = Object.assign({}, bans);
  if (bans.endpoints && typeof bans.endpoints === "object") {
    view.endpoints = {};
    for (const [k, v] of Object.entries(bans.endpoints)) if (valid.has(k)) view.endpoints[k] = v;
  }
  if (bans.firewall && Array.isArray(bans.firewall.bans)) {
    let started = 0;
    view.firewall = Object.assign({}, bans.firewall, {bans: bans.firewall.bans.map(b => {
      if (!SIP_BAN_GEO.has(b.ip) && started < 3) {
        const job = sipBanGeoLookup(b.ip);
        if (job) { started++; if (ctx && ctx.waitUntil) ctx.waitUntil(job); }
      }
      return Object.assign({}, b, {
        geo: SIP_BAN_GEO.has(b.ip) ? SIP_BAN_GEO.get(b.ip) : null,
        exts: (b.exts || []).map(e => ({ext: String(e), exists: valid.has(String(e))}))
      });
    })});
  }
  return view;
}

async function geoForStatus(env, status) {
  const geo = {};
  const contacts = (status && status.contacts) || [];
  for (let i = 0; i < contacts.length; i++) {
    const ip = contacts[i] && contacts[i].ip;
    if (!ip || geo[ip]) continue;
    if (isPrivateIp(ip)) {
      geo[ip] = "内网";
      continue;
    }
    const cached = await getStore(env, "geo_" + ip);
    const parsed = parseGeoCache(cached);
    if (parsed && parsed.label) {
      geo[ip] = parsed.label;
      continue;
    }
    if (typeof cached === "string" && cached) {
      geo[ip] = cached;
      continue;
    }
    try {
      const looked = await fetchIpGeo(ip);
      if (looked) {
        try { await setStore(env, "geo_" + ip, looked); } catch (e) {}
        geo[ip] = looked.label || "未知";
      } else geo[ip] = "未知";
    } catch (e) {
      geo[ip] = "未知";
    }
  }
  return geo;
}

function newRemoteId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function defaultDeviceModels() {
  return [
    { id: "mdl_d22", name: "D22", icon: "", note: "对讲机" },
    { id: "mdl_h13", name: "H13", icon: "", note: "对讲机" },
    { id: "mdl_d31", name: "D31", icon: "", note: "座机", power_type:"external" },
    { id: "mdl_pixel3", name: "Pixel 3", icon: "", note: "网关手机" }
  ].map(model => ({power_type:"auto",...model, registration_key:deviceModelKey(model.name)}));
}

async function loadDeviceModels(env) {
  const raw = await getStore(env, "remote_device_models");
  if (Array.isArray(raw)) return raw.map(model => ({...model,
    power_type:model.power_type || (model.id==='mdl_d31' ? 'external' : 'auto'),
    registration_key:model.registration_key || defaultDeviceModels().find(item=>item.id===model.id)?.registration_key || deviceModelKey(model.name)}));
  const models = defaultDeviceModels();
  await setStore(env, "remote_device_models", models);
  return models;
}

async function saveDeviceModels(env, models) {
  await setStore(env, "remote_device_models", models);
}

// ── 设备列表的存储布局 ──────────────────────────────────────────────
//
// DO 存储单值上限 128 KiB。remote_devices 原来是整表一个键，2026-09-23 实测公开投影
// 已 81,780 字节、存储版约 100 KB——再加一台 D31 量级的设备就到顶，越限那一刻
// 所有经过 saveDevices 的写入一起失败，整个控制面一起停。
//
// 现在拆成两层：remote_devices 只留每台的小字段（索引），大字段各自放进
// device_ext/<id> 一个键。索引每台不到 2 KB，扩展键每台独立受 128 KiB 约束
// （现在最大 15 KB）。设备数翻十倍也碰不到上限。
//
// 顺带的收益：每次上报只重写变化了的那台设备的扩展键，不再整表重写 100 KB——
// DO 写入行数与每个请求的 CPU 一起降。
//
// 读取时索引里的字段优先：旧格式（大字段还在索引里）、以及测试直接塞进索引的完整记录，
// 都按索引为准，下一次保存时自然搬进扩展键。所以不需要一次性迁移。
const DEVICE_EXT_FIELDS = new Set([
  'system_settings', 'installed_apps', 'sip_accounts', 'sip_targets', 'wifi_scan', 'contacts',
  'contacts_page_snapshot', 'account_configs', 'proxy_nodes', 'proxy_apps', 'proxy_config',
  'proxy_offer', 'update', 'task', 'safety_task', 'maintenance', 'permissions', 'traffic',
  'report_photo', 'lost_mode', 'gateway', 'pixel_runtime', 'alarm', 'lost_message',
  'location_state', 'loc', 'mobile_network', 'hardware_identity'
]);
// 名单之外的对象字段只要超过这个体积也进扩展键：以后新加的大字段不用记得改名单。
const DEVICE_EXT_THRESHOLD = 1024;
const deviceExtKey = id => 'device_ext/' + encodeURIComponent(String(id));

export function splitDeviceRecord(device) {
  const index = {}, ext = {};
  for (const [key, value] of Object.entries(device || {})) {
    if (value === undefined) continue;
    const big = DEVICE_EXT_FIELDS.has(key)
      || (value !== null && typeof value === 'object' && JSON.stringify(value).length > DEVICE_EXT_THRESHOLD);
    (big ? ext : index)[key] = value;
  }
  return { index, ext };
}

async function loadDevices(env) {
  // 上报、注册这些机器路由在外层 Worker 执行，没有 __storage。以前它们按整个键 RPC 读写，
  // 拆键之后改为一次 RPC 交给 DO 内的 loadDevices/saveDevices 做拆合——
  // 否则外层每次上报仍会把整表 100 KB 写回索引，拆键等于白做。
  if (!env.__storage) {
    const stub = elfDoStub(env);
    if (stub) {
      const res = await stub.fetch("https://elf-store/__devices");
      if (!res.ok) throw Error("设备存储不可用");
      const list = await res.json();
      return Array.isArray(list) ? list : [];
    }
    const raw = await getStore(env, "remote_devices");
    return Array.isArray(raw) ? raw : [];   // 没有 DO 绑定（s.elfradio.net 走 KV）：那边本来就不管设备
  }
  const raw = await getStore(env, "remote_devices");
  const list = Array.isArray(raw) ? raw : [];
  const out = [];
  for (const d of list) {
    if (!d || typeof d !== 'object' || !d.id) { out.push(d); continue; }
    const ext = await env.__storage.get(deviceExtKey(d.id));
    out.push(ext && typeof ext === 'object' ? { ...ext, ...d } : d);
  }
  return out;
}

async function saveDevices(env, list) {
  if (!env.__storage) {
    const stub = elfDoStub(env);
    if (stub) {
      const res = await stub.fetch("https://elf-store/__devices", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(list) });
      if (!res.ok) throw Error("设备存储写入失败");
      return;
    }
    await setStore(env, "remote_devices", list); return;
  }
  const index = [], seen = new Set();
  for (const d of list) {
    if (!d || typeof d !== 'object' || !d.id) { index.push(d); continue; }
    const split = splitDeviceRecord(d);
    index.push(split.index); seen.add(String(d.id));
    const key = deviceExtKey(d.id);
    const next = Object.keys(split.ext).length ? split.ext : null;
    const prev = await env.__storage.get(key);
    // 只在扩展键内容真的变了才写：上报大多只改索引里的几个小字段。
    if (JSON.stringify(prev ?? null) !== JSON.stringify(next)) {
      if (next) await env.__storage.put(key, next); else if (prev !== undefined) await env.__storage.delete(key);
    }
  }
  // 被删掉的设备：扩展键一起删，不留孤儿。
  const previous = await env.__storage.get("remote_devices");
  if (Array.isArray(previous)) for (const d of previous)
    if (d && d.id && !seen.has(String(d.id))) await env.__storage.delete(deviceExtKey(d.id));
  await setStore(env, "remote_devices", index);
}

async function fetchIpGeo(ip) {
  const r = await fetch("http://ip-api.com/json/" + encodeURIComponent(ip) + "?lang=zh-CN&fields=status,country,regionName,city,lat,lon");
  const j = await r.json();
  if (!j || j.status !== "success" || !Number.isFinite(j.lat) || !Number.isFinite(j.lon)) return null;
  return {
    label: [j.country, j.regionName, j.city].filter(Boolean).join(" "),
    lat: j.lat,
    lng: j.lon,
    acc_m: 2000
  };
}

async function geoForIp(env, ip) {
  if (!ip || isPrivateIp(ip)) return null;
  const cached = parseGeoCache(await getStore(env, "geo_" + ip));
  if (cached) return cached;
  // 事务内只使用可信入口地理信息或已有缓存，避免慢外部查询长期占住设备更新。
  if (env.__storage) {
    const cf = env.__requestCf;
    if (ip === env.__requestIp && cf?.latitude != null && cf?.longitude != null) {
      const lat = Number(cf.latitude), lng = Number(cf.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        return { lat, lng, acc_m: 2000 };
      }
    }
    return null;
  }
  try {
    const looked = await fetchIpGeo(ip);
    if (looked) {
      try { await setStore(env, "geo_" + ip, looked); } catch (e) {}
      return looked;
    }
  } catch (e) {}
  return null;
}

function publicDevice(d, modelName, model = {}) {
  const contact = recoveryContact(d);
  let channel=null;try{channel=deviceReleaseChannel(d,[model]);}catch{}
  const canUpdate=['d31','gateway'].includes(channel) ? d.managed_update===true && d.managed_update_v2===true
    : channel==='d22' && (!d.status_only || d.managed_update===true || !!verifiedManagedUpdater(d));
  const batteryPresent=model.power_type==='external' ? false : model.power_type==='battery' ? true
    : typeof d.battery_present==='boolean' ? d.battery_present : null;
  return {
    id: d.id,
    name: d.paired === false ? (d.device_name || d.name) : d.name,
    paired: d.paired !== false,
    model_id: d.model_id,
    model_name: modelName || "",
    // 代理三件套对所有机型下发：面板的「网络代理」页签按 managed_proxy_tasks 显示，
    // 放在网关专有那一坨里的话，D31 就算上报了能力位面板也永远看不到，页签不会出现。
    managed_proxy_tasks:d.managed_proxy_tasks===true,
    proxy_runtime:d.proxy_runtime||null,
    proxy_nodes:Array.isArray(d.proxy_nodes)?d.proxy_nodes:null,
    installed_apps:Array.isArray(d.installed_apps)?d.installed_apps:null,
    proxy_apps:Array.isArray(d.proxy_apps)?d.proxy_apps:null,
    proxy_selected_node:d.proxy_selected_node||null,
    proxy_config:publicProxyConfig(d.proxy_config),
    ...(isGateway(d)?{product_id:d.product_id,app_package:d.app_package,app_abi:d.app_abi,gateway:gatewayStatus(d.gateway),
      managed_mobile_status:d.managed_mobile_status===true,mobile_network:d.mobile_network||null,
      managed_lost_message_v1:d.managed_lost_message_v1===true,lost_message:d.lost_message||null,
      managed_pixel_companion_v1:d.managed_pixel_companion_v1===true}:{}),
    update_channel:channel,can_update:canUpdate,
    managed_update:d.managed_update===true,managed_update_v2:d.managed_update_v2===true,
    enabled: d.enabled !== false,
    online: ["recent_contact", "awaiting_report", "checking_connection", "awaiting_full_report"].includes(contact.state),
    last_seen: d.last_seen || null,
    last_reported_at: d.last_reported_at || null,
    contact_state: contact.state,
    report_due_at: contact.report_due_at,
    battery_present:batteryPresent,
    battery: batteryPresent===false || d.battery == null ? null : d.battery,
    charging: batteryPresent===false ? false : typeof d.charging === "boolean" ? d.charging : null,
    last_report_event: d.last_report_event || null,
    report_photo: d.report_photo || null,
    traffic: d.traffic || null,
    wifi_scan: d.wifi_scan || null,
    alarm: d.alarm || null,
    lost_mode: d.lost_mode || null,
    safety_task: publicRepair(d.safety_task), managed_lost_safety_v1:d.managed_lost_safety_v1===true,
    managed_lost_tasks: d.managed_lost_tasks === true,
    managed_lost_v2: d.managed_lost_v2 === true, managed_wipe_v1: d.managed_wipe_v1 === true,
    managed_exec_tasks: d.managed_exec_tasks === true,
    status_only: d.status_only === true,
    managed_log_tasks: d.managed_log_tasks === true,
    managed_heal_tasks: d.managed_heal_tasks === true,
    managed_reboot_tasks: d.managed_reboot_tasks === true,
    managed_adbd_tasks: d.managed_adbd_tasks === true,
    managed_adb_session: d.managed_adb_session === true,
    managed_adb_tunnel_v1: d.managed_adb_tunnel_v1 === true,
    managed_desktop_v1: d.managed_desktop_v1 === true,
    managed_wifi_scan_tasks:d.managed_wifi_scan_tasks===true,
    managed_wifi_config_tasks:d.managed_wifi_config_tasks===true,
    managed_alarm_tasks:d.managed_alarm_tasks===true,
    managed_share_link_tasks:d.managed_share_link_tasks===true,
    managed_media: d.managed_media === true,
    ...mediaCapabilityFields(d),
    media_cameras: Number(d.media_cameras)||0,
    managed_file_tasks: d.managed_file_tasks === true,
    managed_file_return: d.managed_file_return === true,
    managed_file_operations: d.managed_file_operations === true,
    managed_file_delete: d.managed_file_delete === true,
    managed_zello_account: d.managed_zello_account === true,
    zello_account: d.account_configs?.zello ? {username:d.account_configs.zello.params.username,type:"regular",updated_at:d.account_configs.zello.updated_at}:null,
    managed_sip_account: d.managed_sip_account === true,
    ...(Array.isArray(d.sip_targets)?{sip_targets:d.managed_sip_account===true?d.sip_targets:[],sip_accounts:d.managed_sip_account===true?publicSipAccounts(d,["recent_contact","awaiting_report","checking_connection","awaiting_full_report"].includes(contact.state)):[]}:{}),
    managed_system_settings: d.managed_system_settings === true,
    managed_contacts_page_v1:d.managed_contacts_page_v1===true,
    managed_network_confirmation_v1:d.managed_network_confirmation_v1===true,
    network_write:d.network_write===true,
    system_settings: d.system_settings || null,
    sip_account: d.account_configs?.linphone ? {server:d.account_configs.linphone.params.server,username:d.account_configs.linphone.params.username,auth_username:d.account_configs.linphone.params.auth_username,transport:d.account_configs.linphone.params.transport,port:d.account_configs.linphone.params.port,updated_at:d.account_configs.linphone.updated_at} : null,
    contacts: d.contacts || null,
    network: d.network || "unknown",
    ip: d.ip || "",
    mac: d.hardware_identity?.value || "",
    os_version: d.os_version || "",
    app_version: d.app_version || "",
    ready: !!d.ready,
    maintenance: d.maintenance || null,
    permissions: d.permissions || null,
    loc: d.loc || null,
    location_state: d.location_state || null,
    update: publicUpdate(d.update),
    task: publicRepair(d.task)
  };
}

function publicUpdate(u) {
  if (!u) return { state: "", target: "", detail: "", label: "" };
  return {
    state: u.state || "",
    target: u.versionName || "",
    versionCode: u.versionCode || 0,
    channel:u.channel || "d22",
    job_id: u.job_id || "",
    updated_at: u.updated_at || "",
    completed_at: u.completed_at || "",
    expires_at:u.expires_at || null,
    detail: u.detail || "",
    label: updateStateLabel(u.state || "")
  };
}

async function loadDevicesHydrated(env,models,list) {
  models=models || await loadDeviceModels(env);
  const byId = {};
  for (let i = 0; i < models.length; i++) byId[models[i].id] = models[i];
  list=list || await loadDevices(env);
  const out = [];
  const channelReleases=new Map();
  for (let i = 0; i < list.length; i++) {
    const d = list[i];
    const m = byId[d.model_id];
    const visible = publicDevice(d, m ? m.name : "",m || {});
    if (visible.paired || visible.online) out.push(visible);
  }
  // 每次统一刷新中，同通道只读取一份发布列表，不为每台设备发起版本查询。
  await Promise.all([...new Set(out.map(d=>d.update_channel).filter(Boolean))].map(async channel=>{
    try {
      const ids=await getStore(env,releaseListKey(channel)) || [];
      channelReleases.set(channel,await Promise.all(ids.map(id=>getStore(env,releaseKey(channel,id)))));
    } catch {channelReleases.set(channel,[]);}
  }));
  for(const d of out)d.update_available=deviceUpdateAvailable(d,channelReleases.get(d.update_channel)||[]);
  return out;
}

async function handleDeviceModelSave(env, request) {
  try {
    const data = await request.json();
    const models = await loadDeviceModels(env);
    const action = String(data.action || "upsert");
    if (action === "delete") {
      const id = String(data.id || "").trim();
      if (!id) return json({ ok: false, msg: "缺少型号" }, 400);
      const devices = await loadDevices(env);
      for (let i = 0; i < devices.length; i++) {
        if (devices[i].model_id === id) return json({ ok: false, msg: "仍有设备使用该型号，不能删除" }, 400);
      }
      const next = models.filter(function (m) { return m.id !== id; });
      if (next.length === models.length) return json({ ok: false, msg: "未找到该型号" }, 404);
      await saveDeviceModels(env, next);
      return json({ ok: true, models: next });
    }
    const name = String(data.name || "").trim();
    if (!name) return json({ ok: false, msg: "型号名称不能为空" }, 400);
    let id = String(data.id || "").trim();
    const previous=models.find(model=>model.id===id);
    const powerType=data.power_type ?? previous?.power_type ?? 'auto';
    if(!['auto','battery','external'].includes(powerType))return json({ok:false,msg:"供电方式无效"},400);
    const key=previous?.registration_key || deviceModelKey(name);
    const nameKey=deviceModelKey(name);
    if(!key || key.length>64 || !nameKey || nameKey.length>64) return json({ok:false,msg:"型号名称需包含字母或数字，且不超过64个有效字符"},400);
    if(models.some(model=>model.id!==id && [model.registration_key,deviceModelKey(model.name)].some(k=>k===key||k===nameKey)))
      return json({ok:false,msg:"已有相同的型号名称或接入标识"},409);
    const item = {
      id: id || newRemoteId("mdl_"),
      name: name,
      registration_key:key,
      power_type:powerType,
      icon: String(data.icon || "").trim(),
      note: String(data.note || "").trim()
    };
    if (id) {
      let found = false;
      for (let i = 0; i < models.length; i++) {
        if (models[i].id === id) { models[i] = item; found = true; break; }
      }
      if (!found) models.push(item);
    } else models.push(item);
    await saveDeviceModels(env, models);
    return json({ ok: true, models: models, model: item });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

async function handleDeviceCreate(env, request) {
  try {
    const data = await request.json();
    const msg = pairCodeRequiredMessage(data && data.code) || "请到配对入口提交六位码，不能手工建档";
    return json({ ok: false, msg: msg }, 400);
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

async function handleDeviceUpdate(env, request) {
  try {
    const data = await request.json();
    const id = String(data.id || "").trim();
    if (!id) return json({ ok: false, msg: "缺少设备" }, 400);
    const list = await loadDevices(env);
    let found = null;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      if (data.name != null) {
        const n = String(data.name).trim();
        if (!n) return json({ ok: false, msg: "名称不能为空" }, 400);
        list[i].name = n;
      }
      if (data.enabled != null) list[i].enabled = !!data.enabled;
      if (data.model_id != null) {
        const mid = String(data.model_id).trim();
        const models = await loadDeviceModels(env);
        let okModel = false;
        for (let j = 0; j < models.length; j++) if (models[j].id === mid) okModel = true;
        if (!okModel) return json({ ok: false, msg: "请选择已有型号" }, 400);
        if(isGateway(list[i]))gatewayProductFields({model_id:mid},list[i],list[i].hardware_identity);
        list[i].model_id = mid;
      }
      if (data.ip != null) {
        list[i].ip = String(data.ip).trim();
        const ipGeo = await geoForIp(env, list[i].ip);
        list[i].loc = pickLocation(list[i], ipGeo);
      }
      found = list[i];
      break;
    }
    if (!found) return json({ ok: false, msg: "未找到该设备" }, 404);
    await saveDevices(env, list);
    return json({ ok: true, device: found });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

async function handleDeviceDelete(env, request) {
  try {
    try{const peek=await request.clone().json();if(typeof peek?.id==='string'&&env.__storage)await shareRevokeDevice(env.__storage,peek.id);}catch{}
    const data = await request.json();
    if (data.confirm !== true) return json({ ok: false, msg: "删除需要确认" }, 400);
    const id = String(data.id || "").trim();
    if (!id) return json({ ok: false, msg: "缺少设备" }, 400);
    const list = await loadDevices(env);
    const next = list.filter(function (d) { return d.id !== id; });
    if (next.length === list.length) return json({ ok: false, msg: "未找到该设备" }, 404);
    const removed = list.find(d => d.id === id);
    if (removed.registration_version === 2) {
      removed.paired = false;
      removed.unpaired_at_ms = Date.now();
      const enrolls = await loadEnrolls(env);
      for (const code of Object.keys(enrolls)) {
        if (enrolls[code].token_sha256 === removed.token_sha256) delete enrolls[code];
      }
      await saveEnrolls(env, enrolls);
      await saveDevices(env, list);
      return json({ ok: true });
    }
    const enrolls = await loadEnrolls(env);
    const original = Object.values(enrolls).find(row => row.token_sha256 === removed.token_sha256);
    enrolls["unpaired_" + id] = { token_sha256: removed.token_sha256,
      device_name: removed.device_name || original?.device_name || removed.model_id || "未命名设备",
      app_version: removed.app_version, os_version: removed.os_version,
      model_hint: original?.model_hint || "", paired: false, device_id: "",
      expires_at: new Date(0).toISOString(), last_seen: removed.last_seen };
    await saveEnrolls(env, enrolls);
    await saveDevices(env, next);
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text || "")));
  const bytes = new Uint8Array(buf);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

async function loadEnrolls(env) {
  const raw = await getStore(env, "remote_enrolls");
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

async function saveEnrolls(env, map) {
  await setStore(env, "remote_enrolls", map);
}

function purgeEnrolls(map, now) {
  const out = {};
  const keys = Object.keys(map || {});
  for (let i = 0; i < keys.length; i++) {
    const row = map[keys[i]];
    if (!row || !row.expires_at) continue;
    // 未配对登记一律保留：过期后仍要显示在待配对列表里（只是不能再配对），
    // 旧快照水合进来的残留由 enrollTokenRetired 按已退休令牌过滤，不能靠丢弃过期行来清理。
    if (!row.paired || Date.parse(row.expires_at) > now) out[keys[i]] = row;
  }
  return out;
}

async function enrollTokenRetired(env, row) {
  if (!env.__storage || !row?.token_sha256) return false;
  return !!(await env.__storage.get("retired-device-token/" + row.token_sha256));
}

// 注册是全系统唯一一条不需要任何凭据就会写 DO 的路径，而免费额度每天只有 10 万行写入。
// 两道门：同一来源每小时的注册次数，和未配对记录的总数。都不影响正常设备——
// 一台设备注册一次，未配对的机器加起来也就几台。
const ENROLL_PER_IP_PER_HOUR = 20;
const ENROLL_UNPAIRED_LIMIT = 20;
const REPORT_BODY_LIMIT = 64 * 1024;
const DEVICE_BODY_ROUTES = new Set(["/api/devices/report", "/api/devices/enroll"]);
// 按环境实例各自计数（同 quotaCooldown 的做法）：生产里一个 isolate 一个环境，
// 测试里每个夹具一个环境，互不串扰。
const enrollAttempts = new WeakMap();
function enrollAttemptTable(env) {
  const key = env.ELF_DO || env;
  let table = enrollAttempts.get(key);
  if (!table) { table = new Map(); enrollAttempts.set(key, table); }
  return table;
}
export function enrollAllowed(attempts, peer, now, limit = ENROLL_PER_IP_PER_HOUR) {
  let entry = attempts.get(peer);
  if (!entry || entry.until <= now) { entry = { count: 0, until: now + 3600000 }; attempts.set(peer, entry); }
  // 来源表封顶：先清过期的，仍超就按插入顺序淘汰最老的——不能让海量来源把内存撑爆。
  if (attempts.size > 512) {
    for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
    while (attempts.size > 256) attempts.delete(attempts.keys().next().value);
  }
  entry.count++;
  return entry.count <= limit;
}
export function unpairedCapacityLeft(devices, limit = ENROLL_UNPAIRED_LIMIT) {
  return devices.filter(d => d && d.paired === false).length < limit;
}

async function handleDeviceEnroll(env, request) {
  try {
    const data = await request.json();
    const tokenSha = String(data.token_sha256 || "").toLowerCase();
    if (!tokenSha256HexLooksValid(tokenSha)) {
      return json({ ok: false, msg: "设备令牌哈希无效" }, 400);
    }
    const now = Date.now();
    const peer = await sha256Hex(request.headers.get("CF-Connecting-IP") || env.__requestIp || "local");
    if (!enrollAllowed(enrollAttemptTable(env), peer, now))
      return json({ ok: false, msg: "注册过于频繁，请稍后再试" }, 429, { "Retry-After": "600" });
    const enrolls = purgeEnrolls(await loadEnrolls(env), now);
    const product = gatewayProductFields(data,null,normalizeDeviceIdentity(data.hardware_identity));
    if(Object.hasOwn(data,'managed_mobile_status')){
      if(!isGateway(product))throw Error('移动网络状态能力仅限网关产品');
      if(typeof data.managed_mobile_status!=='boolean')throw Error('网关移动网络状态能力必须为布尔值');
    }
    if(isGateway(product)&&!data.token)throw Error('网关注册必须证明持有设备令牌');
    let registered = null;
    if (data.token) {
      if (await sha256Hex(data.token) !== tokenSha) return json({ ok: false, msg: "设备凭证无效" }, 401);
      const devices = await loadDevices(env);
      registered = devices.find(d => d.token_sha256 === tokenSha);
      // 已有凭据与刷后关联保留管理员选择；新设备才按网页维护的目录选型。
      const models = await loadDeviceModels(env);
      const identity = normalizeDeviceIdentity(data.hardware_identity,models);
      if (!registered) registered = await restoreDeviceIdentity(env.__storage,devices,identity,tokenSha,now,product);
      gatewayProductFields(data,registered,identity);
      if (!registered) {
        if (!unpairedCapacityLeft(devices))
          return json({ ok: false, msg: "未配对设备过多，请先在管理页清理或配对后再注册" }, 429);
        const model = registrationModel(models,data,identity);
        gatewayProductFields(data,{model_id:model.id},identity);
        registered = { id: newRemoteId("dev_"), token_sha256: tokenSha, paired: false,
          name: String(data.device_name || data.model_hint || "未命名设备").slice(0, 80),
          model_id: model.id, enabled: true, status_only: true };
        devices.push(registered);
      }
      if (identity) registered.hardware_identity=identity;
      Object.assign(registered,product);
      if(isGateway(registered)&&Object.hasOwn(data,'managed_mobile_status'))
        registered.managed_mobile_status=data.managed_mobile_status===true;
      for (const [oldCode,row] of Object.entries(enrolls)) {
        if (row.device_id===registered.id && row.token_sha256!==tokenSha) delete enrolls[oldCode];
      }
      registered.registration_version = 2;
      registered.device_name = String(data.device_name || registered.device_name || registered.name).slice(0, 80);
      await saveDevices(env, devices);
    }
    for (const [oldCode, row] of Object.entries(enrolls)) {
      if (row.token_sha256 !== tokenSha) continue;
      if (!row.paired && Date.parse(row.expires_at) > now) {
        row.device_name = String(data.device_name || row.device_name || data.model_hint || "未命名设备").slice(0, 80);
        row.last_seen = new Date(now).toISOString();
        await saveEnrolls(env, enrolls);
        if (registered) row.device_id = registered.id;
        await saveEnrolls(env, enrolls);
        return json({ ok: true, code: oldCode, enroll_id: row.enroll_id, expires_at: row.expires_at,
          device_id: registered?.id, paired: registered ? registered.paired !== false : false });
      }
      delete enrolls[oldCode];
    }
    let code = "";
    for (let i = 0; i < 12; i++) {
      const bytes = crypto.getRandomValues(new Uint8Array(3));
      const candidate = makePairCode(bytes);
      if (!enrolls[candidate]) { code = candidate; break; }
    }
    if (!code) return json({ ok: false, msg: "配对码繁忙，请稍后" }, 503);
    const enrollId = newRemoteId("enr_");
    enrolls[code] = {
      enroll_id: enrollId,
      token_sha256: tokenSha,
      app_version: String(data.app_version || "").slice(0, 80),
      os_version: String(data.os_version || "").slice(0, 80),
      model_hint: String(data.model_hint || "").slice(0, 32),
      device_name: String(data.device_name || data.model_hint || "未命名设备").slice(0, 80),
      last_seen: new Date(now).toISOString(),
      created_at: new Date(now).toISOString(),
      expires_at: new Date(now + PAIR_CODE_TTL_MS).toISOString(),
      paired: registered ? registered.paired !== false : false,
      device_id: registered?.id || ""
    };
    await saveEnrolls(env, enrolls);
    return json({
      ok: true,
      code: code,
      enroll_id: enrollId,
      device_id: registered?.id,
      paired: registered ? registered.paired !== false : false,
      expires_at: enrolls[code].expires_at
    });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

async function handleDeviceEnrollStatus(env, url) {
  const code = normalizePairCode(url.searchParams.get("code"));
  const enrollId = String(url.searchParams.get("enroll_id") || "").trim();
  if (!code || !enrollId) return json({ ok: false, msg: "缺少配对码" }, 400);
  const now = Date.now();
  const enrolls = purgeEnrolls(await loadEnrolls(env), now);
  const row = enrolls[code];
  if (!row || row.enroll_id !== enrollId) {
    return json({ ok: true, paired: false });
  }
  row.last_seen = new Date(now).toISOString();
  await saveEnrolls(env, enrolls);
  return json({
    ok: true,
    paired: !!row.paired,
    device_id: row.paired ? row.device_id : "",
    expires_at: row.expires_at
  });
}

async function handleDevicePair(env, request) {
  try {
    const data = await request.json();
    const code = normalizePairCode(data.code);
    if (!code) return json({ ok: false, msg: "请输入六位数字配对码" }, 400);
    const name = String(data.name || "").trim();
    const now = Date.now();
    const enrolls = purgeEnrolls(await loadEnrolls(env), now);
    const row = enrolls[code];
    if (!row || Date.parse(row.expires_at) <= now) return json({ ok: false, msg: "配对码无效或已过期" }, 400);
    if (row.paired && row.device_id) {
      const list = await loadDevices(env);
      const existing = list.filter(function (d) { return d.id === row.device_id; })[0];
      if (existing) return json({ ok: true, device: publicDevice(existing, ""), msg: "已经配对" });
      return json({ ok: false, msg: "该配对关系已解除，请使用新的配对码" }, 409);
    }
    const list = await loadDevices(env);
    const ip = String(data.ip || "").trim();
    const registered = list.find(d => d.id === row.device_id && d.token_sha256 === row.token_sha256);
    const model_id = String(data.model_id || registered?.model_id || "mdl_d22").trim();
    const models = await loadDeviceModels(env);
    if (!models.some(model => model.id === model_id)) return json({ ok: false, msg: "请选择已有型号" }, 400);
    if (registered) {
      if(isGateway(registered))gatewayProductFields({model_id},registered,registered.hardware_identity);
      registered.paired = true;
      registered.name = name || registered.device_name || registered.name;
      registered.model_id = model_id;
      row.paired = true;
      await saveDevices(env, list);
      await saveEnrolls(env, enrolls);
      return json({ ok: true, device: publicDevice(registered, "") });
    }
    const device = {
      id: newRemoteId("dev_"),
      name: name || row.device_name || row.model_hint || "未命名设备",
      device_name: row.device_name || row.model_hint || "未命名设备",
      model_id: model_id,
      enabled: true,
      online: false,
      last_seen: null,
      battery: null,
      network: "unknown",
      ip: ip,
      os_version: row.os_version || "",
      app_version: row.app_version || "",
      ready: false,
      loc: null,
      update: { state: "", target: "", detail: "" },
      token_sha256: row.token_sha256
    };
    const ipGeo = await geoForIp(env, ip);
    const loc = pickLocation(device, ipGeo);
    if (loc) device.loc = loc;
    list.push(device);
    await saveDevices(env, list);
    row.paired = true;
    row.device_id = device.id;
    enrolls[code] = row;
    await saveEnrolls(env, enrolls);
    return json({ ok: true, device: publicDevice(device, "") });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

async function handleDeviceReport(env, request) {
  try {
    const data = await request.json();
    const deviceId = String(data.device_id || "").trim();
    const token = String(data.token || "");
    if (!deviceId || !token) return json({ ok: false, msg: "缺少设备凭证" }, 400);
    const tokenSha = await sha256Hex(token);
    const list = await loadDevices(env);
    const matched = list.find(d => d.id === deviceId);
    if (!matched) return json({ ok: false, pairing_required: true, msg: "设备已解除配对" }, 404);
    if (!matched.token_sha256 || matched.token_sha256 !== tokenSha) return json({ ok: false, msg: "设备凭证无效" }, 401);
    // 设备回来上报时顺手回收卡死的任务：它自己都回来了，说明上一条早就没在跑。
    // 只标终态不归档——归档在下一次入队时和其他终态一起做，这里没有 __storage。
    reclaimStaleRepair(matched, Date.now());
    const staleAck=await acknowledgeStaleGatewayRollbackReport(env.__storage,matched,data);
    if(staleAck)return json(staleAck);
    if(Object.hasOwn(data,'battery_present') && data.battery_present!==null && typeof data.battery_present!=='boolean')return json({ok:false,msg:"电池存在状态无效"},400);
    const identity = normalizeDeviceIdentity(data.hardware_identity,data.hardware_identity ? await loadDeviceModels(env) : []);
    const product=gatewayProductFields(data,matched,identity||matched.hardware_identity);
    const reportDevice={...matched,...product};
    if(!isGateway(reportDevice)&&Object.hasOwn(data,'managed_wifi_config_tasks'))throw Error('专用 Wi-Fi 配置能力仅限网关产品');
    gatewayReportGuard(reportDevice,data);
    const gateway=isGateway(product)?gatewayStatus(data.gateway):null;
    const pixelRuntime=pixelRuntimeStatus(data.pixel_runtime,{...matched,...product});
    const proxyRuntime=proxyRuntimeStatus(data.proxy_runtime,{...matched,...product},data.managed_proxy_tasks);
    const proxyDevice={...matched,...product};
    const proxyNodes=proxyNodeList(data.proxy_nodes,proxyDevice,data.managed_proxy_tasks);
    const installedApps=installedAppList(data.installed_apps,proxyDevice,data.managed_proxy_tasks);
    const proxyApps=proxyAppList(data.proxy_apps,proxyDevice,data.managed_proxy_tasks);
    const mobileNetwork=mobileNetworkStatus(data.mobile_network,{...matched,...product},data.managed_mobile_status);
    Object.assign(matched,product);
    if (identity) matched.hardware_identity=identity;
    const observedIp = request.headers.get("CF-Connecting-IP") || "";
    let reportLocation = pickLocation(data, null);
    if (!reportLocation) {
      // 重发已确认报告复用历史定位，不再次调用付费接口；内容一致性仍由历史模块校验。
      const seen = typeof data.report_id === 'string' && /^[a-zA-Z0-9_.:-]{1,96}$/.test(data.report_id)
        ? await env.__storage.get('history-id/'+encodeURIComponent(deviceId)+'/'+data.report_id) : null;
      const old = seen ? await env.__storage.get(seen.key) : null;
      if (old) reportLocation = old.location;
      else {
        try {
          // 大陆设备走自建转发，其余走 Google。这样分不是为了省事：Google 在大陆没有
          // WiFi 指纹数据，2026-09-21 实测大陆那台连续 200 次上报全部 not_found，
          // 继续发给它既拿不到结果，又白白消耗每月额度。
          const found = mainland(env.__requestCf)
            ? await cnLocation(env,deviceId,data)
            : await googleLocation(env,deviceId,data);
          reportLocation = found.location;
          if (data.radio) data.network_location_reason = found.reason;
        } catch { if (data.radio) data.network_location_reason = 'unavailable'; }
        if (!reportLocation) reportLocation = pickLocation(data, await geoForIp(env, observedIp));
      }
    }
    const history = await appendLocationHistory(env.__storage, deviceId, data, observedIp, reportLocation, Date.now(), matched.installation_id);
    await acknowledgeStatus(env.__storage, deviceId, data);
    if (history.duplicate) {
      const body = { ok: true, paired: matched.paired !== false, server_time:Date.now(), unpaired_at_ms: matched.unpaired_at_ms || 0, duplicate: true, report_id: history.record.report_id };
      addManagedTaskOffer(body, matched, data, Date.now());
      return json(body);
    }
    const previousTime = Date.parse(matched.last_reported_at);
    const fresh = matched.last_report_clock_invalid === true || !Number.isFinite(previousTime) || previousTime > Date.now()
      || history.record.timeline_at >= matched.last_reported_at;
    const versionClockConflict = matched.hardware_identity?.variant === 'd31' && data.app_version != null
      && !!matched.app_version && String(data.app_version).slice(0, 80) !== matched.app_version
      && history.record.timeline_at === matched.last_reported_at;
    let found = null;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id !== deviceId) continue;
      if (list[i].token_sha256 && list[i].token_sha256 !== tokenSha) {
        return json({ ok: false, msg: "设备凭证无效" }, 401);
      }
      list[i].last_seen = new Date().toISOString();
      list[i].online = true;
      if (fresh) {
      // 代理能力与运行状态对所有机型都存。原来只在网关分支里赋值，
      // 于是 D31 的上报被接受了、状态却从来没落库，面板永远是空的——
      // 「上报 200 但面板看不到」比直接报错更难查。
      list[i].managed_proxy_tasks=data.managed_proxy_tasks===true;
      if(proxyRuntime)list[i].proxy_runtime=proxyRuntime;
      // 这四项为省流量只在首轮与内容变化时上报。undefined 是「这轮没带」，保留既有值；
      // 空数组是设备确实报了空清单，要落库。混为一谈会让面板在设备正常运行时突然空掉。
      if(proxyNodes!==undefined)list[i].proxy_nodes=proxyNodes;
      if(installedApps!==undefined)list[i].installed_apps=installedApps;
      if(proxyApps!==undefined)list[i].proxy_apps=proxyApps;
      if(isGateway(list[i])){
        list[i].gateway=gateway;
        if(pixelRuntime)list[i].pixel_runtime=pixelRuntime;
        list[i].managed_lost_message_v1=data.managed_lost_message_v1===true;
        list[i].managed_pixel_companion_v1=data.managed_pixel_companion_v1===true;
        list[i].managed_mobile_status=data.managed_mobile_status===true;
        if(mobileNetwork)list[i].mobile_network=mobileNetwork;
        else delete list[i].mobile_network;
      }
      list[i].last_reported_at = history.record.timeline_at;
      list[i].last_report_clock_invalid = history.record.reported_at > history.record.received_at;
      list[i].status_only = data.status_only === true;
      list[i].managed_exec_tasks = data.managed_exec_tasks === true;
      list[i].managed_file_tasks = data.managed_file_tasks === true;
      list[i].managed_file_return = data.managed_file_return === true;
      list[i].managed_file_operations = data.managed_file_operations === true;
      list[i].managed_file_delete = data.managed_file_delete === true;
      list[i].managed_zello_account = data.managed_zello_account === true;
      list[i].managed_sip_account = data.managed_sip_account === true;
      if(Object.hasOwn(data,'sip_targets'))list[i].sip_targets=normalizeSipTargets(data.sip_targets);
      else delete list[i].sip_targets;
      if(Object.hasOwn(data,'sip_registrations'))applySipRegistrations(list[i],data.sip_registrations,Date.now());
      list[i].managed_system_settings = data.managed_system_settings === true;
      list[i].managed_contacts_page_v1=data.managed_contacts_page_v1===true;
      list[i].managed_network_confirmation_v1=data.managed_network_confirmation_v1===true;
      list[i].network_write=data.network_write===true;
      list[i].managed_log_tasks = data.managed_log_tasks === true;
      list[i].managed_heal_tasks = data.managed_heal_tasks === true;
      list[i].managed_reboot_tasks = data.managed_reboot_tasks === true;
      list[i].managed_adbd_tasks = data.managed_adbd_tasks === true;
      list[i].managed_adb_session = data.managed_adb_session === true;
      list[i].managed_adb_tunnel_v1 = data.managed_adb_tunnel_v1 === true;
      list[i].managed_desktop_v1 = data.managed_desktop_v1 === true;
      list[i].managed_media = data.managed_media === true;
      applyMediaCapabilities(list[i],data);
      env.__media?.updateCapabilities(list[i]);
      env.__desktop?.updateCapabilities(list[i]);
      list[i].media_cameras = Math.min(4,Math.max(0,Number(data.media_cameras)||0));
      list[i].managed_wifi_scan_tasks = data.managed_wifi_scan_tasks === true;
      if(isGateway(list[i])){
        list[i].managed_wifi_config_tasks=data.managed_wifi_config_tasks===true;
        delete list[i].managed_config_tasks;
      }else{
        delete list[i].managed_wifi_config_tasks;
        list[i].managed_config_tasks = data.managed_config_tasks === true;
      }
      list[i].managed_alarm_tasks = data.managed_alarm_tasks === true;
      list[i].managed_share_link_tasks = data.managed_share_link_tasks === true;
      list[i].managed_locate_tasks = data.managed_locate_tasks === true;
      // 定位可用性是状态不是能力：上报带了才更新，没带就保留上一次的判定。
      if (Object.hasOwn(data, 'location_state')) list[i].location_state = normalizeLocationState(data.location_state);
      list[i].managed_lost_tasks = data.managed_lost_tasks === true;
      list[i].managed_lost_safety_v1=data.managed_lost_safety_v1===true;
      list[i].managed_lost_v2 = data.managed_lost_v2 === true; list[i].managed_wipe_v1 = data.managed_wipe_v1 === true;
      const lost = normalizeLostMode(data.lost_mode);
      if (lost) mergeLostMode(list[i],lost,Date.parse(history.record.timeline_at));
      const alarm = normalizeAlarm(data.alarm);
      if (alarm) list[i].alarm = alarm;
      list[i].managed_update = data.managed_update === true;
      list[i].managed_update_v2 = data.managed_update_v2 === true;
      if (data.maintenance && ["pending","ready","initialization_failed"].includes(data.maintenance.state))
        list[i].maintenance = {state:data.maintenance.state,ready:data.maintenance.ready===true};
      if(data.permissions && typeof data.permissions==='object')list[i].permissions={
        ready:data.permissions.ready===true,initializing:data.permissions.initializing===true,background:data.permissions.background===true,
        missing:(Array.isArray(data.permissions.missing)?data.permissions.missing:[]).filter(p=>[
          'android.permission.ACCESS_COARSE_LOCATION','android.permission.ACCESS_FINE_LOCATION','android.permission.CAMERA',
          'android.permission.READ_CONTACTS','android.permission.WRITE_CONTACTS'].includes(p)).slice(0,5)};
      list[i].traffic = history.record.traffic;
      if (data.app_version != null && !versionClockConflict) list[i].app_version = String(data.app_version).slice(0, 80);
      if (typeof data.device_name === "string" && data.device_name.trim()) list[i].device_name = data.device_name.trim().slice(0, 80);
      if (data.os_version != null) list[i].os_version = String(data.os_version).slice(0, 80);
      if (data.network != null) list[i].network = String(data.network).slice(0, 32);
      if (data.battery != null && Number.isFinite(Number(data.battery))) {
        list[i].battery = Math.max(0, Math.min(100, Math.round(Number(data.battery))));
      }
      if(isGateway(list[i])&&Object.hasOwn(data,'battery')&&data.battery===null)list[i].battery=null;
      list[i].charging = typeof data.charging === "boolean" ? data.charging : null;
      if(Object.hasOwn(data,'battery_present')) {
        list[i].battery_present=data.battery_present;
      }
      if(history.record.report_event)list[i].last_report_event={...history.record.report_event,report_id:history.record.report_id,received_at:history.record.received_at};
      if (data.ready != null) list[i].ready = !!data.ready;
      const ip = observedIp;
      if (ip && !isPrivateIp(ip)) list[i].ip = ip;
      list[i].loc = reportLocation;
      }
      found = list[i];
      break;
    }
    if (!found) return json({ ok: false, msg: "未找到该设备" }, 404);
    const now = Date.now();
    verifyLocateTaskFromReport(found,history.record);
    if ((!data.status_only || found.task?.managed_exec_v1 === true || found.task?.managed_log_v1 === true || found.task?.managed_heal_v1 === true || found.task?.managed_reboot_v1 === true || found.task?.managed_adbd_v1 === true || found.task?.managed_wifi_scan_v1 === true || found.task?.managed_wifi_config_v1 === true || found.task?.managed_alarm_v1 === true || found.task?.managed_locate_v1 === true || found.task?.managed_config_v1 === true || found.task?.managed_lost_v1 === true || found.task?.managed_pixel_companion_v1 === true) && found.task && repairExpired(found.task, now)
        && (found.task.state === "pending" || found.task.state === "claimed" || found.task.state === "running")) {
      if(!holdNetworkTask(found.task)){
      found.task.state = "expired";
      found.task.detail = found.task.type===PIXEL_COMPANION_TASK_TYPE?'companion-task-expired':"expired";
      if(found.task.type===PIXEL_COMPANION_TASK_TYPE){found.task.params={};found.task.completed_at=new Date(now).toISOString();}
      if(!isNetworkTask(found.task)&&(CONFIG_TYPES.includes(found.task.type) || ["system_config","configure_sip","configure_zello","set_lost_mode"].includes(found.task.type))) found.task.params={};
      }
    }
    await queueSipRestore(found,env.__storage,now);
    await queueZelloRestore(found,env.__storage,now);
    await queueSystemRestore(found,env.__storage,now);
    await saveDevices(env, list);
    if (fresh && !versionClockConflict && found.hardware_identity?.variant === 'd31' && env.D31_AUTO_FOLLOW_DEVICE_IDS) {
      try {
        const assigned = await followD31Recommendation({storage: env.__storage, read: key => getStore(env, key),
          device: found, models: await loadDeviceModels(env), allowedIds: env.D31_AUTO_FOLLOW_DEVICE_IDS,
          assign: (id, rel, input) => assignReleaseToDevice(env, id, rel, input)}, now);
        if (assigned) found = assigned;
      } catch {
        return json({ok: false, msg: '自动跟随暂不可用，请稍后重试'}, 503);
      }
    }
    const body = { ok: true, paired: found.paired !== false, server_time:Date.now(), unpaired_at_ms: found.unpaired_at_ms || 0, report_id: history.record.report_id };
    if(found.enabled!==false&&mediaModes(found).length>0)body.media_session=env.__media?.offer(found.id,new URL(request.url).origin)||null;
    if(found.enabled!==false&&data.managed_adb_session===true)body.adb_session=env.__adb?.offer(found.id,new URL(request.url).origin)||null;
    if(found.enabled!==false&&data.managed_adb_tunnel_v1===true)body.adb_tunnel=env.__adbTunnel?.offer(found.id,new URL(request.url).origin)||null;
    if(found.enabled!==false&&data.managed_desktop_v1===true)body.desktop_session=env.__desktop?.offer(found.id,new URL(request.url).origin)||null;
    if (data.status_only === true) body.status_request = statusNotification(await pendingStatus(env.__storage, deviceId));
    addManagedTaskOffer(body, found, data, now);
    if (!data.status_only && shouldOfferUpdate(found, now) && found.update) {
      body.update = {
        job_id: found.update.job_id,
        manifest_raw: found.update.manifest_raw,
        signature: found.update.signature
      };
    }
    if (!data.status_only && shouldOfferRepair(found, now) && found.task
        && (found.task.type!=='configure_sip'||(sipAllowed(found,found.task.params)&&sipAllowed(data,found.task.params)))) {
      body.task = repairOfferPayload(found.task);
    }
    return json(body);
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

function verifyLocateTaskFromReport(device,record){
  const task=device?.task,location=record?.location;
  if(task?.type!=='locate_now'||task.state!=='success'||task.detail!=='location-sampled'
      ||task.result?.stage!=='location'||task.result?.action!=='sampled'||task.result.verified===true)return false;
  if(!location||!['gps','wifi','cell'].includes(location.source))return false;
  const created=Date.parse(task.created_at),sampled=Date.parse(record.sample_at),received=Date.parse(record.received_at);
  if(!Number.isFinite(created)||!Number.isFinite(sampled)||!Number.isFinite(received)
      ||sampled<created||sampled>received+5000)return false;
  task.result.verified=true;
  return true;
}

// 4.7：校验失败进入 rejected，不得安装。
const UPDATE_PUB_PEM = "-----BEGIN PUBLIC KEY-----\n"
  + "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAuHuRa52XY+MxbuXi5azn\n"
  + "9/MoJZEHiGi80WsQOr3ODkaqaLgdd9UBxjkj0dirBmTMGP3yNkm9LUjKxCAyhcd6\n"
  + "RlRe6I6PuFMx6eYOfGfYDu/VTtkCrAYiOJOnnynJfHF8Rul93mLyTA19Vx5S7FWW\n"
  + "JtWN43p0VRVU3YOuat97yWJS4xH2RAzNYz+fLK8GTHSYGdaedF6yiETAH9HB7TLs\n"
  + "c6v0ajptxVD/pU5q1zAWjllpTpcfcN97ma2Bpd82PohOTukFFhzkRO9ZJL5t2zpO\n"
  + "Aev2EdkUUH+FvzsMHDwg8po9Yb3tdw0OfDH5hhk7+Q+GUDV/A8sgANTIRa31Yajc\n"
  + "5QIDAQAB\n"
  + "-----END PUBLIC KEY-----";

function pemSpki(pem) {
  const b64 = String(pem).replace(/-----.*?-----/g, "").replace(/\s/g, "");
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8.buffer;
}

function hexToU8(hex) {
  const h = String(hex || "");
  const u8 = new Uint8Array(h.length / 2);
  for (let i = 0; i < u8.length; i++) u8[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return u8;
}

async function verifyUpdateSig(manifestRaw, sigHex) {
  if (!manifestRaw || !/^[0-9a-fA-F]+$/.test(String(sigHex || "")) || String(sigHex).length % 2) {
    return false;
  }
  try {
    const key = await crypto.subtle.importKey(
      "spki",
      pemSpki(UPDATE_PUB_PEM),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    return crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      hexToU8(sigHex),
      new TextEncoder().encode(manifestRaw)
    );
  } catch (e) {
    return false;
  }
}

async function handleElfReleasePublish(env, request) {
  try {
    const data = await request.json();
    const raw = String(data.manifest_raw || "");
    const sig = String(data.signature || "");
    const apkB64 = String(data.apk_b64 || "");
    if (!raw || !sig || (!apkB64&&!env.__uploadedArtifactKey)) return json({ ok: false, msg: "缺少清单或制品" }, 400);
    if (!(await verifyUpdateSig(raw, sig))) return json({ ok: false, msg: "清单签名无效" }, 400);
    let m;
    try { m = JSON.parse(raw); } catch (e) { return json({ ok: false, msg: "清单不是 JSON" }, 400); }
    const channel=validateReleaseManifest(m),vc=m.versionCode,variant=releaseVariant(m.variant);
    // 唯一性看「通道 + 版本码 + 变体」。同一版本的全量包与精简包版本码相同、哈希不同，
    // 若仍按「通道 + 版本码」判重，第二个变体会被当成冲突制品拒掉。
    const existing=await getStore(env,releaseKey(channel,vc,variant));
    if(existing && (existing.sha256!==m.sha256 || existing.size!==m.size || existing.versionName!==m.versionName
        || existing.certSha256!==m.certSha256))throw Error('同一通道版本码已对应其他制品，请增加版本码');
    const jobMapping=await getStore(env,'elfremote_job_'+m.job_id);
    if(jobMapping) {
      const oldChannel=typeof jobMapping==='number'?'d22':jobMapping.channel;
      const oldVersion=typeof jobMapping==='number'?jobMapping:jobMapping.versionCode;
      const oldRelease=await getStore(env,releaseKey(oldChannel,oldVersion));
      if(oldChannel!==channel || oldVersion!==vc || (jobMapping.manifest_raw || oldRelease?.manifest_raw)!==raw)throw Error('发布编号已被使用，请生成新的发布编号');
    }
    if(m.device_id) {
      const target=(await loadDevices(env)).find(d=>d.id===m.device_id);
      if(!target || deviceReleaseChannel(target,await loadDeviceModels(env))!==channel)throw Error('清单目标设备与发布通道不匹配');
    }
    const rel = {
      channel,variant,package:m.package,model_id:RELEASE_CHANNELS[channel].model_id,
      versionCode: vc,
      versionName: String(m.versionName || ""),
      sha256: String(m.sha256 || ""),
      size: Number(m.size || 0),
      certSha256: String(m.certSha256 || ""),
      manifest_raw: raw,
      signature: sig,
      apk_key: env.__uploadedArtifactKey==='apks/'+m.sha256 ? env.__uploadedArtifactKey : await saveReleaseApk(env, m, apkB64),
      expires_at: m.expires_at || null,
      job_id: String(m.job_id || "")
    };
    if (m.device_id && data.publish_only!==true) {
      await assignReleaseToDevice(env, String(m.device_id), rel);
    }
    await setStore(env, releaseKey(channel,vc,variant), rel);
    const list = (await getStore(env, releaseListKey(channel))) || [];
    if (list.indexOf(vc) < 0) list.push(vc);
    await setStore(env, releaseListKey(channel), list);
    if (rel.job_id) await setStore(env, "elfremote_job_" + rel.job_id, {channel,versionCode:vc,apk_key:rel.apk_key,manifest_raw:raw});
    if(await env.__storage?.get('elfremote_apk_retention_keep')===10){const read=k=>getStore(env,k),devices=await loadDevices(env),plan=await releaseRetentionPlan(read,devices);await retireReleases(env.__storage,read,devices,plan.digest);}
    return json({ ok: true, channel, package:rel.package, versionCode: vc, versionName: rel.versionName, sha256:rel.sha256, size:rel.size });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

/** 取某个资产通道里最新的、未退休未过期的发布；没有就返回 null。 */
async function latestAssetRelease(env,channel){
  try{
    if(!isAssetChannel(channel))return null;
    const ids=(await getStore(env,releaseListKey(channel)))||[];
    let best=null;
    for(const id of ids){
      const rel=await getStore(env,releaseKey(channel,id));
      if(!rel||rel.retired_at||typeof rel.manifest_raw!=='string')continue;
      const m=JSON.parse(rel.manifest_raw);
      if(Number(m.expires_at)>0&&Number(m.expires_at)<=Date.now())continue;
      if(!best||Number(m.versionCode)>best.versionCode)best={versionCode:Number(m.versionCode),manifest_raw:rel.manifest_raw,signature:rel.signature};
    }
    return best;
  }catch(unavailable){console.error('asset_release_lookup_failed',channel);return null;}
}

async function handleElfReleaseList(env,url) {
  try {
    let channel=releaseChannel(url.searchParams.get('channel') ?? undefined);
    const deviceId=url.searchParams.get('device_id');
    if(deviceId) {
      const device=(await loadDevices(env)).find(d=>d.id===deviceId);
      if(!device)return json({ok:false,msg:'未找到该设备'},404);
      const selected=deviceReleaseChannel(device,await loadDeviceModels(env));
      if(url.searchParams.has('channel') && selected!==channel)throw Error('设备与发布通道不匹配');
      channel=selected;
    }
    const ids=(await getStore(env,releaseListKey(channel))) || [],out=[];
    for(const id of ids) {
      // 一个版本码下可能同时存在全量包与精简包，两个都要列出来，面板才能分别下发；
      // 缺省（无 variant）的旧记录按 full 读，既有存储键不必迁移。
      for(const variant of RELEASE_VARIANTS) {
        const rel=await getStore(env,releaseKey(channel,id,variant));if(!rel||rel.retired_at)continue;
        const m=JSON.parse(rel.manifest_raw||'{}');
        if(deviceId && m.device_id && m.device_id!==deviceId)continue;
        out.push({channel,variant:releaseVariant(rel.variant),package:rel.package||RELEASE_CHANNELS[channel].package,
          model_id:RELEASE_CHANNELS[channel].model_id,
          versionCode:rel.versionCode,versionName:rel.versionName,sha256:rel.sha256,size:rel.size,certSha256:rel.certSha256,
          expires_at:rel.expires_at,expired:Number(rel.expires_at)>0&&Number(rel.expires_at)<=Date.now()});
      }
    }
    // 同版本码内精简包排在前面：它是日常更新用的那个，下拉里应先被看到。
    out.sort((a,b)=>b.versionCode-a.versionCode||(a.variant==='slim'?-1:1));
    return json({ok:true,channel,releases:out,store:env.ELF_DO?'do':'kv',
      ...(channel === 'd31' ? {auto_follow: publicD31Recommendation(await env.__storage?.get(D31_RECOMMENDATION_KEY))} : {})});
  } catch(e){return json({ok:false,msg:e.message},400);}
}

async function releaseForDevice(env,device,input,version) {
  const channel=deviceReleaseChannel(device,await loadDeviceModels(env));
  if(input.channel!==undefined && releaseChannel(input.channel)!==channel)throw Error('设备与发布通道不匹配');
  // 没指定变体时不擅自挑：取这个版本码下实际存在的那些，
  // 由 preferredRelease 选（有精简包就用精简包，它才是日常更新用的）。
  if(input.variant!==undefined)return getStore(env,releaseKey(channel,version,releaseVariant(input.variant)));
  const found=[];
  for(const variant of RELEASE_VARIANTS){
    const rel=await getStore(env,releaseKey(channel,version,variant));
    if(rel)found.push({...rel,variant:releaseVariant(rel.variant)});
  }
  return preferredRelease(found);
}

async function handleElfAssign(env, request) {
  try {
    const data = await request.json();
    if (['recommend_d31', 'pause_d31_auto_follow'].includes(data.action)) {
      const recommendation = await setD31Recommendation({storage: env.__storage, read: key => getStore(env, key),
        devices: await loadDevices(env), models: await loadDeviceModels(env), allowedIds: env.D31_AUTO_FOLLOW_DEVICE_IDS}, data);
      return json({ok: true, auto_follow: recommendation});
    }
    const deviceId = String(data.device_id || "").trim();
    const vc = Number(data.versionCode || 0);
    if (!deviceId || vc <= 0) return json({ ok: false, msg: "缺少设备或版本" }, 400);
    const device=(await loadDevices(env)).find(d=>d.id===deviceId);
    if(!device)return json({ok:false,msg:"未找到该设备"},404);
    const rel = await releaseForDevice(env,device,data,vc);
    if (!rel||rel.retired_at) return json({ ok: false, msg: "未发布该版本或已清理" }, 404);
    const d = await assignReleaseToDevice(env, deviceId, rel, data);
    if (!d) return json({ ok: false, msg: "未找到该设备" }, 404);
    return json({ ok: true, update: publicUpdate(d.update) });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

function verifiedManagedUpdater(device) {
  return device.managed_update_v2 === true && (device.update?.recovery_updater_verified === true
    || (device.update?.job_id && ["success", "recovered"].includes(device.update.state)));
}

async function assignReleaseToDevice(env, deviceId, rel, input = {}) {
  const list = await loadDevices(env);
  let found = null;
  for (let i = 0; i < list.length; i++) {
    if (list[i].id !== deviceId) continue;
    if (list[i].enabled === false) throw new Error("设备已停用");
    const manifest = JSON.parse(rel.manifest_raw);
    const channel=manifestChannel(manifest);
    // 资产通道（代理核心这类裸二进制）绝不能走到这里：这条路会在设备记录上建 update 记录，
    // 设备的更新器会消费它并按 APK 安装。22 MB 的 gz 被拿去 pm install 是必然出事的。
    // 核心的下发走 configure_proxy 的参数，带签名清单由设备自己验签，不经更新通道。
    if(isAssetChannel(channel))throw Error("资产通道不能指派为客户端更新");
    if(deviceReleaseChannel(list[i],await loadDeviceModels(env))!==channel)throw Error("设备与发布制品不匹配");
    if(['d31','gateway'].includes(channel) && (list[i].managed_update!==true || list[i].managed_update_v2!==true))throw Error("客户端尚未启用独立更新器");
    if(channel==='gateway'&&(list[i].app_package!==manifest.package||list[i].app_cert_sha256!==manifest.certSha256||list[i].app_abi!==manifest.abi))throw Error('网关已装应用与制品不匹配');
    if (manifest.device_id && manifest.device_id !== deviceId) throw new Error("清单目标设备不匹配");
    const recoveryUpdater = verifiedManagedUpdater(list[i]);
    if (list[i].status_only && list[i].managed_update !== true && !recoveryUpdater) throw new Error("当前客户端尚未接通更新");
    if (Number(rel.expires_at) > 0 && Number(rel.expires_at) <= Date.now()) throw new Error("该发布清单已过期，请重新发布有效版本");
    const modern = list[i].managed_update_v2 === true;
    const requestId = String(input.request_id || "");
    if (requestId && !/^[a-zA-Z0-9-]{8,96}$/.test(requestId)) throw new Error("更新请求编号无效");
    if (modern && requestId && list[i].update?.request_id === requestId) {
      if (list[i].update.versionCode !== rel.versionCode || (list[i].update.channel||'d22')!==channel) throw new Error("同一请求不能选择不同版本");
      return list[i];
    }
    if (!modern && list[i].update?.job_id === rel.job_id) {
      if (["rejected","recovered"].includes(list[i].update.state)) throw new Error("旧客户端不支持同版重新尝试，请先安装新版客户端");
      return list[i];
    }
    if (modern && list[i].update?.release_job_id === rel.job_id
        && !["success","recovered","rejected"].includes(list[i].update.state)
        && Number(list[i].update.expires_at) > Date.now() && !requestId) return list[i];
    if (list[i].update?.job_id && !["success","recovered","rejected"].includes(list[i].update.state)
        && (!list[i].update.expires_at || Number(list[i].update.expires_at) > Date.now())) throw new Error("已有更新进行中");
    await rememberD31Update(env.__storage, list[i]);
    list[i].update = {
      channel,package:manifest.package,
      job_id: modern ? "update-" + crypto.randomUUID() : rel.job_id,
      release_job_id: rel.job_id,
      request_id: requestId,
      managed_update_v2: modern,
      recovery_updater_verified: !!recoveryUpdater,
      state: "pending",
      updated_at: new Date().toISOString(),
      versionCode: rel.versionCode,
      versionName: rel.versionName,
      manifest_raw: rel.manifest_raw,
      signature: rel.signature,
      expires_at: modern ? Date.now() + 3600000 : rel.expires_at,
      detail: ""
    };
    if (list[i].status_only) list[i].update.managed_update_v1 = true;
    await rememberD31Update(env.__storage, list[i]);
    found = list[i];
    break;
  }
  if (!found) return null;
  await saveDevices(env, list);
  return found;
}

async function handleElfUpdateProgress(env, request) {
  try {
    const data = await request.json();
    const deviceId = String(data.device_id || "").trim();
    const token = String(data.token || "");
    const jobId = String(data.job_id || "").trim();
    const state = String(data.state || "").trim();
    if (!deviceId || !token || !jobId || !state) {
      return json({ ok: false, msg: "缺少进度字段" }, 400);
    }
    const tokenSha = await sha256Hex(token);
    const list = await loadDevices(env);
    let found = null;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id !== deviceId) continue;
      if (!list[i].token_sha256 || list[i].token_sha256 !== tokenSha) {
        return json({ ok: false, msg: "设备凭证无效" }, 401);
      }
      applyUpdateProgress(list[i], jobId, state, data.detail);
      try { await rememberD31Update(env.__storage, list[i]); }
      catch { return json({ok: false, msg: '更新记录暂不可用，请稍后重试'}, 503); }
      found = list[i];
      break;
    }
    if (!found) return json({ ok: false, msg: "未找到该设备" }, 404);
    await saveDevices(env, list);
    return json({ ok: true, update: publicUpdate(found.update) });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

function addManagedTaskOffer(body, device, report, now) {
  if(device.enabled!==false&&report.managed_share_link_tasks===true&&device.task?.managed_share_link_v1===true
    &&device.task.type==='show_share_link'&&shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_share_link_v1:true};
  if(device.enabled!==false&&report.managed_contacts_page_v1===true&&device.task?.type==='contacts_page'&&shouldOfferRepair(device,now))body.managed_task={...repairOfferPayload(device.task),managed_exec_v1:true,managed_contacts_page_v1:true};
  if(device.enabled!==false&&report.managed_file_return===true&&device.task?.type==='get_file'&&device.task.managed_file_return_v1&&shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_file_return_v1:true};
  if (device.enabled !== false && ((report.managed_exec_tasks === true && device.task?.type === 'root_exec')
      || (report.managed_file_operations === true && device.task?.type === 'file_manage')
      || (report.managed_system_settings === true && device.task?.type === 'system_config')
      || (report.managed_sip_account === true && device.task?.type === 'configure_sip' && sipAllowed(device,device.task.params) && sipAllowed(report,device.task.params))
      || (report.managed_zello_account === true && device.task?.type === 'configure_zello'))
      && device.task.managed_exec_v1 && shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_exec_v1:true};
  if (device.enabled !== false && report.managed_file_tasks === true && device.task?.type === 'send_file'
      && device.task.managed_file_v1 && shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_file_v1:true};
  if (device.enabled !== false && report.status_only === true
      && (report.managed_update === true || (report.managed_update_v2 === true && verifiedManagedUpdater(device)))
      && device.update?.managed_update_v1 === true && shouldOfferUpdate(device, now))
    body.managed_update = {manifest_raw:device.update.manifest_raw,signature:device.update.signature,managed_update_v1:true,
      ...(device.update.managed_update_v2 ? {task_id:device.update.job_id,task_expires_at:device.update.expires_at,task_device_id:device.id} : {})};
  if (device.enabled !== false && report.status_only === true && report.managed_log_tasks === true
      && device.task?.managed_log_v1 === true && device.task.type === "pull_logs" && shouldOfferRepair(device, now))
    body.managed_task = {...repairOfferPayload(device.task), managed_log_v1:true};
  if (device.enabled !== false && report.status_only === true && report.managed_heal_tasks === true
      && device.task?.managed_heal_v1 === true && device.task.type === "heal_network" && shouldOfferRepair(device, now))
    body.managed_task = {...repairOfferPayload(device.task), managed_heal_v1:true};
  if (device.enabled !== false && report.status_only === true && report.managed_reboot_tasks === true
      && device.task?.managed_reboot_v1 === true && device.task.type === "reboot" && shouldOfferRepair(device, now))
    body.managed_task = {...repairOfferPayload(device.task), managed_reboot_v1:true};
  if (device.enabled !== false && report.status_only === true && report.managed_adbd_tasks === true
      && device.task?.managed_adbd_v1 === true && device.task.type === "restart_adbd" && shouldOfferRepair(device, now))
    body.managed_task = {...repairOfferPayload(device.task), managed_adbd_v1:true};
  if (device.enabled !== false && report.status_only === true && report.managed_wifi_scan_tasks === true
      && device.task?.managed_wifi_scan_v1 === true && device.task.type === "scan_wifi" && shouldOfferRepair(device, now))
    body.managed_task = {...repairOfferPayload(device.task), managed_wifi_scan_v1:true};
  if (device.enabled !== false && isGateway(device) && report.status_only === true && report.managed_wifi_config_tasks === true
      && device.task?.managed_wifi_config_v1 === true && device.task.type === "connect_wifi" && shouldOfferRepair(device, now))
    body.managed_task = {...repairOfferPayload(device.task), managed_wifi_config_v1:true};
  if (device.enabled !== false && report.status_only === true && report.managed_alarm_tasks === true
      && device.task?.managed_alarm_v1 === true && ["play_alarm", "stop_alarm"].includes(device.task.type) && shouldOfferRepair(device, now))
    body.managed_task = {...repairOfferPayload(device.task), managed_alarm_v1:true};
  if (device.enabled !== false && report.status_only === true && report.managed_locate_tasks === true
      && device.task?.managed_locate_v1 === true && device.task.type === "locate_now" && shouldOfferRepair(device, now))
    body.managed_task = {...repairOfferPayload(device.task), managed_locate_v1:true};
  if(device.enabled!==false && !isGateway(device) && report.status_only===true && report.managed_config_tasks===true
      && device.task?.managed_config_v1===true && CONFIG_TYPES.includes(device.task.type) && shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_config_v1:true};
  // 这一处最要命：它是把任务真正交到设备手里的那一步。按型号挡住，任务会在服务端一直 pending 到过期，
  // 而面板上看着是「已下发」，现场却什么都没发生——比直接报错更难查。
  if(device.enabled!==false&&report.status_only===true&&report.managed_proxy_tasks===true
      &&device.task?.managed_proxy_v1===true&&PROXY_TASK_TYPES.includes(device.task.type)&&shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_proxy_v1:true};
  if(device.enabled!==false&&isGateway(device)&&report.status_only===true&&report.managed_lost_message_v1===true
      &&device.task?.managed_lost_message_v1===true&&LOST_MESSAGE_TASK_TYPES.includes(device.task.type)&&shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_lost_message_v1:true};
  if(device.enabled!==false&&isGateway(device)&&report.status_only===true&&report.managed_pixel_companion_v1===true
      &&device.task?.managed_pixel_companion_v1===true&&device.task.type===PIXEL_COMPANION_TASK_TYPE&&shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_pixel_companion_v1:true};
  if(report.managed_lost_safety_v1===true&&device.safety_task&&shouldOfferRepair({task:device.safety_task},now))
    body.managed_safety_task={...repairOfferPayload(device.safety_task),managed_lost_v1:true};
  if(device.enabled!==false && report.status_only===true && report.managed_lost_tasks===true
      && device.task?.managed_lost_v1===true && ["set_lost_mode","wipe_data"].includes(device.task.type) && shouldOfferRepair(device,now))
    body.managed_task={...repairOfferPayload(device.task),managed_lost_v1:true};
}

async function handleElfEnqueueTask(env, request) {
  try {
    const data = await request.json();
    const deviceId = String(data.device_id || "").trim();
    if (!deviceId) return json({ ok: false, msg: "缺少设备" }, 400);
    const list = await loadDevices(env);
    let found = null;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id !== deviceId) continue;
      found = list[i];
      break;
    }
    if (!found) return json({ ok: false, msg: "未找到该设备" }, 404);
    if(found.enabled===false&&!isLostSafety(data)) return json({ok:false,msg:"设备已停用"},409);
    if(data.action==='prepare_wipe') {
      const confirmation=prepareWipe(found,data.phrase);await saveDevices(env,list);return json({ok:true,confirmation});
    }
    if(data.type==='set_lost_mode' && data.params?.version===2 && !found.managed_lost_v2&&!(isLostSafety(data)&&found.managed_lost_safety_v1))return json({ok:false,msg:'请更新客户端后使用系统锁屏'},409);
    if(data.type==='set_lost_mode'&&data.params?.version===2&&!isLostSafety(data)&&!found.managed_lost_safety_v1)return json({ok:false,msg:'请先更新客户端的丢失模式安全修复'},409);
    if(data.type==='wipe_data'){data.expires_at=authorizeWipe(found,data.params);if(found.managed_lost_safety_v1)data.params={...data.params,expected_revision:found.lost_mode?.revision};}
    if(data.type==='set_lost_mode'&&!isLostSafety(data)&&found.managed_lost_safety_v1&&(!found.lost_mode?.revision||data.params?.expected_revision!==found.lost_mode.revision))return json({ok:false,msg:'设备策略已改变，请刷新后再设置'},409);
    if(data.action==='cancel') {
      if(found.task?.id!==data.task_id || !['system_config','root_exec','send_file','get_file','file_manage','configure_sip','configure_zello','show_share_link',PIXEL_COMPANION_TASK_TYPE,...PROXY_TASK_TYPES].includes(found.task?.type)) return json({ok:false,msg:'未找到该任务'},404);
      if(isNetworkTask(found.task)){const cancel_outcome=cancelNetworkTask(found.task);await saveDevices(env,list);return json({ok:true,cancel_outcome,task:publicRepair(found.task)});}
      if(['pending','claimed','running'].includes(found.task.state)) {found.task.cancel_requested=true;await saveDevices(env,list);}
      return json({ok:true,task:publicRepair(found.task)});
    }
    if (String(data.type || "") === "install_apk") {
      const vc = Number(data.params?.versionCode || data.versionCode || 0);
      if (!Number.isInteger(vc) || vc <= 0) return json({ok:false,msg:"缺少有效 versionCode"},400);
      const release = await releaseForDevice(env,found,{channel:data.channel ?? data.params?.channel},vc);
      if (!release) return json({ok:false,msg:"未发布该版本"},404);
      const assigned = await assignReleaseToDevice(env, deviceId, release, data);
      return json({ok:true,kind:"update",update:publicUpdate(assigned.update)});
    }
    // 任务类型 → 能力位的对照在 control-plane.js 的 TASK_CAPABILITIES，这里不再手写 || 链。
    if(found.status_only && !taskCapable(found,data.type,isGateway(found))) return json({ok:false,msg:"当前客户端尚未接通该任务"},409);
    if(data.type==='file_manage' && data.params?.action==='delete' && !found.managed_file_delete)return json({ok:false,msg:'客户端尚未支持删除文件'},409);
    if(data.type==='contacts_page'&&found.managed_contacts_page_v1!==true)return json({ok:false,msg:'客户端尚未支持通讯录分页',not_enqueued:true},409);
    if(LOST_MESSAGE_TASK_TYPES.includes(data.type)&&(!isGateway(found)||found.managed_lost_message_v1!==true))
      return json({ok:false,msg:'当前 Pixel Gateway 尚未支持丢失信息控制'},409);
    if(data.type===PIXEL_COMPANION_TASK_TYPE&&(!isGateway(found)||found.managed_pixel_companion_v1!==true))
      return json({ok:false,msg:'当前 Pixel Gateway 尚未声明伴随组件暂存能力'},409);
    if(data.type==="system_config" && !found.managed_system_settings)return json({ok:false,msg:"请更新客户端后使用系统配置"},409);
    const allowNetworkAcceptance=isNetworkTask(data)&&networkAcceptanceAllowed(found,data.params,env.D31_NETWORK_ACCEPTANCE_JSON);
    if(data.type==='system_config'&&data.params?.action==='set'&&!systemSettingAllowed(found,data.params.group,data.params.key,data.params.package)&&!allowNetworkAcceptance)return json({ok:false,msg:'设备尚不支持此设置，未下发修改'},409);
    if(data.type==='connect_wifi'&&!isGateway(found)&&!systemSettingAllowed(found,'wifi','connect'))return json({ok:false,msg:'设备网络修改尚未接通，未下发修改'},409);
    if(data.type==="configure_zello" && !found.managed_zello_account)return json({ok:false,msg:"客户端尚未支持Zello账号配置"},409);
    if(data.type==="configure_sip"){
      try{checkSipTarget(found,data.params||{});}catch(e){return json({ok:false,msg:e.message},409);}
    }
    if(found.task && repairExpired(found.task,Date.now()) && ["pending","claimed","running"].includes(found.task.state)&&!holdNetworkTask(found.task)){
      found.task.state="expired";
      if(PROXY_TASK_TYPES.includes(found.task.type)){found.task.params={};delete found.task.proxy_download_token_sha256;found.task.detail='代理任务已过期';found.task.completed_at=new Date().toISOString();}
      if(found.task.type===PIXEL_COMPANION_TASK_TYPE){found.task.params={};found.task.detail='companion-task-expired';found.task.completed_at=new Date().toISOString();}
    }
    let params = data.params,proxyDownloadTokenSha256=null;
    if(PROXY_TASK_TYPES.includes(data.type)){
      if(found.managed_proxy_tasks!==true)return json({ok:false,msg:'客户端尚未支持代理管理'},409);
      data.id=String(data.id||'').trim()||('t'+crypto.randomUUID().replaceAll('-',''));
      const deadline=Date.now()+30*60*1000,requested=Number(data.expires_at);
      data.expires_at=Math.min(deadline,Number.isFinite(requested)&&requested>0?requested:deadline);
      // 只有 configure_proxy 走这条：它要生成一次性下载地址、附上核心签名清单。
      // select_proxy_node 与 set_proxy_apps 自带参数，交给 proxyTaskParams 校验即可；
      // 原来整个 PROXY_TASK_TYPES 都塞进 proxyConfigureParams，那个函数对非配置任务
      // 要求参数为空，新类型一进来就会被拒成「代理配置引用无效」。
      if(data.type==='configure_proxy'){
        const existing=await findRepairTask(env.__storage,found,data.id);
        // 核心随配置一起下发：设备自己判断本机有没有、版本对不对，决定要不要拉。
        // 服务端不记「这台装没装」——那份状态只有设备知道，记在服务端迟早和现场不一致。
        const coreRelease=await latestAssetRelease(env,'d31-proxy-core');
        const prepared=await proxyConfigureParams(found,params||{},data.id,existing,'https://'+new URL(env.ELF_BASE_URL||'https://v.elfradio.net').host,coreRelease);
        params=prepared.params;proxyDownloadTokenSha256=prepared.token_sha256;
      }
    }
    if(data.type===PIXEL_COMPANION_TASK_TYPE){
      data.id=String(data.id||'').trim()||('t'+crypto.randomUUID().replaceAll('-',''));
      const deadline=Date.now()+30*60*1000,requested=Number(data.expires_at);
      data.expires_at=Math.min(deadline,Number.isFinite(requested)&&requested>0?requested:deadline);
    }
    if(data.type==='show_share_link'){
      // 链接由服务端现生成后推给设备，设备只负责画二维码，不必用设备令牌反向申请。
      // 信封的 expires_at 是任务领取期限（五分钟），链接有效期另放 params.link_expires_at：
      // 两者含义不同不能共用一个名字，设备离线很久后再上线也不该突然弹出二维码。
      data.id=String(data.id||'').trim()||('t'+crypto.randomUUID().replaceAll('-',''));
      const deadline=Date.now()+5*60*1000,requested=Number(data.expires_at);
      data.expires_at=Math.min(deadline,Number.isFinite(requested)&&requested>0?requested:deadline);
      const origin='https://'+new URL(env.ELF_BASE_URL||'https://v.elfradio.net').host;
      // 有效期沿用分享弹窗上那个下拉框的取值，不传就用默认的一小时。
      // 不接这个参数的话，面板上选了「6 小时」却照样发一小时的链接，界面就是在骗人。
      let shareTtl; try { shareTtl=ttlFromInput(params?.ttl); }
      catch(invalid) { return json({ok:false,msg:invalid.message},400); }
      const {link}=await shareCreateLink(env.__storage,{deviceId,ttlMs:shareTtl,source:'admin',requestId:data.id});
      const linkUrl=shareUrl(origin,link.token);
      // 固定免密：二维码会画在可能摆在公共位置的座机屏幕上，载荷里绝不放口令。
      // qr_text 全大写是因为二维码字母数字模式不收小写，路由已经大小写都收。
      const requestedDisplay=Number(params?.display_ms);
      params={url:linkUrl,qr_text:linkUrl.toUpperCase(),link_expires_at:link.expires_at,
        ...(Number.isFinite(requestedDisplay)&&requestedDisplay>0?{display_ms:requestedDisplay}:{})};
    }
    if(data.type==='set_lost_mode'&&params?.version===2)params={...params,paired:found.paired!==false,unpaired_at_ms:found.unpaired_at_ms||0};
    if(data.type==='configure_sip' && params?.source!==undefined){
      try {
        params=managedSipParams(params,await loadSipBundle(env));
        checkSipTarget(found,params);
      } catch(e) { return json({ok:false,msg:e.message},400); }
    }
    if(data.type==='get_file'){
      if(!found.managed_file_return)return json({ok:false,msg:'客户端尚未支持取回文件'},409);
      params=returnParams(params);data.expires_at=Math.min(Date.now()+86400000,Number(data.expires_at)||Infinity);
    }
    if(data.type==='send_file') {
      if(!found.managed_file_tasks)return json({ok:false,msg:'客户端尚未支持文件接收'},409);
      const old=data.id?await findRepairTask(env.__storage,found,data.id):null;
      params=await validateFileTask(env.__storage,deviceId,params,old?.type==='send_file'&&old.state==='success');
      data.expires_at=Math.min(Date.now()+86400000,Number(data.expires_at)||Infinity);
    }
    const queued = await enqueueRepairTask(found, {
      type: data.type,
      params,
      id: data.id,
      idempotency_key: data.idempotency_key,
      expires_at: data.expires_at
    }, Date.now(), env.__storage,{allowNetworkAcceptance});
    if (!queued.ok) {
      if(data.type==='contacts_page'&&['CONTACTS_SNAPSHOT_BUSY','CONTACTS_SNAPSHOT_GONE'].includes(queued.reason))return json({ok:false,code:queued.reason,not_enqueued:true,msg:queued.reason==='CONTACTS_SNAPSHOT_BUSY'?'已有联系人快照，请先关闭或等待到期':'联系人快照已失效，请重新读取'},409);
      const msg = queued.reason === "unknown-type" ? "未开通该任务类型"
        : queued.reason === "inflight" ? "已有任务进行中"
          + (queued.inflight ? "：" + queued.inflight.type + " " + queued.inflight.id
            + (queued.inflight.releases_at ? "，最迟 " + Math.max(1, Math.ceil((queued.inflight.releases_at - Date.now()) / 60000)) + " 分钟后自动释放" : "") : "")
        : queued.reason === "expired" ? "任务已过期"
        : queued.reason === "idempotency-conflict" ? "该任务编号已用于不同的操作，请创建新任务"
        : "无法入队";
      return json({ ok: false, msg, reason: queued.reason }, 400);
    }
    if(isLostSafety(data)&&found.managed_lost_safety_v1){await saveDevices(env,list);return json({ok:true,duplicate:!!queued.duplicate,task:publicRepair(queued.task)});}
    if(!queued.duplicate && ['system_config','root_exec','file_manage','configure_sip','configure_zello'].includes(data.type)) found.task.managed_exec_v1=true;
    if(!queued.duplicate && data.type==="send_file") found.task.managed_file_v1=true;
    if(!queued.duplicate && data.type==="get_file") found.task.managed_file_return_v1=true;
    if(!queued.duplicate && found.status_only && data.type==="pull_logs") found.task.managed_log_v1=true;
    if(!queued.duplicate && found.status_only && data.type==="heal_network") found.task.managed_heal_v1=true;
    if(!queued.duplicate && found.status_only && data.type==="reboot") found.task.managed_reboot_v1=true;
    if(!queued.duplicate && found.status_only && data.type==="restart_adbd") found.task.managed_adbd_v1=true;
    if(!queued.duplicate && found.status_only && data.type==="scan_wifi") found.task.managed_wifi_scan_v1=true;
    if(!queued.duplicate && found.status_only && isGateway(found) && data.type==="connect_wifi") found.task.managed_wifi_config_v1=true;
    if(!queued.duplicate && found.status_only && found.managed_proxy_tasks===true && PROXY_TASK_TYPES.includes(data.type)){
      found.task.managed_proxy_v1=true;
      if(data.type==='configure_proxy')found.task.proxy_download_token_sha256=proxyDownloadTokenSha256;
    }
    if(!queued.duplicate && found.status_only && isGateway(found) && LOST_MESSAGE_TASK_TYPES.includes(data.type)) found.task.managed_lost_message_v1=true;
    if(!queued.duplicate && found.status_only && isGateway(found) && data.type===PIXEL_COMPANION_TASK_TYPE) found.task.managed_pixel_companion_v1=true;
    if(!queued.duplicate && found.status_only && ["play_alarm","stop_alarm"].includes(data.type)) found.task.managed_alarm_v1=true;
    if(!queued.duplicate && found.status_only && data.type==="show_share_link") found.task.managed_share_link_v1=true;
    if(!queued.duplicate && found.status_only && data.type==="locate_now") found.task.managed_locate_v1=true;
    if(!queued.duplicate && ["set_lost_mode","wipe_data"].includes(data.type)) found.task.managed_lost_v1=true;
    if(data.type==='set_lost_mode'&&found.task.params?.version===2)Object.assign(found.task.params,{paired:found.paired!==false,unpaired_at_ms:found.unpaired_at_ms||0});
    if(data.type==='wipe_data')delete found.wipe_confirmation;
    if(!queued.duplicate && found.status_only && !isGateway(found) && CONFIG_TYPES.includes(data.type)) found.task.managed_config_v1=true;
    await saveDevices(env, list);
    return json({ ok: true, duplicate: !!queued.duplicate, task: publicRepair(queued.task) });
  } catch (e) {
    return json({ ok: false, msg: e.message }, 400);
  }
}

// 设备侧「连接」按钮在本机没有配置时走这条，向服务端要一份配置下发参数。
// 与管理员下发的 configure_proxy 互不干扰：授权记在 device.proxy_offer，不碰 device.task。
async function handleProxyConfigOffer(env, request) {
  try {
    const data = await request.json();
    const deviceId = String(data.device_id || "").trim();
    const token = String(data.token || "");
    const requestId = String(data.request_id || "").trim();
    if (!deviceId || !token || !requestId) return json({ ok: false, msg: "缺少设备凭证或请求编号" }, 400);
    const tokenSha = await sha256Hex(token);
    const list = await loadDevices(env);
    for (let i = 0; i < list.length; i++) {
      if (list[i].id !== deviceId) continue;
      if (!list[i].token_sha256 || list[i].token_sha256 !== tokenSha) return json({ ok: false, msg: "设备凭证无效" }, 401);
      if (list[i].managed_proxy_tasks !== true) return json({ ok: false, msg: "客户端尚未支持代理管理" }, 409);
      const coreRelease = await latestAssetRelease(env, 'd31-proxy-core');
      let granted;
      try {
        granted = await proxyOfferGrant(list[i], requestId, Date.now(),
          'https://' + new URL(env.ELF_BASE_URL || 'https://v.elfradio.net').host, coreRelease);
      } catch (e) { return json({ ok: false, msg: e.message }, 409); }
      if (!granted.reused) await saveDevices(env, list);
      return json({ ok: true, reused: granted.reused, params: granted.params });
    }
    return json({ ok: false, msg: "未找到设备" }, 404);
  } catch (e) { return json({ ok: false, msg: e.message }, 400); }
}

/**
 * 设备来问：我这个精简包要的那份原生库，去哪儿下。
 *
 * 按哈希点名，不按版本：设备要的是它自己 APK 里写死的那一份，服务端只负责
 * 在已发布的资产里找到对得上的那条，找不到就直说。之所以敢这么简单——
 * 完整性不在这条应答里，设备下完之后拿自己 APK 内的哈希校验字节，
 * 那个哈希在 APK 签名覆盖范围内，服务端改不动。这里即使整个被攻破，
 * 能做到的也只是让设备白下一次、然后丢掉。
 */
async function handleMediaNativeOffer(env, request) {
  try {
    const data = await request.json();
    const deviceId = String(data.device_id || "").trim();
    const token = String(data.token || "");
    const sha256 = String(data.sha256 || "").toLowerCase();
    if (!deviceId || !token) return json({ ok: false, msg: "缺少设备凭证" }, 400);
    if (!/^[0-9a-f]{64}$/.test(sha256)) return json({ ok: false, msg: "缺少原生库指纹" }, 400);
    const tokenSha = await sha256Hex(token);
    const device = (await loadDevices(env)).find(d => d.id === deviceId);
    if (!device) return json({ ok: false, msg: "未找到设备" }, 404);
    if (!device.token_sha256 || device.token_sha256 !== tokenSha) return json({ ok: false, msg: "设备凭证无效" }, 401);
    const found = await assetReleaseBySha(env, MEDIA_NATIVE_CHANNEL, sha256);
    // 没有对应资产是运维漏了发布，不是设备的错；说清楚，别让现场去猜「通信怎么灰的」。
    if (!found) return json({ ok: false, msg: "服务端尚未发布该原生库" }, 404);
    return json({ ok: true, url: found.url, size: found.size, sha256: found.sha256 });
  } catch (e) { return json({ ok: false, msg: e.message }, 400); }
}

const MEDIA_NATIVE_CHANNEL = 'd22-media-native';
/** 在某个资产通道里按内容哈希找已发布记录；退休或过期的不算。 */
async function assetReleaseBySha(env, channel, sha256) {
  try {
    if (!isAssetChannel(channel)) return null;
    const ids = (await getStore(env, releaseListKey(channel))) || [];
    for (const id of ids) {
      const rel = await getStore(env, releaseKey(channel, id));
      if (!rel || rel.retired_at || typeof rel.manifest_raw !== 'string') continue;
      const m = JSON.parse(rel.manifest_raw);
      if (m.sha256 !== sha256) continue;
      if (Number(m.expires_at) > 0 && Number(m.expires_at) <= Date.now()) continue;
      return { url: m.url, size: Number(m.size), sha256: m.sha256, versionCode: Number(m.versionCode) };
    }
    return null;
  } catch (unavailable) { console.error('media_native_lookup_failed'); return null; }
}

// MCP 使用计数攒在这里，满 20 次或 1 分钟才落盘一次。
// 放模块级而不是 DO 实例上：键是令牌哈希，不同设备不会撞；进程重启丢掉的最多是
// 最后那一批计数，而计数本来就只用于判断「这个令牌最近有没有人在用」。
const mcpUsage = new Map();
// 一个令牌同时只让一个 agent 连着：两个 agent 共用同一个令牌会互相覆盖任务槽、
// 抢对方的结果，现场表现是命令莫名其妙丢失。会话只存内存，与 ADB/媒体会话一致。
const mcpSessions = new Map();

function mcpOrigin(env) {
  return 'https://' + new URL(env.ELF_BASE_URL || 'https://v.elfradio.net').host;
}

/** 令牌管理：列出 / 新建。鉴权与设备范围裁决已在上游完成（分享用户只能碰自己那台）。 */
async function handleMcpTokens(env, request, url, method) {
  const storage = env.__storage;
  if (!storage) return json({ ok: false, msg: '设备存储不可用' }, 503);
  try {
    if (method === 'GET') {
      const deviceId = String(url.searchParams.get('device_id') || '');
      if (!deviceId) return json({ ok: false, msg: '设备编号无效' }, 400);
      return json({ ok: true, tokens: await mcpListTokens(storage, deviceId),
        scopes: MCP_SCOPES, ttls: Object.keys(MCP_TTL_PRESETS), server_time: Date.now() });
    }
    const data = await request.json();
    const device = (await loadDevices(env)).find(d => d.id === String(data.device_id || ''));
    if (!device) return json({ ok: false, msg: '未找到设备' }, 404);
    // 分享页建的令牌要记住来源链接：删掉那条链接时连带吊销，否则链接收回了钥匙还在。
    const share = env.__ctx?.kind === 'share';
    const created = await mcpCreateToken(storage, { deviceId: device.id, deviceName: device.name,
      name: data.name, ttl: data.ttl, scopes: data.scopes,
      source: share ? 'share' : 'admin', link_token: share ? env.__ctx.link_token : null });
    // secret 是唯一一次能拿到明文的机会；服务器这边只留了哈希。
    return json({ ok: true, secret: created.secret, token: created.token,
      server_name: created.server_name, endpoint: mcpOrigin(env) + '/api/mcp' });
  } catch (error) { return json({ ok: false, msg: error.message }, 400); }
}

async function handleMcpTokenDelete(env, request) {
  const storage = env.__storage;
  if (!storage) return json({ ok: false, msg: '设备存储不可用' }, 503);
  try {
    const data = await request.json();
    const removed = await mcpRevokeToken(storage, String(data.device_id || ''), String(data.id || ''));
    return removed ? json({ ok: true }) : json({ ok: false, msg: '未找到该令牌' }, 404);
  } catch (error) { return json({ ok: false, msg: error.message }, 400); }
}

/** 面板断开：agent 崩掉时会话要等十五分钟才自己过期，这里让人一键放行。 */
async function handleMcpRelease(env, request) {
  try {
    const data = await request.json();
    const deviceId = String(data.device_id || '');
    if (!deviceId) return json({ ok: false, msg: '设备编号无效' }, 400);
    return json({ ok: true, released: mcpReleaseDevice(mcpSessions, deviceId) });
  } catch (error) { return json({ ok: false, msg: error.message }, 400); }
}

/**
 * 工具实现：一律回头走自己的路由表，和网页调的是同一段代码。
 * 总计划里写死的形态是「薄封装，不复制另一份业务流程」——这里就是那句话的字面落实。
 */
async function mcpToolCall(env, device, name, args) {
  const route = async (path, method, payload) => {
    const response = await app.fetch(new Request('https://elf-store' + path, { method,
      headers: { 'Content-Type': 'application/json' },
      ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) }), env);
    const text = await response.text();
    if (!response.ok) { let msg = text; try { msg = JSON.parse(text).msg || text; } catch {} throw Error(msg); }
    return text;
  };
  const enqueue = async (type, params) => {
    const id = 'mcp-' + crypto.randomUUID();
    const raw = await route('/api/elfremote/task', 'POST', { device_id: device.id, type, id, params });
    const task = JSON.parse(raw).task || {};
    // 立刻推送唤醒。网页下发时这一步在外层 Worker 里做（见 /api/elfremote/task 那段），
    // 而这里是在 DO 内部直接走路由表，绕过了它——不补上的话任务要躺到设备下一次
    // 定时上报才被领走，五分钟一条命令没法用。
    // 用一个自持 stub 复用 pushHttp 本身，而不是把它那段逻辑再抄一遍：
    // stub.fetch 只是把 /__push/* 转成对 pushState 的直接调用，不产生对自己的重入请求。
    try {
      const selfStub = { fetch: (target, init) => pushState(env.__storage,
        new Request(target, init), () => loadDevices(env)) };
      await pushHttp(env, new Request('https://elf-store/api/devices/request-status',
        { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ device_id: device.id }) }), selfStub);
    } catch (unreachable) { console.error('mcp_wake_failed'); }
    // 不在这里等结果：整个 DO 的请求是串行的，等三十秒等于把这台设备的所有流量一起卡住。
    return JSON.stringify({ task_id: task.id || id, state: task.state || 'pending',
      下一步: '用 task_status 查这个 task_id，通常三到十秒出结果' }, null, 1);
  };
  if (name === 'device_info') {
    const caps = {};
    for (const [key, value] of Object.entries(device))
      if (key.startsWith('managed_') && typeof value === 'boolean') caps[key] = value;
    return JSON.stringify({ 设备: device.name || device.id, 编号: device.id,
      客户端版本: device.app_version || null, 在线: device.online === true,
      最后上报: device.last_reported_at || null, 电量: device.battery ?? null,
      网络: device.network || null, 定位: device.location || null,
      发布通道: device.update_channel || null, 已启用: device.enabled !== false,
      能力位: caps }, null, 1);
  }
  if (name === 'releases')
    return route('/api/elfremote/releases?device_id=' + encodeURIComponent(device.id), 'GET');
  if (name === 'task_status') {
    const id = String(args.task_id || '');
    if (!id) throw Error('缺少 task_id');
    return route('/api/elfremote/tasks?device_id=' + encodeURIComponent(device.id)
      + '&task_id=' + encodeURIComponent(id), 'GET');
  }
  if (name === 'install') {
    const versionCode = Number(args.versionCode);
    if (!Number.isSafeInteger(versionCode) || versionCode <= 0) throw Error('versionCode 无效');
    return route('/api/elfremote/assign', 'POST', { device_id: device.id,
      channel: device.update_channel, versionCode,
      ...(args.variant ? { variant: args.variant } : {}), request_id: crypto.randomUUID() });
  }
  if (name === 'run') {
    const command = String(args.command || '').trim();
    if (!command) throw Error('缺少 command');
    const timeout = Math.min(120, Math.max(5, Number(args.timeout) || 30));
    return enqueue('root_exec', { command, timeout, cwd: '/' });
  }
  if (name === 'pull_logs') return enqueue('pull_logs', {});
  if (name === 'files') return enqueue('file_manage', args.params || {});
  if (name === 'system_config') return enqueue('system_config', args.params || {});
  throw Error('没有实现这个工具：' + name);
}

/** MCP 端点。凭 Authorization: Bearer 认证，不认管理员会话——它是给 agent 用的。 */
async function handleMcp(env, request, method = 'POST') {
  const storage = env.__storage;
  if (!storage) return json({ ok: false, msg: '设备存储不可用' }, 503);
  const rpcError = (code, message, status) =>
    json({ jsonrpc: '2.0', id: null, error: { code, message } }, status);
  // 只从请求头读，绝不接受放在 URL 查询串里——URL 会进各种访问日志。
  const bearer = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  let record;
  try { record = await mcpAuthenticate(storage, bearer); }
  catch (error) { return rpcError(-32001, error.message, error.status || 401); }
  const device = (await loadDevices(env)).find(d => d.id === record.device_id);
  if (!device) return rpcError(-32002, '这个令牌指向的设备已不存在', 404);
  if (device.enabled === false) return rpcError(-32002, '这台设备已停用', 409);
  // 会话编号按 MCP 规范放在 Mcp-Session-Id 头里。
  const sessionId = request.headers.get('Mcp-Session-Id') || '';
  if (method === 'DELETE') {
    mcpReleaseSession(mcpSessions, record, sessionId);
    return new Response(null, { status: 204 });
  }
  let body;
  try { body = await request.json(); } catch { return rpcError(-32700, '请求不是合法 JSON', 400); }

  const ctx = { scopes: record.scopes, deviceName: device.name || device.id, guide: mcpGuide,
    call: (name, args) => mcpToolCall(env, device, name, args) };
  const batch = Array.isArray(body);
  const messages = batch ? body : [body];
  // 握手就是「占用」，其余请求必须带着自己那个会话编号——带错或没带，就是另一个 agent。
  const handshake = messages.some(m => m && m.method === 'initialize');
  let session = null;
  try {
    session = handshake ? mcpClaimSession(mcpSessions, record, sessionId).session
      : mcpTouchSession(mcpSessions, record, sessionId);
  } catch (error) { return rpcError(-32003, error.message, error.status || 409); }
  const replies = [];
  let called = false;
  for (const message of messages) {
    if (message && message.method === 'tools/call') called = true;
    const reply = await mcpDispatch(message, ctx);
    if (reply) replies.push(reply);
  }
  if (called && mcpNoteUsage(mcpUsage, record.token_sha256, Date.now()))
    await mcpFlushUsage(storage, mcpUsage, record.token_sha256);
  // 全是通知时没有回包：按 JSON-RPC 规范回 202，不能回一个空 body 的 200。
  const headers = session ? { 'Mcp-Session-Id': session.id } : {};
  if (!replies.length) return new Response(null, { status: 202, headers });
  return json(batch ? replies : replies[0], 200, headers);
}

/**
 * 管理员只读：设备列表在存储里的真实字节数。
 * DO 存储单值上限 128 KiB，remote_devices 是整表一个键——越限那一刻所有写入一起失败。
 * 拆键之前先量，拆键之后用它盯索引键有没有再长回去。
 */
async function handleStoreSize(env) {
  const storage = env.__storage;
  if (!storage) return json({ ok: false, msg: '设备存储不可用' }, 503);
  const list = (await storage.get('remote_devices')) || [];
  const indexBytes = JSON.stringify(list).length;
  const ext = [...await storage.list({ prefix: 'device_ext/' })];
  const extBytes = ext.reduce((n, [, v]) => n + JSON.stringify(v).length, 0);
  const devices = list.map(d => ({ id: d.id, name: d.name, bytes: JSON.stringify(d).length,
    ext_bytes: JSON.stringify(ext.find(([k]) => k === 'device_ext/' + d.id)?.[1] ?? null).length }))
    .sort((a, b) => b.bytes - a.bytes);
  return json({ ok: true, limit: 131072, index_bytes: indexBytes,
    index_ratio: Number((indexBytes / 131072).toFixed(3)), ext_keys: ext.length, ext_bytes: extBytes, devices });
}

/**
 * 健康摘要，管理员只读。「无需维护」不等于「无人知晓」：想看的时候打开就是，不发邮件。
 * 只汇总已有的事实（每台最后上报、存储体积、未配对数、agent 连接、额度快照），不新增采集。
 */
async function handleAdminHealth(env) {
  const storage = env.__storage;
  if (!storage) return json({ ok: false, msg: '设备存储不可用' }, 503);
  const now = Date.now();
  const devices = await loadDevices(env);
  const list = (await storage.get('remote_devices')) || [];
  const indexBytes = JSON.stringify(list).length;
  let usage = null;
  try { usage = await (await cfUsageResponse(env)).json(); } catch { usage = null; }
  const metrics = Array.isArray(usage?.metrics) ? usage.metrics
    .filter(m => m && m.limit && typeof m.value === 'number')
    .map(m => ({ id: m.id, ratio: Number((m.value / m.limit).toFixed(3)) })) : [];
  return json({ ok: true, server_time: now,
    storage: { index_bytes: indexBytes, index_ratio: Number((indexBytes / 131072).toFixed(3)), limit: 131072 },
    devices: devices.filter(d => d && d.id).map(d => ({ id: d.id, name: d.name, paired: d.paired !== false,
      enabled: d.enabled !== false, app_version: d.app_version || null, last_reported_at: d.last_reported_at || null,
      silent_ms: d.last_reported_at ? Math.max(0, now - Date.parse(d.last_reported_at)) : null,
      task: d.task ? { id: d.task.id, type: d.task.type, state: d.task.state } : null,
      mcp_session: mcpDeviceSession(mcpSessions, d.id, now) })),
    unpaired: devices.filter(d => d && d.paired === false).length,
    quota: metrics, quota_generated_at: usage?.generatedAt || null,
    retention: (await storage.get(RETENTION_LAST_KEY)) || null });
}

async function handleElfTaskProgress(env, request) {
  try {
    const data = await request.json();
    const deviceId = String(data.device_id || "").trim();
    const token = String(data.token || "");
    const taskId = String(data.task_id || "").trim();
    const state = String(data.state || "").trim();
    if (!deviceId || !token || !taskId || !state) {
      return json({ ok: false, msg: "缺少进度字段" }, 400);
    }
    const tokenSha = await sha256Hex(token);
    const list = await loadDevices(env);
    let found = null;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id !== deviceId) continue;
      if (!list[i].token_sha256 || list[i].token_sha256 !== tokenSha) {
        return json({ ok: false, msg: "设备凭证无效" }, 401);
      }
      if(data.action==='network-confirmation'){
        if(list[i].task?.id!==taskId)return json({ok:false,msg:'未找到待确认的原任务'},404);
        try{const confirmation=grantNetworkConfirmation(list[i],list[i].task,data);await saveDevices(env,list);return json(confirmation);}catch(e){return json({ok:false,msg:e.message},409);}
      }
      if(list[i].safety_task?.id===taskId){
        applyRepairProgress(list[i],taskId,state,data.detail,data.result);
        await saveDevices(env,list);return json({ok:true,task:publicRepair(list[i].safety_task)});
      }
      if (list[i].task?.id !== taskId) {
        const previous = await findRepairTask(env.__storage,list[i],taskId);
        if(isNetworkTask(previous)||previous?.type==='contacts_page'){
          try{applyRepairProgress({...list[i],task:structuredClone(previous)},taskId,state,data.detail,data.result);}catch(e){return json({ok:false,msg:e.message},409);}
        }
        return previous ? json({ok:true,task:publicRepair(previous)}) : json({ok:false,msg:"未找到该任务"},404);
      }
      if(isNetworkTask(list[i].task)||list[i].task?.type==='contacts_page'){
        try{applyRepairProgress(list[i],taskId,state,data.detail,data.result);}catch(e){return json({ok:false,msg:e.message},409);}
        await saveDevices(env,list);return json({ok:true,task:publicRepair(list[i].task)});
      }
      if (data.result && typeof data.result === "object") {
        delete data.result.artifact;
        if (data.result.log_text !== undefined) {
          if (list[i].task?.id!==taskId || list[i].task?.type!=="pull_logs" || state!=="success"
              || !["running","success"].includes(list[i].task.state)) return json({ok:false,msg:"日志任务状态不匹配"},409);
          data.result.artifact=await saveTaskLog(env,deviceId,taskId,data.result);
        }
      }
      if(list[i].task?.type==='get_file'&&state==='success'){
        const m=await env.__storage.get('file-return/'+deviceId+'/'+taskId);
        if(!m||m.state!=='ready'||m.sha256!==data.result?.sha256||m.size!==data.result?.bytes)return json({ok:false,msg:'文件尚未完整取回'},409);
      }
      applyRepairProgress(list[i], taskId, state, data.detail, data.result);
      if(list[i].task?.type==='send_file'&&list[i].task.state==='success'){
        const fileKey='file-transfer/'+list[i].task.params.transfer_id,m=await env.__storage.get(fileKey);
        if(m){m.state='delivered';m.delivered_at=Date.now();await env.__storage.put(fileKey,m);}
      }
      found = list[i];
      break;
    }
    if (!found) return json({ ok: false, msg: "未找到该设备" }, 404);
    await saveDevices(env, list);
    return json({ ok: true, task: publicRepair(found.task) });
  } catch (e) {
    if (e instanceof Response) return e;
    return json({ ok: false, msg: e.message }, 400);
  }
}

async function handleElfApk(env, pathname) {
  const jobId = decodeURIComponent(pathname.slice("/api/elfremote/apk/".length));
  if (!jobId) return json({ ok: false, msg: "缺少任务" }, 400);
  const mapping = await getStore(env, "elfremote_job_" + jobId);
  if (!mapping) return json({ ok: false, msg: "未知任务" }, 404);
  const channel=typeof mapping==='number'?'d22':mapping.channel;
  const vc=typeof mapping==='number'?mapping:mapping.versionCode;
  const registered=await getStore(env,releaseKey(channel,vc));if(registered?.retired_at)return json({ok:false,msg:'该旧版本已清理'},410);
  const rel = mapping.apk_key ? {apk_key:mapping.apk_key} : await getStore(env,releaseKey(channel,vc));
  if (!rel) return json({ ok: false, msg: "制品缺失" }, 404);
  if (rel.apk_key) {
    const object = await env.ELF_ARTIFACTS?.get(rel.apk_key);
    if (!object) return json({ok:false,msg:"制品暂不可用"},503);
    return new Response(object.body,{headers:{"Content-Type":"application/vnd.android.package-archive","Cache-Control":"no-store"}});
  }
  if (!rel.apk_b64) return json({ ok: false, msg: "制品缺失" }, 404);
  const bin = atob(rel.apk_b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Response(u8, {
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Cache-Control": "no-store"
    }
  });
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}

// ==========================================
// HTML 前端 - 完全避免嵌套模板字符串
// 所有动态 DOM 操作改用字符串拼接
// ==========================================
function logoResponse() {
  const bin = Uint8Array.from(atob(LOGO_PNG_B64), function (c) { return c.charCodeAt(0); });
  return new Response(bin, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400"
    }
  });
}

function brandHtml() {
  return [
    '<a href="/" style="display:flex;align-items:center;gap:.55rem;text-decoration:none;color:inherit">',
    '<img src="/logo.png" alt="elfRemote" width="36" height="36" style="width:36px;height:36px;border-radius:.55rem;object-fit:cover;flex-shrink:0">',
    '<span style="font-weight:700;font-size:1.05rem;white-space:nowrap">elfRemote Manager</span>',
    '</a>'
  ].join("");
}

function renderSipHtml() {
  return [
    '<!DOCTYPE html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta name="elf-panel-version" content="__ELF_PANEL_VERSION__"><script src="/panel-lifecycle.js" defer><\/script><script src="/cf-usage.js" defer><\/script>',
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    '<title>elfRemote Manager</title>',
    '<link rel="icon" type="image/png" href="/logo.png">',
    '<script src="https://cdn.tailwindcss.com"><\/script>',
    '<style>',
    cfUsageStyle,
    'body{background:#0f172a;color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}',
    '.card{background:rgba(30,41,59,.7);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(12px)}',
    '.inp{width:100%;padding:.6rem .9rem;border-radius:.5rem;background:#0f172a;border:1px solid #334155;color:#fff;outline:none;box-sizing:border-box}',
    '.btn-blue{padding:.55rem 1.1rem;background:#2563eb;color:#fff;border-radius:.5rem;cursor:pointer;font-weight:600;border:none;font-size:.85rem}',
    '.btn-green{padding:.5rem 1rem;background:#059669;color:#fff;border-radius:.5rem;cursor:pointer;font-weight:600;border:none;font-size:.8rem}',
    '.btn-gray{padding:.4rem .8rem;background:#334155;color:#cbd5e1;border-radius:.5rem;cursor:pointer;border:none;font-size:.8rem}',
    '.btn-gray:disabled{opacity:.35;cursor:default}',
    '.modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;z-index:50}',
    'table{width:100%;border-collapse:collapse}',
    'th{text-align:left;padding:.65rem .7rem;font-size:.8rem;color:#94a3b8;background:rgba(15,23,42,.6);white-space:nowrap}',
    'td{padding:.65rem .7rem;font-size:.85rem;border-top:1px solid #1e293b;vertical-align:middle}',
    'tr.sel td{background:rgba(30,58,95,.55)}',
    'tr.talking td{animation:talkPulse 2.6s ease-in-out infinite;animation-delay:inherit}',
    '@keyframes talkPulse{0%,100%{background-color:rgba(52,211,153,.10)}50%{background-color:rgba(52,211,153,.34)}}',
    '.sip-table,.dir-table{table-layout:fixed;width:100%}',
    '.sip-table th,.sip-table td,.dir-table th,.dir-table td{overflow:hidden}',
    '.dir-table td{height:3.2rem;box-sizing:border-box}',
    '.c-chk{width:40px}',
    '.c-on{width:52px}',
    '.c-ext{width:84px}',
    '.cell2{display:flex;flex-direction:column;justify-content:center;min-height:2.4em}',
    '.cell2a,.cell2b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}',
    '.cell2a{font-family:monospace;font-size:.8rem}',
    '.cell2b{font-size:.75rem;color:#94a3b8;margin-top:.15rem;min-height:1em}',
    '.btn-icon{width:32px;height:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;background:#334155;color:#e2e8f0;border:none;border-radius:.5rem;cursor:pointer}',
    '.btn-icon:disabled{opacity:.35;cursor:default}',
    '.rowchk{width:16px;height:16px;accent-color:#3b82f6;cursor:pointer}',
    '.stat{flex:1;min-width:120px;padding:.85rem 1rem;border-radius:.8rem;background:rgba(15,23,42,.6);border:1px solid #1e293b}',
    '.mon-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem;width:100%}',
    '.mon-card{background:rgba(15,23,42,.75);border:1px solid #1e293b;border-radius:.8rem;padding:.85rem 1rem;min-width:0}',
    '@media(max-width:800px){.mon-grid{grid-template-columns:1fr}}',
    '.ok{color:#34d399}.bad{color:#f87171}.warn{color:#fbbf24}',
    '.dot{display:inline-block;width:14px;height:14px;border-radius:50%;vertical-align:middle;box-shadow:0 0 0 3px rgba(255,255,255,.08)}',
    '.dot-on{background:#22c55e}.dot-off{background:#ef4444}',
    'a.extlink{color:#93c5fd;text-decoration:none;font-weight:600;cursor:pointer}',
    'a.namelink{color:#e2e8f0;text-decoration:none;cursor:pointer}',
    'a.extlink:hover,a.namelink:hover{text-decoration:underline}',
    '<\/style>',
    '<\/head>',
    '<body>',
    '<div id="loginWrap" class="modal-bg">',
    '<div class="card" style="padding:2rem;border-radius:1rem;width:100%;max-width:420px">',
    '<div style="text-align:center;margin-bottom:1rem">',
    '<img src="/logo.png" alt="elfRemote" width="56" height="56" style="width:56px;height:56px;border-radius:.7rem;object-fit:cover;margin-bottom:.5rem">',
    '<h2 style="font-size:1.3rem;font-weight:700">elfRemote Manager<\/h2>',
    '<p style="font-size:.8rem;color:#94a3b8;margin-top:.3rem">电话管理登录<\/p>',
    '<\/div>',
    '<input id="lu" type="text" value="admin" class="inp" style="margin-bottom:1rem">',
    '<input id="lp" type="password" value="admin888" class="inp" style="margin-bottom:1rem">',
    '<button class="btn-blue" style="width:100%" onclick="doLogin()">登 录<\/button>',
    '<p id="lerr" style="color:#f87171;font-size:.8rem;margin-top:.6rem;text-align:center;display:none"><\/p>',
    '<\/div><\/div>',

    '<header style="border-bottom:1px solid #1e293b;background:rgba(15,23,42,.8);position:sticky;top:0;z-index:30;padding:0 1.5rem">',
    '<div style="max-width:1280px;margin:0 auto;height:4rem;display:flex;align-items:center;justify-content:space-between">',
    '<div style="display:flex;align-items:center;gap:.8rem;flex-wrap:nowrap">',
    brandHtml(),
    '<a href="https://s.elfradio.net/" style="margin-left:.6rem;padding:.35rem .7rem;border-radius:.4rem;color:#cbd5e1;text-decoration:none;font-size:.85rem;font-weight:600;white-space:nowrap">代理节点<\/a>',
    '<a href="/sip" style="padding:.35rem .7rem;border-radius:.4rem;background:#1e3a5f;color:#93c5fd;text-decoration:none;font-size:.85rem;font-weight:600;white-space:nowrap">电话管理<\/a>',
    '<a href="/devices" style="padding:.35rem .7rem;border-radius:.4rem;color:#cbd5e1;text-decoration:none;font-size:.85rem;font-weight:600;white-space:nowrap">设备管理<\/a>',
    '<\/div>',
    '<div style="display:flex;align-items:center;gap:1rem">',
    '<p id="syncHint" style="font-size:.8rem;color:#94a3b8;margin:0;white-space:nowrap">等待同步状态...<\/p>',
    '<button class="btn-gray" onclick="adminSession.openSettings()">&#9881; 全局设置<\/button>',
    cfUsageMarkup,
    '<button class="btn-gray" style="color:#f87171" onclick="logout()">退出<\/button>',
    '<\/div>',
    '<\/div><\/header>',

    '<main style="max-width:1280px;margin:2rem auto;padding:0 1.5rem;display:flex;flex-direction:column;gap:1.5rem">',
    '<div class="card" style="padding:1.5rem;border-radius:1rem">',
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem">',
    '<div><h3 style="font-weight:700">服务器运行状态<\/h3>',
    '<p id="staleHint" style="font-size:.8rem;color:#64748b;margin-top:.3rem">等待心跳...<\/p><\/div>',
    '<button class="btn-gray" onclick="loadSip()">刷新<\/button>',
    '<\/div>',
    '<div id="stats" style="display:flex;flex-wrap:wrap;gap:.8rem"><\/div>',
    '<\/div>',

    '<div class="card" style="padding:1.5rem;border-radius:1rem">',
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1rem;gap:1rem">',
    '<h3 style="font-weight:700;line-height:2.2rem;margin:0">通话组<\/h3>',
    '<div style="display:flex;gap:.5rem;align-items:center">',
    '<button class="btn-green" onclick="openGrp()">+ 添加通话组<\/button>',
    '<button class="btn-gray" onclick="editSelGrp()">编辑<\/button>',
    '<button class="btn-gray" style="color:#f87171" onclick="delSelGrp()">删除<\/button>',
    '<\/div><\/div>',
    '<div style="overflow-x:auto"><table class="sip-table"><colgroup><col class="c-chk"><col class="c-on"><col><col style="width:72px"><col><col style="width:22%"><\/colgroup><thead><tr>',
    '<th><\/th><th><\/th><th>组名<\/th><th>人数<\/th><th>外呼出口<\/th><th>内部通话<\/th>',
    '<\/tr><\/thead><tbody id="gtb"><\/tbody><\/table><\/div><\/div>',

    '<div class="card" style="padding:1.5rem;border-radius:1rem">',
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1rem;gap:1rem">',
    '<h3 style="font-weight:700;line-height:2.2rem;margin:0">网关账户<\/h3>',
    '<div style="display:flex;gap:.5rem;align-items:center">',
    '<button class="btn-green" onclick="openGw()">+ 添加网关<\/button>',
    '<button class="btn-gray" onclick="editSelGw()">编辑<\/button>',
    '<button class="btn-gray" style="color:#f87171" onclick="delSelGw()">删除<\/button>',
    '<\/div><\/div>',
    '<div style="overflow-x:auto"><table class="sip-table"><colgroup><col class="c-chk"><col class="c-on"><col class="c-ext"><col><col><col style="width:90px"><col style="width:90px"><col><col style="width:56px"><col style="width:80px"><\/colgroup><thead><tr>',
    '<th><\/th><th>在线<\/th><th>分机号<\/th><th>名称<\/th><th>公网号码<\/th><th>呼入转发<\/th><th>短信转发<\/th><th>外呼路由<\/th><th>传输<\/th><th>延时<\/th>',
    '<\/tr><\/thead><tbody id="wtb"><\/tbody><\/table><\/div><\/div>',

    '<div class="card" style="padding:1.5rem;border-radius:1rem">',
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1rem;gap:1rem">',
    '<h3 style="font-weight:700;line-height:2.2rem;margin:0">分机目录<\/h3>',
    '<div style="display:flex;gap:.5rem;align-items:center">',
    '<button class="btn-green" onclick="openExt(\'\')">+ 添加分机<\/button>',
    '<button class="btn-gray" onclick="editSelExt()">编辑<\/button>',
    '<button class="btn-gray" style="color:#f87171" onclick="delSelExt()">删除<\/button>',
    '<\/div><\/div>',
    '<div id="groupBoxes" style="display:flex;flex-direction:column;gap:1rem"><\/div>',
    '<\/div>',

    '<div id="fwBox" class="card" style="padding:1.5rem;border-radius:1rem">',
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;gap:1rem;flex-wrap:wrap">',
    '<h3 style="font-weight:700;line-height:2.2rem;margin:0">防火墙<\/h3>',
    '<div id="fwState" style="font-size:.8rem;color:#cbd5e1"><\/div>',
    '<\/div>',
    '<div style="overflow-x:auto"><table class="sip-table" style="min-width:560px"><colgroup><col style="width:30%"><col><col style="width:110px"><col style="width:110px"><col style="width:80px"><\/colgroup><thead><tr>',
    '<th>封禁 IP<\/th><th>尝试的分机<\/th><th>封禁于<\/th><th>剩余<\/th><th><\/th>',
    '<\/tr><\/thead><tbody id="fwtb"><\/tbody><\/table><\/div>',
    '<div id="fwInfo" style="font-size:.75rem;color:#94a3b8;line-height:1.7;margin-top:.8rem"><\/div>',
    '<\/div>',
    '<\/main>',

    '<div id="extWrap" class="modal-bg" style="display:none">',
    '<div class="card" style="padding:1.5rem;border-radius:1rem;width:100%;max-width:520px;max-height:90vh;overflow:auto">',
    '<h3 id="extTitle" style="font-weight:700;margin-bottom:1rem">添加分机<\/h3>',
    '<div style="display:flex;flex-direction:column;gap:.8rem">',
    '<div><label style="font-size:.8rem;color:#cbd5e1">分机号<\/label><input id="eExt" class="inp"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">名称<\/label><input id="eName" class="inp"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">密码<\/label><input id="ePw" type="password" class="inp" placeholder="留空则不修改现有密码"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">通话组<\/label><select id="eGroup" class="inp"><\/select><\/div>',
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:.6rem">',
    '<div><label style="font-size:.8rem;color:#cbd5e1">外呼权限<\/label><select id="eOut" class="inp"><option value="1">允许<\/option><option value="0">禁止<\/option><\/select><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">短信权限<\/label><select id="eSms" class="inp"><option value="0">禁止<\/option><option value="1">允许<\/option><\/select><\/div>',
    '<\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">无条件呼叫转移<\/label><input id="eCf" class="inp" placeholder="空=不转移"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">遇忙转移<\/label><input id="eCfb" class="inp" placeholder="空=不转移"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">无应答转移<\/label><input id="eCfu" class="inp" placeholder="空=不转移"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">振铃超时（秒）<\/label><input id="eRing" type="number" class="inp" value="60"><\/div>',
    '<div id="eBanBox" style="display:none"><select id="eBanAction" class="inp" aria-label="IP封禁状态" onchange="changeSipBan()"><option value="unban">正常<\/option><option value="ban">封禁<\/option><option value="unknown" hidden>状态未知<\/option><\/select><div id="eBanInfo" style="font-size:.75rem;color:#94a3b8;overflow-wrap:anywhere;margin-top:.35rem"><\/div><div id="eBanResult" style="font-size:.75rem;color:#94a3b8;margin-top:.35rem" role="status"><\/div><\/div>',
    '<\/div>',
    '<p style="font-size:.75rem;color:#94a3b8;margin-top:.8rem">保存后会自动同步到服务器，通常几秒内生效。传输方式由话机实际注册决定，不能在这里指定。<\/p>',
    '<div style="display:flex;justify-content:flex-end;gap:.5rem;margin-top:1.2rem">',
    '<button class="btn-gray" onclick="hide(\'extWrap\')">取消<\/button>',
    '<button class="btn-green" onclick="saveExt()">保存并同步<\/button>',
    '<\/div><\/div><\/div>',

    '<div id="grpWrap" class="modal-bg" style="display:none">',
    '<div class="card" style="padding:1.5rem;border-radius:1rem;width:100%;max-width:520px;max-height:90vh;overflow:auto">',
    '<h3 id="grpTitle" style="font-weight:700;margin-bottom:1rem">添加通话组<\/h3>',
    '<div style="display:flex;flex-direction:column;gap:.8rem">',
    '<div><label style="font-size:.8rem;color:#cbd5e1">组名<\/label><input id="gName" class="inp"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">外呼出口<\/label><select id="gGw" class="inp"><\/select><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">内部通话<\/label><select id="gInt" class="inp" onchange="togglePeers()"><option value="self">仅组内<\/option><option value="peers">指定组（对称）<\/option><option value="all">全部内网<\/option><\/select><\/div>',
    '<div id="gPeerBox" style="display:none"><label style="font-size:.8rem;color:#cbd5e1">可互打的组<\/label><div id="gPeers" style="display:flex;flex-direction:column;gap:.35rem;margin-top:.4rem"><\/div><\/div>',
    '<\/div>',
    '<div style="display:flex;justify-content:flex-end;gap:.5rem;margin-top:1.2rem">',
    '<button class="btn-gray" onclick="hide(\'grpWrap\')">取消<\/button>',
    '<button class="btn-green" onclick="saveGrp()">保存并同步<\/button>',
    '<\/div><\/div><\/div>',

    '<div id="gwWrap" class="modal-bg" style="display:none">',
    '<div class="card" style="padding:1.5rem;border-radius:1rem;width:100%;max-width:520px;max-height:90vh;overflow:auto">',
    '<h3 id="gwTitle" style="font-weight:700;margin-bottom:1rem">添加网关<\/h3>',
    '<div style="display:flex;flex-direction:column;gap:.8rem">',
    '<div><label style="font-size:.8rem;color:#cbd5e1">分机号<\/label><input id="wExt" class="inp"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">名称<\/label><input id="wName" class="inp"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">密码<\/label><input id="wPw" type="password" class="inp" placeholder="留空则不修改现有密码"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">公网电话号码<\/label><input id="wNum" class="inp" placeholder="例如 +61412345678"><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">呼入转发到<\/label><select id="wIn" class="inp" onchange="onInFwdChange()"><\/select><\/div>',
    '<div><label style="font-size:.8rem;color:#cbd5e1">短信转发到<\/label><select id="wSms" class="inp"><\/select><\/div>',
    '<p style="font-size:.75rem;color:#94a3b8;margin:0">电话和短信可以转到不同分机，但必须同一通话组。D31 无短信时，把短信转到同组另一个账户；该账户需打开短信权限，且不要和话机抢同一个 SIP 登录。<\/p>',
    '<div><label style="font-size:.8rem;color:#94a3b8">被哪些组当出口（只读，在通话组里指定）<\/label><div id="wUsed" style="font-size:.85rem;color:#cbd5e1;margin-top:.3rem">无<\/div><\/div>',
    '<\/div>',
    '<div style="display:flex;justify-content:flex-end;gap:.5rem;margin-top:1.2rem">',
    '<button class="btn-gray" onclick="hide(\'gwWrap\')">取消<\/button>',
    '<button class="btn-green" onclick="saveGw()">保存并同步<\/button>',
    '<\/div><\/div><\/div>',

    '<div id="cdrWrap" class="modal-bg" style="display:none">',
    '<div class="card" style="padding:1.5rem;border-radius:1rem;width:100%;max-width:1100px;max-height:90vh;overflow:auto">',
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem">',
    '<h3 id="cdrTitle" style="font-weight:700">通话记录<\/h3>',
    '<button class="btn-gray" onclick="hide(\'cdrWrap\')">关闭<\/button>',
    '<\/div>',
    '<div style="overflow-x:auto">',
    '<table><thead><tr><th>时间<\/th><th>主叫<\/th><th>被叫<\/th><th>结果<\/th><th>通话时长<\/th><th>质量<\/th><th>媒体延时<\/th><th>抖动<\/th><th>丢包<\/th><\/tr><\/thead>',
    '<tbody id="cdrBody"><\/tbody><\/table><\/div>',
    '<div id="cdrPager" style="display:flex;justify-content:space-between;align-items:center;margin-top:1rem;font-size:.85rem;color:#94a3b8"><\/div>',
    '<\/div><\/div>',

    '<script src="/admin-session.js"><\/script>',
    '<script>',
    sipClientSource,
    '<\/script>',
    '<\/body>',
    '<\/html>'
  ].join('\n');
}

// 独立页结束页：链接失效/已退出/被踢时整页跳到这里，不再显示设备页；几秒后尝试关闭标签页。
function renderShareEndedHtml(url){
  const r=url.searchParams.get('r')||'ended',token=normalizeToken(url.searchParams.get('t')||'');
  const text={invalid:['链接已失效','此管理链接已被删除或已到期。'],revoked:['链接已失效','管理员已删除此链接，本页面已退出。'],logout:['已退出','你已退出本设备管理页。'],kicked:['已在其他页面登录','此设备的管理页已在另一处打开，本页面已退出。'],ended:['会话已结束','本页面的登录已失效。']}[r]||['会话已结束','本页面的登录已失效。'];
  const relogin=r==='kicked'&&token?'<a class="btn" href="/m/'+token+'">重新登录</a>':'';
  const autoClose=r!=='kicked';
  return ['<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+text[0]+' · elfRemote Manager</title>',
    '<style>html,body{height:100%;margin:0;background:#0b1220;color:#e2e8f0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif}.wrap{min-height:100%;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}.card{width:100%;max-width:420px;padding:32px 28px;border-radius:14px;background:#111c30;border:1px solid #223047;text-align:center}.logo{width:56px;height:56px;border-radius:14px;object-fit:cover;margin:0 auto 14px;display:block}h1{font-size:20px;margin:0 0 10px}p{margin:0 0 18px;color:#94a3b8;font-size:14px;line-height:1.7}.btn{display:inline-block;padding:9px 18px;border-radius:8px;background:#059669;color:#fff;text-decoration:none;font-size:14px}.muted{font-size:12px;color:#64748b;margin-top:18px}</style></head>',
    '<body><div class="wrap"><div class="card"><img class="logo" src="/logo.png" alt=""><h1>'+text[0]+'</h1><p>'+text[1]+'</p>'+relogin+
    (autoClose?'<div class="muted" id="hint">本页面将在 <b id="n">5</b> 秒后关闭</div>':'')+'</div></div>',
    autoClose?'<script>(function(){var n=5,el=document.getElementById("n");var t=setInterval(function(){n--;if(el)el.textContent=n;if(n<=0){clearInterval(t);try{window.close();}catch(e){}setTimeout(function(){var h=document.getElementById("hint");if(h)h.textContent="浏览器不允许自动关闭，请手动关闭此页面。";},400);}},1000);})();<\/script>':'',
    '</body></html>'].join('');
}
function renderDevicesHtml() {
  return [
    '<!DOCTYPE html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta name="elf-panel-version" content="__ELF_PANEL_VERSION__"><script src="/panel-lifecycle.js" defer><\/script><script src="/cf-usage.js" defer><\/script>',
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    '<title>elfRemote Manager</title>',
    '<link rel="icon" type="image/png" href="/logo.png">',
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">',
    '<link rel="stylesheet" href="/terminal.css">',
    '<script src="/terminal.js"><\/script>',
    '<script src="https://cdn.tailwindcss.com"><\/script>',
    '<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"><\/script>',
    '<style>',
    cfUsageStyle,
    'body{background:#0f172a;color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;margin:0}',
    '.card{background:rgba(30,41,59,.7);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(12px)}',
    '.inp{width:100%;padding:.6rem .9rem;border-radius:.5rem;background:#0f172a;border:1px solid #334155;color:#fff;outline:none;box-sizing:border-box}',
    '.btn-blue{padding:.55rem 1.1rem;background:#2563eb;color:#fff;border-radius:.5rem;cursor:pointer;font-weight:600;border:none;font-size:.85rem}',
    '.btn-green{padding:.5rem 1rem;background:#059669;color:#fff;border-radius:.5rem;cursor:pointer;font-weight:600;border:none;font-size:.8rem}',
    '.btn-green:disabled{background:#334155;color:#94a3b8;opacity:.7;cursor:default}',
    '.btn-add{padding:.25rem .65rem;font-size:.8rem;height:28px}.devices-heading{display:flex;align-items:center;gap:6px;padding:.75rem .8rem 0}.devices-heading h3{margin:0 auto 0 0;font-size:.95rem}#refreshDevices{width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;padding:0}',
    '.btn-gray{padding:.4rem .8rem;background:#334155;color:#cbd5e1;border-radius:.5rem;cursor:pointer;border:none;font-size:.8rem}',
    '.btn-gray:disabled{opacity:.35;cursor:default}',
    '.btn-close{position:absolute;top:.5rem;right:.5rem;width:1.7rem;height:1.7rem;border-radius:.4rem;background:#7f1d1d;border:1px solid #b91c1c;color:#fecaca;cursor:pointer;font-size:1.15rem;line-height:1;padding:0;display:flex;align-items:center;justify-content:center}',
    '.btn-close:hover{background:#991b1b;color:#fff}',
    '.modal-card{position:relative}',
    '.add-row{display:flex;gap:.45rem;align-items:center}',
    '.add-row .w2{flex:2;min-width:0}',
    '.add-row .w1{flex:1;min-width:0}',
    '.modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;z-index:50}',
    '.muted{color:#94a3b8;font-size:.85rem}',
    '.dot{display:inline-block;width:12px;height:12px;border-radius:50%;flex-shrink:0;box-shadow:0 0 0 3px rgba(255,255,255,.08)}',
    '.dot-on{background:#22c55e}.dot-off{background:#64748b}.dot-update{background:#fbbf24}',
    '.layout{display:grid;grid-template-columns:220px minmax(0,1fr);grid-template-rows:auto auto;gap:1rem}.layout>*{min-width:0}',
    '@media(max-width:800px){.layout{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 320px auto}header{overflow-x:auto}.fn-menu{flex-wrap:wrap!important}.fn-btn{flex:1 1 120px!important}.modal-card{max-width:calc(100vw - 24px)}.dev-name{min-width:0}.tag{flex-shrink:0}}',
    '#devList{overflow:auto;padding:.4rem}',
    '.dev-row{display:grid;grid-template-columns:12px minmax(0,1fr) auto;align-items:center;gap:.35rem;padding:.35rem .45rem;min-height:48px;box-sizing:border-box;border-radius:.5rem;cursor:pointer}.dev-identity{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px}.dev-identity .dev-name{max-width:100%}.dev-identity .tag{white-space:nowrap;font-size:.6rem}.report-status{font-size:.65rem;color:#fbbf24;white-space:nowrap;cursor:pointer;line-height:1.4}.report-status:hover{text-decoration:underline}.report-status:focus-visible{outline:1px solid #fbbf24;outline-offset:3px}.report-status[aria-disabled=true]{color:#94a3b8;cursor:wait}',
    '.dev-row:hover{background:rgba(30,58,95,.4)}',
    '.dev-row{min-height:34px;padding:4px .45rem}.dev-identity .dev-name{line-height:18px}.dev-identity .unpaired-name{display:inline-flex;align-items:center;justify-content:center;flex:none;height:20px;line-height:18px;border:1px dashed #8b7949;color:#b9c2cc;border-radius:3px;padding:0 3px;box-sizing:border-box}.report-status{border:1px solid #fbbf24;border-radius:4px;padding:0 3px}.report-status[aria-disabled=true]{border-color:#94a3b8}.kv .v{overflow-wrap:anywhere}',
    '.dev-row.sel{background:rgba(30,58,95,.7)}',
    '.report-status[aria-disabled=true]{cursor:default}.report-status[aria-disabled=true]:hover{text-decoration:none}.report-status{max-width:108px;white-space:normal;text-align:center;overflow-wrap:anywhere}',
    '.dev-name{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.9rem}',
    '.tag{font-size:.7rem;color:#fbbf24;border:1px solid #fbbf24;border-radius:.3rem;padding:0 .3rem}',
    '#devMap{height:100%;min-height:320px;border-radius:.8rem;background:#0b1220}',
    '.leaflet-container{background:#0b1220;font:inherit}',
    '#devOps{grid-column:1/-1;padding:.85rem 1.1rem 1rem}',
    '.remote-preview img,.remote-preview video{width:100%;height:100%;object-fit:contain}.traffic-link{border:0;background:none;color:#93c5fd;padding:0;cursor:pointer;font-size:11px;white-space:nowrap}.system-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.system-tabs .active{background:#2563eb}.system-items>div{display:flex;justify-content:space-between;padding:12px;border-bottom:1px solid #334155}.report-feedback{font-size:12px;color:#b1bdcb}.ops-head-left{flex-wrap:wrap}.traffic-header{display:flex;align-items:center;gap:12px;margin-bottom:22px}.traffic-header h3{margin:0 auto 0 0;font-size:15px;white-space:nowrap}.traffic-range{display:flex;align-items:center;gap:4px;color:#64748b}.traffic-range input{font:inherit;font-size:11px;width:108px;height:28px;padding:3px 5px;color:#cbd5e1;background:#111c2c;border:1px solid #334155;border-radius:5px;color-scheme:dark}#trafficChart{overflow-x:auto;padding:0 8px;min-width:0;flex:1}.traffic-chart-frame{display:flex;margin-top:32px}#trafficY{position:relative;flex:0 0 42px;height:210px;border-right:1px solid #445066;font-size:10px;color:#94a3b8}#trafficY span{position:absolute;right:8px;transform:translateY(-50%)}#trafficY small{position:absolute;top:-25px;right:8px;font-size:10px}.traffic-empty{position:absolute;bottom:-2px;width:4px;height:4px;background:#60a5fa;border-radius:50%}.traffic-rx-text{color:#60a5fa}.traffic-tx-text{color:#f5c451}#trafficHistoryWrap .btn-close{position:static;display:flex;align-items:center;justify-content:center;flex:0 0 28px;width:28px;height:28px;margin:0;padding:0}.traffic-plot{width:100%}.traffic-bars{display:flex;align-items:end;height:210px;border-bottom:1px solid #445066;background:repeating-linear-gradient(to top,transparent 0,transparent 69px,#33415555 69px,#33415555 70px)}.traffic-bar{border:0;background:none;flex:1;min-width:0;height:100%;padding:0;cursor:pointer;display:flex;justify-content:center;align-items:end;position:relative}.traffic-stack{display:flex;flex-direction:column;justify-content:flex-end;width:6px;border-radius:3px 3px 0 0;overflow:hidden}.traffic-stack i{display:block;flex-shrink:0}.traffic-rx{background:#60a5fa}.traffic-tx{background:#f5c451}.traffic-bar:hover .traffic-stack,.traffic-bar.selected .traffic-stack{outline:1px solid #f8fafc;outline-offset:2px}.traffic-axis{height:30px;position:relative;font-size:11px;color:#94a3b8;margin-top:9px}.traffic-axis span{position:absolute;transform:translateX(-50%);white-space:nowrap}.traffic-axis span:first-child{transform:none;left:0!important}.traffic-axis span:last-child{transform:translateX(-100%);left:100%!important}#trafficDetail{margin:4px -20px -20px;padding:14px 20px;background:#111c2c;border-radius:0 0 14px 14px;color:#d4deec;font-size:12px;line-height:1.8;font-variant-numeric:tabular-nums}#trafficHistoryWrap .modal-card{width:min(820px,95vw);padding:20px;border-radius:14px}@media(max-width:500px){.traffic-header{gap:6px}.traffic-header h3{font-size:13px}.traffic-range{gap:2px}.traffic-range input{width:94px;font-size:10px;padding:2px}#trafficHistoryWrap .modal-card{padding:16px}.traffic-header{margin-bottom:16px}#trafficDetail{margin:4px -16px -16px;padding:12px 16px}.remote-traffic{gap:6px!important}}',
    '.remote-preview{position:relative;overflow:hidden}.remote-preview>img{position:absolute;inset:0}.remote-preview .photo-nav{position:absolute;top:50%;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;width:28px;height:36px;padding:0;border:1px solid #ffffff20;border-radius:7px;background:#101827b3;color:#e2e8f0;cursor:pointer}.remote-preview .photo-nav svg{width:20px;height:20px}.photo-nav:hover:not(:disabled){background:#243247e6}.photo-nav:focus-visible{outline:2px solid #93c5fd;outline-offset:2px}.photo-nav:disabled{opacity:.25;cursor:default}.photo-prev{left:8px}.photo-next{right:8px}.photo-time{position:absolute;right:8px;bottom:7px;max-width:calc(100% - 16px);padding:3px 6px;border-radius:4px;background:#101827b3;color:#cbd5e1;font-size:10px;line-height:1.5;font-variant-numeric:tabular-nums}.photo-error{position:relative;color:#94a3b8}',
    '.remote-head-actions{display:flex;align-items:center;gap:10px;min-width:0}.remote-controls button:not(:disabled){background:#24483e;border-color:#366657;color:#e2e8f0;cursor:pointer}.remote-controls button.active{background:#7f2638;border-color:#a53b50;color:#fff}.media-feedback{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:18px;color:#a6b5c7;margin:0}.media-live{position:relative;overflow:hidden}.media-live canvas{width:94%;height:55%}.media-live video{position:absolute;inset:0}.media-live time{position:absolute;right:9px;bottom:6px;font-size:10px;color:#cbd5e1;background:#101827a8;border-radius:4px;padding:2px 4px}.media-volume{position:absolute;left:10px;bottom:8px;font-size:11px;display:flex;align-items:center;gap:8px}.media-input{position:absolute;left:10px;top:8px;display:flex;align-items:center;gap:6px;font-size:11px;color:#cbd5e1}.media-input-select{max-width:240px;border:1px solid #42536a;border-radius:4px;background:#152235;color:#d3dfef;padding:3px 5px;font:inherit}.remote-head-actions .remote-device,.remote-head-actions .traffic-link{display:inline-flex;align-items:center;height:28px;line-height:18px;font-size:12px}.remote-head-actions .traffic-link{flex-shrink:0}.remote-title .media-connect{flex-shrink:0}.media-volume label{display:flex;gap:6px;align-items:center}.media-volume input{width:85px;accent-color:#60a5fa}.media-camera-switch{position:absolute;right:8px;top:8px;z-index:2;background:#152235ce;border:1px solid #506078;border-radius:5px;color:#d3dfef;width:29px;height:25px;cursor:pointer}.remote-preview .media-alarm-icon{width:42%;height:70%;color:#f34f5f;animation:media-alarm 1s steps(2,end) infinite}@keyframes media-alarm{50%{opacity:.2}}.media-history-wrap{position:fixed;inset:0;z-index:2100;display:none;align-items:center;justify-content:center;background:#020617b3;padding:20px}.media-history-card{width:min(720px,100%);max-height:85vh;overflow:auto;padding:20px;background:#182436;border:1px solid #344154;border-radius:12px;font-size:12px;color:#cbd5e1}.media-history-head{display:flex;align-items:center;gap:12px;margin-bottom:16px}.media-history-head h3{font-size:15px;margin:0 auto 0 0}.media-history-head>span{color:#94a3b8;font-size:11px}.media-history-head .btn-close{position:static;margin:0}.media-history-tabs{display:flex;gap:8px;margin-bottom:16px}.media-history-tabs button{background:transparent;color:#9dacbd;border:1px solid #344154;border-radius:5px;padding:5px 15px;cursor:pointer;font:inherit}.media-history-tabs .active{background:#263e59;color:#dbeafe;border-color:#47627f}.media-history-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.media-history-photo{padding:0;border:1px solid #344154;border-radius:6px;background:#111c2b;color:#aab9cc;overflow:hidden;cursor:pointer;font:inherit}.media-history-photo img{display:block;width:100%;aspect-ratio:4/3;object-fit:contain;background:#0c1521}.media-history-photo time{display:block;padding:6px;font-size:10px}.media-history-empty{grid-column:1/-1;margin:24px 0;text-align:center;color:#8091a7}.media-history-record{grid-column:1/-1;padding:12px;background:#111c2b;border:1px solid #344154;border-radius:6px}.media-history-record time{display:block;margin-bottom:8px;font-size:11px;color:#a9b7ca}.media-history-record video{width:100%;max-height:300px}.media-history-record audio{width:100%;height:32px}@media(max-width:480px){.media-history-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.media-history-card{padding:14px}.remote-controls button{font-size:11px;padding:7px 0}.media-history-wrap{padding:10px}}',
    '.remote-stage{display:grid;grid-template-columns:minmax(280px,.95fr) minmax(0,1.2fr);gap:1rem;min-height:0}.remote-console{padding:14px;overflow:visible;border-radius:1rem;min-width:0}.remote-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}.remote-head h3{margin:0;font-size:14px}.remote-device{font-size:12px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.remote-preview{aspect-ratio:16/9;height:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border:1px solid #334155;border-radius:10px;background:#101827;color:#64748b;font-size:12px}.remote-preview svg{width:30px;height:30px}.remote-controls{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin:10px 0}.remote-controls button{border:1px solid #334155;border-radius:7px;padding:7px 3px;background:#243247;color:#94a3b8;font-size:12px;cursor:not-allowed}.remote-note{font-size:11px;color:#94a3b8;margin:0 0 12px}.remote-traffic{display:flex;align-items:center;flex-wrap:wrap;gap:8px;border-top:1px solid #334155;padding-top:10px;font-size:11px;line-height:1.6}.remote-traffic .traffic-link{margin-left:auto}.remote-traffic strong{white-space:nowrap}.remote-traffic summary{cursor:pointer}.remote-traffic p{font-size:11px;overflow-wrap:anywhere}.remote-map{border-radius:1rem;overflow:hidden;min-width:0}',
    '@media(max-width:1000px) and (min-width:801px){.layout{grid-template-columns:190px minmax(0,1fr)}.remote-stage{grid-template-columns:minmax(260px,1fr) minmax(0,1fr);gap:10px}}@media(max-width:800px){.layout{grid-template-rows:auto auto auto}.remote-stage{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 320px}.remote-console{overflow:visible}#devList{max-height:180px}.remote-preview{height:auto}}',
    '.remote-title{display:flex;align-items:center;gap:8px;min-width:0;flex:1}.remote-head{height:32px}.remote-head-actions{flex-shrink:0;max-width:45%}.remote-title h3{flex-shrink:0}#serviceError{font-size:11px;font-weight:400;color:#f87171;line-height:1.4;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.ops-head{display:flex;align-items:center;gap:.6rem;margin-bottom:.65rem;flex-wrap:wrap}',
    '.ops-head-left{display:flex;align-items:baseline;gap:.55rem;min-width:0;flex:1}',
    '.ops-head h3{margin:0;font-size:1.05rem;white-space:nowrap}',
    '.ops-head-actions{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin-left:auto}',
    '.ops-head-actions .device-action,.remote-title .device-action{display:inline-flex;align-items:center;justify-content:center;height:32px;box-sizing:border-box;padding:0 12px;border:0;border-radius:6px;color:#fff;font-size:12px;font-weight:500;line-height:16px;white-space:nowrap;cursor:pointer}.action-edit{background:#285d89}.action-disable{background:#77551f}.action-enable{background:#27634c}.action-pair{background:#167359}.action-unpair{background:#782f3a}.device-action:hover{filter:brightness(1.12)}.device-action:disabled{opacity:.45;cursor:default}',
    '.ops-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.55rem}',
    '@media(max-width:800px){.ops-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '.kv{background:rgba(15,23,42,.55);border:1px solid #1e293b;border-radius:.5rem;padding:.41rem .7rem}',
    '.kv .k{font-size:.75rem;color:#94a3b8}',
    '.kv .v{margin-top:.21rem;font-size:.9rem;word-break:break-all;line-height:1.3}',
    '.ops-sec-title{font-size:.75rem;color:#94a3b8;margin:0 0 .35rem}',
    '.ops-actions{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center}',
    '.ops-head-actions .btn-gray:disabled,.fn-page .btn-gray:disabled,.fn-page .btn-green:disabled,.fn-page textarea:disabled,.fn-page input:disabled{opacity:.45;cursor:default}',
    '.fn-menu{display:flex;flex-wrap:nowrap;gap:.55rem;margin:.75rem 0 .65rem;width:100%;box-sizing:border-box}',
    '.fn-btn{flex:1 1 0;min-width:0;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:.4rem;padding:.42rem .35rem;background:#1e293b;border:1px solid #334155;border-radius:.55rem;color:#e2e8f0;cursor:pointer;font-size:.8rem;font-weight:600;white-space:nowrap}',
    '.fn-btn:hover{border-color:#60a5fa;background:#1e3a5f}',
    '.fn-btn.on{border-color:#3b82f6;background:#1e3a5f;color:#93c5fd}',
    '.fn-ico{width:18px;height:18px;flex-shrink:0;display:block}',
    '@media(max-width:1100px){.fn-btn{font-size:.72rem;padding:.38rem .2rem;gap:.28rem}.fn-ico{width:16px;height:16px}}',
    '@media(max-width:800px){.fn-menu{overflow-x:auto}}',
    '.fn-page{background:rgba(15,23,42,.45);border:1px solid #1e293b;border-radius:.7rem;padding:.9rem 1rem;min-height:160px}',
    '.system-settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 22px;margin-top:18px}.system-setting-row{display:grid;grid-template-columns:minmax(72px,1fr) minmax(80px,1.4fr) auto;gap:8px;align-items:center;min-width:0}.system-setting-row .inp{width:100%;min-width:0}.system-setting-section{margin-top:22px;padding-top:16px;border-top:1px solid #29364a}.system-setting-section h4{font-size:12px;font-weight:500;margin:0 0 10px;color:#cbd5e1}.system-content select.inp{font-size:12px;height:34px;padding:4px 8px}.system-setting-section .ops-actions{flex-wrap:wrap}@media(max-width:950px){.system-settings-grid{grid-template-columns:minmax(0,1fr)}}@media(max-width:600px){.system-setting-row{grid-template-columns:1fr auto}.system-setting-row label{grid-column:1/-1}.system-content select.inp{max-width:100%}.system-setting-section table{min-width:0}}',
    '.system-layout{display:grid;grid-template-columns:136px minmax(0,1fr);gap:20px;min-height:230px}.system-tabs{display:flex;flex-direction:column;align-items:stretch;gap:6px;margin:0;padding-right:16px;border-right:1px solid #334155}.system-tabs .btn-gray{font-size:12px;font-weight:400;text-align:left;line-height:18px;padding:8px 10px;border-radius:6px;background:transparent;color:#aebcce}.system-tabs .btn-gray:hover{background:#233148}.system-tabs .btn-gray.active{background:#253e60;color:#b9d8ff}.system-content{min-width:0;font-size:12px;line-height:1.8;color:#d4deec}.system-content .muted,.system-content button,.system-content input,.system-content td,.system-content th{font-size:12px;line-height:1.8}.system-content .ops-actions{gap:8px;align-items:center}.system-content .btn-gray,.system-content .btn-green{padding:5px 10px;font-weight:400;min-height:30px}.system-content input.inp{padding:6px 10px;min-width:0;height:34px}.system-content table{width:100%;border-collapse:collapse}.system-content th,.system-content td{padding:8px 10px;font-weight:400;text-align:left}.system-content th{color:#94a3b8}.system-content td:first-child{overflow-wrap:anywhere}.system-content p{margin:10px 0 0}.system-items>div{padding:10px 0;border-bottom:1px solid #29364a;min-height:42px;align-items:center}.system-table-scroll{overflow-x:auto}.system-content table{min-width:420px}.system-content td:first-child{min-width:130px}.system-content .ops-actions input{flex:1 1 120px}@media(max-width:600px){.system-layout{grid-template-columns:92px minmax(0,1fr);gap:12px}.system-tabs{padding-right:10px}.system-tabs .btn-gray{padding:7px 4px;font-size:11px}.system-content th,.system-content td{padding:7px 5px}.system-content .ops-actions{flex-wrap:wrap}.system-content .ops-actions input{width:100%;max-width:none!important;flex-basis:100%}}',
    '.fn-page h4{margin:0 0 .35rem;font-size:.95rem}',
    '.fn-page{font-size:12px;line-height:1.8;color:#d4deec}.function-section{display:grid;grid-template-columns:136px minmax(0,1fr);gap:20px;padding:0 0 18px;margin-bottom:18px;border-bottom:1px solid #29364a}.function-section:last-child{margin:0;padding-bottom:0;border-bottom:0}.function-section>h4{font-size:12px;font-weight:400;color:#aebcce;margin:0;padding:8px 16px 8px 10px;border-right:1px solid #334155}.function-section>.function-nav{display:flex;flex-direction:column;align-items:stretch;gap:4px;margin:0;padding:8px 10px 8px 0;border-right:1px solid #334155}.function-section>.function-nav .btn-gray{font-size:12px;font-weight:400;text-align:left;line-height:18px;padding:8px 10px;border-radius:6px;background:transparent;color:#aebcce;min-height:0}.function-section>.function-nav .btn-gray:hover{background:#233148}.function-section>.function-nav .btn-gray.active{background:#253e60;color:#b9d8ff}.function-content{min-width:0}.function-content .muted,.function-content button,.function-content input,.function-content label,.function-content td,.function-content th{font-size:12px;line-height:1.8}.function-content .ops-actions{gap:8px;margin-top:0!important;align-items:center}.function-content button,.function-content a.btn-gray{font-weight:400;min-height:30px;padding:5px 10px;border-radius:6px}.function-content input.inp{font-size:12px;height:34px;padding:6px 10px;min-width:0}.function-content p{margin:10px 0}.function-content table{width:100%;border-collapse:collapse;min-width:380px}.function-content th,.function-content td{padding:8px 10px;text-align:left;font-weight:400;overflow-wrap:anywhere}.function-content th{color:#94a3b8}.function-table{overflow:auto;margin-top:12px}.function-content td button{white-space:nowrap}.update-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px}.update-facts .kv{background:transparent;border:0;border-bottom:1px solid #29364a;border-radius:0;padding:8px 0}.update-facts .kv .v{font-size:12px;font-weight:400;overflow-wrap:anywhere}.function-content .adb-term{height:150px;font-size:12px;line-height:1.8;background:#101827;color:#d4deec}.function-content .task-result{height:auto;max-height:180px;margin:10px 0;border:1px solid #29364a;border-radius:6px}.function-content .adb-row{background:#111c2c}.function-content .adb-cmd{height:30px!important}.function-content .adb-prompt{font-size:12px;color:#93c5fd}.function-extra{margin-top:18px;border-top:1px solid #29364a;padding-top:12px}.function-extra summary{color:#94a3b8;cursor:pointer;margin-bottom:12px}.function-content .fn-live{min-height:70px;font-size:12px}.function-content .ops-actions label{display:flex;align-items:center;gap:6px;white-space:nowrap;width:auto;flex-shrink:0}.function-content .ops-actions label input{width:190px;flex-shrink:0}.function-content #mName{max-width:200px}.function-content #mNote{max-width:260px}.function-content .ops-actions label input{max-width:200px}.function-content #lostMessage{flex:1;min-width:160px}@media(max-width:600px){.function-section{grid-template-columns:92px minmax(0,1fr);gap:12px}.function-section>h4{font-size:11px;padding:7px 10px 7px 4px}.function-section>.function-nav{padding:7px 4px 7px 0}.function-section>.function-nav .btn-gray{font-size:11px;padding:7px 6px}.update-facts{grid-template-columns:1fr}.function-content .ops-actions input{width:100%;max-width:none!important}.function-content .ops-actions label{flex-wrap:wrap;max-width:100%}.function-content .ops-actions label input{width:100%;max-width:100%}.function-content .adb-row{flex-wrap:wrap}.function-content #lostMessage{min-width:0;flex-basis:100%}}',
    '.monitor-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.monitor{min-width:0;display:flex;flex-direction:column;border:1px solid #334155;border-radius:9px;overflow:hidden;background:#111c2c}.monitor h4{font-size:12px;font-weight:400;line-height:20px;margin:0;padding:10px 12px;border-bottom:1px solid #29364a;color:#b9c8da}.monitor>.ops-actions{box-sizing:border-box;min-height:76px;margin:0!important;padding:10px 12px;align-content:center;gap:6px}.monitor .ops-actions button,.monitor .adb-row button{font-size:12px;font-weight:400;padding:5px 9px;min-height:30px}.monitor .ops-actions .muted{font-size:11px}.monitor .adb-box{display:contents}.monitor .adb-term{height:340px;min-height:340px;max-height:340px;flex-shrink:0;box-sizing:border-box;background:#080f1c;color:#cbd5e1;font-size:12px;line-height:1.8;padding:12px;border-top:1px solid #29364a}.monitor .adb-row,.monitor-footer{margin:0;min-height:46px;box-sizing:border-box;background:#111c2c;border-top:1px solid #29364a;padding:6px 12px;display:flex;align-items:center;gap:8px}.monitor-footer a{font-size:12px;color:#93c5fd}.monitor .adb-prompt{font-size:12px;color:#93c5fd}.monitor input.adb-cmd{font-size:12px;line-height:1.8;height:30px}.monitor .adb-row button{flex-shrink:0}@media(max-width:900px){.monitor-grid{grid-template-columns:1fr}}',
    '.monitor h4{box-sizing:border-box;height:48px;display:flex;align-items:center}.monitor .monitor-heading{justify-content:space-between;gap:8px}.monitor-heading button{font-size:12px;font-weight:400;padding:4px 9px;min-height:28px}.monitor-footer{flex-wrap:wrap;min-height:50px}.monitor-footer .ops-actions{margin:0!important;gap:6px}.monitor-footer button{font-size:12px;font-weight:400;min-height:30px;padding:4px 9px}.monitor-footer .muted{font-size:11px}.monitor .adb-row{min-height:50px}',
    '.monitor-footer button:disabled{background:#334155;color:#e2e8f0;opacity:1;cursor:default}.maintenance-status{font-size:11px;color:#94a3b8;margin-left:4px}.maintenance-status.maintenance-success{color:#34d399}',
    '.desktop-view{display:flex;flex-direction:column;height:340px;min-height:340px;max-height:340px;background:#000;border-top:1px solid #29364a}.desktop-view.desktop-expanded{position:fixed;inset:0;z-index:2000;height:auto;min-height:0;max-height:none;border-top:0}body.desktop-expanded-host .card{backdrop-filter:none}body.desktop-expanded-host{overflow:hidden}.desktop-stage{position:relative;flex:1;min-height:0}.desktop-screen{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;outline:none;touch-action:none;user-select:none;cursor:crosshair}.desktop-canvas{max-width:100%;max-height:100%;width:auto;height:auto;display:block}.desktop-tools{position:absolute;left:0;top:0;bottom:0;width:48px;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:6px 6px;box-sizing:border-box;background:rgba(15,23,42,.85);border-right:1px solid #29364a;overflow:hidden}.desktop-tools button{width:36px;height:36px;min-height:36px;padding:0;display:inline-flex;align-items:center;justify-content:center;background:#1e293b;color:#e2e8f0;border:0;border-radius:8px;cursor:pointer;flex-shrink:0}.desktop-tools button svg{width:20px;height:20px}.desktop-tools button:hover,.desktop-tools button:focus-visible{background:#3b82f6;color:#fff}.desktop-unfold{position:absolute;left:0;top:50%;transform:translateY(-50%);width:40px;height:110px;padding:0;border:0;border-radius:0 12px 12px 0;background:rgba(59,130,246,.85);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,.4)}.desktop-unfold:hover{background:#3b82f6}.desktop-unfold svg{width:26px;height:26px}.desktop-unfold[hidden]{display:none}.desktop-info{position:absolute;top:8px;right:8px;display:flex;flex-direction:column;gap:2px;padding:6px 10px;border-radius:6px;background:rgba(15,23,42,.85);color:#cbd5e1;font-size:12px;line-height:1.5;max-width:60%;pointer-events:none}.desktop-info[hidden]{display:none}.desktop-info span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.desktop-ime{position:absolute;left:-9999px;top:0;width:1px;height:1px;opacity:0;resize:none;border:0;padding:0;margin:0;pointer-events:none}.desktop-view.capturing .desktop-screen{outline:2px solid #3b82f6;outline-offset:-2px}.desktop-kbd-hint{position:absolute;left:56px;bottom:8px;padding:3px 8px;border-radius:5px;background:rgba(15,23,42,.85);color:#93c5fd;font-size:11px;pointer-events:none;display:none}.desktop-view.capturing .desktop-kbd-hint{display:block}.desktop-keys{position:absolute;left:56px;top:8px;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100% - 64px);padding:8px;border-radius:8px;background:rgba(15,23,42,.92);border:1px solid #29364a;z-index:5}.desktop-keys[hidden]{display:none}.desktop-keys button{height:30px;min-height:30px;padding:0 10px;border:0;border-radius:6px;background:#1e293b;color:#e2e8f0;font-size:12px;cursor:pointer}.desktop-keys button:hover{background:#3b82f6;color:#fff}.desktop-foot{display:none}',
    '.share-mode .btn-add,.share-mode .ops-head-actions .action-disable,.share-mode .ops-head-actions .action-enable,.share-mode .ops-head-actions .action-unpair,.share-mode .ops-head-actions .action-pair,.share-mode .fn-btn[data-fn=model],.share-mode .admin-only{display:none!important}.share-mode #shareDeviceName{font-weight:700;font-size:1.05rem;white-space:nowrap}.share-mode .share-brand-sub{color:#93c5fd;font-size:.85rem;font-weight:600;white-space:nowrap;margin-left:.4rem}.file-send-wrap .file-send-dialog.share-dialog{width:760px;max-width:calc(100vw - 32px);max-height:none;overflow:visible;padding:22px 24px;font-size:14px;color:#e2e8f0;background:linear-gradient(180deg,#0f1a2e 0%,#0b1424 100%);border:1px solid #2b3a52;box-shadow:0 20px 60px rgba(0,0,0,.55)}.share-dialog h3{font-size:17px;font-weight:600;letter-spacing:.2px}.share-dialog .btn-close.share-close{background:#b91c1c;border:0;color:#fff;width:30px;height:30px;border-radius:8px;font-size:18px;line-height:1}.share-panel{margin-top:16px;padding:16px 18px;border-radius:12px;background:#111c30;border:1px solid #223047}.share-panel-title{font-size:13px;color:#8fa3bf;margin-bottom:12px;letter-spacing:.3px}.share-panel-title code{color:#93c5fd;font-family:ui-monospace,Consolas,monospace}.share-form-row{display:flex;align-items:center;gap:12px;flex-wrap:nowrap}.share-form-row label{display:flex;align-items:center;gap:10px;font-size:14px;color:#e2e8f0;white-space:nowrap}.share-form-row label.share-ttl{margin-left:16px}.share-form-row input.inp,.share-form-row select.inp{box-sizing:border-box;width:190px;height:32px;font-size:13px;line-height:30px;padding:0 10px;margin:0;border-radius:6px;background:#0b1220;border:1px solid #2b3a52;color:#e2e8f0}.share-form-row input.inp:focus,.share-form-row select.inp:focus{outline:none;border-color:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.25)}.share-form-actions{margin-left:auto;display:flex;gap:8px}.share-btn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:32px;min-height:32px;padding:0 12px;border:0;border-radius:6px;font-size:12px;font-weight:500;line-height:16px;color:#fff;cursor:pointer;white-space:nowrap}.share-btn:hover{filter:brightness(1.1)}.share-btn-primary{background:var(--device-ui-green)}.share-btn-ghost{background:#334155}.share-btn-danger{background:var(--device-ui-red);flex-shrink:0}.share-list-title{margin:20px 0 10px;font-size:13px;color:#8fa3bf;letter-spacing:.3px;display:flex;align-items:center;gap:8px}.share-count{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#1e293b;color:#cbd5e1;font-size:12px}.share-list{display:flex;flex-direction:column;gap:8px;max-height:44vh;overflow:auto;padding-right:2px}.share-item{position:relative;display:flex;align-items:center;gap:12px;padding:7px 12px 7px 16px;border:1px solid #223047;border-radius:8px;background:#0f1a2e;transition:border-color .15s,background .15s}.share-item::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:4px;border-radius:0 4px 4px 0;background:#334155}.share-item:hover{border-color:#3b82f6;background:#132038}.share-item.on{border-color:#3b82f6;background:#152444}.share-item.on::before{background:#3b82f6}.share-item.live{animation:shareLive 1.8s ease-in-out infinite}.share-item.live::before{background:#22c55e}@keyframes shareLive{0%,100%{background:#0f1a2e}50%{background:#163a2a}}.share-item-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}.share-item-link{display:flex;align-items:center;gap:10px;min-width:0}.share-link{font-family:ui-monospace,Consolas,monospace;font-size:13px;line-height:20px;color:#93c5fd;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.share-link:hover{text-decoration:underline}.share-copy{flex-shrink:0;background:none;border:0;padding:0 4px;color:#60a5fa;font-size:12px;cursor:pointer}.share-copy:hover{text-decoration:underline}.share-item-meta{font-size:12px;line-height:18px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.share-live-badge{flex-shrink:0;padding:3px 8px;border-radius:6px;background:rgba(34,197,94,.15);border:1px solid rgba(34,197,94,.5);color:#86efac;font-size:12px;white-space:nowrap}.share-qr-pop{position:fixed;z-index:3000;padding:8px;background:#fff;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.55);pointer-events:none}.share-qr-pop svg{width:180px;height:180px;display:block}.share-qr-pop[hidden]{display:none}.share-empty{color:#8fa3bf;padding:14px;border:1px dashed #2b3a52;border-radius:12px;text-align:center}.share-error{margin:8px 0 0;color:#fbbf24}.share-lock-tag{margin-left:10px;padding:2px 8px;border-radius:5px;background:#3b2f0b;color:#fbbf24;font-size:12px;white-space:nowrap}.action-share{background:#3b6fa8}.action-mcp{background:#6d28d9}',
    '.terminal-title{white-space:nowrap;flex-shrink:0}.terminal-actions{display:flex;align-items:center;justify-content:flex-end;gap:5px;margin-left:auto}.terminal-actions button{white-space:nowrap;font-size:11px;padding:4px 7px;min-height:28px}.terminal-actions button:disabled{background:#334155;color:#aebcce;opacity:1}.monitor-heading{overflow-x:auto}.file-send-wrap{display:none;position:fixed;inset:0;z-index:2200;background:rgba(2,6,23,.72);align-items:center;justify-content:center;padding:20px}.file-send-dialog{box-sizing:border-box;width:530px;max-width:100%;background:#111c2c;border:1px solid #334155;border-radius:10px;padding:20px;color:#d4deec;font-size:12px;line-height:1.8}.file-send-dialog h3{font-size:15px;font-weight:400;margin:0}.file-send-fields{display:grid;gap:14px;margin-top:18px}.file-send-fields>label{display:grid;gap:6px}.file-send-fields input.inp{font-size:12px;height:34px;width:100%}.file-options{display:flex;gap:14px;flex-wrap:wrap}.file-options label{display:flex;align-items:center;gap:5px}.file-send-fields button{font-size:12px;font-weight:400;padding:5px 12px}.file-send-fields p{margin:0;color:#aebcce;overflow-wrap:anywhere}',
    '.monitor .adb-term,.monitor .adb-term .xterm-viewport{scrollbar-width:none;-ms-overflow-style:none}.monitor .adb-term::-webkit-scrollbar,.monitor .adb-term .xterm-viewport::-webkit-scrollbar{display:none;width:0;height:0}.monitor .adb-term,.monitor .adb-term .xterm,.monitor .adb-term .xterm-viewport{background:#080f1a}.monitor .monitor-heading .adb-connecting:disabled{background:#059669;color:#fff;opacity:1}.monitor-footer a.log-download{display:inline;padding:0;border:0;border-radius:0;background:none;color:#93c5fd;font-size:12px;text-decoration:none}.monitor-footer a.log-download:hover{text-decoration:underline}',
    '.terminal-status{display:flex;align-items:center;gap:10px;padding-top:6px;font-size:11px;line-height:18px}.terminal-status .log-download{font-size:11px;color:#93c5fd;text-decoration:none}.terminal-status .log-download:hover{text-decoration:underline}',
    '.monitor .monitor-heading{overflow:visible;padding:8px 12px}.file-send-dialog .traffic-header{display:flex;align-items:center;justify-content:space-between;gap:12px}.file-send-dialog .btn-close{position:static;flex-shrink:0;margin:0;width:28px;height:28px;padding:0;background:transparent;color:#94a3b8;border:1px solid #334155;border-radius:6px;font-size:18px;line-height:26px}.file-send-fields input[type=file]{font-size:12px;max-width:100%}.file-send-fields input[type=file]::file-selector-button{background:#334155;color:#d4deec;border:0;border-radius:5px;padding:6px 10px;margin-right:10px}',
    '.account-tabs{display:flex;gap:8px;margin-bottom:16px}.account-tabs button{font-size:12px;font-weight:400;padding:5px 14px;border-radius:6px}.account-tabs button.active{background:#253e60;color:#b9d8ff}.account-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px;max-width:680px}.account-fields>label{display:grid;gap:5px;color:#aebcce}.account-fields .inp{width:100%;font-size:12px;height:34px}.account-fields .ops-actions{grid-column:1/-1;flex-wrap:wrap}.account-fields [role=status]{color:#aebcce}@media(max-width:600px){.account-fields{grid-template-columns:1fr}}',
    ".trajectory-panel{font-size:12px;color:#d4deec;line-height:1.7;min-width:0}.trajectory-toolbar,.trajectory-presets,.trajectory-dates,.trajectory-playbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.trajectory-toolbar{justify-content:space-between;margin-bottom:18px}.trajectory-panel button{font-size:12px;font-weight:400;cursor:pointer;border:1px solid #354359;background:#243246;color:#c6d2e3;border-radius:6px;padding:5px 11px;min-height:30px}.trajectory-panel button:hover{background:#304158}.trajectory-panel button.active{color:#d7e8ff;background:#304d70;border-color:#456789}.trajectory-panel button:disabled{opacity:.45;cursor:default}.trajectory-dates input{width:134px;height:30px;color:#d4deec;background:#172335;border:1px solid #354359;border-radius:6px;padding:4px 8px;font:inherit;color-scheme:dark}.trajectory-playbar{margin:0 0 16px;gap:6px}.trajectory-playbar #trajectoryTime{margin-left:8px;color:#cbd5e1;font-variant-numeric:tabular-nums}.trajectory-count{margin-left:auto;color:#8799b0}.trajectory-axis{position:relative;margin:0 12px;height:58px;border-bottom:1px solid #40516a;touch-action:pan-y}.trajectory-tick{position:absolute;top:0;height:100%;border-left:1px solid #2a384c;pointer-events:none}.trajectory-tick time{position:absolute;top:0;left:0;transform:translateX(-50%);color:#8295af;font-size:11px;white-space:nowrap}.trajectory-tick:first-child time{transform:none}.trajectory-tick:nth-child(5) time{transform:translateX(-100%)}.trajectory-panel .trajectory-point{position:absolute;top:43px;transform:translateX(-50%);border:1px solid #829fbf;border-radius:50%;background:#668bb7;min-height:0;padding:0;width:7px;height:7px;line-height:17px;font-size:13px;z-index:2}.trajectory-panel .trajectory-point.selected{outline:2px solid #f5c451;outline-offset:3px;z-index:5}#trajectoryCursor{position:absolute;top:21px;bottom:0;border-left:1px dashed #f5c451;pointer-events:none;opacity:.5}.trajectory-slider{display:block;width:100%;height:14px;accent-color:#93b4d8;cursor:ew-resize;margin:8px 0 0}.trajectory-detail-list{margin-top:18px;border-top:1px solid #29374a;padding-top:7px}.trajectory-detail-row{display:flex;align-items:center;gap:14px;min-height:34px;font-size:12px}.trajectory-field{width:42px;flex-shrink:0;color:#8295ad;font-size:11px}.trajectory-detail-row .traffic-link{margin-left:8px;min-height:0}.trajectory-note{color:#91a2b8;font-size:11px;margin:0 0 8px}.trajectory-empty{height:180px;display:flex;align-items:center;justify-content:center;color:#8fa0b7}.trajectory-error{color:#f3a6a6}.trajectory-preview-caption{display:flex;gap:8px;align-items:center;justify-content:space-between;font-size:11px;color:#9db0c8;margin:-2px 0 7px}.trajectory-player video{width:100%;height:100%;object-fit:contain}.trajectory-player audio{position:absolute;bottom:34px;width:92%;height:35px;z-index:2}.trajectory-player canvas{width:94%;height:55%;position:absolute;top:7%}.trajectory-player .photo-time{bottom:9px}.trajectory-play-error{position:absolute;top:40%;color:#f3a6a6;font-size:12px;z-index:3;background:#172335;padding:6px 10px;border-radius:5px}.trajectory-tooltip{background:#18283b!important;border:1px solid #526079!important;color:#e1eaf6!important;box-shadow:none!important;font-size:11px!important}.trajectory-photo>span{font-size:12px}.trajectory-photo .photo-nav{font-size:26px}.trajectory-panel .traffic-link{border:none;background:transparent;color:#a4c3e6;padding:3px 5px}.trajectory-panel .traffic-link:hover{background:transparent;color:#d9e9ff}@media(max-width:700px){.trajectory-dates{width:100%}.trajectory-playbar #trajectoryTime{order:2;width:100%;margin:3px 0}.trajectory-count{font-size:11px;order:2;margin-left:0;flex-basis:40%}.trajectory-playbar>.traffic-link{order:2;margin-left:auto}.trajectory-playbar #trajectoryTime{order:3}.trajectory-playbar{gap:5px}}" +
    ".file-manager-page{font-size:12px;line-height:1.8;min-width:0}.file-manager-page button{font-size:12px;font-weight:400;min-height:30px;padding:5px 10px;border-radius:6px;white-space:nowrap}.file-manager-toolbar,.file-manager-path,.file-manager-pagination{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.file-manager-count{color:#94a3b8;margin-left:auto;white-space:nowrap}.file-toolbar-divider{width:1px;height:18px;background:#334155;margin:0 3px}.file-tool,.file-delete{background:#233044;color:#d4deec;border:1px solid #344258;cursor:pointer}.file-delete{color:#eab4b4}.file-tool:hover:not(:disabled){background:#304158}.file-delete:hover:not(:disabled){background:#632f37;color:white}.file-manager-page button:disabled{opacity:.45;cursor:default}.file-manager-path{margin:14px 0 8px}.file-manager-page input.inp{font-size:12px;height:32px;min-width:0;padding:5px 10px}.file-manager-path input{flex:1}.file-manager-table{width:100%;table-layout:fixed;border-collapse:collapse}.file-manager-table th,.file-manager-table td{font-size:12px;font-weight:400;text-align:left;border-bottom:1px solid #29364a;padding:10px 8px}.file-manager-table th{color:#94a3b8}.file-manager-table .file-select{width:28px;padding-left:4px}.file-manager-table input[type=checkbox]{accent-color:#60a5fa;width:13px;height:13px;vertical-align:middle}.file-manager-table .file-size{text-align:right;width:84px;white-space:nowrap}.file-manager-table .file-type{width:96px;color:#aebcce}.file-manager-table .file-modified{width:140px;white-space:nowrap;color:#aebcce}.file-manager-table .file-permissions{width:143px;white-space:nowrap;font-size:11px;color:#aebcce;font-family:ui-monospace,Consolas,monospace}.file-name a{display:flex;align-items:center;gap:9px;color:#d4deec;text-decoration:none;min-width:0}.file-name a>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.file-entry-icon{display:inline-block;position:relative;flex-shrink:0}.file-entry-icon.folder{width:18px;height:12px;border-radius:2px;background:#b7a273;margin-top:3px}.file-entry-icon.folder:before{content:\"\";position:absolute;left:0;top:-3px;width:8px;height:4px;background:#cdb985;border-radius:2px 2px 0 0}.file-entry-icon.document{width:12px;height:15px;border:1px solid #93a6be;border-radius:2px;margin:0 3px}.file-entry-icon.document:after{content:\"\";position:absolute;left:2px;right:2px;top:6px;height:1px;background:#7389a4;box-shadow:0 3px #7389a4}.file-manager-table tr:hover td{background:rgba(148,163,184,.04)}.file-manager-table .selected{background:rgba(96,165,250,.12)}.file-manager-table .file-empty{text-align:center;padding:35px 10px;color:#94a3b8}.file-manager-footer{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:14px;min-height:32px;margin-top:14px}.file-operation-status{display:flex;align-items:center;gap:10px;min-width:0;color:#aebcce}.file-operation-status.error{color:#f1a5a5}.file-operation-status.success{color:#73c8a5}.file-operation-status progress{width:95px;height:4px;accent-color:#60a5fa}.file-manager-pagination{margin-left:auto;color:#94a3b8}.file-manager-pagination>span{margin-right:7px;white-space:nowrap}.file-directory-path{display:flex;align-items:center;gap:10px;overflow-wrap:anywhere}.file-directory-list{max-height:280px;overflow:auto;min-height:100px}.file-directory-item{display:block;width:100%;background:transparent;border:0;border-bottom:1px solid #29364a;color:#d4deec;text-align:left;padding:8px;cursor:pointer}.file-directory-item:hover{background:#233044}.file-conflict-actions{display:flex;gap:10px}.file-operation-dialog input.inp{box-sizing:border-box;width:100%}@media(max-width:900px){.file-manager-table .file-permissions{width:115px;font-size:10px}.file-manager-table .file-type{width:75px}.file-manager-table .file-modified{width:125px;font-size:11px}}@media(max-width:650px){.file-manager-page button{padding:5px 7px}.file-manager-table th,.file-manager-table td{padding:8px 4px}.file-manager-table .file-type,.file-manager-table .file-permissions{display:none}.file-manager-table .file-size{width:65px}.file-manager-table .file-modified{width:110px;font-size:10px}.file-manager-count{width:100%;margin-left:0}.file-manager-pagination{gap:5px}}",
    '.function-content select.release-select{font-size:12px;line-height:1.8;height:34px;padding:5px 10px;width:360px;max-width:100%;min-width:0;color-scheme:dark}.function-content select:disabled{opacity:.6}',
    '.fn-page textarea.inp{min-height:72px;resize:vertical}',
    '.fn-wait{color:#fbbf24;font-size:.8rem;margin:.35rem 0 .6rem}',
    '.lost-bar{display:flex;flex-wrap:wrap;gap:.45rem;margin-bottom:.65rem}',
    '.fn-live{min-height:140px;border-radius:.6rem;background:#0b1220;border:1px solid #1e293b;color:#94a3b8;display:flex;align-items:center;justify-content:center;margin-bottom:.2rem}',
    '.adb-box{border:1px solid #1e293b;border-radius:.55rem;overflow:hidden;background:#020617}',
    '.adb-term{height:340px;overflow:auto;background:#020617;color:#d1fae5;font:13px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace;padding:.75rem .9rem;border:0;border-radius:0;white-space:pre-wrap;word-break:break-all;margin:0}',
    '.adb-in{color:#93c5fd}.adb-out{color:#bbf7d0}.adb-sys{color:#94a3b8}',
    '.adb-row{display:flex;align-items:center;gap:.5rem;padding:.4rem .65rem;border-top:1px solid #1e293b;background:#01040d}',
    '.adb-prompt{color:#4ade80;font:13px ui-monospace,SFMono-Regular,Consolas,monospace;flex-shrink:0}',
    '.adb-cmd{font:13px ui-monospace,SFMono-Regular,Consolas,monospace;background:transparent;border:0;padding:.2rem 0;flex:1;min-width:0;box-shadow:none}',
    '.adb-cmd:focus{outline:none;border:0}',
    '.adb-row .btn-green{padding:.28rem .7rem;font-size:.78rem}',
    '.dpin-wrap{background:transparent;border:0;pointer-events:none!important}.dpin-card,.dpin-dot{pointer-events:auto!important;cursor:pointer}',
    '.dpin{display:flex;align-items:center;gap:5px;pointer-events:none}',
    '.dpin-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0}',
    '.dpin-card{background:rgba(15,23,42,.48);border:1px solid rgba(226,232,240,.28);border-radius:.35rem;padding:.12rem .4rem .14rem;color:#f8fafc;box-shadow:0 2px 8px rgba(0,0,0,.22);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);pointer-events:none}',
    '.dpin-name{font-size:11px;font-weight:700;display:flex;align-items:center;gap:.28rem;line-height:1.2}',
    '.dpin-time{font-size:10px;color:#94a3b8;line-height:1.2}',
    '.pin-on .dpin-card{border-color:#93c5fd}',
    '.mbatt{display:inline-flex;align-items:center;flex-shrink:0}',
    '.mplug{margin-left:-2px;transform:translateY(1px);height:11px}',
    '.mbatt-b{position:relative;width:15px;height:8px;border:1px solid #cbd5e1;border-radius:1px;padding:1px;box-sizing:border-box;background:#0f172a}',
    '.mbatt-bolt{position:absolute;width:8px;height:12px;left:3px;top:-3px;fill:#f8fafc;stroke:#0f172a;stroke-width:1;stroke-linejoin:round;pointer-events:none}',
    '.mbatt-l{display:block;height:100%;border-radius:1px}',
    '.mbatt-n{width:2px;height:4px;background:#cbd5e1;border-radius:0 1px 1px 0;margin-left:1px}',
    'table{width:100%;border-collapse:collapse}',
    'th{text-align:left;padding:.5rem;font-size:.8rem;color:#94a3b8}',
    'td{padding:.5rem;font-size:.85rem;border-top:1px solid #1e293b}',
    devicesUiStyle,
    '<\/style><\/head><body>',
    '<div id="loginWrap" class="modal-bg">',
    '<div class="card" style="padding:2rem;border-radius:1rem;width:100%;max-width:420px">',
    '<div style="text-align:center;margin-bottom:1rem">',
    '<img src="/logo.png" alt="elfRemote" width="56" height="56" style="width:56px;height:56px;border-radius:.7rem;object-fit:cover;margin-bottom:.5rem">',
    '<h2 style="font-size:1.3rem;font-weight:700">elfRemote Manager<\/h2>',
    '<p style="font-size:.8rem;color:#94a3b8;margin-top:.3rem">设备管理登录<\/p>',
    '<\/div>',
    '<input id="lu" type="text" value="admin" class="inp" style="margin-bottom:1rem">',
    '<input id="lp" type="password" value="admin888" class="inp" style="margin-bottom:1rem">',
    '<button class="btn-blue" style="width:100%" onclick="doLogin()">登 录<\/button>',
    '<p id="lerr" style="color:#f87171;font-size:.8rem;margin-top:.6rem;text-align:center;display:none"><\/p>',
    '<\/div><\/div>',
    '<header style="border-bottom:1px solid #1e293b;background:rgba(15,23,42,.8);position:sticky;top:0;z-index:30;padding:0 1.5rem">',
    '<div style="max-width:1280px;margin:0 auto;height:4rem;display:flex;align-items:center;justify-content:space-between">',
    '<div style="display:flex;align-items:center;gap:.8rem;flex-wrap:nowrap">',
    brandHtml(),
    '<a href="https://s.elfradio.net/" style="margin-left:.6rem;padding:.35rem .7rem;border-radius:.4rem;color:#cbd5e1;text-decoration:none;font-size:.85rem;font-weight:600;white-space:nowrap">代理节点<\/a>',
    '<a href="/sip" style="padding:.35rem .7rem;border-radius:.4rem;color:#cbd5e1;text-decoration:none;font-size:.85rem;font-weight:600;white-space:nowrap">电话管理<\/a>',
    '<a href="/devices" style="padding:.35rem .7rem;border-radius:.4rem;background:#1e3a5f;color:#93c5fd;text-decoration:none;font-size:.85rem;font-weight:600;white-space:nowrap">设备管理<\/a>',
    '<\/div>',
    '<div style="display:flex;align-items:center;gap:12px"><button class="btn-gray" onclick="adminSession.openSettings()">&#9881; 全局设置<\/button>'+cfUsageMarkup+'<button class="btn-gray" style="color:#f87171" onclick="logout()">退出<\/button><\/div>',
    '<\/div><\/header>',
    '<main style="max-width:1280px;margin:1.2rem auto;padding:0 1.5rem">',
    '<div class="layout">',
    '<div class="card" style="border-radius:1rem;display:flex;flex-direction:column;min-height:0">',
    '<div class="devices-heading">',
    '<h3>设备<\/h3>',
    '<button id="refreshDevices" class="btn-gray" onclick="refreshAllDevices()" title="刷新设备列表并拉取所有设备信息" aria-label="刷新"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21 3 21 9 15 9"/></svg><\/button>',
    '<button class="btn-green btn-add" onclick="openAdd()">添加设备<\/button>',
    '<\/div>',
    '<div id="devList"><\/div><\/div>',
    '<div class="remote-stage"><section id="remoteConsole" class="card remote-console" aria-label="通信终端"></section><div class="card remote-map">',
    '<div id="devMap"><\/div><\/div><\/div>',
    '<div class="card" id="devOps" style="border-radius:1rem">',
    '<div class="ops-head"><h3>功能设置<\/h3><span class="muted">请先从左侧选择设备，或点「添加设备」<\/span><\/div>',
    '<\/div>',
    '<\/div><\/main>',
    '<div id="trafficHistoryWrap" class="modal-bg" style="display:none" onclick="if(event.target===this)closeTrafficHistory()"><div class="card modal-card"><div id="trafficHistoryBody"></div></div></div>',
    '<div id="addWrap" class="modal-bg" style="display:none">',
    '<div class="card modal-card" style="padding:.9rem 1rem 1rem;border-radius:1rem;width:100%;max-width:400px">',
    '<button type="button" class="btn-close" onclick="closeAdd()" title="关闭" aria-label="关闭">&times;<\/button>',
    '<h3 style="margin:0 2rem .7rem 0;font-size:1rem">添加设备<\/h3>',
    '<div class="add-row">',
    '<input id="dName" class="inp w2" placeholder="名称">',
    '<select id="dModel" class="inp w1"><\/select>',
    '<\/div>',
    '<div class="add-row" style="margin-top:.45rem">',
    '<input id="pairCode" class="inp w1" placeholder="六位码" maxlength="6" inputmode="numeric">',
    '<button id="btnPair" class="btn-green w1" disabled onclick="submitPair()">验证配对码<\/button>',
    '<\/div>',
    '<p id="pairErr" style="color:#fbbf24;font-size:.78rem;min-height:1em;margin:.35rem 0 0"><\/p>',
    '<button id="btnSave" class="btn-green" disabled onclick="saveManual()" style="width:100%;margin-top:.35rem">保存登记<\/button>',
    '<\/div><\/div>',
    '<div id="editWrap" class="modal-bg" style="display:none">',
    '<div class="card" style="padding:1.4rem;border-radius:1rem;width:100%;max-width:420px">',
    '<h3 style="margin:0 0 1rem;font-size:1.05rem">编辑设备<\/h3>',
    '<div style="display:flex;flex-direction:column;gap:.55rem">',
    '<input id="edName" class="inp" placeholder="名称">',
    '<select id="edModel" class="inp"><\/select>',
    '<button class="btn-green" onclick="saveEdit()">保存<\/button>',
    '<p id="edErr" style="color:#f87171;font-size:.8rem;min-height:1em"><\/p>',
    '<\/div>',
    '<div style="text-align:right;margin-top:.8rem"><button class="btn-gray" onclick="closeEdit()">关闭<\/button><\/div>',
    '<\/div><\/div>',
    '<script src="/admin-session.js"><\/script>',
    '<script src="/panel-events.js"><\/script>',
    '<script src="/media-client.js"><\/script>',
    '<script src="/desktop-client.js"><\/script>',
    '<script src="/share-client.js"><\/script>',
    '<script src="/fault-client.js"><\/script>',
    '<script src="/evidence-client.js"><\/script>',
    '<script src="/devices-client.js"><\/script>',
    '<\/body><\/html>'
  ].join("\n");
}

function devicesClientJs() {
  return "var DEV = [];\nvar MODELS = [];\nvar selDev = \"\";\nvar selFn = \"adb\";\nvar map = null;\nvar markers = {};\nvar circles = {};\nvar UI = {};\n\nvar FN_ITEMS = [\n  [\"adb\", \"远程ADB\", '<rect x=\"3\" y=\"4\" width=\"18\" height=\"14\" rx=\"2\"></rect><path d=\"M8 20h8M12 18v2\"></path><path d=\"M7 10h.01M10 10h6\"></path>'],\n  [\"update\", \"更新客户端\", '<path d=\"M21 12a9 9 0 1 1-3-6.7\"></path><polyline points=\"21 3 21 9 15 9\"></polyline>'],\n  [\"wifi\", \"配置Wi-Fi\", '<path d=\"M5 12.5a9 9 0 0 1 14 0\"></path><path d=\"M8.5 16a5 5 0 0 1 7 0\"></path><circle cx=\"12\" cy=\"20\" r=\"1\"></circle>'],\n  [\"contacts\", \"通信录\", '<path d=\"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2\"></path><circle cx=\"12\" cy=\"7\" r=\"4\"></circle>'],\n  [\"locate\", \"立即定位\", '<path d=\"M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z\"></path><circle cx=\"12\" cy=\"10\" r=\"2.5\"></circle>'],\n  [\"alarm\", \"播放警报\", '<path d=\"M11 5a1 1 0 0 1 2 0v1.1A7 7 0 0 1 19 13v4l1.5 2H3.5L5 17v-4a7 7 0 0 1 6-6.9V5z\"></path><path d=\"M9 21h6\"></path>'],\n  [\"lost\", \"丢失模式\", '<path d=\"M12 3l8 4v5c0 5-3.5 8.5-8 9.5C7.5 20.5 4 17 4 12V7l8-4z\"></path>'],\n  [\"model\", \"添加型号\", '<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"></rect><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"></rect><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"></rect><path d=\"M17 14v8M14 18h8\"></path>']\n];\n\nfunction $(id){ return document.getElementById(id); }\nfunction show(id){ $(id).style.display = \"flex\"; }\nfunction hide(id){ $(id).style.display = \"none\"; }\nfunction sydney(iso){\n  if(!iso) return \"—\";\n  try {\n    return new Date(iso).toLocaleString(\"zh-CN\", { timeZone: \"Australia/Sydney\", hour12: false });\n  } catch(e){ return String(iso); }\n}\nfunction locLabel(src){\n  if(src===\"gps\") return \"GPS\";\n  if(src===\"wifi\") return \"Wi-Fi\";\n  if(src===\"cell\") return \"基站\";\n  if(src===\"ip\") return \"IP 大致区域\";\n  return \"未知\";\n}\nfunction modelName(id){\n  for(var i=0;i<MODELS.length;i++) if(MODELS[i].id===id) return MODELS[i].name;\n  return id || \"—\";\n}\nfunction currentDev(){\n  for(var i=0;i<DEV.length;i++) if(DEV[i].id===selDev) return DEV[i];\n  return null;\n}\nfunction deviceReady(){\n  var d = currentDev();\n  return !!(d && d.enabled !== false);\n}\nfunction disAttr(){ return deviceReady() ? \"\" : \" disabled\"; }\nfunction nowIso(){ return new Date().toISOString(); }\nfunction uiOf(){\n  var d = currentDev();\n  if(!d) return null;\n  if(!UI[d.id]){\n    UI[d.id] = {\n      loc: [],\n      alarm: [],\n      wifi: [],\n      wifiSel: \"\",\n      wifiLastOk: \"\",\n      contacts: [],\n      updates: [],\n      photos: [],\n      recs: [],\n      adb: { connected: false, lines: [], hist: [], histI: 0 },\n      talk: false,\n      live: \"\"\n    };\n  }\n  var adb = UI[d.id].adb;\n  if(!adb || !Array.isArray(adb.lines)){\n    UI[d.id].adb = { connected: false, lines: [], hist: [], histI: 0 };\n  } else {\n    if(!Array.isArray(adb.hist)) adb.hist = [];\n    if(adb.histI == null) adb.histI = adb.hist.length;\n  }\n  return UI[d.id];\n}\n\nfunction checkAuth(){\n  if(localStorage.getItem(\"_pt\")){ hide(\"loginWrap\"); loadDevices(); }\n  else show(\"loginWrap\");\n}\nfunction doLogin(){\n  fetch(\"/api/login\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({username:$(\"lu\").value,password:$(\"lp\").value})})\n  .then(function(r){return r.json();}).then(function(d){\n    if(d.ok){ localStorage.setItem(\"_pt\",\"1\"); hide(\"loginWrap\"); loadDevices(); }\n    else { $(\"lerr\").style.display=\"block\"; $(\"lerr\").innerText=d.msg||\"登录失败\"; }\n  }).catch(function(){ $(\"lerr\").style.display=\"block\"; $(\"lerr\").innerText=\"登录失败\"; });\n}\nfunction logout(){ localStorage.removeItem(\"_pt\"); location.href=\"/\"; }\n\nfunction loadDevices(){\n  Promise.all([\n    fetch(\"/api/devices\").then(function(r){return r.json();}),\n    fetch(\"/api/device-models\").then(function(r){return r.json();})\n  ]).then(function(arr){\n    if(arr[0].devices) DEV = arr[0].devices;\n    if(arr[1].models) MODELS = arr[1].models;\n    if(!currentDev() && DEV.length) selDev = DEV[0].id;\n    renderList();\n    renderMap();\n    renderOps();\n  }).catch(function(){});\n}\n\nfunction renderList(){\n  var box = $(\"devList\");\n  if(!DEV.length){\n    box.innerHTML = '<p class=\"muted\">还没有设备</p>';\n    return;\n  }\n  var h = \"\";\n  for(var i=0;i<DEV.length;i++){\n    var d = DEV[i];\n    var on = d.online && d.enabled!==false;\n    var cls = \"dev-row\" + (d.id===selDev ? \" sel\" : \"\");\n    var upd = d.update && d.update.state ? '<span class=\"tag\">升级中</span>' : \"\";\n    h += '<div class=\"'+cls+'\" onclick=\"selectDev(\\''+d.id+'\\')\">';\n    h += '<span class=\"dot '+(on?\"dot-on\":\"dot-off\")+'\"></span>';\n    h += '<span class=\"dev-name\">'+esc(d.name)+'</span>'+upd;\n    h += '</div>';\n  }\n  box.innerHTML = h;\n}\n\nfunction esc(s){\n  return String(s||\"\").replace(/[&<>\"']/g, function(c){\n    return ({ \"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",\"\\\"\":\"&quot;\",\"'\":\"&#39;\" })[c];\n  });\n}\n\nfunction selectDev(id){\n  selDev = id;\n  renderList();\n  renderOps();\n  flyTo(id);\n}\n\nfunction initMap(){\n  if(map || typeof L === \"undefined\") return;\n  map = L.map(\"devMap\", { zoomControl: true, attributionControl: true }).setView([-33.87, 151.21], 4);\n  L.tileLayer(\"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png\", {\n    maxZoom: 19,\n    attribution: \"&copy; OpenStreetMap\"\n  }).addTo(map);\n}\n\nfunction markerHtml(d, selected){\n  var on = d.online && d.enabled!==false;\n  var gps = d.loc && d.loc.source===\"gps\";\n  var color = !d.enabled ? \"#64748b\" : (on ? (gps ? \"#22c55e\" : \"#38bdf8\") : \"#94a3b8\");\n  var fill = gps ? color : \"transparent\";\n  var ring = selected ? \"0 0 0 3px #93c5fd\" : \"0 0 0 2px rgba(15,23,42,.8)\";\n  return '<div style=\"width:16px;height:16px;border-radius:50%;background:'+fill+';border:3px solid '+color+';box-shadow:'+ring+'\"></div>';\n}\n\nfunction renderMap(){\n  initMap();\n  if(!map) return;\n  setTimeout(function(){ map.invalidateSize(); }, 50);\n  Object.keys(markers).forEach(function(k){ map.removeLayer(markers[k]); });\n  Object.keys(circles).forEach(function(k){ map.removeLayer(circles[k]); });\n  markers = {}; circles = {};\n  var bounds = [];\n  for(var i=0;i<DEV.length;i++){\n    var d = DEV[i];\n    if(!d.loc || !isFinite(d.loc.lat) || !isFinite(d.loc.lng)) continue;\n    var ll = [d.loc.lat, d.loc.lng];\n    bounds.push(ll);\n    var acc = Number(d.loc.acc_m) || (d.loc.source===\"gps\" ? 40 : 25000);\n    var gps = d.loc.source===\"gps\";\n    var col = d.online && d.enabled!==false ? (gps ? \"#22c55e\" : \"#38bdf8\") : \"#94a3b8\";\n    circles[d.id] = L.circle(ll, {\n      radius: acc,\n      color: col,\n      weight: gps ? 1 : 1,\n      fillColor: col,\n      fillOpacity: gps ? 0.12 : 0.15\n    }).addTo(map);\n    var ic = L.divIcon({ className: \"\", html: markerHtml(d, d.id===selDev), iconSize: [16,16], iconAnchor: [8,8] });\n    (function(id){\n      markers[id] = L.marker(ll, { icon: ic }).addTo(map).on(\"click\", function(){ selectDev(id); });\n    })(d.id);\n    var bat = d.battery==null ? \"—\" : (d.battery+\"%\");\n    markers[d.id].bindPopup(\n      \"<b>\"+esc(d.name)+\"</b><br>电量 \"+bat+\"<br>IP \"+esc(d.ip||\"—\")+\"<br>\"+locLabel(d.loc.source)+\"<br>\"+sydney(d.loc.at)\n    );\n  }\n  if(bounds.length) map.fitBounds(bounds, { padding: [40,40], maxZoom: 14 });\n}\n\nfunction flyTo(id){\n  var d = null;\n  for(var i=0;i<DEV.length;i++) if(DEV[i].id===id) d = DEV[i];\n  if(!d || !d.loc || !map) { renderMap(); return; }\n  renderMap();\n  map.flyTo([d.loc.lat, d.loc.lng], d.loc.source===\"gps\" ? 14 : 10, { duration: 0.6 });\n  if(markers[id]) markers[id].openPopup();\n}\n\nfunction kv(k,v){ return '<div class=\"kv\"><div class=\"k\">'+k+'</div><div class=\"v\">'+esc(v)+'</div></div>'; }\n\nfunction pickFn(id){\n  selFn = id;\n  renderOps();\n}\n\nfunction onFnClick(ev){\n  var t = ev.target;\n  while(t && t !== ev.currentTarget && !t.getAttribute(\"data-fn\")) t = t.parentNode;\n  if(!t || !t.getAttribute(\"data-fn\")) return;\n  pickFn(t.getAttribute(\"data-fn\"));\n}\n\nfunction renderOps(){\n  var box = $(\"devOps\");\n  var d = currentDev();\n  var dis = d ? \"\" : \" disabled\";\n  var bat = !d || d.battery==null ? \"—\" : (d.battery+\"%\");\n  var net = !d ? \"—\" : (d.network===\"wifi\" ? \"Wi-Fi\" : (d.network===\"cellular\" ? \"移动数据\" : \"未知\"));\n  var src = d && d.loc ? locLabel(d.loc.source) : \"—\";\n  var online = !d ? \"—\" : (d.online ? \"在线\" : (d.enabled===false ? \"已停用\" : \"未接入\"));\n  var h = \"\";\n  h += '<div class=\"ops-head\"><div class=\"ops-head-left\"><h3>功能设置</h3>';\n  if(d) h += '<span class=\"muted\">'+esc(d.name)+\" · \"+esc(d.model_name||modelName(d.model_id))+\"</span>\";\n  else h += '<span class=\"muted\">请先从左侧选择设备，或点「添加设备」</span>';\n  h += '</div><div class=\"ops-head-actions\">';\n  h += '<button class=\"btn-gray\" onclick=\"openEdit()\"'+dis+'>编辑</button>';\n  if(d && d.enabled===false) h += '<button class=\"btn-gray\" onclick=\"setEnabled(true)\">启用</button>';\n  else h += '<button class=\"btn-gray\" onclick=\"setEnabled(false)\"'+dis+'>停用</button>';\n  h += '<button class=\"btn-gray\" style=\"color:#f87171\" onclick=\"delDev()\"'+dis+'>解除配对</button>';\n  h += \"</div></div>\";\n  h += '<div class=\"ops-grid\">';\n  h += kv(\"在线\", online);\n  h += kv(\"电量\", bat);\n  h += kv(\"网络\", net);\n  h += kv(\"IP\", d && d.ip ? d.ip : \"—\");\n  h += kv(\"定位\", src);\n  h += kv(\"系统\", d && d.os_version ? d.os_version : \"—\");\n  h += kv(\"管理程序\", d && d.app_version ? d.app_version : (d ? \"未接入\" : \"—\"));\n  h += kv(\"最后上报\", d ? sydney(d.last_seen) : \"—\");\n  h += \"</div>\";\n  h += '<div class=\"fn-menu\" onclick=\"onFnClick(event)\">';\n  for(var i=0;i<FN_ITEMS.length;i++){\n    var it = FN_ITEMS[i];\n    h += '<button type=\"button\" class=\"fn-btn'+(selFn===it[0]?\" on\":\"\")+'\" data-fn=\"'+it[0]+'\">';\n    h += '<svg class=\"fn-ico\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\">'+it[2]+\"</svg>\";\n    h += \"<span>\"+it[1]+\"</span></button>\";\n  }\n  h += \"</div>\";\n  h += '<div class=\"fn-page\">'+fnPageHtml()+\"</div>\";\n  box.innerHTML = h;\n  adbBind();\n}\n\nfunction fnPageHtml(){\n  var dis = disAttr();\n  if(selFn===\"update\") return pageUpdate(dis);\n  if(selFn===\"wifi\") return pageWifi(dis);\n  if(selFn===\"contacts\") return pageContacts(dis);\n  if(selFn===\"locate\") return pageLocate(dis);\n  if(selFn===\"alarm\") return pageAlarm(dis);\n  if(selFn===\"lost\") return pageLost(dis);\n  if(selFn===\"model\") return pageModel();\n  return pageAdb(dis);\n}\n\nfunction pageAdb(dis){\n  var u = uiOf();\n  var on = !!(u && u.adb.connected);\n  var h = '<div class=\"ops-actions\" style=\"margin-bottom:.55rem\">';\n  h += '<button class=\"btn-green\" onclick=\"adbConnect()\"'+dis+'>连接</button>';\n  h += '<button class=\"btn-gray\" onclick=\"adbDisconnect()\"'+dis+'>断开</button>';\n  h += '<span class=\"muted\">'+(on ? \"已连接\" : \"未连接\")+\"</span>\";\n  h += \"</div>\";\n  h += '<div class=\"adb-box\">';\n  h += '<pre class=\"adb-term\" id=\"adbTerm\">';\n  var lines = (u && u.adb.lines) ? u.adb.lines : [];\n  if(!lines.length) h += '<span class=\"adb-sys\">点「连接」后可输入 ADB 命令。输出会显示在这里，形式与本机终端运行 adb 相同。流量经远程配置客户端和 Cloudflare 转发，不会直连设备 ADB 端口。</span>';\n  else {\n    for(var i=0;i<lines.length;i++){\n      h += '<span class=\"adb-'+esc(lines[i].k)+'\">'+esc(lines[i].t)+\"</span>\\n\";\n    }\n  }\n  h += \"</pre>\";\n  h += '<div class=\"adb-row\">';\n  h += '<span class=\"adb-prompt\">adb&gt;</span>';\n  h += '<input id=\"adbCmd\" class=\"inp adb-cmd\" autocomplete=\"off\" spellcheck=\"false\" placeholder=\"shell ls /sdcard\"';\n  h += (dis || !on) ? \" disabled>\" : \">\";\n  h += '<button class=\"btn-green\" onclick=\"adbSend()\"'+((dis || !on) ? \" disabled\" : \"\")+'>发送</button>';\n  h += \"</div></div>\";\n  return h;\n}\n\nfunction pageUpdate(dis){\n  var u = uiOf();\n  var d = currentDev();\n  var ver = d && d.app_version ? d.app_version : \"未接入\";\n  var h = \"<h4>更新客户端</h4>\";\n  h += '<div class=\"ops-grid\">'+kv(\"当前版本\", ver)+\"</div>\";\n  h += '<div class=\"ops-actions\" style=\"margin-top:.7rem\">';\n  h += '<input id=\"ghRel\" class=\"inp\" placeholder=\"GitHub Releases 地址\" style=\"max-width:360px\"'+dis+'>';\n  h += '<button class=\"btn-green\" onclick=\"updateFromGithub()\"'+dis+'>从 GitHub 安装</button>';\n  h += \"</div>\";\n  h += '<div class=\"ops-actions\" style=\"margin-top:.45rem\">';\n  h += '<input id=\"apkFile\" type=\"file\" accept=\".apk\"'+dis+'>';\n  h += '<button class=\"btn-green\" onclick=\"updateFromFile()\"'+dis+'>从本地文件安装</button>';\n  h += \"</div>\";\n  h += '<table style=\"margin-top:.7rem\"><thead><tr><th>时间</th><th>来源</th><th>文件/版本</th><th>结果</th></tr></thead><tbody>';\n  var rows = u ? u.updates : [];\n  if(!rows.length) h += '<tr><td colspan=\"4\" class=\"muted\">还没有安装记录</td></tr>';\n  else for(var i=0;i<rows.length;i++){\n    var r=rows[i];\n    h += \"<tr><td>\"+sydney(r.at)+\"</td><td>\"+esc(r.src)+\"</td><td>\"+esc(r.name)+\"</td><td>\"+esc(r.result)+\"</td></tr>\";\n  }\n  h += \"</tbody></table>\";\n  return h;\n}\n\nfunction pageWifi(dis){\n  var u = uiOf();\n  var list = u ? u.wifi : [];\n  var sel = u ? u.wifiSel : \"\";\n  var last = u ? u.wifiLastOk : \"\";\n  var h = \"<h4>配置 Wi-Fi</h4>\";\n  h += '<div class=\"ops-actions\">';\n  h += '<button class=\"btn-gray\" onclick=\"wifiScan()\"'+dis+'>刷新扫描</button>';\n  if(last) h += '<span class=\"muted\">上次成功：'+esc(last)+\"</span>\";\n  h += \"</div>\";\n  h += '<table style=\"margin-top:.55rem\"><thead><tr><th>SSID</th><th>信号</th><th>加密</th><th></th></tr></thead><tbody>';\n  if(!list.length) h += '<tr><td colspan=\"4\" class=\"muted\">等待设备上报周围 Wi-Fi</td></tr>';\n  else for(var i=0;i<list.length;i++){\n    var w=list[i];\n    h += \"<tr><td>\"+esc(w.ssid)+\"</td><td>\"+esc(w.rssi)+\"</td><td>\"+esc(w.sec)+\"</td>\";\n    h += '<td><button class=\"btn-gray\" onclick=\"wifiPick(\\''+esc(w.ssid)+'\\')\"'+dis+'>选择</button></td></tr>';\n  }\n  h += \"</tbody></table>\";\n  h += '<div class=\"ops-actions\" style=\"margin-top:.7rem\">';\n  h += '<input id=\"wifiSsid\" class=\"inp\" placeholder=\"SSID\" value=\"'+esc(sel)+'\" style=\"max-width:200px\"'+dis+'>';\n  h += '<input id=\"wifiPw\" class=\"inp\" type=\"password\" placeholder=\"密码\" style=\"max-width:200px\"'+dis+'>';\n  h += '<button class=\"btn-green\" onclick=\"wifiConnect()\"'+dis+'>连接</button>';\n  h += \"</div>\";\n  return h;\n}\n\nfunction pageContacts(dis){\n  var u = uiOf();\n  var list = u ? u.contacts : [];\n  var h = \"<h4>通信录</h4>\";\n  h += '<div class=\"ops-actions\">';\n  h += '<input id=\"cName\" class=\"inp\" placeholder=\"姓名\" style=\"max-width:160px\"'+dis+'>';\n  h += '<input id=\"cPhone\" class=\"inp\" placeholder=\"号码\" style=\"max-width:160px\"'+dis+'>';\n  h += '<button class=\"btn-green\" onclick=\"contactAdd()\"'+dis+'>添加</button>';\n  h += '<button class=\"btn-gray\" onclick=\"contactRefresh()\"'+dis+'>刷新</button>';\n  h += \"</div>\";\n  h += '<table style=\"margin-top:.55rem\"><thead><tr><th>姓名</th><th>号码</th><th></th></tr></thead><tbody>';\n  if(!list.length) h += '<tr><td colspan=\"3\" class=\"muted\">暂无联系人</td></tr>';\n  else for(var i=0;i<list.length;i++){\n    var c=list[i];\n    h += \"<tr><td>\"+esc(c.name)+\"</td><td>\"+esc(c.phone)+\"</td><td>\";\n    h += '<button class=\"btn-gray\" onclick=\"contactEdit('+i+')\"'+dis+'>改</button> ';\n    h += '<button class=\"btn-gray\" style=\"color:#f87171\" onclick=\"contactDel('+i+')\"'+dis+'>删</button>';\n    h += \"</td></tr>\";\n  }\n  h += \"</tbody></table>\";\n  return h;\n}\n\nfunction pageLocate(dis){\n  var u = uiOf();\n  var rows = u ? u.loc : [];\n  var h = '<div class=\"ops-actions\">';\n  h += '<button class=\"btn-green\" onclick=\"locNow()\"'+dis+'>立即更新位置</button>';\n  h += \"</div>\";\n  h += '<table style=\"margin-top:.55rem\"><thead><tr><th>时间</th><th>纬度</th><th>经度</th></tr></thead><tbody>';\n  if(!rows.length) h += '<tr><td colspan=\"3\" class=\"muted\">还没有定位记录</td></tr>';\n  else for(var i=0;i<rows.length;i++){\n    var r=rows[i];\n    h += \"<tr><td>\"+sydney(r.at)+\"</td><td>\"+esc(r.lat)+\"</td><td>\"+esc(r.lng)+\"</td></tr>\";\n  }\n  h += \"</tbody></table>\";\n  return h;\n}\n\nfunction pageAlarm(dis){\n  var u = uiOf();\n  var rows = u ? u.alarm : [];\n  var h = '<div class=\"ops-actions\">';\n  h += '<button class=\"btn-green\" onclick=\"alarmPlay()\"'+dis+'>播放警报声</button>';\n  h += \"</div>\";\n  h += '<table style=\"margin-top:.55rem\"><thead><tr><th>时间</th><th>时长</th></tr></thead><tbody>';\n  if(!rows.length) h += '<tr><td colspan=\"2\" class=\"muted\">还没有播放记录</td></tr>';\n  else for(var i=0;i<rows.length;i++){\n    var r=rows[i];\n    h += \"<tr><td>\"+sydney(r.at)+\"</td><td>\"+esc(r.dur)+\"</td></tr>\";\n  }\n  h += \"</tbody></table>\";\n  return h;\n}\n\nfunction pageLost(dis){\n  var u = uiOf();\n  var live = u && u.live ? u.live : \"未开始\";\n  var h = '<div class=\"lost-bar\">';\n  h += '<button class=\"btn-gray\" onclick=\"lostRec()\"'+dis+'>远程录音</button>';\n  h += '<button class=\"btn-gray\" onclick=\"lostVideo(\\'front\\')\"'+dis+'>前置录像</button>';\n  h += '<button class=\"btn-gray\" onclick=\"lostVideo(\\'back\\')\"'+dis+'>后置录像</button>';\n  h += '<button class=\"btn-gray\" onclick=\"lostPhoto(\\'front\\')\"'+dis+'>前置拍照</button>';\n  h += '<button class=\"btn-gray\" onclick=\"lostPhoto(\\'back\\')\"'+dis+'>后置拍照</button>';\n  h += '<button class=\"btn-gray\" onclick=\"lostTalk()\"'+dis+'>远程对讲</button>';\n  h += \"</div>\";\n  h += '<div class=\"fn-live\">'+esc(live)+\"</div>\";\n  h += '<div class=\"ops-actions\" style=\"margin-top:.7rem\">';\n  h += '<input id=\"lockPw\" class=\"inp\" type=\"password\" placeholder=\"解锁密码\" style=\"max-width:180px\"'+dis+'>';\n  h += '<button class=\"btn-green\" onclick=\"lostLock()\"'+dis+'>远程锁机</button>';\n  h += '<button class=\"btn-gray\" onclick=\"lostUnlock()\"'+dis+'>远程解锁</button>';\n  h += \"</div>\";\n  h += '<p class=\"ops-sec-title\" style=\"margin-top:.85rem\">录音 / 录像</p>';\n  h += lostRecTable(u);\n  h += '<p class=\"ops-sec-title\" style=\"margin-top:.85rem\">照片</p>';\n  h += lostPhotoTable(u);\n  return h;\n}\n\nfunction lostRecTable(u){\n  var rows = u ? u.recs : [];\n  var h = '<table><thead><tr><th>时间</th><th>类型</th><th>状态</th></tr></thead><tbody>';\n  if(!rows.length) h += '<tr><td colspan=\"3\" class=\"muted\">暂无记录</td></tr>';\n  else for(var i=0;i<rows.length;i++){\n    var r=rows[i];\n    h += \"<tr><td>\"+sydney(r.at)+\"</td><td>\"+esc(r.kind)+\"</td><td>\"+esc(r.state)+\"</td></tr>\";\n  }\n  h += \"</tbody></table>\";\n  return h;\n}\nfunction lostPhotoTable(u){\n  var rows = u ? u.photos : [];\n  var h = '<table><thead><tr><th>时间</th><th>镜头</th><th>状态</th></tr></thead><tbody>';\n  if(!rows.length) h += '<tr><td colspan=\"3\" class=\"muted\">暂无照片</td></tr>';\n  else for(var i=0;i<rows.length;i++){\n    var r=rows[i];\n    h += \"<tr><td>\"+sydney(r.at)+\"</td><td>\"+esc(r.cam)+\"</td><td>\"+esc(r.state)+\"</td></tr>\";\n  }\n  h += \"</tbody></table>\";\n  return h;\n}\n\nfunction needDev(){\n  if(uiOf()) return true;\n  return false;\n}\nfunction adbBind(){\n  var term=$(\"adbTerm\");\n  if(term) term.scrollTop=term.scrollHeight;\n  var inp=$(\"adbCmd\");\n  if(!inp) return;\n  inp.onkeydown=function(e){\n    if(e.key===\"Enter\"){ e.preventDefault(); adbSend(); return; }\n    if(e.key===\"ArrowUp\"){ e.preventDefault(); adbHist(-1); return; }\n    if(e.key===\"ArrowDown\"){ e.preventDefault(); adbHist(1); }\n  };\n  if(!inp.disabled) inp.focus();\n}\nfunction adbPrint(kind, text){\n  var u=uiOf(); if(!u) return;\n  if(!u.adb.lines) u.adb.lines=[];\n  u.adb.lines.push({ k: kind, t: String(text) });\n  if(u.adb.lines.length>500) u.adb.lines=u.adb.lines.slice(-400);\n}\nfunction adbNorm(raw){\n  var s = String(raw||\"\").replace(/^\\s+/, \"\");\n  s = s.replace(/^adb(\\.exe)?(\\s+|$)/i, \"\");\n  return s.replace(/^\\s+|\\s+$/g, \"\");\n}\nfunction adbHist(dir){\n  var u=uiOf(); if(!u) return;\n  var inp=$(\"adbCmd\"); if(!inp) return;\n  var h=u.adb.hist||[];\n  if(!h.length) return;\n  var i = u.adb.histI==null ? h.length : u.adb.histI;\n  i += dir;\n  if(i<0) i=0;\n  if(i>h.length) i=h.length;\n  u.adb.histI = i;\n  inp.value = i<h.length ? h[i] : \"\";\n}\nfunction adbConnect(){\n  var u=uiOf(); if(!u) return;\n  if(u.adb.connected){\n    adbPrint(\"sys\", \"已经连接。\");\n    renderOps();\n    return;\n  }\n  u.adb.connected=true;\n  adbPrint(\"sys\", \"正在通过 Cloudflare 请求会话…\");\n  adbPrint(\"sys\", \"等待远程配置客户端出站接入。客户端未上线前，命令不会发到设备。\");\n  renderOps();\n}\nfunction adbDisconnect(){\n  var u=uiOf(); if(!u) return;\n  if(!u.adb.connected){\n    adbPrint(\"sys\", \"当前未连接。\");\n    renderOps();\n    return;\n  }\n  u.adb.connected=false;\n  adbPrint(\"sys\", \"已断开。\");\n  renderOps();\n}\nfunction adbSend(){\n  var u=uiOf(); if(!u) return;\n  var inp=$(\"adbCmd\");\n  var raw=adbNorm(inp ? inp.value : \"\");\n  if(!raw) return;\n  if(inp) inp.value=\"\";\n  if(!u.adb.hist) u.adb.hist=[];\n  if(!u.adb.hist.length || u.adb.hist[u.adb.hist.length-1]!==raw) u.adb.hist.push(raw);\n  u.adb.histI = u.adb.hist.length;\n  if(!u.adb.connected){\n    adbPrint(\"sys\", \"未连接。请先点「连接」。\");\n    renderOps();\n    return;\n  }\n  adbPrint(\"in\", \"adb \"+raw);\n  adbPrint(\"out\", \"远程配置客户端未接入，命令未送达设备。\");\n  renderOps();\n}\nfunction pushUpdate(src, name){\n  var u=uiOf(); if(!u) return;\n  u.updates.unshift({ at: nowIso(), src: src, name: name, result: \"已下发，等待安装结果\" });\n  renderOps();\n}\nfunction updateFromGithub(){\n  var url=$(\"ghRel\")?$(\"ghRel\").value.trim():\"\";\n  if(!url){ alert(\"请填写 GitHub Releases 地址\"); return; }\n  pushUpdate(\"GitHub\", url);\n}\nfunction updateFromFile(){\n  var f=$(\"apkFile\") && $(\"apkFile\").files && $(\"apkFile\").files[0];\n  if(!f){ alert(\"请选择本地 APK\"); return; }\n  pushUpdate(\"本地文件\", f.name);\n}\nfunction wifiScan(){\n  var u=uiOf(); if(!u) return;\n  renderOps();\n}\nfunction wifiPick(ssid){\n  var u=uiOf(); if(!u) return;\n  u.wifiSel=ssid;\n  renderOps();\n}\nfunction wifiConnect(){\n  var u=uiOf(); if(!u) return;\n  var ssid=$(\"wifiSsid\")?$(\"wifiSsid\").value.trim():\"\";\n  var pw=$(\"wifiPw\")?$(\"wifiPw\").value:\"\";\n  if(!ssid){ alert(\"请选择或填写 SSID\"); return; }\n  if(!pw){ alert(\"请输入密码\"); return; }\n  u.wifiSel=ssid;\n  renderOps();\n}\nfunction contactRefresh(){ renderOps(); }\nfunction contactAdd(){\n  var u=uiOf(); if(!u) return;\n  var name=$(\"cName\")?$(\"cName\").value.trim():\"\";\n  var phone=$(\"cPhone\")?$(\"cPhone\").value.trim():\"\";\n  if(!name||!phone){ alert(\"请填写姓名和号码\"); return; }\n  u.contacts.push({ name:name, phone:phone });\n  renderOps();\n}\nfunction contactEdit(i){\n  var u=uiOf(); if(!u||!u.contacts[i]) return;\n  var name=prompt(\"姓名\", u.contacts[i].name); if(name==null) return;\n  var phone=prompt(\"号码\", u.contacts[i].phone); if(phone==null) return;\n  name=name.trim(); phone=phone.trim();\n  if(!name||!phone) return;\n  u.contacts[i]={ name:name, phone:phone };\n  renderOps();\n}\nfunction contactDel(i){\n  var u=uiOf(); if(!u) return;\n  u.contacts.splice(i,1);\n  renderOps();\n}\nfunction locNow(){\n  var u=uiOf(); if(!u) return;\n  var d=currentDev();\n  var lat=\"—\", lng=\"—\";\n  if(d && d.loc && isFinite(d.loc.lat) && isFinite(d.loc.lng)){\n    lat=Number(d.loc.lat).toFixed(6);\n    lng=Number(d.loc.lng).toFixed(6);\n  }\n  u.loc.unshift({ at: nowIso(), lat: lat, lng: lng });\n  renderOps();\n}\nfunction alarmPlay(){\n  var u=uiOf(); if(!u) return;\n  u.alarm.unshift({ at: nowIso(), dur: \"等待设备回报\" });\n  renderOps();\n}\nfunction lostRec(){\n  var u=uiOf(); if(!u) return;\n  u.live=\"录音中（实时播放待设备接入）\";\n  u.recs.unshift({ at: nowIso(), kind: \"录音\", state: \"进行中\" });\n  renderOps();\n}\nfunction lostVideo(cam){\n  var u=uiOf(); if(!u) return;\n  var lab = cam===\"front\" ? \"前置录像\" : \"后置录像\";\n  u.live=lab+\"中（实时画面待设备接入）\";\n  u.recs.unshift({ at: nowIso(), kind: lab, state: \"进行中\" });\n  renderOps();\n}\nfunction lostPhoto(cam){\n  var u=uiOf(); if(!u) return;\n  var lab = cam===\"front\" ? \"前置\" : \"后置\";\n  u.photos.unshift({ at: nowIso(), cam: lab, state: \"等待回传\" });\n  renderOps();\n}\nfunction lostTalk(){\n  var u=uiOf(); if(!u) return;\n  u.talk=!u.talk;\n  u.live=u.talk ? \"对讲中：外置扬声器 + 麦克风\" : \"对讲已停止\";\n  renderOps();\n}\nfunction lostLock(){\n  var u=uiOf(); if(!u) return;\n  var pw=$(\"lockPw\")?$(\"lockPw\").value:\"\";\n  if(!pw){ alert(\"请设置解锁密码\"); return; }\n  u.live=\"已下发锁机\";\n  renderOps();\n}\nfunction lostUnlock(){\n  var u=uiOf(); if(!u) return;\n  u.live=\"已下发解锁\";\n  renderOps();\n}\n\nfunction stubAct(){\n  if(!deviceReady()) return;\n}\n\nfunction openEdit(){\n  var d = currentDev(); if(!d) return;\n  $(\"edName\").value = d.name;\n  fillModelSelect($(\"edModel\"), d.model_id);\n  $(\"edErr\").innerText = \"\";\n  show(\"editWrap\");\n}\nfunction closeEdit(){ hide(\"editWrap\"); }\nfunction saveEdit(){\n  var d = currentDev(); if(!d) return;\n  var name = $(\"edName\").value.trim();\n  var model_id = $(\"edModel\").value;\n  fetch(\"/api/devices/update\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({id:d.id,name:name,model_id:model_id})})\n  .then(function(r){return r.json();}).then(function(x){\n    if(!x.ok){ $(\"edErr\").innerText=x.msg||\"保存失败\"; return; }\n    closeEdit(); loadDevices();\n  });\n}\nfunction setEnabled(on){\n  var d = currentDev(); if(!d) return;\n  fetch(\"/api/devices/update\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({id:d.id,enabled:on})})\n  .then(function(r){return r.json();}).then(function(){ loadDevices(); });\n}\nfunction delDev(){\n  var d = currentDev(); if(!d) return;\n  if(!confirm(\"确定解除配对「\"+d.name+\"」？此台将从列表和地图消失。\")) return;\n  fetch(\"/api/devices/delete\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({id:d.id,confirm:true})})\n  .then(function(r){return r.json();}).then(function(x){\n    if(!x.ok){ alert(x.msg||\"删除失败\"); return; }\n    selDev=\"\"; loadDevices();\n  });\n}\n\nfunction fillModelSelect(sel, val){\n  var h = \"\";\n  for(var i=0;i<MODELS.length;i++){\n    var m = MODELS[i];\n    h += '<option value=\"'+esc(m.id)+'\"'+(m.id===val?\" selected\":\"\")+\">\"+esc(m.name)+\"</option>\";\n  }\n  sel.innerHTML = h || '<option value=\"\">请先添加型号</option>';\n}\n\nfunction openAdd(){\n  fillModelSelect($(\"dModel\"), MODELS[0] ? MODELS[0].id : \"\");\n  $(\"dName\").value=\"\"; $(\"dIp\").value=\"\"; $(\"pairCode\").value=\"\";\n  $(\"addErr\").innerText=\"\"; $(\"pairErr\").innerText=\"\";\n  show(\"addWrap\");\n}\nfunction closeAdd(){ hide(\"addWrap\"); }\n\nfunction saveManual(){\n  var body = { name:$(\"dName\").value.trim(), model_id:$(\"dModel\").value, ip:$(\"dIp\").value.trim() };\n  fetch(\"/api/devices\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify(body)})\n  .then(function(r){return r.json();}).then(function(d){\n    if(!d.ok){ $(\"addErr\").innerText=d.msg||\"保存失败\"; return; }\n    closeAdd(); selDev=d.device && d.device.id; loadDevices();\n  });\n}\nfunction submitPair(){\n  fetch(\"/api/devices/pair\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({code:$(\"pairCode\").value.trim()})})\n  .then(function(r){return r.json();}).then(function(d){\n    $(\"pairErr\").innerText=d.msg||\"等待设备端，请先用手工登记\";\n  }).catch(function(){ $(\"pairErr\").innerText=\"请求失败\"; });\n}\n\nfunction addModel(){\n  var name = $(\"mName\").value.trim();\n  var note = $(\"mNote\").value.trim();\n  fetch(\"/api/device-models\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({name:name,note:note})})\n  .then(function(r){return r.json();}).then(function(d){\n    if(!d.ok){ alert(d.msg||\"失败\"); return; }\n    MODELS = d.models; renderOps();\n  });\n}\nfunction editModel(id){\n  var cur=null; for(var i=0;i<MODELS.length;i++) if(MODELS[i].id===id) cur=MODELS[i];\n  if(!cur) return;\n  var name = prompt(\"型号名称\", cur.name); if(name==null) return;\n  name = name.trim(); if(!name) return;\n  fetch(\"/api/device-models\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({id:id,name:name,note:cur.note||\"\",icon:cur.icon||\"\"})})\n  .then(function(r){return r.json();}).then(function(d){\n    if(!d.ok){ alert(d.msg||\"失败\"); return; }\n    MODELS = d.models; renderOps();\n  });\n}\nfunction delModel(id){\n  if(!confirm(\"删除该型号？\")) return;\n  fetch(\"/api/device-models\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({action:\"delete\",id:id})})\n  .then(function(r){return r.json();}).then(function(d){\n    if(!d.ok){ alert(d.msg||\"失败\"); return; }\n    MODELS = d.models; renderOps();\n  });\n}\n\ncheckAuth();\nsetTimeout(function(){ if(typeof L!==\"undefined\") renderMap(); }, 200);\n";
}

function sipClientJs() {
  return "var E = [];\nvar G = [];\nvar W = [];\nvar ST = null;\nvar GEO = {};\nvar STALE = true;\nvar SYNC = null;\nvar cdrPage = 1;\nvar cdrExt = \"\";\nvar PAGE = 25;\nvar PAGE_G = 10;\nvar HOLD = {};\nvar selExt = \"\";\nvar selGw = \"\";\nvar selGrp = \"\";\nvar GP = {};\nvar editingExt = \"\";\nvar editingGw = \"\";\nvar editingGrp = \"\";\n\nfunction $(id){ return document.getElementById(id); }\nfunction show(id){ $(id).style.display = \"flex\"; }\nfunction hide(id){ $(id).style.display = \"none\"; }\nfunction checkAuth(){ if(localStorage.getItem(\"_pt\")){ hide(\"loginWrap\"); loadSip(); } else show(\"loginWrap\"); }\nfunction doLogin(){\n  fetch(\"/api/login\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({username:$(\"lu\").value,password:$(\"lp\").value})})\n  .then(function(r){return r.json();}).then(function(d){\n    if(d.ok){ localStorage.setItem(\"_pt\",\"1\"); hide(\"loginWrap\"); loadSip(); }\n    else { $(\"lerr\").innerText=d.msg||\"失败\"; $(\"lerr\").style.display=\"block\"; }\n  });\n}\nfunction logout(){ localStorage.removeItem(\"_pt\"); location.href=\"/\"; }\nfunction applySipStatus(d, full){\n  if(full){\n    if(d.extensions) E = d.extensions;\n    if(d.groups) G = d.groups;\n    if(d.gateways) W = d.gateways;\n    if(d.geo) GEO = d.geo;\n  }\n  if(d.status) ST = d.status;\n  STALE = !!d.stale || !d.status;\n  if(d.sync){\n    SYNC = SYNC || {};\n    if(d.sync.config_rev != null) SYNC.config_rev = d.sync.config_rev;\n    if(d.sync.applied_rev != null) SYNC.applied_rev = d.sync.applied_rev;\n    if(d.sync.pending != null) SYNC.pending = d.sync.pending;\n    if(d.sync.error != null) SYNC.error = d.sync.error;\n  }\n  renderStatus();\n  renderAll();\n  if(full) renderSync();\n}\nfunction loadSip(){\n  fetch(\"/api/sip\").then(function(r){return r.json();}).then(function(d){\n    applySipStatus(d, true);\n  }).catch(function(){ STALE=true; renderStatus(); });\n}\nfunction loadSipLive(){\n  fetch(\"/api/sip/live\").then(function(r){return r.json();}).then(function(d){\n    applySipStatus(d, false);\n  }).catch(function(){ STALE=true; renderStatus(); });\n}\nfunction saveAll(done){\n  window._sipSaved = true;\n  fetch(\"/api/sip/save\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({extensions:E,groups:G,gateways:W})})\n  .then(function(r){return r.json();}).then(function(d){\n    if(!d.ok){ alert(d.msg||\"保存失败\"); window._sipSaved=false; return; }\n    if(done) done();\n    loadSip();\n  }).catch(function(){ alert(\"保存失败\"); window._sipSaved=false; });\n}\nfunction gwName(ext){\n  for(var i=0;i<W.length;i++) if(String(W[i].ext)===String(ext)) return W[i].name || ext;\n  return ext;\n}\nfunction grpName(id){\n  for(var i=0;i<G.length;i++) if(G[i].id===id) return G[i].name || id;\n  return id;\n}\nfunction grpOf(id){\n  for(var i=0;i<G.length;i++) if(G[i].id===id) return G[i];\n  return null;\n}\nfunction membersOf(gid){\n  var out=[];\n  for(var i=0;i<E.length;i++){\n    var id = E[i].group_id || \"\";\n    if(gid===\"__none\" && !id) out.push(E[i]);\n    else if(id===gid) out.push(E[i]);\n  }\n  return out;\n}\nfunction groupsUsingGw(ext){\n  var names=[];\n  for(var i=0;i<G.length;i++) if(String(G[i].gateway)===String(ext)) names.push(G[i].name||G[i].id);\n  return names;\n}\nfunction peerLabel(g){\n  if(g.internal===\"all\") return \"全部内网\";\n  if(g.internal===\"peers\"){\n    var names=[];\n    for(var i=0;i<(g.peers||[]).length;i++) names.push(grpName(g.peers[i]));\n    return names.length ? (\"互打：\"+names.join(\"、\")) : \"指定组（未选）\";\n  }\n  return \"仅组内\";\n}\nfunction liveMap(){\n  var m = {}; var cs = (ST && ST.contacts) || []; var now = Date.now();\n  for(var i=0;i<cs.length;i++){\n    if(!cs[i].ext) continue;\n    var id=String(cs[i].ext);\n    m[id]=cs[i];\n    if(contactLive(cs[i])) HOLD[id]={c:cs[i], until:now+30000};\n  }\n  for(var k in HOLD){ if(!m[k] && HOLD[k] && now<HOLD[k].until) m[k]=HOLD[k].c; }\n  return m;\n}\nfunction isGwExt(ext){\n  for(var i=0;i<W.length;i++) if(String(W[i].ext)===String(ext)) return true;\n  return false;\n}\nfunction isAvailStatus(status){\n  return String(status||\"\").toLowerCase() === \"avail\";\n}\nfunction contactLive(c){\n  if(!c) return false;\n  if(isGwExt(c.ext)) return !!(c.uri || c.ip || c.status);\n  return isAvailStatus(c.status);\n}\nfunction isOnline(ext, live){\n  return contactLive(live[String(ext)]);\n}\nfunction fmtRtt(L){\n  if(!L || L.rtt==null || !isFinite(Number(L.rtt))) return \"-\";\n  return Number(L.rtt)+\" ms\";\n}\nfunction twoLine(a,b){\n  return \"<div class=\\\"cell2\\\"><div class=\\\"cell2a\\\">\"+(a||\"-\")+\"</div><div class=\\\"cell2b\\\">\"+(b||\"\\u00a0\")+\"</div></div>\";\n}\nfunction fmtDur(sec){\n  sec = parseInt(sec,10)||0;\n  var h=Math.floor(sec/3600), m=Math.floor((sec%3600)/60), s=sec%60;\n  function z(n){return n<10?\"0\"+n:\"\"+n;}\n  return h>0 ? h+\":\"+z(m)+\":\"+z(s) : z(m)+\":\"+z(s);\n}\nfunction parseTime(t){\n  if(!t) return null;\n  var s=String(t).trim();\n  if(/^\\d{4}-\\d{2}-\\d{2} /.test(s) && s.indexOf(\"Z\")<0 && s.indexOf(\"+\")<0) s=s.replace(\" \",\"T\")+\"Z\";\n  var d=new Date(s);\n  return isNaN(d.getTime())?null:d;\n}\nfunction sydneyDay(d){\n  if(!d) return \"\";\n  var p=new Intl.DateTimeFormat(\"en-CA\",{timeZone:\"Australia/Sydney\",year:\"numeric\",month:\"2-digit\",day:\"2-digit\"}).formatToParts(d);\n  function g(tp){ for(var i=0;i<p.length;i++) if(p[i].type===tp) return p[i].value; return \"\"; }\n  return g(\"year\")+\"-\"+g(\"month\")+\"-\"+g(\"day\");\n}\nfunction fmtSydney(t){\n  var d=parseTime(t); if(!d) return \"-\";\n  var p=new Intl.DateTimeFormat(\"en-CA\",{timeZone:\"Australia/Sydney\",year:\"numeric\",month:\"2-digit\",day:\"2-digit\",hour:\"2-digit\",minute:\"2-digit\",second:\"2-digit\",hour12:false}).formatToParts(d);\n  function g(tp){ for(var i=0;i<p.length;i++) if(p[i].type===tp) return p[i].value; return \"\"; }\n  return g(\"year\")+\"-\"+g(\"month\")+\"-\"+g(\"day\")+\" \"+g(\"hour\")+\":\"+g(\"minute\")+\":\"+g(\"second\");\n}\nfunction fmtTime(t){ return fmtSydney(t); }\nfunction fmtSeen(t){\n  var s = fmtSydney(t);\n  if(!s || s===\"-\") return twoLine(\"-\", \"\\u00a0\");\n  var p = s.split(\" \");\n  if(p.length<2) return twoLine(s, \"\\u00a0\");\n  return twoLine(p[0], p[1]);\n}\nfunction cdrFor(ext){\n  var all = (ST && ST.cdr) || []; var out=[];\n  for(var i=0;i<all.length;i++){\n    var r=all[i];\n    if(String(r.src)===String(ext) || String(r.dst)===String(ext)) out.push(r);\n  }\n  return out.reverse();\n}\nfunction statsFor(ext){\n  var rows = cdrFor(ext); var n=0, dur=0;\n  for(var i=0;i<rows.length;i++){ n++; dur += parseInt(rows[i].billsec||rows[i].duration||0,10)||0; }\n  return {count:n, dur:dur};\n}\nfunction renderStatus(){\n  var box = $(\"stats\"); var hint = $(\"staleHint\"); var s = ST;\n  if(!s){ hint.innerText=\"暂时读不到新数据，图表保持上次。\"; return; }\n  hint.innerHTML = STALE ? \"<span class=\\\"bad\\\">心跳超时，机器可能卡住或离线</span> · 上次 \"+fmtSydney(s.received_at) : \"<span class=\\\"ok\\\">心跳正常</span> · \"+fmtSydney(s.received_at);\n  function kpi(t,v,c){ return \"<div class=\\\"stat\\\"><div style=\\\"font-size:.75rem;color:#94a3b8\\\">\"+t+\"</div><div style=\\\"font-size:1.15rem;font-weight:700;margin-top:.25rem\\\" class=\\\"\"+(c||\"\")+\"\\\">\"+v+\"</div></div>\"; }\n  function series(hist,key){ var o=[]; for(var i=0;i<hist.length;i++) o.push(Number(hist[i][key])||0); return o; }\n  function svgArea(vals,color,yMax){\n    var w=100,h=38,n=vals.length;\n    if(!n) return \"<div style=\\\"height:72px\\\"></div>\";\n    var mx=yMax||0; for(var i=0;i<n;i++) if(vals[i]>mx) mx=vals[i]; if(mx<=0) mx=1;\n    function pt(i,v){ var x=n===1?50:(i/(n-1)*w); var y=h-(v/mx)*h*0.9; return x.toFixed(2)+\",\"+y.toFixed(2); }\n    var line=[], fill=[\"0,\"+h];\n    for(var j=0;j<n;j++){ var p=pt(j,vals[j]); line.push(p); fill.push(p); }\n    fill.push(w+\",\"+h);\n    return \"<svg viewBox=\\\"0 0 \"+w+\" \"+h+\"\\\" preserveAspectRatio=\\\"none\\\" style=\\\"width:100%;height:72px;display:block\\\"><polygon fill=\\\"\"+color+\"22\\\" points=\\\"\"+fill.join(\" \")+\"\\\"/><polyline fill=\\\"none\\\" stroke=\\\"\"+color+\"\\\" stroke-width=\\\"1.2\\\" stroke-linejoin=\\\"round\\\" vector-effect=\\\"non-scaling-stroke\\\" points=\\\"\"+line.join(\" \")+\"\\\"/></svg>\";\n  }\n  function svgDual(a,b,ca,cb,yMax){\n    var w=100,h=38,n=Math.max(a.length,b.length);\n    if(!n) return \"<div style=\\\"height:72px\\\"></div>\";\n    var mx=yMax||0; for(var i=0;i<n;i++){ if((a[i]||0)>mx) mx=a[i]; if((b[i]||0)>mx) mx=b[i]; } if(mx<=0) mx=1;\n    function poly(vals,col){ var pts=[]; for(var i=0;i<n;i++){ var x=n===1?50:(i/(n-1)*w); var y=h-((vals[i]||0)/mx)*h*0.9; pts.push(x.toFixed(2)+\",\"+y.toFixed(2)); } return \"<polyline fill=\\\"none\\\" stroke=\\\"\"+col+\"\\\" stroke-width=\\\"1\\\" stroke-linejoin=\\\"miter\\\" stroke-linecap=\\\"butt\\\" vector-effect=\\\"non-scaling-stroke\\\" points=\\\"\"+pts.join(\" \")+\"\\\"/>\"; }\n    return \"<svg viewBox=\\\"0 0 \"+w+\" \"+h+\"\\\" preserveAspectRatio=\\\"none\\\" style=\\\"width:100%;height:72px;display:block\\\">\"+poly(a,ca)+poly(b,cb)+\"</svg>\";\n  }\n  function fmtRate(bps){ bps=Number(bps)||0; if(bps<1024) return Math.round(bps)+\" B/s\"; if(bps<1048576) return (bps/1024).toFixed(1)+\" KB/s\"; return (bps/1048576).toFixed(2)+\" MB/s\"; }\n  function todayCalls(st){\n    var rows=(st&&st.cdr)||[]; var day=sydneyDay(parseTime(st.received_at)); var n=0;\n    for(var i=0;i<rows.length;i++){ var d=sydneyDay(parseTime(rows[i].time)); if(!day || d===day) n++; }\n    return n;\n  }\n  var hist=s.history||[];\n  var live=liveMap(); var online=0;\n  for(var i=0;i<E.length;i++) if(isOnline(E[i].ext, live)) online++;\n  var callsNow=s.active_calls!=null?s.active_calls:0;\n  var html=\"<div style=\\\"display:flex;flex-wrap:wrap;gap:.7rem;width:100%;margin-bottom:.9rem\\\">\";\n  html += kpi(\"主机\", s.hostname||\"-\");\n  html += kpi(\"Asterisk\", s.asterisk||\"-\", s.asterisk===\"active\"?\"ok\":\"bad\");\n  html += kpi(\"运行时长\", s.uptime||\"-\");\n  html += kpi(\"在线分机\", online+\" / \"+(E.length||0), online?\"ok\":\"\");\n  html += kpi(\"当前呼叫\", String(callsNow), callsNow?\"ok\":\"\");\n  html += kpi(\"今日通话\", String(todayCalls(s)));\n  html += \"</div><div class=\\\"mon-grid\\\">\";\n  html += \"<div class=\\\"mon-card\\\"><div style=\\\"display:flex;justify-content:space-between;align-items:baseline\\\"><span style=\\\"font-size:.8rem;color:#94a3b8\\\">CPU</span><span style=\\\"font-size:1.25rem;font-weight:700\\\" class=\\\"\"+((s.cpu_pct||0)>85?\"bad\":\"\")+\"\\\">\"+(s.cpu_pct!=null?s.cpu_pct+\"%\":\"-\")+\"</span></div><div style=\\\"font-size:.75rem;color:#64748b;margin:.2rem 0 .35rem\\\">负载 \"+(s.load||\"-\")+\"</div>\"+svgArea(series(hist,\"cpu\"),\"#4ade80\",100)+\"</div>\";\n  html += \"<div class=\\\"mon-card\\\"><div style=\\\"display:flex;justify-content:space-between;align-items:baseline\\\"><span style=\\\"font-size:.8rem;color:#94a3b8\\\">内存</span><span style=\\\"font-size:1.25rem;font-weight:700\\\" class=\\\"\"+((s.mem_pct||0)>90?\"bad\":\"\")+\"\\\">\"+(s.mem_pct!=null?s.mem_pct+\"%\":\"-\")+\"</span></div><div style=\\\"font-size:.75rem;color:#64748b;margin:.2rem 0 .35rem\\\">\"+(s.mem_used||\"-\")+\" / \"+(s.mem_total||\"-\")+\"</div>\"+svgArea(series(hist,\"mem\"),\"#a78bfa\",100)+\"</div>\";\n  html += \"<div class=\\\"mon-card\\\"><div style=\\\"display:flex;justify-content:space-between;align-items:baseline\\\"><span style=\\\"font-size:.8rem;color:#94a3b8\\\">磁盘</span><span style=\\\"font-size:1.25rem;font-weight:700\\\" class=\\\"\"+((s.disk_pct||0)>90?\"bad\":\"\")+\"\\\">\"+(s.disk_pct!=null?s.disk_pct+\"%\":\"-\")+\"</span></div><div style=\\\"font-size:.75rem;color:#64748b;margin:.2rem 0 .35rem\\\">\"+(s.disk_used||\"-\")+\" / \"+(s.disk_total||\"-\")+\"</div>\"+svgArea(series(hist,\"disk\"),\"#fbbf24\",100)+\"</div>\";\n  html += \"<div class=\\\"mon-card\\\"><div style=\\\"display:flex;justify-content:space-between;align-items:baseline\\\"><span style=\\\"font-size:.8rem;color:#94a3b8\\\">网卡</span><span style=\\\"font-size:1.05rem;font-weight:700\\\">↓ \"+fmtRate(s.rx_bps)+\" · ↑ \"+fmtRate(s.tx_bps)+\"</span></div><div style=\\\"font-size:.75rem;color:#64748b;margin:.2rem 0 .35rem\\\"><span style=\\\"color:#38bdf8\\\">接收</span> / <span style=\\\"color:#fb7185\\\">发送</span> · 累计 \"+(s.net||\"-\")+\"</div>\"+svgDual(series(hist,\"rx\"),series(hist,\"tx\"),\"#38bdf8\",\"#fb7185\")+\"</div>\";\n  html += \"</div>\";\n  box.innerHTML = html;\n}\nfunction renderSync(){\n  var el=$(\"syncHint\"); if(!el) return;\n  el.style.display=\"block\";\n  if(SYNC && SYNC.error){ el.innerHTML=\"<span class=\\\"bad\\\">保存到交换机失败：</span>\"+SYNC.error; return; }\n  if(SYNC && SYNC.pending && window._sipSaved){ el.innerHTML=\"<span class=\\\"warn\\\">正在保存到 SIP 服务器…</span>\"; return; }\n  window._sipSaved=false;\n  el.innerHTML=\"<span class=\\\"ok\\\">已同步到 SIP 服务器</span>\";\n}\nfunction talkingSet(){\n  var a = (ST && ST.talking_exts) || [];\n  var s = {};\n  for(var i=0;i<a.length;i++) s[String(a[i])] = true;\n  return s;\n}\nfunction talkDelay(){\n  return (-((Date.now() % 2600) / 1000)).toFixed(3) + \"s\";\n}\nfunction extRowHtml(x, live){\n  var L=live[String(x.ext)];\n  var online = isOnline(x.ext, live);\n  var talking = !!talkingSet()[String(x.ext)];\n  var dot = online ? \"<span class=\\\"dot dot-on\\\" title=\\\"在线\\\"></span>\" : \"<span class=\\\"dot dot-off\\\" title=\\\"离线\\\"></span>\";\n  var tr = online && L && L.transport ? String(L.transport).toUpperCase() : \"-\";\n  var ipCell = (online && L && L.ip) ? twoLine(L.ip, GEO[L.ip] || \"查询中\") : twoLine(\"-\", \"\\u00a0\");\n  var rtt = (online && L) ? fmtRtt(L) : \"-\";\n  var last=(ST && ST.last_seen)||{};\n  var seen = last[x.ext] ? fmtSeen(last[x.ext]) : twoLine(\"-\", \"\\u00a0\");\n  var st = statsFor(x.ext);\n  var cls = (selExt===String(x.ext)?\"sel\":\"\")+(talking?\" talking\":\"\");\n  var html = \"<tr class=\\\"\"+cls.trim()+\"\\\"\"+(talking?\" style=\\\"animation-delay:\"+talkDelay()+\"\\\"\":\"\")+\">\";\n  html += \"<td><input class=\\\"rowchk\\\" type=\\\"checkbox\\\" \"+(selExt===String(x.ext)?\"checked\":\"\")+\" onchange=\\\"pickExt('\"+x.ext+\"',this.checked)\\\"></td>\";\n  html += \"<td style=\\\"text-align:center\\\">\"+dot+\"</td>\";\n  html += \"<td><a class=\\\"extlink\\\" href=\\\"#\\\" onclick=\\\"openCdr('\"+x.ext+\"');return false;\\\">\"+x.ext+\"</a></td>\";\n  html += \"<td><a class=\\\"namelink\\\" href=\\\"#\\\" onclick=\\\"openCdr('\"+x.ext+\"');return false;\\\">\"+(x.name||\"-\")+\"</a></td>\";\n  html += \"<td>\"+tr+\"</td><td>\"+ipCell+\"</td>\";\n  html += \"<td style=\\\"white-space:nowrap\\\">\"+rtt+\"</td>\";\n  html += \"<td>\"+seen+\"</td>\";\n  html += \"<td>\"+st.count+\"</td><td style=\\\"white-space:nowrap\\\">\"+fmtDur(st.dur)+\"</td>\";\n  html += \"</tr>\";\n  return html;\n}\nfunction renderAll(){\n  renderGroupsTable();\n  renderGatewaysTable();\n  renderGroupBoxes();\n}\nfunction renderGroupsTable(){\n  var tb=$(\"gtb\"); if(!tb) return;\n  var html=\"\";\n  for(var i=0;i<G.length;i++){\n    var g=G[i];\n    var n=membersOf(g.id).length;\n    var out = g.gateway ? (g.gateway+\" \"+gwName(g.gateway)) : \"无\";\n    html += \"<tr\"+(selGrp===g.id?\" class=\\\"sel\\\"\":\"\")+\">\";\n    html += \"<td><input class=\\\"rowchk\\\" type=\\\"checkbox\\\" \"+(selGrp===g.id?\"checked\":\"\")+\" onchange=\\\"pickGrp('\"+g.id+\"',this.checked)\\\"></td>\";\n    html += \"<td></td><td>\"+g.name+\"</td><td>\"+n+\"</td><td>\"+out+\"</td><td>\"+peerLabel(g)+\"</td></tr>\";\n  }\n  tb.innerHTML = html || \"<tr><td colspan=\\\"5\\\" style=\\\"text-align:center;color:#475569;padding:1.2rem\\\">暂无通话组，请先添加</td></tr>\";\n}\nfunction renderGatewaysTable(){\n  var tb=$(\"wtb\"); if(!tb) return;\n  var live=liveMap(); var html=\"\";\n  for(var i=0;i<W.length;i++){\n    var x=W[i]; var L=live[String(x.ext)];\n    var online=isOnline(x.ext, live);\n    var talking = !!talkingSet()[String(x.ext)];\n    var dot = online ? \"<span class=\\\"dot dot-on\\\"></span>\" : \"<span class=\\\"dot dot-off\\\"></span>\";\n    var tr = online && L && L.transport ? String(L.transport).toUpperCase() : \"-\";\n    var rtt = (online && L) ? fmtRtt(L) : \"-\";\n    var used = groupsUsingGw(x.ext);\n    var cls = (selGw===String(x.ext)?\"sel\":\"\")+(talking?\" talking\":\"\");\n    html += \"<tr class=\\\"\"+cls.trim()+\"\\\"\"+(talking?\" style=\\\"animation-delay:\"+talkDelay()+\"\\\"\":\"\")+\">\";\n    html += \"<td><input class=\\\"rowchk\\\" type=\\\"checkbox\\\" \"+(selGw===String(x.ext)?\"checked\":\"\")+\" onchange=\\\"pickGw('\"+x.ext+\"',this.checked)\\\"></td>\";\n    html += \"<td style=\\\"text-align:center\\\">\"+dot+\"</td>\";\n    html += \"<td>\"+x.ext+\"</td><td>\"+x.name+\"</td>\";\n    html += \"<td>\"+(x.public_number||\"-\")+\"</td>\";\n    html += \"<td>\"+(x.inbound_fwd||\"-\")+\"</td>\";\n    html += \"<td>\"+(x.sms_fwd||\"-\")+\"</td>\";\n    html += \"<td>\"+(used.length?used.join(\"、\"):\"无\")+\"</td>\";\n    html += \"<td>\"+tr+\"</td><td style=\\\"white-space:nowrap\\\">\"+rtt+\"</td></tr>\";\n  }\n  tb.innerHTML = html || \"<tr><td colspan=\\\"10\\\" style=\\\"text-align:center;color:#475569;padding:1.2rem\\\">暂无网关账户</td></tr>\";\n}\nfunction renderGroupBoxes(){\n  var box=$(\"groupBoxes\"); if(!box) return;\n  var live=liveMap();\n  var html=\"\";\n  function oneBox(gid, title, meta, moveBtns){\n    moveBtns = moveBtns || \"\";\n    var rows=membersOf(gid);\n    var page=GP[gid]||1;\n    var pages=Math.max(1, Math.ceil(rows.length/PAGE_G));\n    if(page>pages) page=pages;\n    GP[gid]=page;\n    var start=(page-1)*PAGE_G;\n    var slice=rows.slice(start, start+PAGE_G);\n    var pager=\"\";\n    if(rows.length>PAGE_G){\n      var prevDis = page<=1 ? \" disabled\" : \"\";\n      var nextDis = page>=pages ? \" disabled\" : \"\";\n      pager=\"<div style=\\\"display:flex;justify-content:flex-end;align-items:center;gap:.55rem;padding:.65rem .7rem 1rem;font-size:.8rem;color:#94a3b8;white-space:nowrap\\\"><span>第 \"+page+\" / \"+pages+\" 页，共 \"+rows.length+\" 个分机</span><button class=\\\"btn-gray\\\"\"+prevDis+\" onclick=\\\"setGPage('\"+gid+\"',\"+(page-1)+\")\\\">上一页</button><button class=\\\"btn-gray\\\"\"+nextDis+\" onclick=\\\"setGPage('\"+gid+\"',\"+(page+1)+\")\\\">下一页</button></div>\";\n    }\n    var cols=\"<colgroup><col class=\\\"c-chk\\\"><col class=\\\"c-on\\\"><col class=\\\"c-ext\\\"><col style=\\\"width:16%\\\"><col style=\\\"width:56px\\\"><col style=\\\"width:22%\\\"><col style=\\\"width:90px\\\"><col style=\\\"width:110px\\\"><col style=\\\"width:72px\\\"><col style=\\\"width:90px\\\"></colgroup>\";\n    var body=\"<table class=\\\"dir-table\\\">\"+cols+\"<thead><tr><th></th><th>在线</th><th>分机号</th><th>名称</th><th>传输</th><th>IP</th><th>延时</th><th>最近上线</th><th>拨打次数</th><th>总通话时长</th></tr></thead><tbody>\";\n    if(!slice.length) body += \"<tr><td colspan=\\\"10\\\" style=\\\"text-align:center;color:#475569;padding:1.2rem\\\">暂无分机</td></tr>\";\n    else for(var i=0;i<slice.length;i++) body += extRowHtml(slice[i], live);\n    body += \"</tbody></table>\";\n    html += \"<div style=\\\"border-radius:.8rem;background:rgba(15,23,42,.6);border:1px solid #1e293b\\\">\";\n    html += \"<div style=\\\"display:flex;justify-content:space-between;align-items:center;padding:1rem .7rem .8rem;gap:1rem;flex-wrap:wrap\\\">\";\n    html += \"<div><h3 style=\\\"font-weight:700;margin:0;font-size:1rem\\\">\"+title+\"</h3><p style=\\\"font-size:.8rem;color:#94a3b8;margin:.35rem 0 0\\\">\"+meta+\"</p></div>\";\n    html += moveBtns;\n    html += \"</div><div style=\\\"overflow-x:auto\\\">\"+body+\"</div>\"+pager+\"</div>\";\n  }\n  for(var i=0;i<G.length;i++){\n    var g=G[i];\n    var mem=membersOf(g.id);\n    var on=0; for(var j=0;j<mem.length;j++) if(isOnline(mem[j].ext, live)) on++;\n    var out = g.gateway ? g.gateway : \"无\";\n    var upDis = i===0 ? \" disabled\" : \"\";\n    var downDis = i===G.length-1 ? \" disabled\" : \"\";\n    var moveBtns = \"<div style=\\\"display:flex;gap:.4rem\\\">\"+\n      \"<button class=\\\"btn-icon\\\" title=\\\"上移\\\" onclick=\\\"moveGrp('\"+g.id+\"',-1)\\\"\"+upDis+\"><svg width=\\\"14\\\" height=\\\"14\\\" viewBox=\\\"0 0 24 24\\\" fill=\\\"none\\\" stroke=\\\"currentColor\\\" stroke-width=\\\"2.4\\\" stroke-linecap=\\\"round\\\" stroke-linejoin=\\\"round\\\"><polyline points=\\\"18 15 12 9 6 15\\\"></polyline></svg></button>\"+\n      \"<button class=\\\"btn-icon\\\" title=\\\"下移\\\" onclick=\\\"moveGrp('\"+g.id+\"',1)\\\"\"+downDis+\"><svg width=\\\"14\\\" height=\\\"14\\\" viewBox=\\\"0 0 24 24\\\" fill=\\\"none\\\" stroke=\\\"currentColor\\\" stroke-width=\\\"2.4\\\" stroke-linecap=\\\"round\\\" stroke-linejoin=\\\"round\\\"><polyline points=\\\"6 9 12 15 18 9\\\"></polyline></svg></button>\"+\n      \"</div>\";\n    oneBox(g.id, g.name, mem.length+\" 人 · \"+on+\" 在线 · 外呼：\"+out+\" · \"+peerLabel(g), moveBtns);\n  }\n  var none=membersOf(\"__none\");\n  var onn=0; for(var k=0;k<none.length;k++) if(isOnline(none[k].ext, live)) onn++;\n  oneBox(\"__none\", \"未分组\", none.length+\" 人 · \"+onn+\" 在线 · 外呼：无 · 仅未分组互打\", \"\");\n  box.innerHTML = html;\n}\nfunction moveGrp(id, dir){\n  var i=-1;\n  for(var k=0;k<G.length;k++) if(G[k].id===id) i=k;\n  var j=i+dir;\n  if(i<0 || j<0 || j>=G.length) return;\n  var t=G[i]; G[i]=G[j]; G[j]=t;\n  saveAll();\n}\nfunction setGPage(gid, page){ if(page<1) page=1; GP[gid]=page; renderGroupBoxes(); }\nfunction pickExt(ext,on){ selExt = on ? String(ext) : (selExt===String(ext)?\"\":selExt); renderGroupBoxes(); }\nfunction pickGw(ext,on){ selGw = on ? String(ext) : (selGw===String(ext)?\"\":selGw); renderGatewaysTable(); }\nfunction pickGrp(id,on){ selGrp = on ? id : (selGrp===id?\"\":selGrp); renderGroupsTable(); }\nfunction fillGroupSelect(sel, cur, includeNone){\n  var html = includeNone ? \"<option value=\\\"\\\">未分组</option>\" : \"<option value=\\\"\\\">无</option>\";\n  for(var i=0;i<G.length;i++) html += \"<option value=\\\"\"+G[i].id+\"\\\">\"+G[i].name+\"</option>\";\n  sel.innerHTML = html;\n  sel.value = cur || \"\";\n}\nfunction fillExtSelect(sel, cur){\n  var html = \"<option value=\\\"\\\">（不转发）</option>\";\n  for(var i=0;i<E.length;i++) html += \"<option value=\\\"\"+E[i].ext+\"\\\">\"+E[i].ext+\" \"+(E[i].name||\"\")+\"</option>\";\n  sel.innerHTML = html;\n  sel.value = cur || \"\";\n}\nfunction extRow(ext){\n  for(var i=0;i<E.length;i++) if(String(E[i].ext)===String(ext)) return E[i];\n  return null;\n}\nfunction groupIdOf(ext){\n  var x = extRow(ext);\n  return x ? (x.group_id || \"\") : \"\";\n}\nfunction fillSmsSelect(sel, inbound, cur){\n  var gid = inbound ? groupIdOf(inbound) : null;\n  var html = \"<option value=\\\"\\\">（不转发）</option>\";\n  for(var i=0;i<E.length;i++){\n    var x=E[i];\n    if(inbound && (x.group_id||\"\")!==gid) continue;\n    html += \"<option value=\\\"\"+x.ext+\"\\\">\"+x.ext+\" \"+(x.name||\"\")+(x.sms?\"\":\" （无短信权限）\")+\"</option>\";\n  }\n  sel.innerHTML = html;\n  if(cur){\n    var ok=false;\n    for(var j=0;j<sel.options.length;j++) if(sel.options[j].value===String(cur)) ok=true;\n    sel.value = ok ? cur : \"\";\n  } else sel.value = \"\";\n}\nfunction onInFwdChange(){\n  fillSmsSelect($(\"wSms\"), $(\"wIn\").value, $(\"wSms\").value);\n}\nfunction fillGwSelect(sel, cur){\n  var html = \"<option value=\\\"\\\">无</option>\";\n  for(var i=0;i<W.length;i++) html += \"<option value=\\\"\"+W[i].ext+\"\\\">\"+W[i].ext+\" \"+(W[i].name||\"\")+\"</option>\";\n  sel.innerHTML = html;\n  sel.value = cur || \"\";\n}\nfunction fillExtForm(x){\n  $(\"eExt\").value=x.ext||\"\"; $(\"eName\").value=x.name||\"\"; $(\"ePw\").value=\"\";\n  fillGroupSelect($(\"eGroup\"), x.group_id||\"\", true);\n  $(\"eOut\").value=x.outbound===false?\"0\":\"1\";\n  $(\"eSms\").value=x.sms?\"1\":\"0\"; $(\"eCf\").value=x.cf||\"\"; $(\"eCfb\").value=x.cf_busy||\"\"; $(\"eCfu\").value=x.cf_noreply||\"\";\n  $(\"eRing\").value=x.ringtimer||60;\n}\nfunction openExt(gid){\n  editingExt=\"\"; $(\"extTitle\").innerText=\"添加分机\"; $(\"eExt\").readOnly=false;\n  var pre = (gid && gid!==\"__none\") ? gid : \"\";\n  fillExtForm({outbound:true,sms:false,ringtimer:60,group_id:pre});\n  $(\"ePw\").placeholder=\"新分机必须填写密码\"; show(\"extWrap\");\n}\nfunction editSelExt(){\n  if(!selExt){ alert(\"请先勾选一个分机\"); return; }\n  var x=null; for(var i=0;i<E.length;i++) if(String(E[i].ext)===selExt) x=E[i];\n  if(!x){ alert(\"未找到该分机\"); return; }\n  editingExt=selExt; $(\"extTitle\").innerText=\"编辑分机 \"+x.ext; $(\"eExt\").readOnly=true;\n  fillExtForm(x); $(\"ePw\").placeholder=x.has_password?\"已有密码，留空则不修改\":\"请设置密码\"; show(\"extWrap\");\n}\nfunction saveExt(){\n  var n={ ext:$(\"eExt\").value.trim(), name:$(\"eName\").value.trim(), group_id:$(\"eGroup\").value, outbound:$(\"eOut\").value===\"1\", sms:$(\"eSms\").value===\"1\", cf:$(\"eCf\").value.trim(), cf_busy:$(\"eCfb\").value.trim(), cf_noreply:$(\"eCfu\").value.trim(), ringtimer:parseInt($(\"eRing\").value,10)||60 };\n  var pw=$(\"ePw\").value;\n  if(!n.ext){ alert(\"分机号不能为空\"); return; }\n  if(!/^[0-9]{3,6}$/.test(n.ext)){ alert(\"分机号必须是 3 到 6 位数字\"); return; }\n  for(var i=0;i<W.length;i++) if(String(W[i].ext)===n.ext){ alert(\"该号码已是网关账户\"); return; }\n  if(!editingExt && !pw){ alert(\"新分机必须设置密码\"); return; }\n  if(pw) n.password=pw;\n  if(editingExt){\n    for(var j=0;j<E.length;j++) if(String(E[j].ext)===editingExt){ n.has_password=!!(pw||E[j].has_password); E[j]=n; }\n  } else {\n    for(var k=0;k<E.length;k++) if(String(E[k].ext)===n.ext){ alert(\"分机号已存在\"); return; }\n    n.has_password=!!pw; E.push(n); selExt=n.ext;\n  }\n  hide(\"extWrap\"); saveAll();\n}\nfunction delSelExt(){\n  if(!selExt){ alert(\"请先勾选一个分机\"); return; }\n  var x=null; for(var i=0;i<E.length;i++) if(String(E[i].ext)===selExt) x=E[i];\n  if(!x) return;\n  if(!confirm(\"确定删除分机 \"+x.ext+\"（\"+(x.name||\"\")+\"）？\\n将同步删除 SIP 机上的 Asterisk 分机账号。\")) return;\n  E = E.filter(function(e){ return String(e.ext)!==selExt; });\n  selExt=\"\"; saveAll();\n}\nfunction togglePeers(){\n  $(\"gPeerBox\").style.display = $(\"gInt\").value===\"peers\" ? \"block\" : \"none\";\n}\nfunction openGrp(){\n  editingGrp=\"\"; $(\"grpTitle\").innerText=\"添加通话组\"; $(\"gName\").value=\"\";\n  fillGwSelect($(\"gGw\"), \"\"); $(\"gInt\").value=\"self\";\n  renderPeerChecks([]); togglePeers(); show(\"grpWrap\");\n}\nfunction editSelGrp(){\n  if(!selGrp){ alert(\"请先勾选一个通话组\"); return; }\n  var g=grpOf(selGrp); if(!g) return;\n  editingGrp=g.id; $(\"grpTitle\").innerText=\"编辑通话组\"; $(\"gName\").value=g.name||\"\";\n  fillGwSelect($(\"gGw\"), g.gateway||\"\"); $(\"gInt\").value=g.internal||\"self\";\n  renderPeerChecks(g.peers||[]); togglePeers(); show(\"grpWrap\");\n}\nfunction renderPeerChecks(selected){\n  var html=\"\";\n  for(var i=0;i<G.length;i++){\n    if(editingGrp && G[i].id===editingGrp) continue;\n    var on = selected.indexOf(G[i].id)>=0;\n    html += \"<label style=\\\"display:flex;gap:.5rem;align-items:center;font-size:.85rem\\\"><input type=\\\"checkbox\\\" class=\\\"peerchk\\\" value=\\\"\"+G[i].id+\"\\\" \"+(on?\"checked\":\"\")+\"> \"+G[i].name+\"</label>\";\n  }\n  if(!html) html = \"<span style=\\\"color:#64748b;font-size:.8rem\\\">还没有其他通话组</span>\";\n  $(\"gPeers\").innerHTML = html;\n}\nfunction saveGrp(){\n  var name=$(\"gName\").value.trim();\n  if(!name){ alert(\"请填写组名\"); return; }\n  var peers=[];\n  var boxes=$(\"gPeers\").querySelectorAll(\".peerchk\");\n  for(var i=0;i<boxes.length;i++) if(boxes[i].checked) peers.push(boxes[i].value);\n  var g={ id: editingGrp || (\"g\"+Date.now()), name:name, gateway:$(\"gGw\").value, internal:$(\"gInt\").value, peers: $(\"gInt\").value===\"peers\"?peers:[] };\n  if(editingGrp){\n    for(var j=0;j<G.length;j++) if(G[j].id===editingGrp) G[j]=g;\n  } else { G.push(g); selGrp=g.id; }\n  hide(\"grpWrap\"); saveAll();\n}\nfunction delSelGrp(){\n  if(!selGrp){ alert(\"请先勾选一个通话组\"); return; }\n  var g=grpOf(selGrp); if(!g) return;\n  if(!confirm(\"确定删除通话组「\"+g.name+\"」？组内分机将变为未分组。\")) return;\n  for(var i=0;i<E.length;i++) if(E[i].group_id===selGrp) E[i].group_id=\"\";\n  G = G.filter(function(x){ return x.id!==selGrp; });\n  selGrp=\"\"; saveAll();\n}\nfunction openGw(){\n  editingGw=\"\"; $(\"gwTitle\").innerText=\"添加网关\"; $(\"wExt\").readOnly=false;\n  $(\"wExt\").value=\"\"; $(\"wName\").value=\"\"; $(\"wPw\").value=\"\"; $(\"wNum\").value=\"\";\n  fillExtSelect($(\"wIn\"), \"\"); fillSmsSelect($(\"wSms\"), \"\", \"\");\n  $(\"wUsed\").innerText=\"无\"; $(\"wPw\").placeholder=\"新网关必须填写密码\"; show(\"gwWrap\");\n}\nfunction editSelGw(){\n  if(!selGw){ alert(\"请先勾选一个网关\"); return; }\n  var x=null; for(var i=0;i<W.length;i++) if(String(W[i].ext)===selGw) x=W[i];\n  if(!x) return;\n  editingGw=selGw; $(\"gwTitle\").innerText=\"编辑网关 \"+x.ext; $(\"wExt\").readOnly=true;\n  $(\"wExt\").value=x.ext; $(\"wName\").value=x.name||\"\"; $(\"wPw\").value=\"\"; $(\"wNum\").value=x.public_number||\"\";\n  fillExtSelect($(\"wIn\"), x.inbound_fwd||\"\");\n  fillSmsSelect($(\"wSms\"), x.inbound_fwd||\"\", x.sms_fwd||x.inbound_fwd||\"\");\n  var used=groupsUsingGw(x.ext); $(\"wUsed\").innerText=used.length?used.join(\"、\"):\"无\";\n  $(\"wPw\").placeholder=x.has_password?\"已有密码，留空则不修改\":\"请设置密码\"; show(\"gwWrap\");\n}\nfunction saveGw(){\n  var n={ ext:$(\"wExt\").value.trim(), name:$(\"wName\").value.trim(), public_number:$(\"wNum\").value.trim(), inbound_fwd:$(\"wIn\").value, sms_fwd:$(\"wSms\").value };\n  var pw=$(\"wPw\").value;\n  if(!n.ext){ alert(\"分机号不能为空\"); return; }\n  if(!/^[0-9]{3,6}$/.test(n.ext)){ alert(\"分机号必须是 3 到 6 位数字\"); return; }\n  for(var i=0;i<E.length;i++) if(String(E[i].ext)===n.ext){ alert(\"该号码已是内网分机\"); return; }\n  if(n.inbound_fwd && !extRow(n.inbound_fwd)){ alert(\"呼入转发目标必须是内网分机\"); return; }\n  if(n.sms_fwd && !extRow(n.sms_fwd)){ alert(\"短信转发目标必须是内网分机\"); return; }\n  if(n.inbound_fwd && n.sms_fwd && n.inbound_fwd!==n.sms_fwd && groupIdOf(n.inbound_fwd)!==groupIdOf(n.sms_fwd)){\n    alert(\"呼入和短信转发必须指向同一通话组的分机，这样短信回程仍走这台网关。\");\n    return;\n  }\n  if(n.sms_fwd && !extRow(n.sms_fwd).sms){ alert(\"短信转发目标分机需要先打开短信权限\"); return; }\n  if(!editingGw && !pw){ alert(\"新网关必须设置密码\"); return; }\n  if(pw) n.password=pw;\n  if(editingGw){\n    for(var j=0;j<W.length;j++) if(String(W[j].ext)===editingGw){ n.has_password=!!(pw||W[j].has_password); W[j]=n; }\n  } else {\n    for(var k=0;k<W.length;k++) if(String(W[k].ext)===n.ext){ alert(\"网关分机号已存在\"); return; }\n    n.has_password=!!pw; W.push(n); selGw=n.ext;\n  }\n  hide(\"gwWrap\"); saveAll();\n}\nfunction delSelGw(){\n  if(!selGw){ alert(\"请先勾选一个网关\"); return; }\n  if(W.length<=1){ alert(\"至少保留一个网关账户\"); return; }\n  var x=null; for(var i=0;i<W.length;i++) if(String(W[i].ext)===selGw) x=W[i];\n  if(!x) return;\n  if(!confirm(\"确定删除网关 \"+x.ext+\"（\"+(x.name||\"\")+\"）？\")) return;\n  for(var j=0;j<G.length;j++) if(String(G[j].gateway)===selGw) G[j].gateway=\"\";\n  W = W.filter(function(e){ return String(e.ext)!==selGw; });\n  selGw=\"\"; saveAll();\n}\nfunction openCdr(ext){ cdrExt=String(ext); cdrPage=1; $(\"cdrTitle\").innerText=\"分机 \"+ext+\" 通话记录\"; show(\"cdrWrap\"); drawCdr(); }\nfunction drawCdr(){\n  var rows = cdrFor(cdrExt);\n  var total = rows.length; var pages = Math.max(1, Math.ceil(total/PAGE));\n  if(cdrPage>pages) cdrPage=pages; if(cdrPage<1) cdrPage=1;\n  var start=(cdrPage-1)*PAGE; var slice=rows.slice(start, start+PAGE);\n  var html=\"\";\n  if(!slice.length){ html=\"<tr><td colspan=\\\"9\\\" style=\\\"text-align:center;color:#475569;padding:1.5rem\\\">暂无通话</td></tr>\"; }\n  else {\n    for(var i=0;i<slice.length;i++){\n      var r=slice[i];\n      var qc = r.quality===\"好\"?\"ok\":(r.quality===\"差\"?\"bad\":\"warn\");\n      html += \"<tr>\";\n      html += \"<td style=\\\"white-space:nowrap\\\">\"+fmtTime(r.time)+\"</td>\";\n      html += \"<td>\"+r.src+\"</td><td>\"+r.dst+\"</td>\";\n      html += \"<td>\"+(r.disposition||\"-\")+\"</td>\";\n      html += \"<td>\"+fmtDur(r.billsec||r.duration)+\"</td>\";\n      html += \"<td class=\\\"\"+qc+\"\\\">\"+(r.quality||\"-\")+\"</td>\";\n      html += \"<td>\"+(r.media_rtt||\"-\")+\"</td>\";\n      html += \"<td>\"+(r.jitter||\"-\")+\"</td>\";\n      html += \"<td>\"+(r.loss||\"-\")+\"</td>\";\n      html += \"</tr>\";\n    }\n  }\n  $(\"cdrBody\").innerHTML = html;\n  var pg = \"第 \"+cdrPage+\" / \"+pages+\" 页，共 \"+total+\" 条\";\n  pg += \" <span><button class=\\\"btn-gray\\\" onclick=\\\"cdrPage--;drawCdr()\\\">上一页</button> \";\n  pg += \"<button class=\\\"btn-gray\\\" onclick=\\\"cdrPage++;drawCdr()\\\">下一页</button></span>\";\n  $(\"cdrPager\").innerHTML = pg;\n}\ndocument.addEventListener(\"keydown\", function(e){ if(e.key===\"Enter\" && $(\"loginWrap\").style.display!==\"none\") doLogin(); });\nsetInterval(function(){ if(localStorage.getItem(\"_pt\")) loadSipLive(); }, 2000);\nsetInterval(function(){ if(localStorage.getItem(\"_pt\")) loadSip(); }, 60000);\ncheckAuth();\n";
}
