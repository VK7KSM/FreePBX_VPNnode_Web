// 轨迹纯规则开始：界面与测试共用，保留原始记录，不改坐标。
var Trajectory=(function(){
  function time(value){var n=typeof value==='number'?value:Date.parse(value);return Number.isFinite(n)?n:NaN;}
  function cadence(r){var n=Number(r.report_interval_ms);return n>=60000&&n<=86400000?n:(r.network==='wifi'||r.network==='ethernet'?900000:3600000);}
  function location(r){var p=r&&r.location;return p&&p.lat!=null&&p.lng!=null&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lng))&&Math.abs(Number(p.lat))<=90&&Math.abs(Number(p.lng))<=180?p:null;}
  function quality(r){var p=location(r);if(!p)return 'gap';var at=time(r.sample_at||p.at),event=time(r.timeline_at);if(Number.isFinite(at)&&Number.isFinite(event)&&(at>event+60000||event-at>cadence(r)*2))return 'gap';
    if(p.source==='ip')return 'area';var a=Number(p.acc_m);
    if(p.source==='gps'&&(p.acc_m==null||a>0&&a<=100))return 'good';
    if(['wifi','cell','network','gps'].includes(p.source)&&a>0)return a<=100?'good':'coarse';return 'gap';}
  function distance(a,b){var rad=Math.PI/180,dy=(b.lat-a.lat)*rad,dx=(b.lng-a.lng)*rad;var q=Math.sin(dy/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dx/2)**2;return 12742000*Math.asin(Math.sqrt(Math.min(1,q)));}
  function build(input){var rows=input.filter(function(r){return Number.isFinite(time(r.timeline_at));}).slice().sort(function(a,b){return time(a.timeline_at)-time(b.timeline_at)||String(a.report_id).localeCompare(String(b.report_id));});
    var segments=[],areas=[],ignored=[],part=[],pending=[],last=-1;
    function flush(){if(part.length)segments.push(part);part=[];}
    rows.forEach(function(r,i){var kind=quality(r);if(kind==='good'){
      var gap=last>=0&&time(r.timeline_at)-time(rows[last].timeline_at)>2.5*Math.max(cadence(r),cadence(rows[last]));
      if(pending.length>=2||gap){flush();areas=areas.concat(pending);}else if(pending.length===1)ignored.push(pending[0]);
      pending=[];part.push(i);last=i;
    }else if(kind==='coarse'){pending.push(i);}else{flush();areas=areas.concat(pending);pending=[];last=-1;if(location(r))areas.push(i);}});
    // 尾部只有一个粗点时暂不跨接；后续完整查询再判断，不由游标改变规则。
    areas=areas.concat(pending.length>=2?pending:[]);ignored=ignored.concat(pending.length===1?pending:[]);flush();
    var groups=[];segments.forEach(function(segment){var group=[];function finish(){if(group.length)groups.push(group);group=[];}
      segment.forEach(function(i){if(group.length&&distance(location(rows[group[0]]),location(rows[i]))>Math.max(25,Math.min(100,Number(location(rows[i]).acc_m)||25)))finish();group.push(i);});finish();});
    return {rows:rows,segments:segments,areas:areas,ignored:ignored,groups:groups};
  }
  function events(rows,media,range){var known=new Map(rows.map(function(r){return [r.report_id,r];}));var out=rows.map(function(r,i){return {key:'report:'+r.report_id,at:time(r.timeline_at),record:r,index:i};});
    media.forEach(function(m){if(m.type==='photo'&&known.has(m.report_id))return;var at=time(m.captured_at);if(!Number.isFinite(at))return;if(range){if(at>range.to||time(m.ended_at||m.captured_at)<range.from)return;at=Math.max(at,range.from);}out.push({key:m.type+':'+m.id,at:at,media:m,index:-1});});
    return out.sort(function(a,b){return a.at-b.at||a.key.localeCompare(b.key);});
  }
  function related(event,media){if(!event)return [];return media.filter(function(m){if(event.media&&event.media.id===m.id&&event.media.type===m.type)return true;
    if(m.type==='photo')return event.record&&m.report_id===event.record.report_id;
    return event.at>=time(m.captured_at)&&event.at<=time(m.ended_at||m.captured_at);});}
  function dayRange(from,to){function midnight(day){var utc=Date.parse(day+'T00:00:00Z');if(!Number.isFinite(utc))throw Error('日期无效');var n=utc;
    for(var i=0;i<3;i++){var p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(n)).forEach(function(x){p[x.type]=x.value;});n+=utc-Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);}return n;}
    var next=new Date(Date.parse(to+'T00:00:00Z')+86400000).toISOString().slice(0,10);return {from:midnight(from),to:midnight(next)-1};}
  function playbackIndex(events,item,at){var selected=events.findIndex(function(e){return e.media&&e.media.type===item.type&&e.media.id===item.id;});events.forEach(function(e,i){if(e.record&&e.at>=time(item.captured_at)&&e.at<=at)selected=i;});return selected;}
  function preceding(events,at){var low=0,high=events.length;while(low<high){var mid=(low+high)>>1;if(events[mid].at<=at)low=mid+1;else high=mid;}return low-1;}
  function nearest(events,at){var low=0,high=events.length;while(low<high){var mid=(low+high)>>1;if(events[mid].at<at)low=mid+1;else high=mid;}if(!low)return 0;if(low===events.length)return low-1;return at-events[low-1].at<=events[low].at-at?low-1:low;}
  return {time:time,cadence:cadence,location:location,quality:quality,distance:distance,build:build,events:events,related:related,dayRange:dayRange,nearest:nearest,preceding:preceding,playbackIndex:playbackIndex};
})();
// 轨迹纯规则结束。

var DEV = [];
var UNPAIRED = [];
var MODELS = [];
var selDev = "";
var selFn = "adb";
var map = null;
var markers = {};
var circles = {};
var UI = {};
var STATUS = {};
var REQUEST_TIMING = {};
var mapFitted = false;
var markerGroups = [];
var historyMarker = null;
var deviceLoad = null;

var FN_ITEMS = [
  ["adb", "远程终端", '<rect x="3" y="4" width="18" height="14" rx="2"></rect><path d="M8 20h8M12 18v2"></path><path d="M7 10h.01M10 10h6"></path>'],
  ["update", "更新客户端", '<path d="M21 12a9 9 0 1 1-3-6.7"></path><polyline points="21 3 21 9 15 9"></polyline>'],
  ["wifi", "系统配置", '<path d="M9.5 3h5l.6 2.4 2.1 1.2 2.4-.7 2.5 4.2-1.8 1.7v2.4l1.8 1.7-2.5 4.2-2.4-.7-2.1 1.2-.6 2.4h-5l-.6-2.4-2.1-1.2-2.4.7-2.5-4.2 1.8-1.7v-2.4L1.9 10l2.5-4.2 2.4.7 2.1-1.2z" transform="translate(1 0) scale(.92)"/><circle cx="12" cy="12" r="3"/>'],
  ["contacts", "通信录", '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>'],
  ["locate", "设备轨迹", '<path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z"></path><circle cx="12" cy="10" r="2.5"></circle>'],
  ["files", "文件管理", '<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"></path>'],
  ["lost", "丢失模式", '<path d="M12 3l8 4v5c0 5-3.5 8.5-8 9.5C7.5 20.5 4 17 4 12V7l8-4z"></path>'],
  ["model", "机型管理", '<rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><path d="M17 14v8M14 18h8"></path>']
];

// 名字不能叫 RELEASES：更新页早有一个同名的全局数组（见 loadReleases），
// 顶层同名 var 会互相覆盖，表现是这一页永远显示「还没有发布记录」且从不发请求。
// 这一页现在挂在机型管理下面，可见与否要同时看顶级页签与左栏选中项。
// 早先它是顶级页签，条件写的是 selFn==='releases'；改归属后没跟着改，
// 表现是列表读完却不重绘，页面永远停在「正在读取…」。
function clientReleasesVisible(){return selFn==='model'&&MODEL_TAB==='客户端管理';}
var CLIENT_RELEASES={channel:'d22',rows:null,loading:false,error:'',message:'',busy:false};
var RELEASE_CHANNELS=[['d22','D22 对讲机'],['d31','D31 座机'],['gateway','Pixel 网关'],['d31-proxy-core','D31 代理核心（资产）'],['d22-media-native','D22 音视频原生库（资产）']];

function releaseChannelPick(value){
  if(CLIENT_RELEASES.channel===value)return;
  CLIENT_RELEASES.channel=value;CLIENT_RELEASES.rows=null;CLIENT_RELEASES.error='';CLIENT_RELEASES.message='';
  renderOps();releaseLoad();
}
async function releaseLoad(){
  if(CLIENT_RELEASES.loading)return;
  CLIENT_RELEASES.loading=true;var channel=CLIENT_RELEASES.channel;
  try{
    var response=await fetch('/api/elfremote/releases?channel='+encodeURIComponent(channel),{credentials:'include'});
    var body=await response.json();
    if(!response.ok||!body.ok)throw Error(body.msg||'读取发布列表失败');
    if(CLIENT_RELEASES.channel!==channel)return;
    CLIENT_RELEASES.rows=body.releases||body.list||[];CLIENT_RELEASES.error='';
  }catch(error){if(CLIENT_RELEASES.channel===channel){CLIENT_RELEASES.rows=[];CLIENT_RELEASES.error=error.message;}}
  finally{CLIENT_RELEASES.loading=false;if(clientReleasesVisible())renderOps();}
}
function releaseHex(bytes){
  return Array.prototype.map.call(new Uint8Array(bytes),function(b){return ('0'+b.toString(16)).slice(-2);}).join('');
}
async function releaseUpload(){
  if(CLIENT_RELEASES.busy)return;
  var apkFile=$('relApk')&&$('relApk').files[0];
  var sigFile=$('relSig')&&$('relSig').files[0];
  var publishOnly=$('relPublishOnly')?$('relPublishOnly').checked:true;
  if(!apkFile){alert('请选择 APK 文件');return;}
  if(!sigFile){alert('请选择随 APK 一起交付的 .sig 签名文件');return;}
  CLIENT_RELEASES.busy=true;CLIENT_RELEASES.message='正在校验…';CLIENT_RELEASES.error='';renderOps();
  try{
    var signed=JSON.parse(await sigFile.text());
    if(typeof signed.manifest_raw!=='string'||typeof signed.signature!=='string')
      throw Error('这个签名文件里没有 manifest_raw 与 signature，确认选的是随 APK 交付的 .sig');
    var manifest=JSON.parse(signed.manifest_raw);
    var bytes=new Uint8Array(await apkFile.arrayBuffer());
    // 本机先核对长度与哈希。服务端也会查，但那时 20 MB 已经传完了，而且只回一句
    // 「长度或哈希不符」，看不出是两个文件配错了、还是包本身损坏。
    if(bytes.length!==manifest.size)
      throw Error('APK 与签名文件对不上：APK 是 '+bytes.length+' 字节，签名文件写的是 '+manifest.size+' 字节。多半是两个文件不是同一次交付的。');
    var digest=releaseHex(await crypto.subtle.digest('SHA-256',bytes));
    if(digest!==manifest.sha256)
      throw Error('APK 的哈希与签名文件不符，这两个文件不是同一次构建的产物');
    if(manifest.expires_at>0&&manifest.expires_at<=Date.now())
      throw Error('这份签名已过期（'+sydney(new Date(manifest.expires_at).toISOString())+'），设备也会拒绝安装，请索取新的签名文件');
    CLIENT_RELEASES.message='正在上传 '+(bytes.length/1048576).toFixed(1)+' MB…';renderOps();
    var headers={'X-Elf-Manifest':btoa(String.fromCharCode.apply(null,new TextEncoder().encode(signed.manifest_raw))),
      'X-Elf-Signature':signed.signature,'Content-Type':'application/octet-stream'};
    if(publishOnly)headers['X-Elf-Publish-Only']='1';
    var response=await fetch('/api/elfremote/releases/upload',{method:'PUT',credentials:'include',headers:headers,body:bytes});
    var body=await response.json();
    if(!response.ok||!body.ok)throw Error(body.msg||('上传失败 HTTP '+response.status));
    CLIENT_RELEASES.message='已发布 '+body.versionName+'（版本码 '+body.versionCode+'）'+(publishOnly?'，未指派任何设备':'');
    if($('relApk'))$('relApk').value='';
    if($('relSig'))$('relSig').value='';
    CLIENT_RELEASES.channel=body.channel;CLIENT_RELEASES.rows=null;releaseLoad();
  }catch(error){CLIENT_RELEASES.error=error.message;CLIENT_RELEASES.message='';}
  finally{CLIENT_RELEASES.busy=false;if(clientReleasesVisible())renderOps();}
}
function pageReleases(){
  if(CLIENT_RELEASES.rows===null&&!CLIENT_RELEASES.loading)releaseLoad();
  var disabled=CLIENT_RELEASES.busy?' disabled':'';
  var h='<div class="ops-actions"><select class="inp" style="width:auto;min-width:160px" aria-label="发布通道" onchange="releaseChannelPick(this.value)"'+disabled+'>';
  for(var i=0;i<RELEASE_CHANNELS.length;i++)
    h+='<option value="'+RELEASE_CHANNELS[i][0]+'"'+(CLIENT_RELEASES.channel===RELEASE_CHANNELS[i][0]?' selected':'')+'>'+esc(RELEASE_CHANNELS[i][1])+'</option>';
  h+='</select><button class="btn-gray" onclick="releaseLoad()"'+disabled+'>刷新</button></div>';

  h+='<div class="system-setting-section"><h4>上传新版本</h4>'
    +'<p class="muted">选择随包交付的两个文件：APK 与同名的 .sig 签名文件。'
    +'签名在构建时离线生成，私钥不在服务器上——所以服务器即使被攻破也伪造不出能装进设备的包。</p>'
    +'<div class="ops-actions" style="flex-wrap:wrap;gap:8px">'
    +'<label class="muted">APK 文件 <input id="relApk" type="file" accept=".apk,application/vnd.android.package-archive"'+disabled+'></label>'
    +'<label class="muted">签名文件 <input id="relSig" type="file" accept=".sig,.json,application/json"'+disabled+'></label>'
    +'<label class="chk"><input id="relPublishOnly" type="checkbox" checked'+disabled+'> 仅发布，不指派任何设备</label>'
    +'<button class="btn-green" onclick="releaseUpload()"'+disabled+'>上传并发布</button>'
    +'<span role="status">'+esc(CLIENT_RELEASES.message)+'</span></div>'
    +(CLIENT_RELEASES.error?'<p class="trajectory-error" role="alert">'+esc(CLIENT_RELEASES.error)+'</p>':'')
    +'<p class="muted">勾选「仅发布」时设备不会自动升级；要让某台设备更新或回退到旧版，到该设备的「更新客户端」里下发。</p></div>';

  h+='<div class="function-table"><table><thead><tr><th>版本码</th><th>版本名</th><th>大小</th><th>SHA-256</th><th>状态</th></tr></thead><tbody>';
  if(CLIENT_RELEASES.loading&&CLIENT_RELEASES.rows===null)h+='<tr><td colspan="5" class="muted">正在读取…</td></tr>';
  else if(!CLIENT_RELEASES.rows||!CLIENT_RELEASES.rows.length)h+='<tr><td colspan="5" class="muted">该通道还没有发布记录</td></tr>';
  else for(var j=0;j<CLIENT_RELEASES.rows.length;j++){
    var row=CLIENT_RELEASES.rows[j];
    h+='<tr><td>'+esc(row.versionCode)+'</td><td>'+esc(row.versionName||'')+'</td>'
      +'<td>'+(row.size?(Number(row.size)/1048576).toFixed(1)+' MB':'—')+'</td>'
      +'<td class="muted">'+esc(String(row.sha256||'').slice(0,12))+'…</td>'
      +'<td>'+(row.expired?'<span class="muted">清单已过期</span>':'可安装')+'</td></tr>';
  }
  h+='</tbody></table></div>';
  return h;
}

// MCP 令牌弹窗。总后台与单设备分享页共用同一套：令牌本来就只管当前这一台设备，
// 两处没有功能差别，不需要两套设计。样式沿用分享弹窗那几个类，省一份 CSS。
var MCP={device:'',tokens:[],scopes:[],ttls:[],loading:false,busy:false,error:'',created:null,picked:null};
/** 标题栏提示。与分享的「只读模式」提示并排，两个可以同时出现——一台设备可能既有人在网页上看，又有 agent 连着。 */
function mcpNotice(d){
  var s=d&&d.mcp_session;
  if(!s)return '';
  return '<span class="share-lock-tag" role="status" style="background:#2e1065;color:#c4b5fd">'
    +'MCP 使用中 · '+esc(s.name)+'</span>';
}
async function mcpRelease(){
  if(MCP.busy||!MCP.device)return;
  MCP.busy=true;MCP.error='';mcpRender();
  try{
    var r=await fetch('/api/elfremote/mcp-tokens/release',{method:'POST',credentials:'include',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({device_id:MCP.device})});
    var x=await r.json();
    if(!r.ok||!x.ok)throw Error(x.msg||('断开失败 HTTP '+r.status));
  }catch(e){MCP.error=e.message;}
  finally{MCP.busy=false;mcpRender();loadDevices();}
}
function mcpButton(d){
  var can=!!d&&d.enabled!==false;
  return '<button class="device-action action-mcp" onclick="mcpOpen()"'+(can?'':' disabled')+'>MCP</button>';
}
function mcpNode(){
  var wrap=$('mcpWrap');
  if(wrap)return wrap;
  wrap=document.createElement('div');wrap.id='mcpWrap';wrap.className='file-send-wrap';wrap.style.display='none';
  wrap.innerHTML='<div class="file-send-dialog share-dialog" role="dialog" aria-modal="true" aria-labelledby="mcpTitle">'
    +'<div class="traffic-header"><h3 id="mcpTitle">MCP 访问令牌</h3>'
    +'<button type="button" class="btn-close share-close" aria-label="关闭" onclick="mcpClose()">&times;</button></div>'
    +'<div id="mcpBody"></div></div>';
  wrap.addEventListener('click',function(e){if(e.target===wrap)mcpClose();});
  document.body.appendChild(wrap);
  return wrap;
}
function mcpOpen(){
  var d=currentDev();if(!d)return;
  MCP.device=d.id;MCP.created=null;MCP.error='';MCP.picked=null;MCP.tokens=[];
  mcpNode().style.display='flex';
  mcpRender();mcpLoad();
}
function mcpClose(){
  var wrap=$('mcpWrap');if(wrap)wrap.style.display='none';
  // 明文只存在于 MCP.created 这一个地方，关窗即丢——服务器那边本来就只有哈希。
  MCP.created=null;
}
async function mcpLoad(){
  if(!MCP.device)return;
  MCP.loading=true;mcpRender();
  try{
    var r=await fetch('/api/elfremote/mcp-tokens?device_id='+encodeURIComponent(MCP.device),{credentials:'include'});
    var x=await r.json();
    if(!r.ok||!x.ok)throw Error(x.msg||('读取失败 HTTP '+r.status));
    MCP.tokens=x.tokens||[];MCP.scopes=x.scopes||[];MCP.ttls=x.ttls||[];MCP.error='';
    if(MCP.picked===null)MCP.picked=MCP.scopes.filter(function(s){return s.default;}).map(function(s){return s.id;});
  }catch(e){MCP.error=e.message;}
  finally{MCP.loading=false;mcpRender();}
}
function mcpRemaining(ms){
  if(ms<=0)return '已到期';
  var m=Math.floor(ms/60000);
  if(m<60)return m+' 分钟';
  var h=Math.floor(m/60);
  if(h<48)return h+' 小时 '+(m%60)+' 分';
  return Math.floor(h/24)+' 天 '+(h%24)+' 小时';
}
function mcpToggle(id,on){
  MCP.picked=(MCP.picked||[]).filter(function(x){return x!==id;});
  if(on)MCP.picked.push(id);
}
async function mcpCreate(){
  if(MCP.busy)return;
  var picked=MCP.picked||[];
  if(!picked.length){MCP.error='至少要勾选一项权限';mcpRender();return;}
  MCP.busy=true;MCP.error='';mcpRender();
  try{
    var r=await fetch('/api/elfremote/mcp-tokens',{method:'POST',credentials:'include',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({device_id:MCP.device,name:($('mcpName')&&$('mcpName').value)||'',
        ttl:($('mcpTtl')&&$('mcpTtl').value)||'12h',scopes:picked})});
    var x=await r.json();
    if(!r.ok||!x.ok)throw Error(x.msg||('生成失败 HTTP '+r.status));
    MCP.created=x;
    if($('mcpName'))$('mcpName').value='';
  }catch(e){MCP.error=e.message;}
  finally{MCP.busy=false;mcpRender();await mcpLoad();}
}
async function mcpDelete(id){
  if(MCP.busy)return;
  MCP.busy=true;MCP.error='';mcpRender();
  try{
    var r=await fetch('/api/elfremote/mcp-tokens/delete',{method:'POST',credentials:'include',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({device_id:MCP.device,id:id})});
    var x=await r.json();
    if(!r.ok||!x.ok)throw Error(x.msg||('删除失败 HTTP '+r.status));
  }catch(e){MCP.error=e.message;}
  finally{MCP.busy=false;await mcpLoad();}
}
function mcpCopy(which){
  var node=$(which);if(!node)return;
  try{navigator.clipboard.writeText(node.textContent);}catch(e){}
}
function mcpRender(){
  var body=$('mcpBody');if(!body)return;
  var dis=MCP.busy?' disabled':'';
  var h='';
  if(MCP.error)h+='<p class="share-error" role="alert">'+esc(MCP.error)+'</p>';

  if(MCP.created){
    // 明文只显示这一次：服务器只留哈希，关窗就找不回来了。
    var cmd='claude mcp add --transport http '+MCP.created.server_name+' '+MCP.created.endpoint
      +' --header "Authorization: Bearer '+MCP.created.secret+'"';
    var conf=JSON.stringify({mcpServers:(function(){var o={};o[MCP.created.server_name]=
      {type:'http',url:MCP.created.endpoint,headers:{Authorization:'Bearer '+MCP.created.secret}};return o;})()},null,2);
    h+='<section class="share-panel"><div class="share-panel-title">令牌已生成 · '
      +'<strong style="color:#fbbf24">这串只显示这一次，关掉就再也看不到，丢了只能删掉重建</strong></div>';
    h+='<div class="share-panel-title" style="margin:10px 0 6px">推荐：直接跑这条命令</div>';
    h+='<pre id="mcpCmd" class="share-link" style="white-space:pre-wrap;word-break:break-all;margin:0">'+esc(cmd)+'</pre>';
    h+='<div class="share-form-actions" style="margin:8px 0 0"><button class="share-btn share-btn-primary" onclick="mcpCopy(&quot;mcpCmd&quot;)">复制命令</button></div>';
    h+='<div class="share-panel-title" style="margin:14px 0 6px">或者：把这段并进 MCP 配置</div>';
    h+='<pre id="mcpJson" class="share-link" style="white-space:pre-wrap;word-break:break-all;margin:0">'+esc(conf)+'</pre>';
    h+='<div class="share-form-actions" style="margin:8px 0 0"><button class="share-btn share-btn-ghost" onclick="mcpCopy(&quot;mcpJson&quot;)">复制 JSON</button>'
      +'<button class="share-btn share-btn-ghost" onclick="MCP.created=null;mcpRender()">我已保存</button></div>';
    h+='<p class="muted" style="margin:10px 0 0">不要把它贴进聊天框——那等于写进日志。</p></section>';
  }

  h+='<section class="share-panel"><div class="share-panel-title">新建令牌</div><div class="share-form-row">';
  h+='<label>名称 <input id="mcpName" class="inp" type="text" maxlength="48" placeholder="留空则按设备名自动取"'+dis+'></label>';
  h+='<label class="share-ttl">有效期 <select id="mcpTtl" class="inp"'+dis+'>';
  var ttlText={'1h':'1 小时','12h':'12 小时','1d':'1 天','7d':'1 周'};
  for(var i=0;i<MCP.ttls.length;i++)
    h+='<option value="'+MCP.ttls[i]+'"'+(MCP.ttls[i]==='12h'?' selected':'')+'>'+esc(ttlText[MCP.ttls[i]]||MCP.ttls[i])+'</option>';
  h+='</select></label>';
  h+='<div class="share-form-actions"><button class="share-btn share-btn-primary" onclick="mcpCreate()"'+dis+'>生成令牌</button></div>';
  h+='</div>';
  h+='<div class="share-panel-title" style="margin:14px 0 8px">权限</div><div style="display:flex;flex-wrap:wrap;gap:10px 18px">';
  for(var j=0;j<MCP.scopes.length;j++){
    var sc=MCP.scopes[j],on=(MCP.picked||[]).indexOf(sc.id)>=0;
    h+='<label class="chk" style="font-size:13px"><input type="checkbox"'+(on?' checked':'')+dis
      +' onchange="mcpToggle(&quot;'+sc.id+'&quot;,this.checked)"> '+esc(sc.label)+'</label>';
  }
  h+='</div>';
  h+='<p class="muted" style="margin:10px 0 0">有效期最长一周——这是操作硬件，不是操作程序。'
    +'媒体、丢失模式、擦除不提供给 MCP，要用请在本页操作。</p></section>';

  var live=currentDev()&&currentDev().mcp_session;
  if(live){
    h+='<section class="share-panel" style="border-color:#6d28d9"><div class="share-panel-title">'
      +'当前有 agent 连着：<strong style="color:#c4b5fd">'+esc(live.name)+'</strong>'
      +' · 自 '+esc(sydney(new Date(live.started).toISOString()))+'</div>'
      +'<p class="muted" style="margin:0 0 10px">同一个令牌同时只允许一个 agent。'
      +'闲置十五分钟会自动断开；agent 崩了不想等就按下面这个。</p>'
      +'<div class="share-form-actions"><button class="share-btn share-btn-danger" onclick="mcpRelease()"'+dis+'>断开连接</button></div></section>';
  }
  h+='<div class="share-list-title">已创建令牌 <span class="share-count">'+MCP.tokens.length+'</span></div>';
  if(MCP.loading&&!MCP.tokens.length)h+='<div class="share-empty">正在读取…</div>';
  else if(!MCP.tokens.length)h+='<div class="share-empty">暂无令牌，先在上方生成一个。</div>';
  else{
    h+='<div class="share-list">';
    for(var k=0;k<MCP.tokens.length;k++){
      var t=MCP.tokens[k];
      var used=t.last_used_at?sydney(new Date(t.last_used_at).toISOString()):'从未使用';
      h+='<div class="share-item"><div class="share-item-main">'
        +'<div class="share-item-link"><span class="share-link" style="cursor:default">'+esc(t.name)+'</span>'
        +(t.source==='share'?'<span class="share-lock-tag">分享页生成</span>':'')+'</div>'
        +'<div class="share-item-meta">创建 '+esc(sydney(new Date(t.created_at).toISOString()))
        +' · 最后使用 '+esc(used)+' · 调用 '+t.calls+' 次 · 剩余 '+esc(mcpRemaining(t.remaining_ms))
        +' · 权限 '+t.scopes.length+' 项</div></div>'
        +'<button class="share-btn share-btn-danger" onclick="mcpDelete(&quot;'+esc(t.id)+'&quot;)"'+dis+'>删除</button></div>';
    }
    h+='</div>';
  }
  h+='<p class="muted" style="margin:12px 0 0">调用次数与最后使用时间最多滞后 1 分钟或 20 次。'
    +'没让它干活却在动，就该删掉。 · <a href="/mcp-guide" target="_blank" rel="noopener">MCP 使用说明</a></p>';
  body.innerHTML=h;
}

function $(id){ return document.getElementById(id); }
function show(id){ $(id).style.display = "flex"; }
function hide(id){ $(id).style.display = "none"; }
function sydney(iso){
  if(!iso) return "—";
  try {
    return new Date(iso).toLocaleString("zh-CN", { timeZone: "Australia/Sydney", hour12: false });
  } catch(e){ return String(iso); }
}
// 设备报上来的定位不可用原因。面板要能直接说清楚，不然只看到「IP · 2000m」会以为是还没定到。
var LOCATION_REASON_TEXT = {
  location_disabled: "设备定位已关闭",
  permission_denied: "未授予定位权限",
  provider_unavailable: "定位服务不可用"
};
// 三个来源各自的开关状态，放进那一格的悬停提示，排查时不用再连设备。
function locationStateTip(st){
  if(!st) return "";
  var on = function(v){ return v ? "可用" : "不可用"; };
  return "GPS " + on(st.gps) + " · 融合定位 " + on(st.fused) + " · Wi-Fi 与基站 " + on(st.network);
}
function locLabel(src){
  if(src==="gps") return "GPS";
  if(src==="wifi") return "Wi-Fi";
  if(src==="cell") return "基站";
  if(src==="network") return "Wi-Fi / 基站";
  if(src==="ip") return "IP 大致区域";
  return "未知";
}
function managerLabel(d){
  if(!d) return "—";
  var raw = String(d.app_version||"").trim();
  if(!raw) return "elfRemote";
  var v = raw.split("-")[0].trim();
  if(!v || /^elfremote$/i.test(v)) return "elfRemote";
  return "elfRemote "+v;
}
function modelName(id){
  for(var i=0;i<MODELS.length;i++) if(MODELS[i].id===id) return MODELS[i].name;
  return id || "—";
}
function currentDev(){
  for(var i=0;i<DEV.length;i++) if(DEV[i].id===selDev) return DEV[i];
  return null;
}
function deviceReady(){
  var d = currentDev();
  return !!(d && d.enabled !== false);
}
function disAttr(){ var d=currentDev(); if(d&&typeof ElfShare!=='undefined'&&ElfShare.locked(d))return " disabled"; return deviceReady() ? "" : " disabled"; }
function nowIso(){ return new Date().toISOString(); }
function uiOf(device){
  var d = device || currentDev();
  if(!d) return null;
  if(!UI[d.id]){
    UI[d.id] = {
      loc: [],
      alarm: [],
      wifi: [],
      wifiSel: "",
      wifiLastOk: "",
      contacts: [],
      updates: [],
      photos: [],
      recs: [],
      shell: { connected: false, lines: [], hist: [], histI: 0 },
      talk: false,
      live: ""
    };
  }
  var adb = UI[d.id].shell;
  if(!adb || !Array.isArray(adb.lines)){
    UI[d.id].shell = { connected: false, lines: [], hist: [], histI: 0 };
  } else {
    if(!Array.isArray(adb.hist)) adb.hist = [];
    if(adb.histI == null) adb.histI = adb.hist.length;
  }
  if(!UI[d.id].adb) UI[d.id].adb={connected:false,lines:[]};
  return UI[d.id];
}

function checkAuth(){
  adminSession.check(loadDevices);
}
function doLogin(){
  fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:$("lu").value,password:$("lp").value})})
  .then(function(r){return r.json();}).then(function(d){
    if(d.ok){ adminSession.accept(); hide("loginWrap"); loadDevices(); }
    else { $("lerr").style.display="block"; $("lerr").innerText=d.msg||"登录失败"; }
  }).catch(function(){ $("lerr").style.display="block"; $("lerr").innerText="登录失败"; });
}
function logout(){ if(panelEvents)panelEvents.stop();return adminSession.logout(); }

var SERVICE_ERRORS={};
function serviceErrorText(){
  var d=currentDev(),errors=[SERVICE_ERRORS.devices,d&&SERVICE_ERRORS['traffic:'+d.id],d&&SERVICE_ERRORS['photos:'+d.id]].filter(Boolean);
  var quota=errors.find(function(e){return e.code==='storage_quota_exceeded';});
  return quota?quota.message:Array.from(new Set(errors.map(function(e){return e.message;}))).join(' · ');
}
function setServiceError(source,error){
  if(error)SERVICE_ERRORS[source]=error;else delete SERVICE_ERRORS[source];
  var el=$('serviceError');if(!el){renderRemoteConsole();el=$('serviceError');}
  if(el){el.textContent=serviceErrorText();el.hidden=!el.textContent;}
}
async function readServiceJson(r){
  var data;try{data=await r.json();}catch(e){if(r.ok)throw Error('服务器返回的数据无效');data={};}
  if(!r.ok||data.ok===false){
    var e=Error(data.code==='storage_quota_exceeded'?'CF 额度已用尽，等待恢复':r.status>=500?'服务器暂不可用':data.msg||'请求失败（'+r.status+'）');
    var retry=r.headers&&r.headers.get('Retry-After'),seconds=Number(retry);if(retry&&!Number.isFinite(seconds))seconds=(Date.parse(retry)-Date.now())/1000;
    e.code=data.code;e.retryAfter=Math.min(2147483,Math.max(0,seconds||0))*1000;throw e;
  }return data;
}
function loadDevices(){
  if(deviceLoad) return deviceLoad;
  function read(url){return fetch(url).then(function(r){var ro=r.headers&&r.headers.get('X-Elf-Read-Only');return readServiceJson(r).then(function(d){if(ro&&d&&typeof d==='object')d.__readOnly=ro;return d;});}).catch(function(e){if(e.retryAfter)devicePollRetryAt=Date.now()+e.retryAfter;throw e;});}
  deviceLoad = read("/api/devices").then(function(snapshot){
    var arr=[snapshot,snapshot];
    if(!Array.isArray(arr[0].devices) || !Array.isArray(arr[1].models)) throw new Error('刷新返回无效');
    var previousId=selDev;
    var previousSip=uiOf()&&uiOf().sipSelection;
    var savedInputs=Array.from($("devOps").querySelectorAll('input[id],textarea[id],select[id]')).filter(function(el){return el.type!=='file';}).map(function(el){return {id:el.id,value:el.value,checked:el.checked};});
    if(arr[0].devices) DEV = arr[0].devices;
    retryReturnCleanups();
    if(CONTACT_PAGES_CONTROLLER)DEV.forEach(function(d){CONTACT_PAGES_CONTROLLER.observe(d);});
    UNPAIRED = arr[0].unpaired || [];
    DEV.forEach(function(d){var t=d.task;if(t&&t.type==='root_exec'&&['pending','claimed','running'].includes(t.state)){
      var u=uiOf(d);if(!u.shell.pending){u.shell.pending=t.id;watchCommand(d.id,t.id,u);}
    } else if(t && t.type==='root_exec') {commandResult(uiOf(d),t);}});
    if(arr[1].models) MODELS = arr[1].models;
    if(!currentDev() && DEV.length) selDev = DEV[0].id;
    renderList(); updateReportFeedback();
    renderMap();
    var editing = $("devOps").contains(document.activeElement) && document.activeElement.matches("input,textarea,select,[contenteditable=true]");
    if(!editing){
      renderOps();
      if(previousId===selDev){
        savedInputs.forEach(function(saved){if(saved.id==='sipAccountSlot'||((saved.id.indexOf('sipAccount')===0||saved.id.indexOf('managedSip')===0)&&previousSip!==(uiOf()&&uiOf().sipSelection)))return;var el=$(saved.id);if(el){el.value=saved.value;if(typeof saved.checked==='boolean') el.checked=saved.checked;}});
      }
    }
    if(editing){renderRemoteConsole();if(selFn==='update'&&$('updateProgressLive'))$('updateProgressLive').innerHTML=kv("安装进展",installationProgress(currentDev().update||{}))+'<div class="kv"><div class="k">安装结果</div><div class="v">'+installationResult(currentDev().update||{})+'</div></div>';}

    setServiceError('devices',snapshot.__readOnly?Object.assign(Error('CF 额度已用尽，当前显示 '+(snapshot.snapshot_at?new Date(snapshot.snapshot_at).toLocaleTimeString():'最近')+' 的只读快照，UTC 零点后自动恢复'),{code:'storage_quota_exceeded'}):null);
    devicePollFailures=0;devicePollRetryAt=0;lastPollAt=Date.now();
    deviceRefreshAt=lastPollAt+Math.min(300000,Math.max(1000,Number(snapshot.refresh_after_ms)||300000));
    if(panelEvents)panelEvents.tick();return true;
  }).catch(function(error){
    devicePollFailures++;lastPollAt=Date.now();
    setServiceError('devices',error);
    return false;
  }).finally(function(){deviceLoad=null;});
  return deviceLoad;
}

function deviceListStatus(d){
  if(d.enabled===false) return "已停用";
  var update=d.update;
  if(update && update.state && !["success","recovered","rejected"].includes(update.state)) return update.label || "升级中";
  var task=d.task;
  if(task && ["pending","claimed","running"].includes(task.state)) return (task.type_label || "任务")+" · "+(task.label || "执行中");
  return STATUS[d.id] || (d.contact_state==="awaiting_full_report" ? "设备已响应，等待报告" : d.contact_state==="checking_connection" ? "正在检查连接" : d.contact_state==="report_overdue" ? "报告超时" : "等待上报信息");
}
function requestListedDeviceStatus(id){
  var d=DEV.find(function(device){return device.id===id;});
  if(!d || deviceListStatus(d)!=="等待上报信息") return false;
  return requestDeviceStatus(id);
}
var STATUS_SEEN={};
function reconcileReportStatus(d){
  if(["拉取失败","拉取超时"].includes(STATUS[d.id]) && d.last_seen && d.last_seen!==STATUS_SEEN[d.id]) STATUS[d.id]="";
}

function renderList(){
  var box = $("devList");
  if(!DEV.length && !UNPAIRED.length){
    box.innerHTML = '<p class="muted">还没有设备</p>';
    return;
  }
  var h = "";
  for(var i=0;i<DEV.length;i++){
    var d = DEV[i];

    var on = d.online && d.enabled!==false;
    var cls = "dev-row" + (d.id===selDev ? " sel" : "");
    reconcileReportStatus(d);
    h += '<div class="'+cls+'" onclick="selectDev(\''+d.id+'\')">';
    var light=on?(d.update_available===true?'dot-update':'dot-on'):'dot-off';
    var lightLabel=d.enabled===false?'已停用':!on?'离线':d.update_available===true?'在线，客户端需要更新':'在线';
    h += '<span class="dot '+light+'" role="img" aria-label="'+lightLabel+'" title="'+lightLabel+'"></span>';
    h += '<span class="dev-identity"><span class="dev-name'+(d.paired===false?' unpaired-name':'')+'"'+(d.paired===false?' title="未配对"':'')+'>'+esc(d.name)+'</span>';
    h += '</span>';
    var status = deviceListStatus(d), clickable=status==="等待上报信息";
    h += '<span class="report-status" role="'+(clickable?'button':'status')+'" tabindex="'+(clickable?'0':'-1')+'" title="'+esc(clickable?'拉取设备信息':status)+'" aria-disabled="'+(!clickable)+'" onclick="event.stopPropagation();requestListedDeviceStatus(\''+d.id+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();event.stopPropagation();requestListedDeviceStatus(\''+d.id+'\')}">'+esc(status)+'</span>';
    h += '</div>';
  }
  for(var j=0;j<UNPAIRED.length;j++){
    var pending = UNPAIRED[j];
    h += '<div class="dev-row" onclick="selectUnpaired('+j+')"><span class="dot dot-off"></span><span class="dev-name">'+esc(pending.name)+'</span><span class="tag">未配对</span></div>';
  }
  box.innerHTML = h || '<p class="muted">没有符合条件的设备</p>';
}

function selectUnpaired(index){
  var pending = UNPAIRED[index];
  if(!pending) return;
  if(pending.id) selectDev(pending.id);
}

function reportFeedback(d){
  if(!d || !REQUEST_TIMING[d.id])return '';
  var t=REQUEST_TIMING[d.id];
  if(t.completedMs!=null)return '信息已更新 · 用时 '+(t.completedMs/1000).toFixed(1)+' 秒';
  if(STATUS[d.id]==='拉取超时')return '暂未收到设备信息，请稍后重试';
  if(STATUS[d.id]==='拉取失败')return '更新失败，请重试';
  return t.receivedMs!=null?'设备正在上报信息…':'正在获取设备信息…';
}
function updateReportFeedback(){var el=$('reportFeedback');if(el)el.textContent=reportFeedback(currentDev());}
async function requestDeviceStatus(id){
  var lockedDevice=DEV.find(function(x){return x.id===id;});if(lockedDevice&&typeof ElfShare!=='undefined'&&ElfShare.locked(lockedDevice)){STATUS[id]='';renderList();return false;}
  if(["拉取中","等待设备领取","等待完整上报"].includes(STATUS[id])) return false;
  var device=DEV.find(function(d){return d.id===id;});
  STATUS_SEEN[id]=device && device.last_seen;
  STATUS[id]="拉取中"; renderList(); updateReportFeedback();
  var started=performance.now();
  REQUEST_TIMING[id]={};
  try {
    var result = await readServiceJson(await fetch("/api/devices/request-status", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({device_id:id})}));
    if(!result.ok) throw new Error(result.msg || "请求失败");
    var requestId = result.request && result.request.request_id;
    STATUS[id]="等待设备领取"; renderList(); updateReportFeedback();
    var poll={};
    while(!poll.resultPoll||poll.resultPoll.attempts<150){
      await new Promise(function(resolve){setTimeout(resolve,2000);});
      var state;
      try{state=await readResultJson(poll,'report/'+id+'/'+requestId,'/api/devices/status-request?device_id='+encodeURIComponent(id));}
      catch(error){if(error.stopPolling)throw error;continue;}
      if(!state)continue;
      if(state.request && state.request.request_id===requestId && state.request.received_at && REQUEST_TIMING[id].receivedMs==null){
        REQUEST_TIMING[id].receivedMs=Math.round(performance.now()-started);
        STATUS[id]="等待完整上报"; renderList(); updateReportFeedback();
      }
      if(state.request && state.request.request_id===requestId && state.request.state==="completed") {
        REQUEST_TIMING[id].completedMs=Math.round(performance.now()-started);
        STATUS[id]=""; await loadDevices(); return true;
      }
      if(state.request && state.request.request_id===requestId && state.request.state==="expired") break;
    }
    STATUS[id]="拉取超时";
  } catch(error) { STATUS[id]="拉取失败"; }
  renderList(); updateReportFeedback();
  return false;
}

async function refreshAllDevices(){
  var button=$("refreshDevices");
  button.disabled=true;
  try {
    if(!await loadDevices()) return;
    await Promise.allSettled(DEV.map(function(d){return requestDeviceStatus(d.id);}));
    await loadDevices();
  } finally {button.disabled=false;}
}

function esc(s){
  return String(s||"").replace(/[&<>"']/g, function(c){
    return ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" })[c];
  });
}

function selectDev(id){
  trajectoryLeave();
  selDev = id;
  renderList(); updateReportFeedback();
  renderOps();
  flyTo(id);
  if(selFn==='files')loadFileManagerOnEntry();
  if(selFn==='update')loadReleases();
  if(selFn==='locate'){var history=historyState();if(!history.loaded)queryHistory();else{history.historical=history.events.length>0;renderOps();trajectoryDrawMap(true);}}
}

function initMap(){
  if(map || typeof L === "undefined") return;
  map = L.map("devMap", { zoomControl: true, attributionControl: true }).setView([-33.87, 151.21], 4);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap",
    // OSM 瓦片要求带 Referer；区域安全头把整页策略设为 same-origin，这里只对瓦片放宽到来源域名。
    referrerPolicy: "strict-origin-when-cross-origin"
  }).addTo(map);
  map.on("zoom move", layoutMapMarkers);
}

function deviceColor(id, online){
  var pal = ["#38bdf8","#a78bfa","#f472b6","#34d399","#fbbf24","#fb7185","#22d3ee","#818cf8"];
  var index = DEV.map(function(d){return d.id;}).sort().indexOf(id);
  var c = pal[Math.max(0,index)%pal.length];
  return online ? c : "#64748b";
}
function batteryText(d){
  if(d && d.battery_present===false)return "外接电源";
  return (!d || d.battery==null ? "—" : d.battery+"%") + (d && d.charging===true ? " · 充电中" : "");
}
function battHtml(pct, charging, present){
  if(present===false)return '<span class="mbatt mplug" title="外接电源" role="img" aria-label="外接电源"><svg width="18" height="11" viewBox="0 0 18 11" fill="none" stroke="#cbd5e1" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="#0f172a" d="M12.5 1.5v8H8a4 4 0 0 1 0-8h4.5Z"/><path d="M12.5 3.5h4m-4 4h4M4 5.5H.5"/></svg></span>';
  var p = pct==null || !isFinite(Number(pct)) ? -1 : Math.max(0, Math.min(100, Math.round(Number(pct))));
  var fill = p<0 ? 0 : p;
  var col = p<0 ? "#64748b" : (p<=20 ? "#f87171" : (p<=50 ? "#fbbf24" : "#4ade80"));
  var title = p<0 ? "电量未知" : ("电量 "+p+"%");
  if(charging===true) title += " · 充电中";
  var bolt = charging===true ? '<svg class="mbatt-bolt" viewBox="0 0 10 14" aria-hidden="true"><path d="M6 1 1 8h4l-1 5 5-7H5z"/></svg>' : '';
  return '<span class="mbatt" title="'+title+'"><span class="mbatt-b"><span class="mbatt-l" style="width:'+fill+'%;background:'+col+'"></span>'+bolt+'</span><span class="mbatt-n"></span></span>';
}
function reportTime(d){ return d && (d.last_reported_at || d.last_seen); }
function pinHtml(d, selected){
  var on = d.online && d.enabled!==false;
  var col = deviceColor(d.id, on);
  var seen = sydney(reportTime(d));
  return '<div class="dpin'+(selected?" pin-on":"")+'">'+
    '<div class="dpin-dot" style="background:'+col+';box-shadow:0 0 0 1px #0f172a,0 0 0 2px '+col+'"></div>'+
    '<div class="dpin-card">'+
      '<div class="dpin-name"><span>'+esc(d.name||"")+'</span> '+battHtml(d.battery,d.charging,d.battery_present)+'</div>'+
      '<div class="dpin-time" title="'+esc('数据时间：'+seen+'；服务器接收：'+sydney(d.last_seen))+'">'+esc(seen)+'</div>'+
    '</div></div>';
}

function renderMap(){
  initMap();
  if(!map) return;
  setTimeout(function(){ map.invalidateSize(); }, 50);
  Object.keys(markers).forEach(function(k){ map.removeLayer(markers[k]); });
  Object.keys(circles).forEach(function(k){ map.removeLayer(circles[k]); });
  markers = {}; circles = {};
  var bounds = [];
  var hasIpArea = false;
  markerGroups = markerLocationGroups(DEV.filter(function(d){return d.online && d.loc;}), function(a,b){return map.distance(a,b);});
  for(var i=0;i<DEV.length;i++){
    var d = DEV[i];
    if(!d.online || !d.loc || !isFinite(d.loc.lat) || !isFinite(d.loc.lng)) continue;
    var ll = [d.loc.lat, d.loc.lng];
    var gps = d.loc.source==="gps";
    var acc = Number(d.loc.acc_m);
    if(gps){
      if(!(acc>0) || acc>300) acc = 50;
    } else {
      if(!(acc>0)) acc = 2000;
    }
    var col = deviceColor(d.id, d.online && d.enabled!==false);
    var circ = L.circle(ll, {
      radius: acc,
      color: col,
      weight: gps ? 1 : 2,
      fillColor: col,
      fillOpacity: gps ? 0.16 : 0.2
    }).addTo(map);
    circles[d.id] = circ;
    var tb = circ.getBounds();
    bounds.push(tb.getSouthWest());
    bounds.push(tb.getNorthEast());
    if(!gps) hasIpArea = true;
    (function(id, dev){
      circ.on("click", function(){ selectDev(id); });
      var ic = L.divIcon({
        className: "dpin-wrap",
        html: pinHtml(dev, id===selDev),
        iconSize: [170, 32],
        iconAnchor: [4, 14]
      });
      markers[id] = L.marker(ll, { icon: ic, zIndexOffset: id===selDev ? 600 : 200 })
        .addTo(map).on("click", function(){ selectDev(id); });
    })(d.id, d);
  }
  if(bounds.length && !mapFitted) { map.fitBounds(bounds, { padding: [100,100], maxZoom: hasIpArea ? 14 : 16 }); mapFitted=true; }
  layoutMapMarkers();
  if(trajectoryEvent())trajectoryDrawMap(false);
}

function layoutMapMarkers(){
  if(!map) return;
  markerGroups.forEach(function(group){
    var origin=map.latLngToContainerPoint(group.anchor);
    group.devices.forEach(function(d,index){
      if(!markers[d.id]) return;
      var point=L.point(origin.x,origin.y+(index-(group.devices.length-1)/2)*12);
      markers[d.id].setLatLng(map.containerPointToLatLng(point));
    });
  });
}

function markerLocationGroups(devices, distance){
  var groups = [];
  devices.slice().sort(function(a,b){return a.id.localeCompare(b.id);}).forEach(function(device){
    var loc=device.loc;
    if(loc.lat==null || loc.lng==null || !isFinite(loc.lat) || !isFinite(loc.lng)) return;
    var point=[Number(loc.lat),Number(loc.lng)];
    var group=groups.find(function(candidate){return candidate.devices.every(function(other){
      if(other.loc.source!==loc.source) return false;
      return distance(point,[Number(other.loc.lat),Number(other.loc.lng)]) <= (loc.source==="gps" ? 25 : 1);
    });});
    if(!group){group={anchor:point,devices:[]};groups.push(group);}
    group.devices.push(device);
  });
  return groups;
}

function flyTo(id){
  var d = null;
  for(var i=0;i<DEV.length;i++) if(DEV[i].id===id) d = DEV[i];
  if(!d || !d.loc || !map) { renderMap(); return; }
  renderMap();
  if(d.loc.source==="gps"){
    map.flyTo([d.loc.lat, d.loc.lng], 16, { duration: 0.5 });
  } else if(circles[id]){
    map.fitBounds(circles[id].getBounds(), { padding: [36,36], maxZoom: 14 });
  }
}

function kv(k,v,title){ return '<div class="kv"><div class="k">'+k+'</div><div class="v"'+(title?' title="'+esc(title)+'"':'')+'>'+esc(v)+'</div></div>'; }

function pickFn(id){
  if(selFn!==id)trajectoryLeave();
  selFn = id;
  renderOps();
  if(id==='locate'){var history=historyState();if(history&&!history.loaded)queryHistory();else if(history){history.historical=history.events.length>0;renderOps();trajectoryDrawMap(true);}}
  if(id==='update')loadReleases();
  if(id==='files')loadFileManagerOnEntry();
  if(id==='wifi'&&SYSTEM_TAB!=='账号配置'&&!gatewayDevice(currentDev()))readSystemSettings();
}

function onFnClick(ev){
  var t = ev.target;
  while(t && t !== ev.currentTarget && !t.getAttribute("data-fn")) t = t.parentNode;
  if(!t || !t.getAttribute("data-fn")) return;
  pickFn(t.getAttribute("data-fn"));
}

function gatewayDevice(d){return d&&d.product_id==='elfremote_gateway';}
function gatewayFunctionAvailable(d,key){
  if(!gatewayDevice(d))return true;
  if(key==='model'||key==='locate')return true;
  if(key==='update')return d.can_update===true;
  if(key==='adb')return ['managed_exec_tasks','managed_adb_session','managed_log_tasks','managed_heal_tasks','managed_reboot_tasks','managed_adbd_tasks'].some(function(k){return d[k]===true;});
  if(key==='wifi')return d.managed_wifi_scan_tasks===true||d.managed_wifi_config_tasks===true||d.managed_proxy_tasks===true||!!d.proxy_runtime;
  if(key==='files')return d.managed_file_operations===true;
  if(key==='contacts')return d.managed_contacts_page_v1===true;
  if(key==='lost')return d.managed_lost_message_v1===true;
  return false;
}
function gatewayAlarmHtml(d){
  var pending=d.task&&['play_alarm','stop_alarm'].includes(d.task.type)&&['pending','claimed','running'].includes(d.task.state);
  var playing=d.alarm?.state==='playing',disabled=d.enabled===false||d.managed_alarm_tasks!==true||pending;
  // 灰显原因要区分：停用、离线或尚未上报能力、客户端确实不支持、任务执行中；不能一律说成缺功能。
  var why=d.enabled===false?'设备已停用'
    :(d.managed_alarm_tasks!==true?(d.online?'当前客户端未提供警报能力':'设备离线，能力以最近一次上报为准')
    :(pending?'警报任务执行中':''));
  return ['PTT','电话','麦克风','拍照','录像'].map(function(label){return '<button type="button" disabled>'+label+'</button>';}).join('')+'<button type="button" class="'+(playing?'active':'')+'" aria-pressed="'+playing+'" title="'+esc(why||(playing?'停止警报':'播放警报'))+'" onclick="enqueueRepair(\''+(playing?'stop_alarm':'play_alarm')+'\')"'+(disabled?' disabled':'')+'>'+(playing?'停止警报':'警报')+'</button>';
}
function renderOps(){
  renderRemoteConsole();
  var box = $("devOps");
  var d = currentDev();
  var dis = d ? "" : " disabled";
  var bat = batteryText(d);
  var net = !d ? "—" : (d.network==="wifi" ? "Wi-Fi" : (d.network==="cellular" ? "移动数据" : (d.network==="ethernet" ? "有线网络" : "未知")));
  var src = d && d.loc ? locLabel(d.loc.source) : "—";
  if(d && d.loc && d.loc.source==="gps" && d.loc.lat!=null && d.loc.lng!=null && isFinite(Number(d.loc.lat)) && isFinite(Number(d.loc.lng))) {
    src = "GPS · " + Number(d.loc.lat).toFixed(6) + " · " + Number(d.loc.lng).toFixed(6);
  } else if(d && d.loc) {
    src = ({ip:"IP",wifi:"Wi-Fi",cell:"Cell",network:"Wi-Fi / Cell"})[d.loc.source] || locLabel(d.loc.source);
    if(Number(d.loc.acc_m)>0) src += " · " + Math.round(Number(d.loc.acc_m)) + "m";
  }
  // 设备明确报了定位不可用时，显示原因而不是退回 IP 的大致区域：
  // 后者会让人以为只是还没定到，实际是关了开关或没给权限，两者要做的事完全不同。
  var locState = d && d.location_state;
  var locTip = locationStateTip(locState);
  if(locState && LOCATION_REASON_TEXT[locState.reason]) src = LOCATION_REASON_TEXT[locState.reason];
  var shell = !d ? "—" : ((uiOf() && uiOf().adb && uiOf().adb.connected) ? "已连接" : "未连接");
  var h = "";
  h += '<div class="ops-head"><div class="ops-head-left"><h3>功能设置</h3>';
  if(d) h += '<span class="muted">'+esc(d.name)+" · "+esc(d.model_name||modelName(d.model_id))+"</span>"+(typeof ElfShare!=='undefined'?ElfShare.lockedNotice(d):'')+mcpNotice(d);
  else h += '<span class="muted">请先从左侧选择设备，或点「添加设备」</span>';
  h += '<span id="reportFeedback" class="report-feedback" role="status">'+esc(reportFeedback(d))+'</span>';
  h += '</div><div class="ops-head-actions">';
  h += mcpButton(d);
  if(typeof ElfShare!=='undefined')h += ElfShare.button(d);
  h += '<button class="device-action action-edit" onclick="openEdit()"'+dis+'>编辑</button>';
  if(d && d.enabled===false) h += '<button class="device-action action-enable" onclick="setEnabled(true)">启用</button>';
  else h += '<button class="device-action action-disable" onclick="setEnabled(false)"'+dis+'>停用</button>';
  if(d && d.paired===false) h += '<button class="device-action action-pair" onclick="openPairSelected()">立即配对</button>';
  else h += '<button class="device-action action-unpair" onclick="delDev()"'+dis+'>解除配对</button>';
  h += "</div></div>";
  h += '<div class="ops-grid">';
  h += kv(d && d.battery_present===false ? "供电" : "电量", bat);
  h += kv("网络", net);
  h += kv("IP & MAC", (d && d.ip ? d.ip : "—") + " / " + (d && d.mac ? d.mac : "未获取"));
  h += kv("定位", src, locTip);
  h += kv("系统", d && d.os_version ? d.os_version : "—");
  h += '<div class="kv"><div class="k">客户端版本</div><div class="v">'+esc(d?managerLabel(d):'—')+(d&&d.update_available===true?'<button type="button" class="traffic-link" style="margin-left:8px" onclick="pickFn(\'update\')">更新</button>':'')+'</div></div>';
  h += kv("最后上报", d ? sydney(reportTime(d)) : "—", d ? '数据时间；服务器接收：'+sydney(d.last_seen) : '');
  h += kv("远程ADB", shell);
  h += "</div>";
  h += '<div class="fn-menu" onclick="onFnClick(event)">';
  for(var i=0;i<FN_ITEMS.length;i++){
    var it = FN_ITEMS[i];
    h += '<button type="button" class="fn-btn'+(selFn===it[0]?" on":"")+'" data-fn="'+it[0]+'">';
    h += '<svg class="fn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+it[2]+"</svg>";
    h += "<span>"+it[1]+"</span></button>";
  }
  h += "</div>";
  h += '<div class="fn-page">'+fnPageHtml()+"</div>";
  disposeAdbView();box.innerHTML = h;
  terminalBind();bindAdbView();if(typeof ElfDesktop!=='undefined')ElfDesktop.mount(currentDev());adbAutoObserve();
}

function fnPageHtml(){
  var dis = gatewayFunctionAvailable(currentDev(),selFn)?disAttr():' disabled';
  if(selFn==="update") return pageUpdate(dis);
  if(selFn==="wifi") return pageSystem(dis);
  if(selFn==="contacts") return functionSection('联系人管理',pageContacts(dis));
  if(selFn==="locate") return pageLocate(dis);
  if(selFn==="files") return pageFiles();
  if(selFn==="lost") return pageLost(dis);
  if(selFn==="model") return pageModel();
  return pageAdb(dis);
}

function functionSection(title,content){
  return '<section class="function-section"><h4>'+esc(title)+'</h4><div class="function-content">'+content+'</div></section>';
}
function powerOptions(value){
  return [['auto','自动识别'],['battery','电池设备'],['external','外接电源']].map(function(p){return '<option value="'+p[0]+'"'+(value===p[0]?' selected':'')+'>'+p[1]+'</option>';}).join('');
}
// 客户端管理是机型管理下的子项，不是并列的顶级功能：它管的是「某个机型跑哪一版客户端」，
// 归属上属于机型，单独占一个顶级入口会让功能条越来越长而语义反而更散。
var MODEL_TAB='机型管理';
function selectModelTab(tab){MODEL_TAB=tab;renderOps();if(tab==='客户端管理'&&CLIENT_RELEASES.rows===null)releaseLoad();}
function pageModel(){
  // 左栏就是这一节的标题列。第一项「机型管理」既是本节名字也是默认内容（型号列表），
  // 客户端管理挂在它下面。不要再套一层同名的子项——那会变成机型管理里又有一个机型管理。
  var tabs=['机型管理','客户端管理'];
  if(tabs.indexOf(MODEL_TAB)<0)MODEL_TAB=tabs[0];
  var nav='<nav class="function-nav" aria-label="机型管理分类">'
    +tabs.map(function(k){return '<button class="btn-gray'+(MODEL_TAB===k?' active':'')+'" aria-pressed="'+(MODEL_TAB===k)+'" onclick="selectModelTab(&quot;'+k+'&quot;)">'+k+'</button>';}).join('')
    +'</nav>';
  var body=MODEL_TAB==='客户端管理'?pageReleases():pageModelList();
  return '<section class="function-section">'+nav+'<div class="function-content">'+body+'</div></section>';
}
function pageModelList(){
  var h='<div class="ops-actions"><input id="mName" class="inp" placeholder="型号名称"><input id="mNote" class="inp" placeholder="备注"><select id="mPower" class="inp" style="width:auto;min-width:112px;min-height:32px;padding:5px 9px" aria-label="供电方式">'+powerOptions('auto')+'</select><button class="btn-green" onclick="addModel()">添加型号</button></div><div class="function-table"><table><thead><tr><th>型号</th><th>备注</th><th>供电方式</th><th>操作</th></tr></thead><tbody>';
  MODELS.forEach(function(m,i){h+='<tr><td>'+esc(m.name)+'</td><td>'+esc(m.note||'—')+'</td><td><select class="inp" style="width:auto;min-width:112px;min-height:32px;padding:5px 9px" aria-label="'+esc(m.name)+'供电方式" onchange="setModelPower(MODELS['+i+'].id,this.value)">'+powerOptions(m.power_type||'auto')+'</select></td><td><button class="btn-gray" onclick="editModel(MODELS['+i+'].id)">编辑</button> <button class="btn-gray" onclick="delModel(MODELS['+i+'].id)">删除</button></td></tr>';});
  return h+(MODELS.length?'':'<tr><td colspan="4" class="muted">暂无型号</td></tr>')+'</tbody></table></div>';
}
function setModelPower(id,value){
  var m=MODELS.find(function(row){return row.id===id;});if(!m)return;
  fetch('/api/device-models',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:m.id,name:m.name,note:m.note||'',icon:m.icon||'',power_type:value})})
  .then(function(r){return r.json();}).then(function(d){if(!d.ok)throw Error(d.msg||'保存失败');MODELS=d.models;loadDevices();})
  .catch(function(e){alert(e.message);renderOps();});
}
var MAINTENANCE_RUN={};
var MAINTENANCE_CAPS={configure_zello:'managed_zello_account',configure_sip:'managed_sip_account',get_file:'managed_file_return',send_file:'managed_file_tasks',pull_logs:'managed_log_tasks',heal_network:'managed_heal_tasks',reboot:'managed_reboot_tasks',restart_adbd:'managed_adbd_tasks',configure_proxy:'managed_proxy_tasks',start_proxy:'managed_proxy_tasks',stop_proxy:'managed_proxy_tasks',test_proxy:'managed_proxy_tasks'};
function maintenanceAvailable(d,type){
  if(!d || d.enabled===false || (MAINTENANCE_RUN[d.id] && MAINTENANCE_RUN[d.id].pending))return false;
  if(typeof ElfShare!=='undefined'&&ElfShare.locked(d))return false;
  if(d.status_only && d[MAINTENANCE_CAPS[type]]!==true)return false;
  var t=d.task,expires=t && (Number(t.expires_at)||Date.parse(t.expires_at));
  return !(t && ['pending','claimed','running'].includes(t.state) && !(Number.isFinite(expires)&&Date.now()>=expires));
}
function pageAdb(dis){
  var d=currentDev(),u=uiOf(),t=d&&d.task?d.task:{},r=['root_exec','file_manage','send_file','get_file','configure_sip','configure_zello'].includes(t.type)?{}:t.result||{};
  var ready=!!(d&&d.managed_exec_tasks),blocked=!!(dis||!ready||(u&&u.shell.pending));
  var run= d && MAINTENANCE_RUN[d.id];
  var st=run?(run.pending?'下发中':run.error?'下发失败':run.id===t.id?(t.label||t.state||''):''):'';
  var h = '<span class="terminal-actions">';
  h += typeof ElfDesktop!=='undefined'?ElfDesktop.button(d):'<button class="btn-gray" disabled>远程桌面</button>';
  h += '<button class="'+(maintenanceAvailable(d,'pull_logs')?'btn-green':'btn-gray')+'" onclick="enqueueRepair(\'pull_logs\')"'+(maintenanceAvailable(d,'pull_logs')?'':' disabled')+'>拉取日志</button>';
  h += '<button class="'+(maintenanceAvailable(d,'heal_network')?'btn-green':'btn-gray')+'" onclick="enqueueRepair(\'heal_network\')"'+(maintenanceAvailable(d,'heal_network')?'':' disabled')+'>强制自愈</button>';
  h += '<button class="'+(maintenanceAvailable(d,'reboot')?'btn-green':'btn-gray')+'" onclick="enqueueRepair(\'reboot\')"'+(maintenanceAvailable(d,'reboot')?'':' disabled')+'>受控重启</button>';
  h += '<button class="'+(maintenanceAvailable(d,'restart_adbd')?'btn-green':'btn-gray')+'" onclick="enqueueRepair(\'restart_adbd\')"'+(maintenanceAvailable(d,'restart_adbd')?'':' disabled')+'>重启adbd</button>';
  h += '</span>';

  var observingShell=d&&typeof ElfShare!=='undefined'&&ElfShare.locked(d);
  var lines=observingShell?observedShellLines(d):(u?u.shell.lines:[]), output=observingShell?'':esc(r.text||'');
  if(observingShell)blocked=true;
  for(var i=0;i<lines.length;i++) output+='<span class="adb-'+esc(lines[i].k)+'">'+esc(lines[i].t)+'\n</span>';
  if(!output)output='<span class="adb-sys">'+(ready?'等待输入命令':'客户端维护核心未就绪')+'</span>';
  var left='<section class="monitor"><h4 class="monitor-heading"><span class="terminal-title">通用终端'+(observingShell?'（旁观）':'')+'</span>'+h+'</h4><pre class="adb-term task-result" id="taskOut">'+output+'</pre>';
  left+='<div class="adb-row"><span class="adb-prompt">shell&gt;</span><input id="shellCmd" class="inp adb-cmd" autocomplete="off" spellcheck="false" placeholder="pm list packages"'+(blocked?' disabled':'')+'>';
  left+='<button class="btn-green" onclick="shellSend()"'+(blocked?' disabled':'')+'>发送</button>';
  if(u&&u.shell.pending)left+='<button class="btn-gray" onclick="cancelCommand()"'+(u.shell.cancelRequested?' disabled':'')+'>'+(u.shell.cancelRequested?'停止中':'停止')+'</button>';
  left+='</div></section>';
  var foot='';
  if(st)foot+='<span class="maintenance-status'+(run.id===t.id && t.state==='success'?' maintenance-success':'')+'" role="status">'+esc(st)+'</span>';
  if(t.type==='send_file')foot+='<a class="log-download" href="#" onclick="openSendFile();return false">'+esc(t.detail||'等待设备接收文件')+'</a>';
  if(t.type==='get_file')foot+='<a class="log-download" href="#" onclick="openReturnFile();return false">'+esc(t.state==='success'?'下载文件':t.detail||'等待设备取回文件')+'</a>';
  if(d&&r.artifact)foot+='<a class="log-download" href="/api/elfremote/task-log?device_id='+encodeURIComponent(d.id)+'&amp;task_id='+encodeURIComponent(t.id)+'">下载日志 · '+(r.artifact.bytes/1000).toFixed(1)+' KB</a>';
  var adb=u?u.adb:{connected:false,lines:[]},on=adb.connected,observing=!!adb.observing;
  var right='<section class="monitor"><h4 class="monitor-heading"><span>ADB终端'+(observing?'（旁观）':'')+'</span>';
  if(d&&d.share_locked===true&&typeof ElfShare!=='undefined'&&ElfShare.locked(d))right+='<button class="btn-gray" disabled>'+(observing?'旁观中':d.adb_observable?'连接中':'用户未开ADB')+'</button></h4>';
  else right+='<button class="'+(on?'btn-red':'btn-green')+(adb.connecting?' adb-connecting':'')+'" onclick="'+(on?'adbDisconnect()':'adbConnect()')+'"'+(!d||adb.connecting||(!on&&(d.enabled===false||!d.managed_adb_session||d.share_locked===true))?' disabled':'')+'>'+(on?'断开ADB':adb.connecting?'连接中':'连接ADB')+'</button></h4>';
  right+='<div class="adb-box"><div class="adb-term" id="adbTerm" style="padding:8px;overflow:hidden">'+(on?'ADB 已连接':'ADB 未连接')+'</div>';
  right+='<div class="adb-row"><span class="adb-prompt">adb&gt;</span><input id="adbCmd" class="inp adb-cmd" placeholder="输入命令，例如 pwd"'+(!on?' disabled':'')+'><button class="'+(on?'btn-green':'btn-gray')+'" onclick="adbSendCommand()"'+(!on?' disabled':'')+'>发送</button><button class="'+(on?'btn-red':'btn-gray')+'" onclick="adbInterrupt()"'+(!on?' disabled':'')+'>中断</button></div></div></section>';
  return '<div class="monitor-grid">'+left+right+'</div>'+(foot?'<div class="terminal-status">'+foot+'</div>':'');
}

var FILE_SEND={},FILE_VIEW='',FILE_POLL=null;
function fileSendMessage(state,text){state.message=text;if(FILE_VIEW===state.device_id&&$('fileStatus'))$('fileStatus').textContent=text;}
function closeSendFile(){hide('fileSendWrap');clearTimeout(FILE_POLL);FILE_VIEW='';}
function openSendFile(){
  var d=currentDev();if(!d)return;
  if(!$('fileSendWrap')){var wrap=document.createElement('div');wrap.id='fileSendWrap';wrap.className='file-send-wrap';wrap.onclick=function(e){if(e.target===wrap)closeSendFile();};document.body.appendChild(wrap);}
  FILE_VIEW=d.id;
  var state=FILE_SEND[d.id]||(FILE_SEND[d.id]={device_id:d.id,message:''});
  if(d.task&&d.task.type==='send_file'&&!state.task_id)state.task_id=d.task.id;
  $('fileSendWrap').innerHTML='<div class="file-send-dialog"><div class="traffic-header"><h3>发送文件</h3><button class="btn-close" onclick="closeSendFile()" aria-label="关闭发送文件">&times;</button></div><div class="file-send-fields"><label>选择文件<input id="sendFilePick" type="file" onchange="pickSendFile()"'+(state.busy?' disabled':'')+'></label><label>设备保存路径<input id="sendFilePath" class="inp" placeholder="/sdcard/Download/文件名" value="'+esc(state.path||'')+'"'+(state.busy?' disabled':'')+'></label><div class="file-options"><label><input id="sendFileCell" type="checkbox"'+(state.cellular?' checked':'')+(state.busy?' disabled':'')+'>允许本次使用移动数据</label><label><input id="sendFileOverwrite" type="checkbox"'+(state.overwrite?' checked':'')+(state.busy?' disabled':'')+'>替换同名文件（保留原件）</label></div><div class="ops-actions"><button id="sendFileStart" class="btn-green" onclick="startSendFile()"'+(state.busy?' disabled':'')+'>发送</button><button class="btn-gray" onclick="stopSendFile()">停止</button></div><p id="fileStatus" role="status">'+esc(state.message||'默认通过 Wi-Fi 接收文件')+'</p></div></div>';
  if($('sendFileCell'))$('sendFileCell').closest('label').remove();
  if(!state.message)$('fileStatus').textContent='等待发送文件';
  show('fileSendWrap');if(state.task_id)pollSendFile(state);
}
var FILE_RETURN={};
var RETURN_CLEANUP_BUSY=false,RETURN_CLEANUP_MEMORY=[];
function returnCleanupQueue(){try{var data=JSON.parse(localStorage.getItem('elf-return-cleanup-v1')||'[]');if(Array.isArray(data))RETURN_CLEANUP_MEMORY=data.filter(function(x){return x&&typeof x.device_id==='string'&&typeof x.task_id==='string'&&Number.isSafeInteger(x.size)&&x.size>=0&&/^[a-f0-9]{64}$/.test(x.sha256||'')&&Number.isFinite(x.created_at)&&Number.isFinite(x.retry_at);});}catch(_){}return RETURN_CLEANUP_MEMORY;}
function saveReturnCleanupQueue(data){RETURN_CLEANUP_MEMORY=data;try{localStorage.setItem('elf-return-cleanup-v1',JSON.stringify(data));}catch(_){}}
function queueReturnCleanup(item){var list=returnCleanupQueue().filter(function(x){return x.device_id!==item.device_id||x.task_id!==item.task_id;});list.push(Object.assign({created_at:Date.now(),retry_at:0},item));saveReturnCleanupQueue(list);}
async function retryReturnCleanups(){
  if(RETURN_CLEANUP_BUSY)return;var now=Date.now(),list=returnCleanupQueue().filter(function(x){return x.created_at+7*86400000>now;});saveReturnCleanupQueue(list);
  var due=list.filter(function(x){return x.retry_at<=now;}).slice(0,4);if(!due.length)return;RETURN_CLEANUP_BUSY=true;
  try{for(var item of due){var remove=false,next=Date.now()+60000;try{var response=await fetch('/api/elfremote/file-return/received?'+new URLSearchParams({device_id:item.device_id,task_id:item.task_id}),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({size:item.size,sha256:item.sha256}),signal:AbortSignal.timeout(20000)});var r=await readServiceJson(response);remove=r.ok===true;}catch(e){next=Math.max(next,Number(e.retryAt)||0,Date.now()+(Number(e.retryAfter)||0));}
    var current=returnCleanupQueue().filter(function(x){return !remove||x.device_id!==item.device_id||x.task_id!==item.task_id;});current.forEach(function(x){if(x.device_id===item.device_id&&x.task_id===item.task_id)x.retry_at=next;});saveReturnCleanupQueue(current);
  }}finally{RETURN_CLEANUP_BUSY=false;}
}
function returnUrl(s){return '/api/elfremote/file-return?'+new URLSearchParams({device_id:s.device_id,task_id:s.task_id,download:'1'});}
function openReturnFile(){
  var d=currentDev();if(!d||!d.managed_file_return)return;
  if(!$('fileSendWrap'))openSendFile();clearTimeout(FILE_POLL);FILE_VIEW=d.id;
  var s=FILE_RETURN[d.id]||(FILE_RETURN[d.id]={device_id:d.id,path:'',message:''});
  if(d.task&&d.task.type==='get_file'&&!s.task_id){s.task_id=d.task.id;s.path=d.task.params.path;s.cellular=d.task.params.allow_cellular;s.busy=['pending','claimed','running'].includes(d.task.state);}
  $('fileSendWrap').innerHTML='<div class="file-send-dialog"><div class="traffic-header"><h3>取回文件</h3><button class="btn-close" onclick="closeSendFile()" aria-label="关闭取回文件">&times;</button></div><div class="file-send-fields"><label>设备文件路径<input class="inp" id="returnFilePath" value="'+esc(s.path)+'" placeholder="/sdcard/Download/文件名"'+(s.busy?' disabled':'')+'></label><div class="file-options"><label><input type="checkbox" id="returnFileCell"'+(s.cellular?' checked':'')+(s.busy?' disabled':'')+'>允许本次使用移动数据</label></div><div class="ops-actions"><button class="btn-green" id="returnFileStart" onclick="startReturnFile()"'+(s.busy?' disabled':'')+'>取回</button><button class="btn-gray" onclick="cancelReturnFile()">停止</button></div><p id="returnFileStatus" role="status">'+esc(s.message||'默认通过 Wi-Fi 取回文件')+'</p><a id="returnFileDownload" class="log-download" style="display:none">下载文件</a></div></div>';
  show('fileSendWrap');if(s.task_id)pollReturnFile(s);
}

var FILE_MANAGER={};
function fileManagerState(){
  var d=currentDev();if(!d)return null;
  return FILE_MANAGER[d.id]||(FILE_MANAGER[d.id]={device_id:d.id,path:'/sdcard/Download',entries:[],offset:0,total:0,next:-1,selected:[],message:'',busy:false,loaded:false});
}
function fileManagerVisible(s){return selFn==='files'&&selDev===s.device_id&&$('fileManagerPanel');}
function fileManagerChild(s,name){return s.path.replace(/\/$/,'')+'/'+name;}
function fileManagerDevice(s){return DEV.find(function(d){return d.id===s.device_id;});}
function fileManagerSelected(s){return s.entries.filter(function(e){return Array.isArray(s.selected)&&s.selected.includes(e.name);});}
function fileManagerSize(n){n=Number(n)||0;var u=['B','KB','MB','GB'],i=0;while(n>=1000&&i<3){n/=1000;i++;}return (i?n.toFixed(1):n)+' '+u[i];}
function fileManagerType(e){
  if(e.link)return '符号链接';if(e.directory)return '文件夹';
  var ext=e.name.split('.').pop().toLowerCase(),type={apk:'安卓应用',zip:'压缩文件',gz:'压缩文件',rar:'压缩文件','7z':'压缩文件',jpg:'图片',jpeg:'图片',png:'图片',webp:'图片',mp4:'视频',mkv:'视频',mp3:'音频',wav:'音频',ogg:'音频',txt:'文本文件',log:'日志文件',json:'JSON 文件',xml:'XML 文件',pdf:'PDF 文档'}[ext];
  return type||(e.name.includes('.')?ext.toUpperCase()+' 文件':'文件');
}
function fileManagerPermissions(e){
  if(!Number.isInteger(e.mode))return '—';
  var text='',chars='rwx';for(var i=8;i>=0;i--)text+=(e.mode&(1<<i))?chars[(8-i)%3]:'-';
  if(e.mode&2048)text=text.slice(0,2)+((e.mode&64)?'s':'S')+text.slice(3);
  if(e.mode&1024)text=text.slice(0,5)+((e.mode&8)?'s':'S')+text.slice(6);
  if(e.mode&512)text=text.slice(0,8)+((e.mode&1)?'t':'T');
  return text+' ('+e.mode.toString(8)+')';
}
function fileManagerTime(ms){return ms>0?new Intl.DateTimeFormat('sv-SE',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(ms)):'—';}
function loadFileManagerOnEntry(){var s=fileManagerState(),d=currentDev();if(s&&typeof ElfShare!=='undefined'&&ElfShare.locked(d)){if(!s.loaded){s.message='旁观中：只显示已返回的目录数据，不向设备发任务';renderFileManager(s);}return;}if(s&&d.managed_file_operations&&!s.busy&&!s.loaded)fileManagerLoad(s.path,0);}
function pageFiles(){var s=fileManagerState();return s?'<div id="fileManagerPanel" class="file-manager-page">'+fileManagerHtml(s)+'</div>':'<p class="muted">请先选择设备</p>';}
function fileManagerRows(s){
  return s.entries.map(function(e,i){var selected=Array.isArray(s.selected)&&s.selected.includes(e.name);
    return '<tr'+(selected?' class="selected"':'')+'><td class="file-select"><input type="checkbox" aria-label="选择 '+esc(e.name)+'" onchange="fileManagerSelect('+i+',this.checked)"'+(selected?' checked':'')+(s.busy?' disabled':'')+'></td><td class="file-name"><a href="#" onclick="fileManagerPick('+i+');return false" title="'+esc(e.name)+'"><span class="file-entry-icon '+(e.directory?'folder':'document')+'" aria-hidden="true"></span><span>'+esc(e.name)+'</span></a></td><td class="file-size">'+(e.directory?'—':fileManagerSize(e.bytes))+'</td><td class="file-type">'+esc(fileManagerType(e))+'</td><td class="file-modified">'+fileManagerTime(e.modified_ms)+'</td><td class="file-permissions" title="'+(Number.isInteger(e.uid)?'UID '+e.uid+' / GID '+e.gid:'')+'">'+fileManagerPermissions(e)+'</td></tr>';
  }).join('');
}
function fileManagerHtml(s){
  var d=fileManagerDevice(s),disabled=s.busy||!d||!d.managed_file_operations||d.enabled===false||(typeof ElfShare!=='undefined'&&ElfShare.locked(d))?' disabled':'',picked=fileManagerSelected(s),selection=disabled||(!picked.length?' disabled':'');
  var h='<div class="file-manager-toolbar"><button class="btn-green" onclick="fileManagerSend()"'+(s.busy||!maintenanceAvailable(d,'send_file')?' disabled':'')+'>发送文件</button><button class="btn-green" onclick="fileManagerTake()"'+(selection||!d.managed_file_return?' disabled':'')+'>取回文件</button><span class="file-toolbar-divider"></span>';
  [['mkdir','新建文件夹'],['copy','复制'],['move','移动'],['rename','改名'],['delete','删除']].forEach(function(a){var off=a[0]==='mkdir'?disabled:selection;if(a[0]==='rename'&&picked.length!==1)off=' disabled';if(a[0]==='delete'&&!d.managed_file_delete)off=' disabled';h+='<button class="'+(a[0]==='delete'?'file-delete':'file-tool')+'" onclick="fileManagerAction(\''+a[0]+'\')"'+off+'>'+a[1]+'</button>';});
  h+='<span class="file-manager-count">共 '+s.total+' 项'+(picked.length?' · 已选 '+picked.length+' 项':'')+'</span></div>';
  h+='<div class="file-manager-path"><button class="file-tool" onclick="fileManagerUp()"'+disabled+'>上一级</button><input id="fileManagerPath" class="inp" aria-label="设备目录" value="'+esc(s.pathDraft||s.path)+'" oninput="fileManagerState().pathDraft=this.value" onkeydown="if(event.key===\'Enter\')fileManagerLoad()"'+disabled+'><button class="file-tool" onclick="fileManagerLoad()"'+disabled+'>刷新</button></div>';
  h+='<table class="file-manager-table"><thead><tr><th class="file-select"><input type="checkbox" aria-label="选择本页全部文件" onchange="fileManagerSelectAll(this.checked)"'+(s.entries.length&&picked.length===s.entries.length?' checked':'')+disabled+'></th><th>名称</th><th class="file-size">大小</th><th class="file-type">类型</th><th class="file-modified">修改时间</th><th class="file-permissions">权限</th></tr></thead><tbody>'+fileManagerRows(s)+(s.entries.length?'':'<tr><td colspan="6" class="file-empty">'+(s.busy?'正在读取目录':s.loaded?'此目录为空':'尚未读取目录')+'</td></tr>')+'</tbody></table>';
  h+='<div class="file-manager-footer"><div class="file-operation-status'+(s.error?' error':s.done?' success':'')+'" role="status"><span id="fileManagerStatus">'+esc(s.message||'')+'</span>'+(s.progress!=null?'<progress max="100" value="'+s.progress+'" aria-label="文件传输进度"></progress>':'')+(s.busy&&s.cancellable?'<button class="file-tool" onclick="fileManagerCancel()">取消</button>':'')+'</div><div class="file-manager-pagination"><span>第 '+(Math.floor(s.offset/12)+1)+' 页 / 共 '+Math.max(1,Math.ceil(s.total/12))+' 页</span><button class="file-tool" onclick="fileManagerPage(-1)"'+(disabled||s.offset===0?' disabled':'')+'>上一页</button><button class="file-tool" onclick="fileManagerPage(1)"'+(disabled||s.next<0?' disabled':'')+'>下一页</button></div></div>';
  return h;
}
function renderFileManager(s){if(fileManagerVisible(s))$('fileManagerPanel').innerHTML=fileManagerHtml(s);}
function fileManagerStatus(s,message,progress){var next=progress==null?null:Math.min(99,Math.max(0,Math.floor(progress)));if(s.message===message&&s.progress===next)return;s.message=message;s.progress=next;renderFileManager(s);}
function fileManagerSelect(i,on){var s=fileManagerState(),e=s&&s.entries[i];if(!e||s.busy)return;if(on&&!s.selected.includes(e.name))s.selected.push(e.name);if(!on)s.selected=s.selected.filter(function(n){return n!==e.name;});renderFileManager(s);}
function fileManagerSelectAll(on){var s=fileManagerState();if(s&&!s.busy){s.selected=on?s.entries.map(function(e){return e.name;}):[];renderFileManager(s);}}
function fileManagerPick(i){var s=fileManagerState(),e=s&&s.entries[i];if(!e||s.busy)return;if(e.directory&&!e.link)fileManagerLoad(fileManagerChild(s,e.name),0);else fileManagerSelect(i,!s.selected.includes(e.name));}
function fileManagerUp(){var s=fileManagerState();if(s&&!s.busy)fileManagerLoad(s.path.replace(/\/$/,'').replace(/\/[^/]*$/,'')||'/',0);}
function fileManagerPage(direction){var s=fileManagerState();if(s&&!s.busy)fileManagerLoad(s.path,direction>0?s.next:Math.max(0,s.offset-12));}
function fileManagerCheck(s){if(s.cancelled)throw Error('已取消');}
async function fileManagerWait(s,id,progress,timeout){
  s.task_id=id;
  if(s.cancelled)await fileApi('/api/elfremote/task',{device_id:s.device_id,action:'cancel',task_id:id});
  for(var started=Date.now();Date.now()-started<(timeout||86400000);){
    fileManagerCheck(s);
    try{
      var reply=await readWatchedTask(s,s.device_id,id),t=reply&&reply.task;
      if(t){
        if(t.state==='success'){s.task_id='';return t;}
        if(['failed','expired','rejected','cancelled'].includes(t.state)){s.task_id='';throw Object.assign(Error(t.detail||'文件操作未完成'),{stopPolling:true});}
        if(progress)progress(t);
      }
    }catch(e){if(e.stopPolling)throw e;fileManagerStatus(s,'连接中断，正在重试');}
    await new Promise(function(resolve){setTimeout(resolve,2500);});
  }
  throw Error('等待设备完成超时');
}
async function fileManagerTask(s,params){
  fileManagerCheck(s);
  var x=await fileApi('/api/elfremote/task',{device_id:s.device_id,type:'file_manage',id:'files-'+crypto.randomUUID(),params:params});
  var t=await fileManagerWait(s,x.task.id,null,180000);
  if(!t.result||t.result.truncated)throw Error('文件结果不完整');
  return JSON.parse(t.result.text);
}
async function fileManagerRead(s,path,offset){
  var r=await fileManagerTask(s,{action:'list',path:path,offset:offset||0});
  return r;
}
async function fileManagerRefresh(s,path,offset){
  var r=await fileManagerRead(s,path,offset);
  if(offset>=r.total&&offset>0)return fileManagerRefresh(s,path,Math.max(0,Math.ceil(r.total/12)-1)*12);
  s.path=r.path;s.pathDraft='';s.loaded=true;s.entries=r.entries;s.total=r.total;s.next=r.next;s.offset=offset;s.selected=[];
}
async function fileManagerLoad(path,offset){
  var lockedFm=fileManagerState();if(lockedFm&&typeof ElfShare!=='undefined'&&ElfShare.locked(fileManagerDevice(lockedFm))){lockedFm.message='旁观中：不向设备发任务';renderFileManager(lockedFm);return;}
  var s=fileManagerState();if(!s||s.busy)return;
  path=typeof path==='string'?path:$('fileManagerPath').value.trim();offset=Number.isInteger(offset)&&offset>=0?offset:0;
  s.busy=true;s.cancelled=false;s.error=false;s.done=false;fileManagerStatus(s,'正在读取目录');
  try{await fileManagerRefresh(s,path,offset);s.message='';}catch(e){s.message=e.message;s.error=true;}finally{s.busy=false;renderFileManager(s);}
}
function fileManagerBegin(s){s.busy=true;s.cancelled=false;s.error=false;s.done=false;s.cancellable=true;s.conflict=null;s.task_id='';}
async function fileManagerEnd(s,message,error){
  s.progress=null;s.cancellable=false;
  if(!error){try{await fileManagerRefresh(s,s.path,s.offset);}catch(e){message+=' · 目录刷新失败';}}
  s.busy=false;s.done=!error;s.error=!!error;s.message=error?error.message:message;renderFileManager(s);
}
async function fileManagerCancel(){var s=fileManagerState();if(!s||!s.busy)return;s.cancelled=true;if(s.abort)s.abort.abort();if(s.task_id)try{await fileApi('/api/elfremote/task',{device_id:s.device_id,action:'cancel',task_id:s.task_id});}catch(e){s.message='取消请求未送达：'+e.message;renderFileManager(s);}}
function fileManagerDialog(title,body){
  var wrap=document.createElement('div');wrap.className='file-send-wrap file-operation-dialog';wrap.style.display='flex';
  wrap.innerHTML='<div class="file-send-dialog"><div class="traffic-header"><h3>'+esc(title)+'</h3><button class="btn-close" aria-label="关闭">&times;</button></div><div class="file-send-fields">'+body+'</div></div>';
  document.body.appendChild(wrap);return wrap;
}
function fileManagerName(title,initial){return new Promise(function(resolve){
  var w=fileManagerDialog(title,'<input class="inp" aria-label="名称" value="'+esc(initial||'')+'"><div class="ops-actions"><button class="btn-green">确定</button><button class="file-tool">取消</button></div>'),input=w.querySelector('input');
  function finish(value){w.remove();resolve(value);}
  w.querySelector('.btn-close').onclick=function(){finish(null);};w.querySelector('.file-tool').onclick=function(){finish(null);};w.onclick=function(e){if(e.target===w)finish(null);};
  w.querySelector('.btn-green').onclick=function(){var name=input.value.trim();if(!name||name==='.'||name==='..'||/[\/\\\x00-\x1f]/.test(name)){input.setCustomValidity('请输入不含路径分隔符的名称');input.reportValidity();return;}finish(name);};
  input.oninput=function(){input.setCustomValidity('');};input.onkeydown=function(e){if(e.key==='Enter')w.querySelector('.btn-green').click();};input.focus();input.select();
});}
function fileManagerConflict(s,name){if(s.conflict)return Promise.resolve(s.conflict);return new Promise(function(resolve){
  var w=fileManagerDialog('同名文件','<div>'+esc(name)+' 已存在</div><label><input type="checkbox"> 对本批次应用</label><div class="file-conflict-actions"><button class="file-tool" data-choice="replace">覆盖</button><button class="file-tool" data-choice="skip">跳过</button><button class="btn-green" data-choice="rename">保留两份</button></div>');
  function finish(choice){if(w.querySelector('input').checked)s.conflict=choice;w.remove();resolve(choice);}
  w.querySelectorAll('[data-choice]').forEach(function(b){b.onclick=function(){finish(b.dataset.choice);};});w.querySelector('.btn-close').onclick=function(){finish('cancel');};w.onclick=function(e){if(e.target===w)finish('cancel');};
});}
function fileManagerAlternative(name,number){var at=name.lastIndexOf('.');return at>0?name.slice(0,at)+' ('+number+')'+name.slice(at):name+' ('+number+')';}
async function fileManagerAll(s,path){var out=[],offset=0;for(;;){var r=await fileManagerRead(s,path,offset);out=out.concat(r.entries);if(r.next<0)return out;if(r.next<=offset)throw Error('目录分页未推进');offset=r.next;}}
function fileManagerChooseRemote(s,title){return new Promise(function(resolve,reject){
  var w=fileManagerDialog(title,'<div class="file-directory-path"><button class="file-tool">上一级</button><span></span></div><div class="file-directory-list"></div><div class="ops-actions"><button class="btn-green">选择此文件夹</button><button class="file-tool file-picker-cancel">取消</button></div>'),path=s.path,closed=false;
  function finish(value){closed=true;w.remove();resolve(value);}
  async function load(next){
    w.querySelector('.btn-green').disabled=true;w.querySelector('.file-directory-path button').disabled=true;w.querySelector('.file-directory-list').textContent='正在读取目录';
    try{var rows=await fileManagerAll(s,next);if(closed)return;path=next;w.querySelector('.file-directory-path span').textContent=path;var list=w.querySelector('.file-directory-list');list.innerHTML='';rows.filter(function(e){return e.directory&&!e.link;}).forEach(function(e){var b=document.createElement('button');b.className='file-directory-item';b.textContent=e.name;b.onclick=function(){load(fileManagerChild({path:path},e.name));};list.appendChild(b);});if(!list.children.length)list.textContent='没有子文件夹';w.querySelector('.btn-green').disabled=false;w.querySelector('.file-directory-path button').disabled=false;}catch(e){if(!closed){closed=true;w.remove();reject(e);}}
  }
  w.querySelector('.btn-green').onclick=function(){finish(path);};w.querySelector('.file-directory-path button').onclick=function(){load(path.replace(/\/$/,'').replace(/\/[^/]*$/,'')||'/');};w.querySelector('.file-picker-cancel').onclick=function(){finish(null);};w.querySelector('.btn-close').onclick=function(){finish(null);};w.onclick=function(e){if(e.target===w)finish(null);};load(path);
});}
async function fileManagerAction(action){
  var s=fileManagerState();if(!s||s.busy)return;var picked=fileManagerSelected(s);if(action!=='mkdir'&&!picked.length)return;
  if(action==='delete'&&!confirm('删除选中的 '+picked.length+' 项？文件夹及其中内容也会删除，无法恢复。'))return;
  fileManagerBegin(s);
  try{
    var name,target,skipped=0;
    if(action==='mkdir'||action==='rename'){name=await fileManagerName(action==='mkdir'?'新建文件夹':'改名',action==='rename'?picked[0].name:'');if(name===null){s.busy=false;s.cancellable=false;renderFileManager(s);return;}}
    if(action==='copy'||action==='move'){target=await fileManagerChooseRemote(s,action==='copy'?'复制到':'移动到');if(target===null){s.busy=false;s.cancellable=false;renderFileManager(s);return;}}
    if(action==='mkdir'){fileManagerStatus(s,'正在新建文件夹');await fileManagerTask(s,{action:'mkdir',path:fileManagerChild(s,name)});}
    else if(action==='rename'){fileManagerStatus(s,'正在改名');await fileManagerTask(s,{action:'move',path:fileManagerChild(s,picked[0].name),target:fileManagerChild(s,name)});}
    else{
      var existing=target?await fileManagerAll(s,target):[];
      for(var i=0;i<picked.length;i++){
        fileManagerCheck(s);var e=picked[i],dst=target&&fileManagerChild({path:target},e.name),src=fileManagerChild(s,e.name),overwrite=false;
        if(dst===src)throw Error('目标与源位置相同');
        if(dst&&existing.some(function(v){return v.name===e.name;})){
          var choice=await fileManagerConflict(s,e.name);if(choice==='cancel')throw Error('已取消');if(choice==='skip'){skipped++;continue;}
          if(choice==='replace')overwrite=true;
          else{var n=1;do{name=fileManagerAlternative(e.name,n++);}while(existing.some(function(v){return v.name===name;}));dst=fileManagerChild({path:target},name);}
        }
        fileManagerStatus(s,({copy:'正在复制',move:'正在移动',delete:'正在删除'})[action]+' · '+(i+1)+'/'+picked.length);
        await fileManagerTask(s,Object.assign({action:action,path:src},dst?{target:dst,overwrite:overwrite}:{}));if(dst)existing.push({name:dst.split('/').pop()});
      }
    }
    await fileManagerEnd(s,({mkdir:'文件夹已新建',rename:'已改名',copy:'复制完成',move:'移动完成',delete:'已删除'})[action]+(skipped?' · 已跳过 '+skipped+' 项':''));
  }catch(e){await fileManagerEnd(s,'',e);}
}
function fileManagerSend(){
  var s=fileManagerState();if(!s||s.busy)return;
  var directory=s.path,input=document.createElement('input');input.type='file';input.multiple=true;
  input.onchange=function(){if(input.files.length)fileManagerSendBatch(s,Array.from(input.files),directory);};input.click();
}
async function fileManagerHash(){return (await import('/file-hash.js')).sha256.create();}
async function fileManagerUpload(s,file,path,overwrite,onProgress){
  var resumeKey='elf-file-upload:'+s.device_id+':'+file.name+':'+file.size+':'+file.lastModified,m,id=localStorage.getItem(resumeKey);
  if(file.size>4*1024*1024*1024)throw Error('单个文件最大支持 4 GB');
  if(id){try{m=(await fileApi('/api/elfremote/files/'+id)).file;}catch(e){if(/过期/.test(e.message))localStorage.removeItem(resumeKey);else throw e;}}
  if(m&&m.state==='delivered')m=null;
  if(!m){m=(await fileApi('/api/elfremote/files',{device_id:s.device_id,name:file.name,size:file.size})).file;localStorage.setItem(resumeKey,m.id);}
  var hash=await fileManagerHash();
  for(var i=0,offset=0;offset<file.size;i++,offset+=m.chunk_size){
    fileManagerCheck(s);var bytes=new Uint8Array(await file.slice(offset,offset+m.chunk_size).arrayBuffer());hash.update(bytes);
    var sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),function(b){return b.toString(16).padStart(2,'0');}).join('');
    if(m.parts[i]&&m.parts[i].sha256!==sha)throw Error('续传文件与原文件内容不同');
    if(!m.parts[i]){
      for(var attempt=0;;attempt++){
        fileManagerCheck(s);s.abort=new AbortController();
        try{var r=await fetch('/api/elfremote/files/'+m.id+'/parts/'+i+'?sha256='+sha,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:bytes,signal:s.abort.signal}),x=await r.json();if(!r.ok||!x.ok)throw Error(x.msg||'文件上传失败');break;}
        catch(e){if(attempt>=2||s.cancelled)throw e;await new Promise(function(resolve){setTimeout(resolve,1000*(attempt+1));});}finally{s.abort=null;}
      }
    }
    onProgress(Math.min(file.size,offset+bytes.length));
  }
  fileManagerCheck(s);var completeHash=Array.from(hash.digest(),function(b){return b.toString(16).padStart(2,'0');}).join('');
  await fileApi('/api/elfremote/files/'+m.id+'/complete',{sha256:completeHash});
  var task=await fileApi('/api/elfremote/task',{device_id:s.device_id,type:'send_file',id:'file-'+crypto.randomUUID(),params:{transfer_id:m.id,path:path,allow_cellular:true,overwrite:overwrite}});
  await fileManagerWait(s,task.task.id,function(t){var p=String(t.detail||'').match(/(\d+)%/);if(p)onProgress(file.size+file.size*Math.min(100,Number(p[1]))/100);});
  localStorage.removeItem(resumeKey);
}
async function fileManagerSendBatch(s,files,directory){
  if(s.busy)return;fileManagerBegin(s);fileManagerStatus(s,'正在准备发送');
  try{
    var existing=await fileManagerAll(s,directory),total=files.reduce(function(n,f){return n+f.size*2;},0),done=0,skipped=0;
    for(var i=0;i<files.length;i++){
      fileManagerCheck(s);var file=files[i],name=file.name,overwrite=false;
      if(existing.some(function(e){return e.name===name;})){
        var choice=await fileManagerConflict(s,name);if(choice==='cancel')throw Error('已取消');if(choice==='skip'){skipped++;done+=file.size*2;continue;}
        if(choice==='replace')overwrite=true;
        else{var n=1;do{name=fileManagerAlternative(file.name,n++);}while(existing.some(function(e){return e.name===name;}));}
      }
      await fileManagerUpload(s,file,fileManagerChild({path:directory},name),overwrite,function(bytes){var p=Math.min(99,Math.floor((done+bytes)*100/Math.max(1,total)));fileManagerStatus(s,'正在发送 '+p+'% · '+(i+1)+'/'+files.length,p);});
      done+=file.size*2;existing.push({name:name});
    }
    await fileManagerEnd(s,'发送完成'+(skipped?' · 已跳过 '+skipped+' 项':''));
  }catch(e){await fileManagerEnd(s,'',s.cancelled?Error('已取消'):e);}
}
function fileManagerLocalName(name){if(!name||name==='.'||name==='..'||/[\\/\x00-\x1f]/.test(name))throw Error('文件名无法保存到本机：'+name);return name;}
async function fileManagerCollect(s,path,entries,prefix,items,dirs,seen){
  for(var e of entries){fileManagerCheck(s);var name=fileManagerLocalName(e.name),remote=fileManagerChild({path:path},name),parts=prefix.concat(name);
    if(e.link)throw Error('取回暂不跟随符号链接：'+e.name);
    if(e.directory){if(prefix.length>=64||seen.has(remote))throw Error('目录层级过深或存在循环');seen.add(remote);dirs.push(parts);await fileManagerCollect(s,remote,await fileManagerAll(s,remote),parts,items,dirs,seen);}
    else{items.push({path:remote,parts:parts,bytes:e.bytes});}
  }
}
async function fileManagerLocalDirectory(root,parts){var dir=root;for(var part of parts)dir=await dir.getDirectoryHandle(fileManagerLocalName(part),{create:true});return dir;}
async function fileManagerDownload(s,item,root,progress){
  var dir=await fileManagerLocalDirectory(root,item.parts.slice(0,-1)),name=item.parts.at(-1),handle,exists=false;
  try{handle=await dir.getFileHandle(name);exists=true;}catch(e){if(e.name!=='NotFoundError')throw e;}
  if(exists){var choice=await fileManagerConflict(s,name);if(choice==='cancel')throw Error('已取消');if(choice==='skip')return false;if(choice==='rename'){
    for(var n=1;;n++){name=fileManagerAlternative(item.parts.at(-1),n);try{await dir.getFileHandle(name);}catch(e){if(e.name!=='NotFoundError')throw e;break;}}
  }}
  fileManagerCheck(s);
    var task=await fileApi('/api/elfremote/task',{device_id:s.device_id,type:'get_file',id:'return-'+crypto.randomUUID(),params:{path:item.path,allow_cellular:true}});
  await fileManagerWait(s,task.task.id,function(t){var p=String(t.detail||'').match(/(\d+)%/);if(p)progress(item.bytes*Math.min(100,Number(p[1]))/100);});
  var query=new URLSearchParams({device_id:s.device_id,task_id:task.task.id}),meta=(await fileApi('/api/elfremote/file-return?'+query)).file;
  var hash=await fileManagerHash();
  handle=await dir.getFileHandle(name,{create:true});var writer=await handle.createWritable(),written=0,reader;
  try{
    s.abort=new AbortController();var response=await fetch('/api/elfremote/file-return?'+query+'&download=1',{signal:s.abort.signal});if(!response.ok)throw Error('下载失败 HTTP '+response.status);
    reader=response.body.getReader();
    for(;;){fileManagerCheck(s);var chunk=await reader.read();if(chunk.done)break;hash.update(chunk.value);await writer.write(chunk.value);written+=chunk.value.length;progress(item.bytes+item.bytes*written/Math.max(1,meta.size));}
    var sum=Array.from(hash.digest(),function(b){return b.toString(16).padStart(2,'0');}).join('');
    if(written!==meta.size||sum!==meta.sha256)throw Error('文件校验失败，未保存不完整内容');
    await writer.close();queueReturnCleanup({device_id:s.device_id,task_id:task.task.id,size:meta.size,sha256:meta.sha256});await retryReturnCleanups();return true;
  }catch(e){await writer.abort().catch(function(){});throw e;}
  finally{if(reader)await reader.cancel().catch(function(){});s.abort=null;}
}
async function fileManagerTake(){
  var s=fileManagerState(),picked=s&&fileManagerSelected(s);if(!s||s.busy||!picked.length)return;
  if(!window.showDirectoryPicker){fileManagerStatus(s,'请使用 Chrome 或 Edge 选择本机保存目录');return;}
  // 必须直接响应点击请求本机目录，不能先请求服务器而丢失浏览器用户手势。
  var root,directory=s.path;
  try{var selection=window.showDirectoryPicker({id:'elfremote-files',mode:'readwrite'});s.busy=true;renderFileManager(s);root=await selection;}catch(e){s.busy=false;if(e.name!=='AbortError'){s.error=true;s.message=e.message;}renderFileManager(s);return;}
  fileManagerBegin(s);fileManagerStatus(s,'正在准备取回');
  try{
    var items=[],dirs=[];await fileManagerCollect(s,directory,picked,[],items,dirs,new Set());
    for(var parts of dirs)await fileManagerLocalDirectory(root,parts);
    var total=items.reduce(function(n,e){return n+e.bytes*2;},0),done=0,skipped=0;
    for(var i=0;i<items.length;i++){
      fileManagerCheck(s);var item=items[i];
      var saved=await fileManagerDownload(s,item,root,function(bytes){var p=Math.min(99,Math.floor((done+bytes)*100/Math.max(1,total)));fileManagerStatus(s,'正在取回 '+p+'% · '+(i+1)+'/'+items.length,p);});
      done+=item.bytes*2;if(!saved)skipped++;
    }
    await fileManagerEnd(s,'取回完成'+(skipped?' · 已跳过 '+skipped+' 项':''));
  }catch(e){await fileManagerEnd(s,'',s.cancelled?Error('已取消'):e);}
}

async function startReturnFile(){
  var s=FILE_RETURN[FILE_VIEW];if(!s||s.busy)return;s.path=$('returnFilePath').value.trim();s.cellular=$('returnFileCell').checked;
  if(!s.path.startsWith('/')||s.path.endsWith('/')){$('returnFileStatus').textContent='请填写完整文件路径';return;}
  s.busy=true;s.message='正在下发取回任务';openReturnFile();
  try{var x=await fileApi('/api/elfremote/task',{device_id:s.device_id,type:'get_file',id:'return-'+crypto.randomUUID(),params:{path:s.path,allow_cellular:s.cellular}});s.task_id=x.task.id;pollReturnFile(s);loadDevices();}
  catch(e){s.busy=false;s.message=e.message;if(FILE_VIEW===s.device_id)openReturnFile();}
}
async function pollReturnFile(s){
  clearTimeout(FILE_POLL);if(FILE_VIEW!==s.device_id||!$('returnFileStatus')||!s.task_id)return;
  try{var x=await readWatchedTask(s,s.device_id,s.task_id),t=x&&x.task;
    if(t){s.message=t.detail||'等待设备取回';$('returnFileStatus').textContent=s.message;s.busy=['pending','claimed','running'].includes(t.state);
      if(!s.busy){['returnFileStart','returnFilePath','returnFileCell'].forEach(function(id){$(id).disabled=false;});if(t.state==='success'){$('returnFileDownload').href=returnUrl(s);$('returnFileDownload').style.display='inline';}return;}}
  }catch(e){$('returnFileStatus').textContent=e.message;if(e.stopPolling)return;}
  FILE_POLL=setTimeout(function(){pollReturnFile(s);},5000);
}
async function cancelReturnFile(){var s=FILE_RETURN[FILE_VIEW];if(!s||!s.task_id)return;try{await fileApi('/api/elfremote/task',{device_id:s.device_id,action:'cancel',task_id:s.task_id});pollReturnFile(s);}catch(e){$('returnFileStatus').textContent=e.message;}}
function pickSendFile(){var s=FILE_SEND[FILE_VIEW],f=$('sendFilePick').files[0];if(s&&f){s.file=f;if(!s.path||s.autoPath===s.path||s.directory)s.path=(s.directory||'/sdcard/Download').replace(/\/$/,'')+'/'+f.name;s.autoPath=s.path;$('sendFilePath').value=s.path;}}
async function fileApi(path,body,method){
  var r=await fetch(path,body===undefined?{}:{method:method||'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  var x=await r.json();if(!r.ok||!x.ok)throw Error(x.msg||'文件请求失败');return x;
}
async function startSendFile(){
  var s=FILE_SEND[FILE_VIEW];if(!s||s.busy)return;
  var f=s.file;s.path=$('sendFilePath').value.trim();s.cellular=true;s.overwrite=$('sendFileOverwrite').checked;
  if(!f||!s.path.startsWith('/')||s.path.endsWith('/')){fileSendMessage(s,'请选择文件并填写完整保存路径');return;}
  if(f.size>4*1024*1024*1024){fileSendMessage(s,'文件最大支持4 GB');return;}
  s.busy=true;s.stop=false;openSendFile();
  var resumeKey='elf-file-upload:'+s.device_id+':'+f.name+':'+f.size+':'+f.lastModified;
  try{
    var id=localStorage.getItem(resumeKey),m;
    if(id){try{m=(await fileApi('/api/elfremote/files/'+id)).file;}catch(e){if(/过期/.test(e.message))localStorage.removeItem(resumeKey);else throw e;}}
    if(m&&m.state==='delivered'){localStorage.removeItem(resumeKey);m=null;}
    if(!m){m=(await fileApi('/api/elfremote/files',{device_id:s.device_id,name:f.name,size:f.size})).file;localStorage.setItem(resumeKey,m.id);}
    var hash=(await import('/file-hash.js')).sha256.create();
    for(var i=0,offset=0;offset<f.size;i++,offset+=m.chunk_size){
      if(s.stop)throw Error('上传已停止，再次发送可继续');
      var bytes=new Uint8Array(await f.slice(offset,offset+m.chunk_size).arrayBuffer());hash.update(bytes);
      var partSha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),function(b){return b.toString(16).padStart(2,'0');}).join('');
      if(m.parts[i]&&m.parts[i].sha256!==partSha)throw Error('所选文件内容已变化，请重新选择原文件');
      if(!m.parts[i]){
        var failure;
        for(var attempt=0;attempt<3;attempt++){
          if(s.stop)throw Error('上传已停止，再次发送可继续');
          try{var r=await fetch('/api/elfremote/files/'+m.id+'/parts/'+i+'?sha256='+partSha,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:bytes});var x=await r.json();if(!r.ok||!x.ok)throw Error(x.msg||'分块上传失败');failure=null;break;}
          catch(e){failure=e;await new Promise(function(resolve){setTimeout(resolve,1000*(attempt+1));});}
        }
        if(failure)throw failure;
      }
      fileSendMessage(s,'上传到服务器 '+Math.floor(Math.min(f.size,offset+bytes.length)*100/Math.max(1,f.size))+'%');
    }
    if(s.stop)throw Error('上传已停止，再次发送可继续');
    var sha=Array.from(hash.digest(),function(b){return b.toString(16).padStart(2,'0');}).join('');
    await fileApi('/api/elfremote/files/'+m.id+'/complete',{sha256:sha});
    var jobKey=JSON.stringify([m.id,s.path,s.cellular,s.overwrite]);
    if(s.job_key!==jobKey){s.job_id='';s.job_key=jobKey;}
    s.job_id=s.job_id||('file-'+crypto.randomUUID());
    var assigned=await fileApi('/api/elfremote/task',{device_id:s.device_id,type:'send_file',id:s.job_id,params:{transfer_id:m.id,path:s.path,allow_cellular:s.cellular,overwrite:s.overwrite}});
    s.task_id=assigned.task.id;localStorage.removeItem(resumeKey);fileSendMessage(s,'文件已上传，等待设备接收');pollSendFile(s);loadDevices();
  }catch(e){fileSendMessage(s,e.message);}
  finally{s.busy=false;if(FILE_VIEW===s.device_id)['sendFileStart','sendFilePick','sendFilePath','sendFileCell','sendFileOverwrite'].forEach(function(id){if($(id))$(id).disabled=false;});}
}
async function pollSendFile(s){
  clearTimeout(FILE_POLL);if(FILE_VIEW!==s.device_id||!s.task_id)return;
  try{var x=await readWatchedTask(s,s.device_id,s.task_id);
    if(x&&x.task){fileSendMessage(s,x.task.detail||x.task.label||'等待设备接收');if(['success','failed','rejected','expired'].includes(x.task.state)){s.job_id='';return;}}
  }catch(e){fileSendMessage(s,e.message);if(e.stopPolling)return;}
  FILE_POLL=setTimeout(function(){pollSendFile(s);},5000);
}
async function stopSendFile(){var s=FILE_SEND[FILE_VIEW];if(!s)return;s.stop=true;if(s.busy){fileSendMessage(s,'当前分块完成后停止上传');return;}
  if(s.task_id)try{await fileApi('/api/elfremote/task',{device_id:s.device_id,action:'cancel',task_id:s.task_id});fileSendMessage(s,'正在通知设备停止接收');pollSendFile(s);}catch(e){fileSendMessage(s,e.message);}
}

var RELEASES=[], RELEASE_STATE='idle', RELEASE_REQUEST=null, RELEASE_DEVICE='', RELEASE_SEQUENCE=0;
function loadReleases(){
  var d=currentDev(),deviceId=d&&d.id;if(!deviceId)return;
  if(RELEASE_REQUEST && RELEASE_DEVICE===deviceId)return RELEASE_REQUEST;
  var sequence=++RELEASE_SEQUENCE;RELEASE_DEVICE=deviceId;RELEASES=[];
  RELEASE_STATE='loading';if(selFn==='update')renderOps();
  RELEASE_REQUEST=fetch('/api/elfremote/releases?'+new URLSearchParams({device_id:deviceId})).then(function(r){if(!r.ok)throw Error('版本读取失败');return r.json();}).then(function(x){
    if(sequence!==RELEASE_SEQUENCE)return;
    if(!x.ok || !Array.isArray(x.releases))throw Error('版本读取失败');
    RELEASES=x.releases.filter(function(r){return Number.isInteger(r.versionCode)&&r.versionCode>0;}).sort(function(a,b){return b.versionCode-a.versionCode;});RELEASE_STATE='ready';
  }).catch(function(){if(sequence===RELEASE_SEQUENCE)RELEASE_STATE='error';}).finally(function(){if(sequence===RELEASE_SEQUENCE){RELEASE_REQUEST=null;if(selFn==='update')renderOps();}});
  return RELEASE_REQUEST;
}
// 同一版本码现在可能有两个包（全量/精简），下拉项的值必须带上变体，
// 否则「选了哪一个」无从分辨，下发时只能靠猜。
function releaseOptionValue(r){return r.versionCode+':'+(r.variant||'full');}
function releaseVariantLabel(r){return (r.variant||'full')==='slim'?'更新包':'完整包';}
/** 「更新」按钮走的那个包：同版本有精简包就用精简包，设备本地已有原生库。 */
function updateTarget(versionCode){
  var same=RELEASES.filter(function(r){return r.versionCode===versionCode;});
  return same.find(function(r){return (r.variant||'full')==='slim';}) || same[0] || null;
}
function selectedRelease(){
  var u=uiOf(),selected=u && u.releaseVersion;
  var d=currentDev(),d31=d && (d.update_channel==='d31'||d.model_id==='mdl_d31');
  return RELEASES.find(function(r){return releaseOptionValue(r)===String(selected);})
    || RELEASES.find(function(r){return String(r.versionCode)===String(selected);})
    || (d31 && RELEASES.find(function(r){return !r.expired;})) || RELEASES[0];
}
function compareReleaseVersion(current,latest){
  var exact=RELEASES.find(function(r){return r.versionName===current;});
  if(exact)return Math.sign(exact.versionCode-latest.versionCode);
  var a=String(current||'').match(/^\d+(?:\.\d+)+/),b=String(latest.versionName||'').match(/^\d+(?:\.\d+)+/);
  if(!a||!b)return null;
  a=a[0].split('.').map(Number);b=b[0].split('.').map(Number);
  for(var i=0;i<Math.max(a.length,b.length);i++){var diff=(a[i]||0)-(b[i]||0);if(diff)return Math.sign(diff);}
  return 0;
}
function updateBusy(u){return ['pending','claimed','downloading','verifying','installing','wait_health','rollback'].includes(u.state);}
function updateDetail(detail){
  var reasons={'waiting-wifi':'等待连接Wi-Fi后自动下载。','download-interrupted':'下载中断，稍后自动重试。','download-failed':'多次下载失败，请检查网络后重新下发。','bad-task':'安装任务无效，请重新下发。','wrong-device':'安装包指定的设备与当前设备不符。',expired:'更新任务已过期，请重新下发。','insufficient-storage':'安装程序检查可用存储空间未通过，请检查设备存储。','hash-mismatch':'下载的安装包校验不通过，请重新下发。','cert-mismatch':'安装包签名与客户端要求不一致，未继续安装。','apk-metadata-mismatch':'安装包的包名或版本与发布记录不一致。','install-fail':'系统安装失败，正在等待设备报告恢复结果。','health-timeout':'等待新版本正常启动的时间已超过限制。','rollback-fail':'恢复旧版本失败，请拉取日志检查原因。'};
  return ['health-ok','already-healthy'].includes(detail)?'':reasons[detail]||detail||'';
}
function updateProgress(u){
  var states={pending:'更新已发送，等待设备接收。',claimed:'设备已接收更新，正在准备下载安装包。',downloading:'设备正在下载安装包，请稍候。',verifying:'下载完成，正在检查安装包是否完整、签名是否正确。',installing:'正在设备上安装新版本，请等待安装结果。',wait_health:'新版本已安装，正在确认客户端能正常启动和上报。',success:'这次更新已完成，设备已确认客户端运行正常。',rollback:'更新后未能确认运行正常，正在恢复之前可用的版本。',recovered:'已恢复之前可用的版本，本次更新未完成。',rejected:'设备未执行本次更新。'};
  if(!u.state)return '尚未从网页发起过客户端更新。';
  var prefix=u.target?'最近一次更新（'+u.target+'）：':'';
  return prefix+(states[u.state]||'设备尚未返回可识别的安装进展，请拉取最新信息。')+updateDetail(u.detail);
}
function installationProgress(u,now){
  var labels={pending:'等待设备接收',claimed:'准备下载',downloading:'下载中',verifying:'下载完成，正在校验安装包',installing:'安装中',wait_health:'安装完成，正在确认客户端正常运行',success:'安装完成',rollback:'正在重新安装之前可用的版本',recovered:'旧版本已恢复',rejected:'安装未执行'};
  if(!u.state)return '尚未开始安装';
  var text=labels[u.state]||'等待设备返回安装进展';
  if(u.detail==='install-fail')text='系统安装失败，等待设备报告后续处理结果';
  if(u.detail==='rollback-fail')text='旧版本重新安装失败，等待设备报告后续处理结果';
  if(u.detail&&!['install-fail','rollback-fail','health-ok','already-healthy'].includes(u.detail))text+=' · '+updateDetail(u.detail);
  var at=Date.parse(u.updated_at);
  if(updateBusy(u) && (!Number.isFinite(at) || (now||Date.now())-at>60000))text+=' · 尚未收到后续进展'+(Number.isFinite(at)?'（最后更新 '+sydney(u.updated_at)+'）':'');
  return text;
}
function installationResult(u){
  var success=u.state==='success',failed=['recovered','rejected'].includes(u.state)||['install-fail','rollback-fail'].includes(u.detail);
  if(!success&&!failed)return '<span>'+ (u.state?'等待安装结果':'暂无安装结果')+'</span>';
  var at=u.completed_at || (['install-fail','rollback-fail'].includes(u.detail)?u.updated_at:'');
  var h='<span style="color:'+(success?'#4ade80':'#f87171')+'">'+(success?'成功':'失败')+'</span> · '+esc(at?sydney(at):'时间未记录');
  if(u.target)h+='<br>'+esc('版本 '+u.target);
  if(failed)h+='<br>'+esc(updateProgress(u));
  return h;
}
function pageUpdate(dis){
  var d = currentDev();
  var d31=d && (d.update_channel==='d31'||d.model_id==='mdl_d31');
  var u = d && d.update ? d.update : {};
  var ver = d && d.app_version ? d.app_version : (d ? managerLabel(d) : "未接入");
  var h = '<div class="update-facts">';
  h += kv("设备当前版本", ver);
  var latest=d && RELEASE_DEVICE===d.id ? (d31?RELEASES.find(function(r){return !r.expired;}):RELEASES[0]) : null,comparison=latest?compareReleaseVersion(d && d.app_version,latest):null;
  var check=RELEASE_STATE==='error'?'无法读取已发布版本，请重试。':RELEASE_STATE!=='ready'?'正在检查是否有新版本…':!latest?(d31?'此设备暂无可用更新':'暂无已发布版本。'):comparison===null?'无法识别设备当前版本，请先拉取设备信息。':comparison>=0?(d31?'此设备暂无可用更新':'当前版本即最新版本'):'新的软件版本 '+latest.versionName;
  h += '<div class="kv"><div class="k">更新安装状态</div><div class="v">'+esc(check);
  var busy=updateBusy(u),updateDisabled=dis || (!d || !d.can_update || busy || RELEASE_DEVICE!==d.id?' disabled':'');
  // 「更新」固定走更新包：设备本地已有原生库，没必要每次把十几兆再下一遍。
  var target=RELEASE_STATE==='ready'&&latest?updateTarget(latest.versionCode):null;
  if(target && comparison!==null && comparison<0)h+=' <button class="btn-green" onclick="assignUpdate(&quot;'+releaseOptionValue(target)+'&quot;)"'+(target.expired?' disabled':updateDisabled)+'>更新</button>';
  h += '</div></div>';
  h += '<div id="updateProgressLive" style="display:contents">'+kv("安装进展", installationProgress(u));
  h += '<div class="kv"><div class="k">安装结果</div><div class="v">'+installationResult(u)+'</div></div>';
  h += "</div>";
  h += "</div>";
  var status=functionSection('更新状态',h);h='';
  if(d && !d.can_update)h+='<p class="muted">设备尚未启用客户端更新功能</p>';
  h += '<div class="ops-actions" style="margin-top:.45rem">';
  var ready=d && RELEASE_DEVICE===d.id && RELEASE_STATE==='ready' && RELEASES.length>0,selected=selectedRelease(),blocked=updateDisabled || (!ready || selected.expired?' disabled':'');
  h += '<select id="updVc" class="inp release-select" aria-label="已发布版本" onchange="uiOf().releaseVersion=this.value;renderOps()"'+(ready?'':' disabled')+'>';
  if(!ready)h+='<option value="">'+(RELEASE_STATE==='error'?'版本读取失败':RELEASE_STATE==='ready'?'暂无已发布版本':'正在读取版本…')+'</option>';
  else RELEASES.forEach(function(r,i){
    var value=releaseOptionValue(r),mb=r.size>0?' · '+(Number(r.size)/1048576).toFixed(1)+' MB':'';
    h+='<option value="'+value+'"'+(releaseOptionValue(selected)===value?' selected':'')+'>'
      +esc(r.versionName||String(r.versionCode))+' · '+r.versionCode+' · '+releaseVariantLabel(r)+mb
      +(d31?(latest && r.versionCode===latest.versionCode?'（此设备最新可用）':''):(i===0?'（最新发布）':''))
      +(r.expired?' · 发布已过期':'')+'</option>';});
  h+='</select><button class="btn-green" onclick="assignUpdate()"'+blocked+'>下发该版本</button>';
  if(RELEASE_STATE==='error')h+='<button class="btn-gray" onclick="loadReleases()">重试</button>';
  h += "</div>";
  return status+functionSection('下发版本',h);
}

function pageWifi(dis){
  var u = uiOf();
  var device = currentDev();
  var scan = device && device.wifi_scan;
  var scanBlocked=dis||(gatewayDevice(device)&&device.managed_wifi_scan_tasks!==true?' disabled':'');
  var connectAllowed=gatewayDevice(device)?device.managed_wifi_config_tasks===true:systemSettingAllowed(device,'wifi','connect');
  var connectBlocked=dis||(!connectAllowed?' disabled':'');
  var list = scan ? scan.networks : [];
  var sel = u ? u.wifiSel : "";
  var last = scan ? sydney(scan.sampled_at_ms) : "";
  var h = '<div class="ops-actions">';
  h += '<button class="btn-gray" onclick="wifiScan()"'+scanBlocked+'>刷新扫描</button>';
  if(last) h += '<span class="muted">上次成功：'+esc(last)+"</span>";
  if(device && device.task && device.task.type==='scan_wifi') h += '<span class="muted">'+esc(device.task.label)+' '+esc(device.task.detail||'')+'</span>';
  h += "</div>";
  h += '<table style="margin-top:.55rem"><thead><tr><th>SSID</th><th style="white-space:nowrap">信号</th><th>加密</th><th></th></tr></thead><tbody>';
  if(!list.length) h += '<tr><td colspan="4" class="muted">'+(scan?'本次扫描未发现可显示的网络':'等待设备上报周围 Wi-Fi')+'</td></tr>';
  else for(var i=0;i<list.length;i++){
    var w=list[i];
    h += "<tr><td>"+esc(w.ssid)+"</td><td>"+esc(w.rssi)+"</td><td>"+esc(w.sec)+"</td>";
    h += '<td><button class="btn-gray" style="white-space:nowrap;padding:.45rem .55rem" onclick="wifiPickIndex('+i+')"'+dis+'>选择</button></td></tr>';
  }
  h += "</tbody></table>";
  h += '<div class="ops-actions" style="margin-top:.7rem">';
  h += '<input id="wifiSsid" class="inp" placeholder="SSID" value="'+esc(sel)+'" style="max-width:200px"'+connectBlocked+'>';
  h += '<input id="wifiPw" class="inp" type="password" placeholder="密码" style="max-width:200px"'+connectBlocked+'>';
  h += '<button class="btn-green" onclick="wifiConnect()"'+connectBlocked+'>连接</button>';
  h += "</div>";
  h += '<p class="muted">'+(device&&!gatewayDevice(device)&&device.managed_system_settings?'已保存网络留空则沿用密码，填写新密码则修改。连接失败自动恢复原网络。':'已保存的网络密码留空；新网络支持开放网络或 WPA/WPA2。连接失败自动恢复原网络。')+'</p>';
  if(device&&!gatewayDevice(device)&&device.managed_system_settings){var ws=systemSettingsState();h+='<span role="status">'+esc(ws.message||'')+'</span>';}
  h += configTaskStatus(device);
  return h;
}

var CONTACT_PAGES_CONTROLLER=null;
function contactsUsePages(d){var model=d&&MODELS.find(function(m){return m.id===d.model_id;});return !!d&&(d.managed_contacts_page_v1===true||d.model_id==='mdl_d31'||d.update_channel==='d31'||String(model&&model.registration_key||'').toLowerCase()==='d31');}
function contactsPageController(){
  if(!CONTACT_PAGES_CONTROLLER&&typeof ContactsPages!=='undefined')CONTACT_PAGES_CONTROLLER=ContactsPages.createController({
    request:function(path,body){return fetch(path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin',signal:AbortSignal.timeout(20000)}).then(async function(r){var rejection;if(body&&!r.ok)try{rejection=await r.clone().json();}catch(_){}try{return await readServiceJson(r);}catch(error){error.submissionRejected=!!body&&ContactsPages.submissionRejected(r.status,rejection);throw error;}});},
    changed:function(id){if(selDev===id&&selFn==='contacts')renderOps();}
  });
  return CONTACT_PAGES_CONTROLLER;
}
function pageContactsPaged(d){
  var controller=contactsPageController();if(!controller)return '<p class="muted">通讯录分页模块尚未加载</p>';
  var s=controller.state(d),available=controller.available(d),busy=s.busy||!!s.pending,live=!!s.snapshot&&!s.invalid;
  function button(action,label,disabled){return '<button class="btn-gray" onclick="contactPageAction(\''+action+'\')"'+(disabled?' disabled':'')+'>'+label+'</button>';}
  var h='<div class="ops-actions">'+button('open',s.snapshot?'重新读取':'读取联系人',!available||busy||live)+button('close','关闭快照',!available||busy||!s.snapshot);
  if(s.pending)h+=button('resume','查询任务',s.busy);
  h+='</div><p class="muted">LOCAL · 只读'+(s.snapshot?' · '+sydney(s.snapshot.sampled_at_ms)+' · '+s.snapshot.record_count+' 条':'')+'</p>';
  h+='<p role="status"'+(s.error?' style="color:#f87171"':' class="muted"')+'>'+esc(!available?'该设备尚未支持 LOCAL 通讯录分页':s.error||s.message)+'</p>';
  if(s.page&&s.error)h+='<p class="muted">以下为此前读取的页面</p>';
  h+='<div class="function-table"><table><thead><tr><th>姓名</th><th>号码</th></tr></thead><tbody>';
  if(s.page&&s.page.items.length)s.page.items.forEach(function(item){var name=typeof item.mName==='string'?item.mName:'未提供姓名',numbers=Array.isArray(item.mNumbers)?item.mNumbers.filter(function(n){return typeof n==='string';}).join(' / '):'';h+='<tr><td>'+esc(name)+'</td><td>'+esc(numbers||'未提供可显示号码')+'</td></tr>';});
  else h+='<tr><td colspan="2" class="muted">'+(s.page&&s.page.record_count===0&&!s.error?'LOCAL 暂无联系人':s.error?'本次读取未完成':'尚未读取联系人内容')+'</td></tr>';
  h+='</tbody></table></div><div class="ops-actions">'+button('previous','上一页',!available||busy||!live||s.pageIndex<=0)+button('next',s.page?'下一页':'读取第一页',!available||busy||!live||!!s.page&&!s.page.has_more);
  if(s.page)h+='<span class="muted">第 '+(s.pageIndex+1)+' 页 · '+(s.page.record_count?s.page.offset+1:0)+'—'+s.page.next_offset+' / '+s.page.record_count+' 条</span>';
  return h+'</div>';
}
async function contactPageAction(action){var d=currentDev(),controller=contactsPageController();if(!d||!controller||!contactsUsePages(d)||!['open','close','next','previous','resume'].includes(action))return;await controller[action](d);if(controller.state(d).pending)loadDevices();}
function pageContacts(dis){
  var device=currentDev(), snapshot=device && device.contacts;
  if(contactsUsePages(device))return pageContactsPaged(device);
  var list = snapshot ? snapshot.items : [];
  var h = '<div class="ops-actions">';
  h += '<input id="cName" class="inp" placeholder="姓名" style="max-width:160px"'+dis+'>';
  h += '<input id="cPhone" class="inp" placeholder="号码" style="max-width:160px"'+dis+'>';
  h += '<button class="btn-green" onclick="contactAdd()"'+dis+'>添加</button>';
  h += '<button class="btn-gray" onclick="contactRefresh()"'+dis+'>刷新</button>';
  h += "</div>";
  h += configTaskStatus(device);
  if(snapshot) h += '<p class="muted">上次读取：'+sydney(snapshot.sampled_at_ms)+(snapshot.truncated?' · 仅显示前1000个号码':'')+'</p>';
  h += '<div class="function-table"><table style="margin-top:.55rem"><thead><tr><th>姓名</th><th>号码</th><th></th></tr></thead><tbody>';
  if(!list.length) h += '<tr><td colspan="3" class="muted">'+(snapshot?'暂无联系人号码':'尚未读取设备通信录')+'</td></tr>';
  else for(var i=0;i<list.length;i++){
    var c=list[i];
    h += "<tr><td>"+esc(c.name)+"</td><td>"+esc(c.phone)+"</td><td>";
    h += '<button class="btn-gray" onclick="contactEdit('+i+')"'+dis+'>改</button> ';
    h += '<button class="btn-gray" style="color:#f87171" onclick="contactDel('+i+')"'+dis+'>删</button>';
    h += "</td></tr>";
  }
  h += "</tbody></table></div>";
  return h;
}

var trajectoryLayer=null,trajectorySelectedLayer=null,trajectoryTimer=null;
function historyState(){var u=uiOf();if(!u)return null;if(!u.history){var day=trafficDay();u.history={from:day,to:day,preset:'today',rows:[],media:[],events:[],selected:-1,loaded:false,loading:false,sequence:0,error:'',historical:false};}return u.history;}
function trajectoryState(){return selFn==='locate'?historyState():null;}
function trajectoryEvent(){var s=trajectoryState();return s&&s.historical?s.events[s.selected]:null;}
function trajectoryClock(at){return new Date(at).toLocaleTimeString('en-GB',{timeZone:'Australia/Sydney',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});}
function trajectoryPreset(preset){var s=historyState(),today=trafficDay();if(!s)return;s.preset=preset;if(preset==='today')s.from=s.to=today;else if(preset==='yesterday')s.from=s.to=shiftTrafficDay(today,-1);else if(preset==='week'){s.from=shiftTrafficDay(today,-6);s.to=today;}else{renderOps();return;}queryHistory();}
function trajectoryDate(which,value){var s=historyState();s[which]=value;s.preset='custom';queryHistory();}
async function queryHistory(){var s=historyState(),id=selDev;if(!s)return;var range;try{range=Trajectory.dayRange(s.from,s.to);if(range.from>range.to||range.to-range.from>366*86400000)throw Error('请选择不超过366天的有效日期范围');}catch(e){s.sequence++;s.loading=false;s.loaded=false;s.historical=false;trajectoryStopPlayer(s);trajectoryStopReplay();clearHistoryMarker();s.error=e.message;renderOps();return;}
  var seq=++s.sequence;s.loading=true;s.error='';s.mediaError='';trajectoryStopPlayer(s);trajectoryStopReplay();s.historical=false;s.loaded=false;clearHistoryMarker();renderOps();
  async function pages(path){var rows=[],cursor=null,seen=new Set();do{var q=new URLSearchParams({device_id:id,from:new Date(range.from).toISOString(),to:new Date(range.to).toISOString(),limit:'500'});if(cursor)q.set('cursor',cursor);var r=await fetch(path+'?'+q),x=await readServiceJson(r);if(s.sequence!==seq)return null;rows=rows.concat(x.records||[]);cursor=x.next_cursor;if(cursor&&seen.has(cursor))throw Error('历史分页未推进');seen.add(cursor);}while(cursor);return rows;}
  try{var responses=await Promise.allSettled([pages('/api/devices/history'),pages('/api/devices/trajectory-media')]);if(seq!==s.sequence)return;if(responses[0].status==='rejected')throw responses[0].reason;var result=[responses[0].value,responses[1].status==='fulfilled'?responses[1].value:[]];if(!result[0]||!result[1])return;if(responses[1].status==='rejected')s.mediaError=responses[1].reason.message||'历史媒体暂不可用';
    s.track=Trajectory.build(result[0]);s.rows=s.track.rows;s.media=result[1];s.events=Trajectory.events(s.rows,s.media,range);s.selected=s.events.length-1;s.historical=s.selected>=0;s.viewFrom=range.from;s.viewTo=range.to;if(s.events.length){var pad=Math.max(900000,(s.events.at(-1).at-s.events[0].at)*.05);s.viewFrom=Math.max(range.from,s.events[0].at-pad);s.viewTo=Math.min(range.to,s.events.at(-1).at+pad);}s.loaded=true;s.range=range;
  }catch(e){if(seq===s.sequence)s.error=e.message||'轨迹读取失败';}
  finally{if(seq===s.sequence){s.loading=false;if(selDev===id&&selFn==='locate'){renderOps();trajectoryDrawMap(true);}}}
}
function pageLocate(){var s=historyState();if(!s)return '<p class="muted">请选择设备</p>';
  var h='<section id="trajectoryPanel" class="trajectory-panel"><div class="trajectory-toolbar"><div class="trajectory-presets">';
  [['today','今天'],['yesterday','昨天'],['week','最近7天'],['custom','自定义']].forEach(function(p){h+='<button type="button" class="'+(s.preset===p[0]?'active':'')+'" onclick="trajectoryPreset(\''+p[0]+'\')">'+p[1]+'</button>';});
  h+='</div><div class="trajectory-dates"><input type="date" aria-label="轨迹开始日期" value="'+esc(s.from)+'" onchange="trajectoryDate(\'from\',this.value)"><span>—</span><input type="date" aria-label="轨迹结束日期" value="'+esc(s.to)+'" onchange="trajectoryDate(\'to\',this.value)"><button type="button" class="traffic-link" onclick="queryHistory()"'+(s.loading?' disabled':'')+'>刷新</button></div></div>';
  if(s.error||s.mediaError)h+='<p class="trajectory-error" role="alert">'+esc(s.error||'历史媒体：'+s.mediaError)+'</p>';
  if(!s.loaded||!s.events.length)return h+'<div class="trajectory-empty">'+(s.loading?'轨迹读取中…':s.loaded?'该时间段没有记录':'请选择日期查看轨迹')+'</div></section>';
  h+='<div class="trajectory-playbar"><button type="button" aria-label="上一个时间点" onclick="trajectorySelect(historyState().selected-1)">‹</button><button type="button" id="trajectoryPlay" onclick="trajectoryReplay()">'+(trajectoryTimer?'暂停':'播放轨迹')+'</button><button type="button" aria-label="下一个时间点" onclick="trajectorySelect(historyState().selected+1)">›</button><span id="trajectoryTime">'+esc(sydney(s.events[s.selected]?.at))+'</span><span class="trajectory-count">'+s.rows.length+' 次上报</span><button type="button" aria-label="放大时间轴" onclick="trajectoryZoom(.5)">＋</button><button type="button" aria-label="缩小时间轴" onclick="trajectoryZoom(2)">−</button><button type="button" class="traffic-link" onclick="trajectoryReturnLive()">返回实时</button></div>';
  h+='<div id="trajectoryAxis">'+trajectoryAxisHtml(s)+'</div><div id="trajectoryDetail">'+trajectoryDetailHtml(s)+'</div></section>';return h;
}
function trajectoryAxisHtml(s){var span=Math.max(1,s.viewTo-s.viewFrom),percent=function(at){return Math.max(0,Math.min(100,(at-s.viewFrom)/span*100));};
  var h='<div class="trajectory-axis" role="group" aria-label="横向轨迹时间轴">';
  for(var i=0;i<5;i++){var at=Math.round((s.viewFrom+span*i/4)/60000)*60000;h+='<span class="trajectory-tick" style="left:'+i*25+'%"><time>'+esc(span>86400000?new Date(at).toLocaleDateString('en-GB',{timeZone:'Australia/Sydney',day:'2-digit',month:'2-digit'}):trajectoryClock(at))+'</time></span>';}
  s.events.forEach(function(e,index){if(e.at<s.viewFrom||e.at>s.viewTo)return;h+='<button type="button" class="trajectory-point'+(index===s.selected?' selected':'')+'" data-track-index="'+index+'" style="left:'+percent(e.at)+'%" onclick="trajectorySelect('+index+')" aria-label="'+esc(sydney(e.at)+' 时间点')+'" title="'+esc(sydney(e.at))+'"></button>';});
  h+='<i id="trajectoryCursor" style="left:'+percent(s.events[s.selected]?.at||s.viewFrom)+'%"></i></div><input class="trajectory-slider" type="range" aria-label="拖动选择轨迹时间" min="'+s.viewFrom+'" max="'+s.viewTo+'" step="1000" value="'+Math.max(s.viewFrom,Math.min(s.viewTo,s.events[s.selected]?.at||s.viewFrom))+'" oninput="trajectorySeek(Number(this.value))">';return h;
}
function trajectoryDetailHtml(s){var e=s.events[s.selected];if(!e)return '';var r=e.record,p=Trajectory.location(r),battery=r?batteryText(r):'—',media=Trajectory.related(e,s.media).filter(function(m){return m.type!=='photo';});
  function field(label,value){return '<div class="trajectory-detail-row"><span class="trajectory-field">'+label+'</span><span>'+esc(value)+'</span></div>';}
  var h='<div class="trajectory-detail-list">'+field('时间',sydney(e.at))+field(r&&r.battery_present===false?'供电':'电量',battery);
  h+=field('定位',p?locLabel(p.source)+(p.acc_m>0?' · '+Math.round(p.acc_m)+'m':'')+(Trajectory.quality(r)!=='good'?' · 不参与连线':''):'无对应位置');
  media.forEach(function(m){var expired=m.expired||m.expires_at<=Date.now(),label=m.type==='audio'?'录音':'录像';h+='<div class="trajectory-detail-row"><span class="trajectory-field">'+label+'</span><span>'+esc(trajectoryClock(m.captured_at))+' · '+Math.floor(m.duration_ms/60000)+':'+String(Math.floor(m.duration_ms/1000)%60).padStart(2,'0')+(m.time_source==='server'?' · 时间近似':'')+(expired?' · 已过期':!m.complete?' · 未完整结束':'')+'</span>'+(expired?'':'<button type="button" class="traffic-link" aria-label="播放'+label+'" onclick="trajectoryPlayMedia(\''+esc(m.type+':'+m.id)+'\')">播放</button>')+'</div>';});
  return h+'</div>';
}
function trajectorySeek(at){var s=historyState();if(s&&s.events.length)trajectorySelect(Trajectory.nearest(s.events,at));}
function trajectorySelect(index,keepPlayer){var s=historyState();if(!s||index<0||index>=s.events.length)return;if(index===s.selected&&s.historical&&!s.playItem&&!keepPlayer){trajectoryStopReplay();return;}if(!keepPlayer){trajectoryStopPlayer(s);trajectoryStopReplay();}var restoreTrack=!s.historical;s.selected=index;s.historical=true;if(restoreTrack)trajectoryDrawMap(false);
  var e=s.events[index];if(e.at<s.viewFrom||e.at>s.viewTo){var span=s.viewTo-s.viewFrom;s.viewFrom=Math.max(s.range.from,e.at-span/2);s.viewTo=Math.min(s.range.to,s.viewFrom+span);if($('trajectoryAxis'))$('trajectoryAxis').innerHTML=trajectoryAxisHtml(s);}
  if($('trajectoryDetail'))$('trajectoryDetail').innerHTML=trajectoryDetailHtml(s);if($('trajectoryTime'))$('trajectoryTime').textContent=sydney(e.at);
  if($('trajectoryAxis')){var input=$('trajectoryAxis').querySelector('input');if(input)input.value=e.at;$('trajectoryAxis').querySelectorAll('[data-track-index]').forEach(function(el){el.classList.toggle('selected',Number(el.dataset.trackIndex)===index);});}
  if($('trajectoryCursor'))$('trajectoryCursor').style.left=Math.max(0,Math.min(100,(e.at-s.viewFrom)/(s.viewTo-s.viewFrom)*100))+'%';
  trajectoryDrawSelected(true);renderRemoteConsole();
}
function trajectoryZoom(factor){var s=historyState();if(!s||!s.range)return;var center=s.events[s.selected]?.at||s.viewFrom,span=Math.max(60000,Math.min(s.range.to-s.range.from,(s.viewTo-s.viewFrom)*factor));s.viewFrom=Math.max(s.range.from,Math.min(s.range.to-span,center-span/2));s.viewTo=s.viewFrom+span;$('trajectoryAxis').innerHTML=trajectoryAxisHtml(s);}
function trajectoryStopReplay(){if(trajectoryTimer)clearInterval(trajectoryTimer);trajectoryTimer=null;if($('trajectoryPlay'))$('trajectoryPlay').textContent='播放轨迹';}
function trajectoryReplay(){if(trajectoryTimer){trajectoryStopReplay();return;}var s=historyState();if(!s||!s.events.length)return;trajectoryStopPlayer(s);if(s.selected>=s.events.length-1)trajectorySelect(0,true);trajectoryTimer=setInterval(function(){if(selFn!=='locate'||document.hidden||s!==historyState()||s.selected>=s.events.length-1){trajectoryStopReplay();return;}trajectorySelect(s.selected+1,true);},1000);if($('trajectoryPlay'))$('trajectoryPlay').textContent='暂停';}
function clearHistoryMarker(){if(historyMarker&&map)map.removeLayer(historyMarker);historyMarker=null;if(trajectoryLayer&&map)map.removeLayer(trajectoryLayer);trajectoryLayer=null;if(trajectorySelectedLayer&&map)map.removeLayer(trajectorySelectedLayer);trajectorySelectedLayer=null;Object.keys(markers).forEach(function(k){if(markers[k].setOpacity)markers[k].setOpacity(1);});Object.keys(circles).forEach(function(k){if(circles[k].setStyle)circles[k].setStyle({opacity:1,fillOpacity:.16});});}
function trajectoryDrawMap(fit){var s=trajectoryState();clearHistoryMarker();if(!s||!s.historical||!s.track||!map||typeof L==='undefined')return;trajectoryLayer=L.layerGroup().addTo(map);Object.keys(markers).forEach(function(k){markers[k].setOpacity(.18);});Object.keys(circles).forEach(function(k){circles[k].setStyle({opacity:.08,fillOpacity:.01});});var points=[];
  s.track.segments.forEach(function(segment){var coordinates=segment.map(function(i){var p=s.rows[i].location;points.push([p.lat,p.lng]);return [p.lat,p.lng];});if(coordinates.length>1)L.polyline(coordinates,{color:'#60a5fa',weight:2.5,opacity:.85}).addTo(trajectoryLayer);});
  s.track.groups.forEach(function(group){var i=group[0],r=s.rows[i],p=r.location;var layer=L.circleMarker([p.lat,p.lng],{radius:group.length>1?6:4,color:'#cfe4ff',weight:1,fillColor:'#60a5fa',fillOpacity:1}).addTo(trajectoryLayer);layer.bindTooltip(esc(trajectoryClock(Trajectory.time(r.timeline_at)))+(group.length>1?'—'+esc(trajectoryClock(Trajectory.time(s.rows[group.at(-1)].timeline_at)))+' · '+group.length+'次上报':''));layer.on('click',function(){trajectorySelect(s.events.findIndex(function(e){return e.index===i;}));});});
  s.track.areas.forEach(function(i){var p=s.rows[i].location;points.push([p.lat,p.lng]);var circle=L.circle([p.lat,p.lng],{radius:Number(p.acc_m)>0?Number(p.acc_m):2000,color:'#94a3b8',weight:1,fillOpacity:.035,dashArray:'3 5'}).addTo(trajectoryLayer);circle.on('click',function(){trajectorySelect(s.events.findIndex(function(e){return e.index===i;}));});});
  if(fit&&points.length)map.fitBounds(points,{padding:[30,30],maxZoom:17});trajectoryDrawSelected(false);
}
function trajectoryDrawSelected(pan){if(trajectorySelectedLayer&&map)map.removeLayer(trajectorySelectedLayer);trajectorySelectedLayer=null;var e=trajectoryEvent(),p=e&&Trajectory.location(e.record);if(!p||!map)return;trajectorySelectedLayer=L.layerGroup().addTo(map);if(p.acc_m>0)L.circle([p.lat,p.lng],{radius:p.acc_m,color:'#f5c451',weight:1,fillOpacity:.08}).addTo(trajectorySelectedLayer);L.circleMarker([p.lat,p.lng],{radius:6,color:'#fff0c2',weight:2,fillColor:'#f5c451',fillOpacity:1}).addTo(trajectorySelectedLayer).bindTooltip(esc(trajectoryClock(e.at)),{permanent:true,direction:'top',className:'trajectory-tooltip'});if(pan)map.panTo([p.lat,p.lng],{animate:false});}
function trajectoryStopPlayer(s){if(!s)return;if(s.playerNode){var el=s.playerNode.querySelector('audio,video');if(el){el.pause();el.removeAttribute('src');el.load();}s.playerNode=null;}if(s.audioFrame)cancelAnimationFrame(s.audioFrame);s.audioFrame=null;if(s.audioContext)s.audioContext.close().catch(function(){});s.audioContext=null;s.playItem=null;}
function trajectoryReturnLive(){var s=historyState();if(s){trajectoryStopPlayer(s);s.historical=false;}trajectoryStopReplay();clearHistoryMarker();renderRemoteConsole();}
function trajectoryLeave(){var s=historyState();if(s)s.historical=false;trajectoryStopPlayer(s);trajectoryStopReplay();clearHistoryMarker();}
function trajectoryPhotoStep(delta){var s=historyState(),e=trajectoryEvent();if(!s||!e)return;var indices=s.events.map(function(e,i){return Trajectory.related(e,s.media).some(function(m){return m.type==='photo';})?i:-1;}).filter(function(i){return i>=0;});var next=delta>0?indices.find(function(i){return i>s.selected;}):indices.slice().reverse().find(function(i){return i<s.selected;});if(next!=null)trajectorySelect(next);}
function trajectoryPreview(){var s=trajectoryState(),e=trajectoryEvent();if(!s||!e)return null;if(s.playItem)return '<div class="remote-preview trajectory-player"></div>';var photos=Trajectory.related(e,s.media).filter(function(m){return m.type==='photo';}),p=photos[0],expired=p&&(p.expired||p.expires_at<=Date.now());var h='<div class="remote-preview trajectory-photo">';
  h+=p&&!expired?'<img src="/api/elfremote/report-photo?'+esc(new URLSearchParams({device_id:selDev,report_id:p.report_id}).toString())+'" alt="所选时刻照片" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>照片暂不可用</span>':'<span>'+(s.mediaError?'照片记录暂不可用':expired?'照片已过期':'此时没有照片')+'</span>';
  h+='<button type="button" class="photo-nav photo-prev" aria-label="上一张历史照片" onclick="trajectoryPhotoStep(-1)">‹</button><button type="button" class="photo-nav photo-next" aria-label="下一张历史照片" onclick="trajectoryPhotoStep(1)">›</button><time class="photo-time">'+esc(sydney(p?p.captured_at:e.at))+'</time></div>';return h;
}
function trajectoryPlayMedia(key){var s=historyState(),item=s&&s.media.find(function(m){return m.type+':'+m.id===key;});if(!item||item.expired||item.expires_at<=Date.now())return;if(typeof ElfMedia!=='undefined'&&ElfMedia.isActive()){s.error='请先结束实时通信';renderOps();return;}trajectoryStopReplay();trajectoryStopPlayer(s);s.playItem=item;s.historical=true;renderRemoteConsole();}
function trajectoryMount(){var s=trajectoryState();if(!s||!s.playItem)return;var placeholder=document.querySelector('#remoteConsole .trajectory-player');if(!placeholder)return;if(s.playerNode){placeholder.replaceWith(s.playerNode);return;}var m=s.playItem;s.playerNode=placeholder;placeholder.innerHTML='<'+(m.type==='audio'?'audio':'video')+' controls playsinline preload="metadata"></'+(m.type==='audio'?'audio':'video')+'>'+(m.type==='audio'?'<canvas aria-label="历史录音波形"></canvas>':'')+'<time class="photo-time">'+esc(sydney(m.captured_at))+'</time>';var el=placeholder.querySelector('audio,video');el.src='/api/elfremote/media-recordings?'+new URLSearchParams({device_id:selDev,id:m.id});el.onloadedmetadata=function(){el.play().catch(function(){});};el.onerror=function(){if(s.playerNode!==placeholder)return;var message=placeholder.querySelector('.trajectory-play-error');if(!message){message=document.createElement('span');message.className='trajectory-play-error';message.setAttribute('role','alert');message.textContent='播放失败，请重新点击播放';placeholder.appendChild(message);}};
  el.ontimeupdate=function(){if(s!==historyState()||!s.playItem)return;var at=m.captured_at+el.currentTime*1000,index=Trajectory.playbackIndex(s.events,m,at);if(index>=0&&index!==s.selected)trajectorySelect(index,true);var t=s.playerNode&&s.playerNode.querySelector('time');if(t)t.textContent=sydney(at);};
  if(m.type==='audio')el.onplay=function(){try{if(!s.audioContext){s.audioContext=new AudioContext();var source=s.audioContext.createMediaElementSource(el),analyser=s.audioContext.createAnalyser();analyser.fftSize=512;source.connect(analyser);analyser.connect(s.audioContext.destination);s.analyser=analyser;}s.audioContext.resume();var canvas=placeholder.querySelector('canvas');canvas.width=600;canvas.height=140;var ctx=canvas.getContext('2d'),samples=new Uint8Array(s.analyser.frequencyBinCount);function draw(){if(!s.playerNode||el.paused)return;s.analyser.getByteTimeDomainData(samples);ctx.clearRect(0,0,600,140);ctx.strokeStyle='#60a5fa';ctx.beginPath();samples.forEach(function(v,i){var x=i/samples.length*600,y=v/128*70;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();s.audioFrame=requestAnimationFrame(draw);}if(s.audioFrame)cancelAnimationFrame(s.audioFrame);draw();}catch(e){}}
}

var DAILY_CACHE={}, DAILY_LAST={}, DAILY_FAILURES={}, TRAFFIC_HISTORY={seq:0};
var PHOTO_HISTORY={};
var MEDIA_HISTORY={device:null,type:'photo'},MEDIA_RECORDS={};
function photoHistory(d){
  if(!PHOTO_HISTORY[d.id])PHOTO_HISTORY[d.id]={photos:[],selected:null,loaded:0,pending:false,retry:0,latest:''};
  return PHOTO_HISTORY[d.id];
}
function visiblePhotos(state){return state.photos.filter(function(p){return p.expires_at>Date.now();});}
function loadReportPhotos(d,force){
  var state=photoHistory(d),latest=d.report_photo&&d.report_photo.report_id||'';
  if(state.pending)return state.promise;
  if(Date.now()<Math.max(state.retry,devicePollRetryAt)||(state.loaded&&state.latest===latest&&!force))return;
  state.pending=true;state.error='';var rows=[],seen=new Set();
  function page(cursor){
    if(seen.has(cursor||''))return Promise.reject(Error('照片分页重复，已停止读取'));seen.add(cursor||'');
    return fetch('/api/elfremote/report-photo?'+new URLSearchParams({device_id:d.id,list:'1',cursor:cursor||''})).then(readServiceJson).then(function(x){
      if(!Array.isArray(x.photos))throw Error('照片读取失败');rows=rows.concat(x.photos);return x.next?page(x.next):rows;
    });
  }
  return state.promise=page('').then(function(){
    state.photos=rows.sort(function(a,b){return b.captured_at.localeCompare(a.captured_at)||b.report_id.localeCompare(a.report_id);});
    state.loaded=Date.now();state.latest=latest;state.failures=0;state.retry=0;setServiceError('photos:'+d.id,null);
    if(state.selected&&!state.photos.some(function(p){return p.report_id===state.selected;}))state.selected=null;
  }).catch(function(e){state.error=e.message;state.failures=(state.failures||0)+1;state.retry=Date.now()+Math.max(e.retryAfter||0,Math.min(300000,15000*Math.pow(2,Math.min(5,state.failures-1))));setServiceError('photos:'+d.id,e);}).finally(function(){
    state.pending=false;if(currentDev()&&currentDev().id===d.id)renderRemoteConsole();renderMediaHistory();
  });
}
function stepReportPhoto(delta){
  var d=currentDev();if(!d)return;var state=photoHistory(d),photos=visiblePhotos(state);
  var index=Math.max(0,photos.findIndex(function(p){return p.report_id===state.selected;})),next=index+delta;
  if(next<0||next>=photos.length)return;
  state.selected=next===0?null:photos[next].report_id;renderRemoteConsole();
}
function openMediaHistory(){
  var d=currentDev();if(!d)return;
  MEDIA_HISTORY={device:d.id,type:'photo'};
  if(!$('mediaHistoryWrap')){
    var wrap=document.createElement('div');wrap.id='mediaHistoryWrap';wrap.className='media-history-wrap';
    wrap.onclick=function(e){if(e.target===wrap)closeMediaHistory();};document.body.appendChild(wrap);
  }
  $('mediaHistoryWrap').style.display='flex';renderMediaHistory();
  Promise.resolve(loadReportPhotos(d,true)).then(renderMediaHistory);
  MEDIA_RECORDS[d.id]=null;fetch('/api/elfremote/media-recordings?'+new URLSearchParams({device_id:d.id,list:'1'})).then(function(r){if(!r.ok)throw Error('历史记录读取失败');return r.json();}).then(function(x){MEDIA_RECORDS[d.id]=x.records;renderMediaHistory();}).catch(function(){MEDIA_RECORDS[d.id]={error:'历史记录读取失败'};renderMediaHistory();});
}
function closeMediaHistory(){MEDIA_HISTORY.device=null;var wrap=$('mediaHistoryWrap');if(wrap){wrap.querySelectorAll('audio,video').forEach(function(el){el.pause();});wrap.style.display='none';}}
function selectMediaType(type){MEDIA_HISTORY.type=type;renderMediaHistory();}
function showMediaPhoto(index){
  var d=DEV.find(function(x){return x.id===MEDIA_HISTORY.device;});if(!d)return;
  var photos=visiblePhotos(photoHistory(d)),photo=photos[index];if(!photo)return;
  photoHistory(d).selected=photo.report_id;closeMediaHistory();if(selDev!==d.id){selDev=d.id;renderList();renderOps();}renderRemoteConsole();
}
function renderMediaHistory(){
  if(!MEDIA_HISTORY.device||!$('mediaHistoryWrap'))return;
  var d=DEV.find(function(x){return x.id===MEDIA_HISTORY.device;});if(!d){closeMediaHistory();return;}
  var state=photoHistory(d),photos=visiblePhotos(state),type=MEDIA_HISTORY.type;
  var h='<section class="media-history-card" role="dialog" aria-modal="true" aria-label="历史记录"><div class="media-history-head"><h3>历史记录</h3><span>'+esc(d.name)+'</span><button type="button" class="btn-close" aria-label="关闭历史记录" onclick="closeMediaHistory()">&times;</button></div><div class="media-history-tabs">';
  [['photo','照片'],['audio','录音'],['video','录像']].forEach(function(row){h+='<button type="button" class="'+(type===row[0]?'active':'')+'" onclick="selectMediaType(\''+row[0]+'\')">'+row[1]+'</button>';});
  h+='</div><div class="media-history-grid">';
  if(type==='photo'&&photos.length)photos.forEach(function(p,i){h+='<button type="button" class="media-history-photo" onclick="showMediaPhoto('+i+')"><img loading="lazy" src="/api/elfremote/report-photo?'+esc(new URLSearchParams({device_id:d.id,report_id:p.report_id}).toString())+'" alt="照片"><time>'+esc(sydney(p.captured_at))+'</time></button>';});
  else if(type!=='photo'){
    var records=MEDIA_RECORDS[d.id];
    if(Array.isArray(records)&&records.some(function(r){return r.type===type;}))records.filter(function(r){return r.type===type;}).forEach(function(r){var url='/api/elfremote/media-recordings?'+new URLSearchParams({device_id:d.id,id:r.id});h+='<div class="media-history-record"><time>'+esc(sydney(r.captured_at))+' · '+Math.ceil(r.duration_ms/1000)+'s'+(r.complete?'':' · 中断')+'</time><'+(type==='audio'?'audio':'video')+' controls preload="none" src="'+esc(url)+'"></'+(type==='audio'?'audio':'video')+'></div>';});
    else h+='<p class="media-history-empty">'+(!records?'读取中…':records.error||('暂无'+(type==='audio'?'录音':'录像')))+'</p>';
  }else h+='<p class="media-history-empty">'+(state.error||(!state.loaded?'读取中…':'暂无照片'))+'</p>';
  $('mediaHistoryWrap').innerHTML=h+'</div></section>';
}
function reportPhotoHtml(d){
  var state=d?photoHistory(d):null,photos=state?visiblePhotos(state):[];
  var index=state?Math.max(0,photos.findIndex(function(p){return p.report_id===state.selected;})):0,photo=photos[index];
  var h='<div class="remote-preview">';
  h+=photo?'<img src="/api/elfremote/report-photo?'+esc(new URLSearchParams({device_id:d.id,report_id:photo.report_id}).toString())+'" alt="设备上报照片" onerror="this.hidden=true;this.parentNode.querySelector(\'.photo-error\').hidden=false"><span class="photo-error" hidden>照片暂不可用</span>':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg><span>'+(state?(state.error||(!state.loaded&&!gatewayDevice(d)?'照片读取中…':'暂无上报照片')):'画面与播放区域')+'</span>';
  h+='<button type="button" class="photo-nav photo-prev" aria-label="上一张照片" onclick="stepReportPhoto(1)"'+(index+1<photos.length?'':' disabled')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m14 6-6 6 6 6"/></svg></button>';
  h+='<button type="button" class="photo-nav photo-next" aria-label="下一张照片" onclick="stepReportPhoto(-1)"'+(index>0?'':' disabled')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m10 6 6 6-6 6"/></svg></button>';
  if(photo)h+='<time class="photo-time" datetime="'+esc(photo.captured_at)+'" title="拍摄时间 · 悉尼">'+esc(sydney(photo.captured_at))+'</time>';
  return h+'</div>';
}
function trafficDay(){var p=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());var v={};p.forEach(function(x){v[x.type]=x.value;});return v.year+'-'+v.month+'-'+v.day;}
function shiftTrafficDay(day,n){return new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);}
function trafficBytes(n){return (Number(n||0)/1000).toFixed(1)+' KB';}
function dailyTrafficHtml(row){return row && row.available?'接收 '+trafficBytes(row.rx_bytes)+'　发送 '+trafficBytes(row.tx_bytes):'无数据';}
function renderRemoteConsole(){
  var box=$('remoteConsole');if(!box) return;
  var d=currentDev(),day=trafficDay(),key=d?d.id+'|'+day+'|'+(d.traffic&&d.traffic.sampled_at_ms||0):'',cached=DAILY_CACHE[key];
  var errorText=serviceErrorText(),gateway=gatewayDevice(d),media=!gateway&&typeof ElfMedia!=='undefined'?ElfMedia:null;
  var h='<div class="remote-head"><div class="remote-title"><h3>通信终端</h3>'+(gateway?'<button type="button" class="device-action btn-green media-connect" disabled>连接</button>':(media?.connectionControl(d)||''))+(media?media.feedback(d):'')+'<span id="serviceError" role="status"'+(errorText?'':' hidden')+'>'+esc(errorText)+'</span></div><div class="remote-head-actions"><span class="remote-device">'+esc(d?d.name:'未选择设备')+'</span><button type="button" class="traffic-link" onclick="openMediaHistory()"'+(d?'':' disabled')+'>历史记录</button></div></div>';
  var historical=trajectoryPreview(),event=trajectoryEvent(),photoNode=box.querySelector('.trajectory-photo'),photoKey=event&&!historyState().playItem?JSON.stringify([selDev,event.key,historical]):null,retainPhoto=photoNode&&photoKey&&photoNode.dataset.trajectoryKey===photoKey?photoNode:null;if(retainPhoto)historical='<div class="remote-preview trajectory-photo"></div>';
  if(gateway&&typeof ElfMedia!=='undefined')ElfMedia.preview(d,'');
  h+=(historical&&!(media&&media.isActive())?historical:(media?media.preview(d,reportPhotoHtml(d)):reportPhotoHtml(d)))+'<div class="remote-controls">';
  h+=gateway?gatewayAlarmHtml(d):media?media.controls(d):['PTT','电话','麦克风','拍照','录像','警报'].map(function(label){return '<button type="button" disabled>'+label+'</button>';}).join('');
  h+='</div>';
  h+='<div class="remote-traffic"><strong>当日流量</strong><span>'+(d?(cached?(cached.error?(DAILY_LAST[d.id+'|'+day]?dailyTrafficHtml(DAILY_LAST[d.id+'|'+day]):'—'):(cached.pending?'读取中…':dailyTrafficHtml(cached.row))):'读取中…'):'未选择设备')+'</span><button class="traffic-link" onclick="openTrafficHistory()"'+(d?'':' disabled')+'>查看历史流量</button></div>';
  var retained=media?.previewNode?.(d)||(historical&&!(media&&media.isActive())?retainPhoto:null);
  if(retained&&retained.parentNode===box){
    // 保持正在播放的元素始终连接DOM，仅更新外框前后的标题和控件。
    var template=document.createElement('template');template.innerHTML=h;
    var nextPreview=template.content.querySelector('.remote-preview');
    if(nextPreview){
      while(retained.previousSibling)retained.previousSibling.remove();
      while(retained.nextSibling)retained.nextSibling.remove();
      while(template.content.firstChild!==nextPreview)box.insertBefore(template.content.firstChild,retained);
      nextPreview.remove();box.appendChild(template.content);
    }else box.innerHTML=h;
  }else box.innerHTML=h;
  var placeholder=box.querySelector('.trajectory-photo');if(placeholder&&retainPhoto){if(placeholder!==retainPhoto)placeholder.replaceWith(retainPhoto);}else if(placeholder&&photoKey)placeholder.dataset.trajectoryKey=photoKey;
  if(media){media.mount(d);}
  trajectoryMount();
  if(d&&!gateway)loadReportPhotos(d);
  if(d && !document.hidden && (!cached||(cached.error&&Date.now()>=cached.retryAt))){
    DAILY_CACHE[key]={pending:true};
    fetch('/api/devices/traffic?'+new URLSearchParams({device_id:d.id,from:day,to:day})).then(readServiceJson).then(function(x){
      DAILY_CACHE[key]={row:x.days[0]};DAILY_LAST[d.id+'|'+day]=x.days[0];DAILY_FAILURES[d.id]=0;setServiceError('traffic:'+d.id,null);
    }).catch(function(e){
      var failures=DAILY_FAILURES[d.id]=(DAILY_FAILURES[d.id]||0)+1;
      DAILY_CACHE[key]={error:true,retryAt:Date.now()+Math.max(e.retryAfter||0,Math.min(300000,15000*Math.pow(2,Math.min(5,failures-1))))};setServiceError('traffic:'+d.id,e);
    }).finally(function(){if(currentDev()&&currentDev().id===d.id) renderRemoteConsole();});
  }
}
function openTrafficHistory(){
  var d=currentDev();if(!d)return;var to=trafficDay();
  TRAFFIC_HISTORY={seq:TRAFFIC_HISTORY.seq+1,id:d.id,name:d.name,days:[]};
  $('trafficHistoryBody').innerHTML='<div class="traffic-header"><h3>历史流量</h3><div class="traffic-range"><input type="date" aria-label="开始日期" id="trafficFrom" value="'+shiftTrafficDay(to,-29)+'" onchange="loadTrafficHistory()"><span>–</span><input type="date" aria-label="结束日期" id="trafficTo" value="'+to+'" onchange="loadTrafficHistory()"></div><button class="btn-close" onclick="closeTrafficHistory()" aria-label="关闭流量历史">&times;</button></div><div class="traffic-chart-frame"><div id="trafficY"></div><div id="trafficChart"></div></div><p id="trafficDetail" role="status"></p>';
  show('trafficHistoryWrap');loadTrafficHistory();
}
function closeTrafficHistory(){TRAFFIC_HISTORY.seq++;hide('trafficHistoryWrap');}
function loadTrafficHistory(){
  var state=TRAFFIC_HISTORY,seq=++state.seq,from=$('trafficFrom').value,to=$('trafficTo').value;
  if(!from||!to||from>to||Date.parse(to)-Date.parse(from)>365*86400000){$('trafficDetail').textContent='请选择不超过366天的有效日期范围';return Promise.resolve();}
  $('trafficDetail').textContent='读取中…';
  return fetch('/api/devices/traffic?'+new URLSearchParams({device_id:state.id,from:from,to:to})).then(function(r){if(!r.ok)throw Error('查询失败');return r.json();}).then(function(x){
    if(TRAFFIC_HISTORY!==state||seq!==state.seq)return;if(!x.ok)throw Error(x.msg||'查询失败');
    state.days=x.days;renderTrafficChart();selectTrafficBar(state.days.length-1);
  }).catch(function(e){if(TRAFFIC_HISTORY===state&&seq===state.seq){$('trafficChart').innerHTML='';$('trafficDetail').textContent=e.message;}});
}
function renderTrafficChart(){
  var days=TRAFFIC_HISTORY.days,peak=Math.max(1000,...days.map(function(d){return d.rx_bytes+d.tx_bytes;}));
  var power=Math.pow(10,Math.floor(Math.log10(peak/3))),step=[1,2,5,10].map(function(n){return n*power;}).find(function(n){return n>=peak/3;}),max=step*3;
  $('trafficY').innerHTML='<small>KB</small>'+[3,2,1,0].map(function(n){return '<span style="top:'+((3-n)*70)+'px">'+(n*step/1000).toLocaleString('en',{maximumFractionDigits:1})+'</span>';}).join('');
  var axis=days.length?[0,Math.floor((days.length-1)/2),days.length-1].filter(function(n,i,a){return a.indexOf(n)===i;}):[];
  $('trafficChart').innerHTML='<div class="traffic-plot" style="min-width:'+Math.max(0,days.length*8)+'px"><div class="traffic-bars">'+days.map(function(d,i){
    var title=d.date+' · '+dailyTrafficHtml(d);
    return '<button class="traffic-bar" onclick="selectTrafficBar('+i+')" title="'+esc(title)+'" aria-label="'+esc(title)+'"><span class="traffic-stack">'+(d.available?'<i class="traffic-tx" style="height:'+Math.max(d.tx_bytes?1:0,d.tx_bytes/max*210)+'px"></i><i class="traffic-rx" style="height:'+Math.max(d.rx_bytes?1:0,d.rx_bytes/max*210)+'px"></i>':'')+'</span>'+(!d.available||d.rx_bytes+d.tx_bytes===0?'<span class="traffic-empty" aria-hidden="true"></span>':'')+'</button>';
  }).join('')+'</div><div class="traffic-axis">'+axis.map(function(i){return '<span style="left:'+((i+.5)/days.length*100)+'%">'+days[i].date.slice(5).replace('-','/')+'</span>';}).join('')+'</div></div>';
}
function selectTrafficBar(i){
  var d=TRAFFIC_HISTORY.days[i];if(!d)return;
  $('trafficDetail').innerHTML=esc(d.date)+' · '+(d.available?'<span class="traffic-rx-text">接收 '+trafficBytes(d.rx_bytes)+'</span> / <span class="traffic-tx-text">发送 '+trafficBytes(d.tx_bytes)+'</span> / 总计 '+trafficBytes(d.rx_bytes+d.tx_bytes):'无数据');
  document.querySelectorAll('.traffic-bar').forEach(function(b,n){b.classList.toggle('selected',n===i);if(n===i){var chart=$('trafficChart'),bar=b.getBoundingClientRect(),view=chart.getBoundingClientRect();chart.scrollLeft+=bar.left-view.left-(chart.clientWidth-bar.width)/2;}});
}
var SYSTEM_TAB='Wi-Fi';
var SYSTEM_GROUPS={'Wi-Fi':[],'网络与连接':['移动数据','热点','蓝牙与已配对设备','USB状态'],'应用':['应用列表','权限','通知','后台限制'],'声音与显示':['音量','亮度','字体大小'],'语言与时间':['语言','自动时间','时区'],'账号配置':[]};
function selectSystemTab(tab){SYSTEM_TAB=tab;renderOps();if(tab!=='账号配置'&&tab!=='故障记录'&&tab!=='网络代理'&&!gatewayDevice(currentDev()))readSystemSettings();}
function pageSystem(dis){
  var gateway=gatewayDevice(currentDev()),tabs=Object.keys(SYSTEM_GROUPS),faults=!gateway&&typeof ElfFaults!=='undefined'&&ElfFaults.available(currentDev());if(faults)tabs.push('故障记录');if(currentDev()&&currentDev().managed_proxy_tasks===true)tabs.splice(tabs.indexOf('账号配置'),0,'网络代理');if(!tabs.includes(SYSTEM_TAB))SYSTEM_TAB='Wi-Fi';
  var h='<div class="system-layout"><nav class="system-tabs" aria-label="系统配置分类">'+tabs.map(function(k){return '<button class="btn-gray'+(SYSTEM_TAB===k?' active':'')+'" aria-pressed="'+(SYSTEM_TAB===k)+'" onclick="selectSystemTab(\''+k+'\')">'+k+'</button>';}).join('')+'</nav><section class="system-content">';
  if(SYSTEM_TAB==='网络代理')return h+pageProxySettings(currentDev())+'</section></div>';
  if(SYSTEM_TAB==='账号配置')return h+pageAccountSettings(dis)+'</section></div>';
  if(SYSTEM_TAB==='故障记录')return h+ElfFaults.page()+'</section></div>';
  if(SYSTEM_TAB==='Wi-Fi')return h+'<div class="system-wifi">'+pageWifi(dis).replace('<table','<div class="system-table-scroll"><table').replace('</table>','</table></div>')+'</div></section></div>';
  return h+pageSystemSettings(dis)+'</section></div>';
}

function gatewayNetworkValue(label,value){return '<div><span>'+esc(label)+'</span><span>'+esc(value)+'</span></div>';}
function gatewayProxyFlag(value,on,off){return typeof value==='boolean'?(value?(on||'正常'):(off||'未就绪')):'尚未上报';}
function gatewayProxyError(value){return ({none:'无',not_configured:'尚未配置',core_missing:'代理核心缺失',core_verification_failed:'代理核心校验失败',config_invalid:'配置无效',config_read_failed:'配置读取失败',config_hash_mismatch:'配置校验不一致',process_start_failed:'代理启动失败',process_stop_failed:'代理停止失败',process_not_running:'代理未运行',listener_unavailable:'监听端口不可用',proxy_unreachable:'代理节点不可达',https_test_failed:'管理 HTTPS 检测失败',mqtt_test_failed:'管理 MQTT 检测失败',adb_wss_test_failed:'ADB WSS 检测失败',file_download_test_failed:'文件下载检测失败',rollback_failed:'配置回滚失败',unknown:'未知错误'})[value]||'无';}
function pageGatewayNetworkSettings(d){
  var m=d&&d.mobile_network,snapshot=d&&d.system_settings&&d.system_settings.network||{},mobile='尚未收到状态';
  if(d.managed_mobile_status!==true)mobile='请更新客户端后查看';
  else if(m&&m.available!==true)mobile='状态暂不可用';
  else if(m)mobile=m.data_switch_readable?(m.mobile_data_enabled?'已开启':'已关闭'):'状态不可读取';
  var networkNames={unknown:'未知',gprs:'GPRS',edge:'EDGE',umts:'UMTS',hsdpa:'HSDPA',hsupa:'HSUPA',hspa:'HSPA',cdma:'CDMA',
    '1xrtt':'1xRTT',evdo_0:'EVDO 0',evdo_a:'EVDO A',evdo_b:'EVDO B',ehrpd:'eHRPD',iden:'iDEN',hspap:'HSPA+',lte:'LTE',td_scdma:'TD-SCDMA',iwlan:'IWLAN',nr:'5G NR'};
  var bluetooth=typeof snapshot.bluetooth==='boolean'?(snapshot.bluetooth?'已开启':'已关闭'):'状态不可用';
  var usb=typeof snapshot.usb==='string'&&snapshot.usb?snapshot.usb.split(',').map(function(mode){return {mtp:'文件传输',adb:'USB调试',rndis:'USB网络共享',ptp:'照片传输',none:'未启用'}[mode]||mode;}).join(' · '):'状态不可用';
  var h='<div class="system-items">'+gatewayNetworkValue('移动数据',mobile);
  if(m&&m.available===true)h+=gatewayNetworkValue('SIM状态',m.sim_ready?'已就绪':'未就绪')+gatewayNetworkValue('当前数据网络',networkNames[m.current_data_network_type]||'未知')
    +gatewayNetworkValue('运营商配置',m.carrier_config_readable?'可读取':'不可读取')+gatewayNetworkValue('APN配置',m.apn_provider_readable?'可读取':'不可读取');
  h+=gatewayNetworkValue('蓝牙',bluetooth)+gatewayNetworkValue('USB状态',usb)+'</div>';
  h+='<div class="system-setting-section"><h4>已配对蓝牙设备</h4>'+((snapshot.paired||[]).length?'<div class="system-items">'+snapshot.paired.map(function(p){return gatewayNetworkValue(p.name||'蓝牙设备',p.address||'');}).join('')+'</div>':'<p class="muted">'+(snapshot.bluetooth===false?'蓝牙已关闭':'暂无已配对设备信息')+'</p>')+'</div>';
  return h;
}

// 代理那一段原先长在 pageGatewayNetworkSettings 里，只有网关型号看得到。
// D31 同样要用，而网关那页的移动数据/SIM/蓝牙/USB 都是网关特有的，不该带给 D31，
// 所以整段拆成独立页，按设备上报的 managed_proxy_tasks 能力位显示。
// 核心改为按需下载之后，「没装」是正常态，不是「尚未上报」——设备会报 version:null 且
// asset_verified:false。两者显示成同一句话，使用者分不清是设备没说话还是核心确实不在。
function proxyCoreLabel(p){
  if(p.version)return p.version+' · '+gatewayProxyFlag(p.core_verified,'已核验','校验失败');
  if(p.version===null&&p.asset_verified===false)return '未安装（按需下载）';
  return '尚未上报';
}

function proxyNodeRows(d,blocked){
  var nodes=d.proxy_nodes;
  if(!nodes)return '<p class="muted">设备尚未上报服务器列表。下发一次配置后即可看到。</p>';
  if(!nodes.length)return '<p class="muted">当前配置里没有可用服务器。</p>';
  var rows=nodes.map(function(n){
    var delay=n.delay_ms===null?'未测速':n.delay_ms+' ms';
    // 自动挑最快的那一项单独标一下：操作者多数时候该选它，不该去手点某一台机器。
    var label=n.kind==='auto'?esc(n.name)+' <span class="muted">（自动挑最快）</span>':esc(n.name);
    return '<tr><td>'+(n.selected?'● ':'○ ')+label
      +'</td><td style="text-align:right">'+esc(delay)+'</td><td style="text-align:right">'
      +'<button class="btn-gray"'+(blocked||n.selected?' disabled':'')
      +' onclick="selectProxyNode(&quot;'+esc(n.name)+'&quot;)">'+(n.selected?'使用中':'改用')+'</button></td></tr>';
  }).join('');
  return '<table class="tbl"><tbody>'+rows+'</tbody></table>';
}
function proxyAppRows(d,blocked){
  var applied=d.proxy_apps||[],apps=d.installed_apps;
  if(!apps){
    // 设备还没报应用清单时不能什么都不显示——至少让人看见当前生效的是哪几个，
    // 否则这页看起来像「没有任何程序走代理」，那是假的。
    var current=applied.length?applied.map(function(x){return '<li>'+esc(x)+'</li>';}).join(''):'<li class="muted">（无）</li>';
    return '<p class="muted">设备尚未上报已安装应用，暂时无法勾选。当前生效的名单：</p><ul>'+current+'</ul>';
  }
  if(!apps.length)return '<p class="muted">设备上没有可选的应用。</p>';
  return apps.map(function(a){
    var on=applied.indexOf(a.package)>=0;
    return '<label class="chk"><input type="checkbox" class="proxy-app" value="'+esc(a.package)+'"'
      +(on?' checked':'')+(blocked?' disabled':'')+'> '+esc(a.label)
      +' <span class="muted">'+esc(a.package)+'</span></label>';
  }).join('');
}
function pageProxySettings(d){
  if(!d)return '<p class="muted">请先选择设备</p>';
  if(d.managed_proxy_tasks!==true)return '<p class="muted">本机客户端尚未支持代理管理。</p>';
  var p=d.proxy_runtime||{},cfg=d.proxy_config||{},run=MAINTENANCE_RUN[d.id]||{};
  var blocked=d.enabled===false||run.pending?' disabled':'';
  var disabled=!!blocked;
  var nodes=d.proxy_nodes||[],active=nodes.filter(function(n){return n.selected;})[0];
  var state=p.running?'已连接':(p.version===null&&p.core_verified===false)?'代理核心未安装':'已断开';
  var current=active?active.name+(active.delay_ms===null?'':' · '+active.delay_ms+' ms')
    :(d.proxy_selected_node||'尚未选择');
  var h='';
  h+='<div class="system-setting-section"><h4>代理开关</h4><div class="system-items">'
    +gatewayNetworkValue('状态',state)
    +gatewayNetworkValue('当前服务器',current)
    +gatewayNetworkValue('走代理的程序',(d.proxy_apps&&d.proxy_apps.length)?d.proxy_apps.join('、'):'尚未设置')
    +'</div>'
    +'<div class="ops-actions" style="margin-top:12px">'
    +'<button class="btn-green" onclick="enqueueProxyTask(&quot;start_proxy&quot;)"'+blocked+'>启动</button>'
    +'<button class="btn-gray" onclick="enqueueProxyTask(&quot;stop_proxy&quot;)"'+blocked+'>停止</button>'
    +'<button class="btn-gray" onclick="enqueueProxyTask(&quot;test_proxy&quot;)"'+blocked+'>测速</button>'
    +'<span role="status">'+esc(run.pending?'正在下发':run.message
      ||(d.task&&['configure_proxy','start_proxy','stop_proxy','test_proxy','select_proxy_node','set_proxy_apps'].indexOf(d.task.type)>=0?(d.task.detail||d.task.label):''))
    +'</span></div></div>';
  h+='<div class="system-setting-section"><h4>代理服务器</h4>'+proxyNodeRows(d,disabled)+'</div>';
  h+='<div class="system-setting-section"><h4>哪些程序走代理</h4>'+proxyAppRows(d,disabled)
    +(d.installed_apps?'<div class="ops-actions" style="margin-top:12px"><button class="btn-green" onclick="saveProxyApps()"'+blocked+'>保存</button></div>':'')
    +'</div>';
  h+='<div class="system-setting-section"><h4>配置</h4><div class="system-items">'
    +gatewayNetworkValue('版本',p.config_version||cfg.version||'尚未下发')
    +gatewayNetworkValue('服务器数量',nodes.length?String(nodes.length):'—')
    +'</div><div class="ops-actions" style="margin-top:12px">'
    +'<button class="btn-gray" onclick="redeployProxyConfig()"'+(cfg.sha256?blocked:' disabled')+'>重新下发配置</button></div></div>';
  // 那十六行诊断留着，但收进折叠区：排障时要用，日常操作时不该占满整页。
  h+='<details class="system-setting-section"><summary>诊断详情</summary><div class="system-items">'
    +gatewayNetworkValue('当前直连网络',d.network==='cellular'?'移动数据':d.network==='wifi'?'Wi-Fi':d.network==='ethernet'?'有线网络':'未知')
    +gatewayNetworkValue('当前管理通道',p.management_via==='proxy'?'代理':p.management_via==='direct'?'直连':'尚未上报')
    +gatewayNetworkValue('转发核心',proxyCoreLabel(p))
    +gatewayNetworkValue('配置状态',gatewayProxyFlag(p.configured,'已配置','未配置'))
    +gatewayNetworkValue('HTTP 监听',gatewayProxyFlag(p.http_ready,'就绪','未就绪'))
    +gatewayNetworkValue('SOCKS 监听',gatewayProxyFlag(p.socks_ready,'就绪','未就绪'))
    +gatewayNetworkValue('代理节点',gatewayProxyFlag(p.proxy_reachable,'可达','不可达'))
    +gatewayNetworkValue('管理 HTTPS',gatewayProxyFlag(p.management_https_via_proxy,'代理可用','尚未验证'))
    +gatewayNetworkValue('管理 MQTT',gatewayProxyFlag(p.management_mqtt_via_proxy,'代理可用','尚未验证'))
    +gatewayNetworkValue('ADB WSS',gatewayProxyFlag(p.adb_wss_via_proxy_ready,'代理可用','尚未验证'))
    +gatewayNetworkValue('文件下载',gatewayProxyFlag(p.file_download_via_proxy_ready,'代理可用','尚未验证'))
    +gatewayNetworkValue('SIP TLS / RTP','直连（固定）')+gatewayNetworkValue('蜂窝 IMS','直连（固定）')
    +gatewayNetworkValue('局域网','直连（固定）')
    +gatewayNetworkValue('最后检查',p.checked_at_ms?sydney(new Date(p.checked_at_ms).toISOString()):'尚未上报')
    +gatewayNetworkValue('错误状态',gatewayProxyError(p.error_category))
    +'</div></details>';
  return h;
}

var SYSTEM_GROUP_IDS={'Wi-Fi':'wifi','网络与连接':'network','应用':'apps','声音与显示':'sound','语言与时间':'time'};
function systemSettingsState(){var u=uiOf();return u.systemSettings||(u.systemSettings={pending:false,message:'',package:'',offset:0});}
function systemSnapshot(){var d=currentDev();return d&&d.system_settings&&d.system_settings[SYSTEM_GROUP_IDS[SYSTEM_TAB]];}
function systemField(key,label,control,blocked){return '<form class="system-setting-row" onsubmit="event.preventDefault();saveSystemField(\''+key+'\')"><label for="setting-'+key+'">'+esc(label)+'</label>'+control+'<button class="btn-green" type="submit"'+blocked+'>保存</button></form>';}
function systemWriteBlocked(key,blocked){var snapshot=systemSnapshot();return blocked||(!systemSettingAllowed(currentDev(),SYSTEM_GROUP_IDS[SYSTEM_TAB],key,snapshot&&snapshot.package)?' disabled':'');}
function systemNumber(key,label,value,min,max,step,blocked){blocked=systemWriteBlocked(key,blocked);if(!Number.isFinite(value))return '<div class="system-setting-row"><label>'+esc(label)+'</label><span class="muted">不可用</span></div>';return systemField(key,label,'<input class="inp" id="setting-'+key+'" type="number" value="'+esc(value)+'" min="'+min+'" max="'+max+'" step="'+step+'" required'+blocked+'>',blocked);}
function systemToggle(key,label,value,blocked){blocked=systemWriteBlocked(key,blocked);if(typeof value!=='boolean')return '<div class="system-setting-row"><label>'+esc(label)+'</label><span class="muted">不可用</span></div>';return systemField(key,label,'<select class="inp" id="setting-'+key+'"'+blocked+'><option value="true"'+(value?' selected':'')+'>开启</option><option value="false"'+(!value?' selected':'')+'>关闭</option></select>',blocked);}
function systemBackgroundSetting(data,blocked){
  if(data.background_supported===false)return '<div class="system-setting-row"><label>允许后台运行</label><span class="muted">此系统不支持单独设置</span></div>';
  return systemToggle('background','允许后台运行',data.background,blocked);
}
function pageSystemSettings(dis){
  var d=currentDev();if(!d)return '<p class="muted">请先选择设备</p>';
  var state=systemSettingsState(),data=systemSnapshot(),group=SYSTEM_GROUP_IDS[SYSTEM_TAB],blocked=dis||(!d.managed_system_settings||d.enabled===false||state.pending?' disabled':'');
  if(gatewayDevice(d)&&group==='network')return pageGatewayNetworkSettings(d);
  var h='<div class="ops-actions"><button class="btn-gray" onclick="readSystemSettings()"'+blocked+'>读取当前设置</button><span role="status">'+esc(state.message||(!d.managed_system_settings?'请更新客户端后使用':data?'读取于 '+sydney(data.sampled_at):'尚未读取设备设置'))+'</span></div>';
  if(!data)return h;
  if(group==='sound'){
    h+='<div class="system-settings-grid">';[['media','媒体音量'],['ring','铃声音量'],['alarm','闹钟音量'],['call','通话音量']].forEach(function(item){h+=systemNumber(item[0],item[1],data[item[0]],0,(data.maximum||{})[item[0]],1,blocked);});
    h+=systemToggle('brightness_auto','自动亮度',data.brightness_auto,blocked)+systemNumber('brightness','屏幕亮度',data.brightness,1,255,1,blocked||(data.brightness_auto?' disabled':''))+systemNumber('font_scale','字体大小',data.font_scale,.85,1.5,.05,blocked)+'</div>';
  }else if(group==='time'){
    h+='<div class="system-settings-grid">'+systemToggle('auto_time','自动时间',data.auto_time,blocked)+systemToggle('auto_time_zone','自动时区',data.auto_time_zone,blocked);
    var localeBlocked=systemWriteBlocked('locale',blocked);
    var locales=Array.from(new Set([data.locale].concat(data.locales||[]))).filter(Boolean),names;try{names=new Intl.DisplayNames(['zh-CN'],{type:'language'});}catch(e){}
    h+=systemField('locale','系统语言','<select class="inp" id="setting-locale"'+localeBlocked+'>'+locales.map(function(l){var label=l;try{if(names)label=names.of(l);}catch(e){}return '<option value="'+esc(l)+'"'+(l===data.locale?' selected':'')+'>'+esc(label)+' · '+esc(l)+'</option>';}).join('')+'</select>',localeBlocked);
    var zones;try{zones=Intl.supportedValuesOf('timeZone');}catch(e){zones=['Australia/Sydney','Australia/Brisbane','Australia/Perth','UTC'];}zones=Array.from(new Set([data.timezone,'UTC'].concat(zones))).filter(function(zone){return !data.timezones||data.timezones.includes(zone);});
    var zoneDisabled=blocked||(data.auto_time_zone?' disabled':'');
    h+=systemField('timezone','时区','<select class="inp" id="setting-timezone"'+zoneDisabled+'>'+zones.map(function(z){return '<option value="'+esc(z)+'"'+(z===data.timezone?' selected':'')+'>'+esc(z)+'</option>';}).join('')+'</select>',zoneDisabled)+'</div>';
  }else if(group==='network'){
    h+='<div class="system-settings-grid">'+systemToggle('mobile_data',data.mobile_available?'移动数据':'未检测到SIM卡',data.mobile_data,blocked||(!data.mobile_available?' disabled':''))+systemToggle('bluetooth',data.bluetooth_supported?'蓝牙':'设备无蓝牙',data.bluetooth,blocked||(!data.bluetooth_supported?' disabled':''))+'</div>';
    var hotspot=data.hotspot||{},hotspotBlocked=systemWriteBlocked('hotspot',blocked)||(!data.hotspot||typeof hotspot.enabled!=='boolean'?' disabled':'');
    h+='<div class="system-setting-section"><h4>热点</h4><form class="ops-actions" onsubmit="event.preventDefault();saveSystemHotspot(true)"><input class="inp" id="setting-hotspot-name" aria-label="热点名称" placeholder="热点名称" value="'+esc(hotspot.ssid||'')+'" required'+hotspotBlocked+'><input class="inp" id="setting-hotspot-password" type="password" aria-label="热点密码" placeholder="热点密码" minlength="8" maxlength="63" autocomplete="new-password" required'+hotspotBlocked+'><button class="btn-green"'+hotspotBlocked+'>保存并开启</button><button type="button" class="btn-gray" onclick="saveSystemHotspot(false)"'+(hotspotBlocked||(!hotspot.enabled?' disabled':''))+'>关闭热点</button><span>'+esc(typeof hotspot.enabled!=='boolean'?'不可用':hotspot.enabled?'已开启':'已关闭')+'</span></form></div>';
    h+='<div class="system-setting-section"><h4>已配对蓝牙设备</h4>'+((data.paired||[]).length?'<div class="system-items">'+data.paired.map(function(p){return '<div><span>'+esc(p.name||'蓝牙设备')+'</span><span>'+esc(p.address)+'</span></div>';}).join('')+'</div>':'<p class="muted">'+(data.bluetooth?'暂无已配对设备':'蓝牙已关闭')+'</p>')+'</div><div class="system-items"><div><span>USB模式</span><span>'+esc((data.usb||'none').split(',').map(function(mode){return {mtp:'文件传输',adb:'USB调试',rndis:'USB网络共享',ptp:'照片传输',none:'未启用'}[mode]||mode;}).join(' · '))+'</span></div></div>';
  }else if(group==='apps'){
    if(data.package){
      h+='<div class="system-setting-section"><div class="ops-actions"><button class="btn-gray" onclick="systemChooseApp(\'\')"'+blocked+'>返回应用列表</button><span>'+esc(data.name)+' · '+esc(data.version||'')+'</span></div><p class="muted">'+esc(data.package)+'</p></div><div class="system-settings-grid">'+systemToggle('enabled','应用启用',data.enabled,blocked)+systemToggle('notifications','允许通知',data.notifications,blocked)+systemBackgroundSetting(data,blocked)+'</div><div class="system-setting-section"><h4>运行时权限</h4><div class="system-items">';
      (data.permissions||[]).forEach(function(p,i){h+='<div><span>'+esc(p.label||p.name)+'</span><button class="'+(p.granted?'btn-gray':'btn-green')+'" onclick="systemPermission('+i+')"'+systemWriteBlocked('permission',blocked)+'>'+esc(p.granted?'撤销':'允许')+'</button></div>';});h+=(data.permissions||[]).length?'':'<p class="muted">该应用没有可调整的运行时权限</p>';h+='</div></div>';
    }else{
      h+='<div class="system-setting-section function-table"><table><thead><tr><th>应用</th><th>状态</th><th></th></tr></thead><tbody>'+(data.apps||[]).map(function(a){return '<tr><td>'+esc(a.name)+'<br><span class="muted">'+esc(a.package)+'</span></td><td>'+esc(a.enabled?'已启用':'已停用')+'</td><td><button class="btn-gray" data-package="'+esc(a.package)+'" onclick="systemChooseApp(this.dataset.package)"'+blocked+'>设置</button></td></tr>';}).join('')+'</tbody></table></div><div class="ops-actions"><button class="btn-gray" onclick="systemAppsPage(-1)"'+(blocked||data.offset===0?' disabled':'')+'>上一页</button><span>共 '+data.total+' 个应用</span><button class="btn-gray" onclick="systemAppsPage(1)"'+(blocked||data.next<0?' disabled':'')+'>下一页</button></div>';
    }
  }
  return h;
}
async function runSystemSettings(params){
  var d=currentDev();if(!d||!d.managed_system_settings||d.enabled===false)return;var state=systemSettingsState();if(params.action==='set'&&!systemSettingAllowed(d,params.group,params.key,params.package)){state.message='设备尚不支持此设置';renderOps();return;}if(state.pending){if(params.action==='read')state.nextRead=params;return;}
  state.pending=true;state.message=params.action==='set'?'正在应用设置':'正在读取设备设置';renderOps();
  try{
    var r=await fileApi('/api/elfremote/task',{device_id:d.id,type:'system_config',id:'settings-'+crypto.randomUUID(),params:params}),task,poll={};
    while(!poll.resultPoll||poll.resultPoll.attempts<125){
      var x=null;
      try{x=await readWatchedTask(poll,d.id,r.task.id);}
      catch(e){if(e.stopPolling)throw e;state.message=e.message;}
      if(x)task=x.task;
      if(task&&['success','failed','rejected','expired'].includes(task.state))break;
      await new Promise(function(resolve){setTimeout(resolve,1200);});
    }
    if(!task||task.state!=='success')throw Error(task&&task.result&&task.result.text||task&&task.detail||'尚未收到完成结果，请稍后重新读取');
    if(task.network){state.message=task.detail||'网络设置已确认';return;}
    if(task.result.truncated)throw Error('设备结果不完整，请重新读取');
    var snapshot=JSON.parse(task.result.text),current=DEV.find(function(x){return x.id===d.id;});if(current)current.system_settings=Object.assign({},current.system_settings,{[params.group]:snapshot});
    state.message=params.action==='set'?'设置已生效':'已读取 · '+sydney(snapshot.sampled_at);
    if(params.group==='wifi'&&$('wifiPw'))$('wifiPw').value='';
  }catch(e){state.message=e.message;}finally{state.pending=false;var next=state.nextRead;state.nextRead=null;if(selDev===d.id&&selFn==='wifi'){renderOps();if(next&&next.group===SYSTEM_GROUP_IDS[SYSTEM_TAB])runSystemSettings(next);}}
}
function readSystemSettings(){var d=currentDev();if(!d||!d.managed_system_settings)return;var group=SYSTEM_GROUP_IDS[SYSTEM_TAB],s=systemSettingsState();if(group)runSystemSettings({group:group,action:'read',package:group==='apps'?s.package:'',offset:group==='apps'?s.offset:0});}
function saveSystemField(key){var group=SYSTEM_GROUP_IDS[SYSTEM_TAB],el=$('setting-'+key),v=el.value;if(el.type==='number')v=Number(v);else if(v==='true'||v==='false')v=v==='true';runSystemSettings({group:group,action:'set',key:key,value:v,package:group==='apps'?systemSnapshot().package:''});}
function saveSystemHotspot(enabled){runSystemSettings({group:'network',action:'set',key:'hotspot',value:{enabled:enabled,ssid:$('setting-hotspot-name').value.trim(),password:$('setting-hotspot-password').value}});}
function systemChooseApp(pkg){var s=systemSettingsState();s.package=pkg;s.offset=0;readSystemSettings();}
function systemAppsPage(direction){var s=systemSettingsState(),d=systemSnapshot();s.offset=direction>0?d.next:Math.max(0,d.offset-15);readSystemSettings();}
function systemPermission(i){var d=systemSnapshot(),p=d.permissions[i];runSystemSettings({group:'apps',action:'set',package:d.package,key:'permission',value:{name:p.name,granted:!p.granted}});}
var ACCOUNT_LABELS={Linphone:'Linphone',Zello:'Zello',Nexui:'Nexui 电话',QUIK:'QUIK 短信',Gateway:'Pixel 网关'};
var ACCOUNT_TARGETS={Linphone:'linphone',Nexui:'nexui',QUIK:'quik',Gateway:'gateway'};
function accountSoftware(d){
  if(!d)return [];
  var model=MODELS.find(function(m){return m.id===d.model_id;}),key=String(model&&model.registration_key||({mdl_d22:'d22',mdl_d31:'d31',mdl_h13:'h13'}[d.model_id])||d.model_name||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  var items=key==='d31'?['Nexui','QUIK']:key==='d22'?['Linphone','Zello']:key==='h13'?['Zello']:[];
  Object.keys(ACCOUNT_TARGETS).forEach(function(name){if((d.sip_targets||[]).some(function(t){return t.target===ACCOUNT_TARGETS[name];})&&!items.includes(name))items.push(name);});
  if(d.managed_zello_account===true&&!items.includes('Zello'))items.push('Zello');
  if(d.managed_sip_account===true&&!Array.isArray(d.sip_targets)&&key!=='d31'&&!items.includes('Linphone'))items.unshift('Linphone');
  return items;
}
function selectAccountTab(name){var d=currentDev();if(d&&accountSoftware(d).includes(name)){uiOf().accountTab=name;renderOps();}}
function pageAccountSettings(dis){
  var d=currentDev(),items=accountSoftware(d),u=uiOf();
  if(!items.length)return '<p class="muted">此型号尚未配置账号项目</p>';
  if(!items.includes(u.accountTab))u.accountTab=items[0];
  var h='<div class="account-tabs" role="group" aria-label="账号类型">'+items.map(function(name){return '<button class="btn-gray'+(u.accountTab===name?' active':'')+'" aria-pressed="'+(u.accountTab===name)+'" onclick="selectAccountTab(\''+name+'\')">'+ACCOUNT_LABELS[name]+'</button>';}).join('')+'</div>';
  return h+(u.accountTab==='Zello'?pageZelloAccount(dis):u.accountTab==='Linphone'?pageSipAccount(dis):pageMultiSipAccount(dis,ACCOUNT_TARGETS[u.accountTab]));
}
function pageZelloAccount(dis){
  var d=currentDev(),saved=d&&d.zello_account||{},t=d&&d.task||{},blocked=dis||(!d||!d.managed_zello_account||!maintenanceAvailable(d,'configure_zello')?' disabled':'');
  return '<form id="zelloAccountForm" class="account-fields" onsubmit="configureZelloAccount(event)"><label>普通Zello账号<input id="zelloAccountUser" class="inp" required autocomplete="off" value="'+esc(saved.username||'')+'"'+blocked+'></label><label>密码<input id="zelloAccountPassword" class="inp" required type="password" autocomplete="new-password"'+blocked+'></label><div class="ops-actions"><button type="submit" class="btn-green"'+blocked+'>保存并登录</button><span id="zelloAccountFeedback" role="status">'+esc(t.type==='configure_zello'?(t.detail||t.label):saved.updated_at?'上次登录成功 · '+sydney(saved.updated_at):d&&!d.managed_zello_account?'请更新客户端后使用':'尚未配置账号')+'</span></div></form>';
}
async function configureZelloAccount(event){
  event.preventDefault();var d=currentDev();if(!d||!d.managed_zello_account)return;
  var params={username:$('zelloAccountUser').value.trim(),password:$('zelloAccountPassword').value,type:'regular'},button=$('zelloAccountForm').querySelector('button[type=submit]');button.disabled=true;
  try{await fileApi('/api/elfremote/task',{device_id:d.id,type:'configure_zello',id:'zello-'+crypto.randomUUID(),params:params});if(selDev===d.id&&$('zelloAccountPassword')){$('zelloAccountPassword').value='';$('zelloAccountFeedback').textContent='已发送，等待设备登录';}loadDevices();}
  catch(e){if(selDev===d.id&&$('zelloAccountFeedback'))$('zelloAccountFeedback').textContent=e.message;}
  finally{params.password='';if(button.isConnected)button.disabled=false;}
}
function sipAccountRows(d){var rows=d&&Array.isArray(d.sip_accounts)?d.sip_accounts:[],target=d&&ACCOUNT_TARGETS[UI[d.id]&&UI[d.id].accountTab];return target?rows.filter(function(a){return a.target===target;}):rows;}
function selectedSipAccount(){
  var d=currentDev(),rows=sipAccountRows(d),u=uiOf();if(!u)return null;
  var found=rows.find(function(a){return a.target+'|'+a.account_id===u.sipSelection;});
  if(!found&&rows.length){found=rows[0];u.sipSelection=found.target+'|'+found.account_id;}
  return found||null;
}
function selectSipAccount(index){var rows=sipAccountRows(currentDev()),a=rows[Number(index)];if(a){uiOf().sipSelection=a.target+'|'+a.account_id;renderOps();}}
function sipConfigurationLabel(a){
  var r=a.configuration_result;if(!r)return a.configuration?'配置已保存':'尚未配置';
  return {pending:'等待设备配置',claimed:'设备已接收',running:'正在配置',success:'配置已写入',failed:'配置失败',rejected:'设备拒绝配置',expired:'配置任务超时'}[r.state]||'配置状态未知';
}
function sipRegistrationLabel(d,a){
  if(d.online===false)return '设备离线，注册状态待确认';
  var r=a.registration;if(!r)return '尚未收到注册状态';
  if(!r.fresh)return '注册状态已过期，等待更新';
  return {registered:'已注册',registering:'正在注册',unregistered:'未注册',failed:'注册失败',unknown:'注册状态未知'}[r.state]||'注册状态未知';
}
var SIP_DIRECTORY=null,SIP_DIRECTORY_REQUEST=null,SIP_DIRECTORY_ATTEMPTED=false;
function managedSipOptions(target){
  return '<option value="">请选择分机</option>'+(SIP_DIRECTORY||[]).map(function(a){
    var disabled=!a.available||(target==='quik'&&!a.sms);
    return '<option value="'+esc(a.extension)+'"'+(disabled?' disabled':'')+'>'+esc(a.extension+(a.name?' · '+a.name:'')+(!a.available?' · 未设置密码':target==='quik'&&!a.sms?' · 未开启短信':''))+'</option>';
  }).join('');
}
async function loadManagedSipDirectory(){
  if(SIP_DIRECTORY_REQUEST)return SIP_DIRECTORY_REQUEST;
  SIP_DIRECTORY_ATTEMPTED=true;
  SIP_DIRECTORY_REQUEST=(async function(){
    try{
      var body=await readServiceJson(await fetch('/api/devices/sip-directory'));
      if(!body.ok||!Array.isArray(body.accounts))throw Error(body.msg||'读取分机列表失败');
      SIP_DIRECTORY=body.accounts;
      var select=$('managedSipExtension');
      if(select){var old=select.value;select.innerHTML=managedSipOptions(select.dataset.target);select.value=old;}
      if($('managedSipFeedback'))$('managedSipFeedback').textContent=SIP_DIRECTORY.length?'':'SIP管理中暂无分机';
    }catch(e){if($('managedSipFeedback'))$('managedSipFeedback').textContent=e.message;}
    finally{SIP_DIRECTORY_REQUEST=null;}
  })();
  return SIP_DIRECTORY_REQUEST;
}
async function configureManagedSip(event){
  event.preventDefault();var d=currentDev(),a=selectedSipAccount(),form=$('managedSipForm');
  if(!d||!a||!maintenanceAvailable(d,'configure_sip'))return;
  var selection=a.target+'|'+a.account_id;
  if(form.dataset.sipSelection!==selection){renderOps();return;}
  var params={source:'managed',target:a.target,account_id:a.account_id,extension:$('managedSipExtension').value};
  if(!params.extension)return;
  var button=form.querySelector('button[type=submit]');button.disabled=true;
  try{
    await fileApi('/api/elfremote/task',{device_id:d.id,type:'configure_sip',id:'sip-'+crypto.randomUUID(),params:params});
    if(selDev===d.id&&uiOf().sipSelection===selection&&$('managedSipFeedback'))$('managedSipFeedback').textContent='已发送，等待设备配置';
    loadDevices();
  }catch(e){if(selDev===d.id&&uiOf().sipSelection===selection&&$('managedSipFeedback'))$('managedSipFeedback').textContent=e.message;}
  finally{if(button.isConnected)button.disabled=false;}
}
function pageMultiSipAccount(dis,preset){
  var d=currentDev(),rows=sipAccountRows(d),a=selectedSipAccount();
  if(!a&&!preset)return '<p class="muted">设备尚未开放可配置的SIP线路或账号</p>';
  var available=!!a;a=a||{target:preset,account_id:''};
  var target=(d.sip_targets||[]).find(function(t){return t.target===a.target;})||{},saved=a.configuration||{},blocked=dis||(!available||!maintenanceAvailable(d,'configure_sip')?' disabled':'');
  var h=available?'<div class="ops-actions"><label for="sipAccountSlot">配置账号</label><select id="sipAccountSlot" class="inp" onchange="selectSipAccount(this.value)">'+rows.map(function(row,i){return '<option value="'+i+'"'+(row.target===a.target&&row.account_id===a.account_id?' selected':'')+'>'+esc(row.target_label+' · '+row.label)+'</option>';}).join('')+'</select></div>':'';
  if(available)h+='<div class="function-table"><table><thead><tr><th>应用 / 线路</th><th>服务器 / 账号</th><th>连接</th><th>配置结果</th><th>注册状态</th></tr></thead><tbody>'+rows.map(function(row){var r=row.registration,c=row.configuration_result,p=row.configuration||{};return '<tr><td>'+esc(row.target_label+' · '+row.label)+'</td><td>'+esc(p.server||'尚未配置')+(p.username?'<br><span class="muted">'+esc(p.username)+'</span>':'')+'</td><td>'+esc(p.transport?String(p.transport).toUpperCase()+' · '+p.port:'-')+(p.realm?'<br><span class="muted">realm · '+esc(p.realm)+'</span>':'')+'</td><td>'+esc(sipConfigurationLabel(row))+(c?.detail?'<br><span class="muted">'+esc(c.detail)+'</span>':'')+(c?.at?'<br><span class="muted">'+esc(sydney(c.at))+'</span>':'')+'</td><td>'+esc(sipRegistrationLabel(d,row))+(r?'<br><span class="muted">'+esc(sydney(r.sampled_at))+(r.reason?' · '+esc(r.reason):'')+'</span>':'')+'</td></tr>';}).join('')+'</tbody></table></div>';
  var integrated=a.target==='nexui'||a.target==='quik';
  if(integrated){
    h+='<form id="managedSipForm" data-sip-selection="'+esc(a.target+'|'+a.account_id)+'" onsubmit="configureManagedSip(event)"><div class="ops-actions"><label for="managedSipExtension">SIP 管理账号</label><select id="managedSipExtension" class="inp" style="width:260px;max-width:100%" data-target="'+a.target+'" required'+blocked+'>'+managedSipOptions(a.target)+'</select><button type="submit" class="btn-green"'+blocked+'>一键配置</button><button type="button" class="btn-gray" onclick="loadManagedSipDirectory()">刷新分机</button></div><p id="managedSipFeedback" class="muted" role="status">'+(!available?'等待客户端支持':'')+'</p></form><details id="sipThirdParty" class="function-extra"'+(uiOf().sipThirdPartyOpen?' open':'')+' ontoggle="uiOf().sipThirdPartyOpen=this.open"><summary>第三方服务器</summary>';
    if(!SIP_DIRECTORY_ATTEMPTED){SIP_DIRECTORY_ATTEMPTED=true;setTimeout(loadManagedSipDirectory,0);}
  }
  h+='<form id="sipAccountForm" data-sip-selection="'+esc(a.target+'|'+a.account_id)+'" class="account-fields" onsubmit="configureMultiSipAccount(event)"><label>服务器<input id="sipAccountServer" class="inp" required autocomplete="off" value="'+esc(saved.server||'')+'"'+blocked+'></label><label>账号<input id="sipAccountUser" class="inp" required autocomplete="off" value="'+esc(saved.username||'')+'"'+blocked+'></label>';
  var gateway=a.target==='gateway';
  h+='<label>密码<input id="sipAccountPassword" class="inp"'+(gateway?' disabled':' required')+' type="password" autocomplete="new-password"'+blocked+'></label><label>连接方式<select id="sipAccountTransport" class="inp" onchange="document.getElementById(\'sipAccountPort\').value=this.value===\'tls\'?5061:5060"'+blocked+'>'+(gateway?['tls','udp']:['tls','tcp','udp']).map(function(k){return '<option value="'+k+'"'+((saved.transport||'tls')===k?' selected':'')+'>'+k.toUpperCase()+'</option>';}).join('')+'</select></label><label>端口<input id="sipAccountPort" class="inp" type="number" min="1" max="65535" required value="'+(saved.port||5061)+'"'+blocked+'></label>';
  if(gateway)h+='<label style="display:flex;align-items:center;gap:.5rem"><input id="sipKeepPassword" type="checkbox" checked onchange="toggleSipKeepPassword()"'+blocked+'>保留现有密码</label>';
  if(a.target!=='nexui'){
    h+='<details id="sipAdvanced" style="grid-column:1/-1"'+(uiOf().sipAdvancedOpen?' open':'')+' ontoggle="uiOf().sipAdvancedOpen=this.open"><summary>高级设置</summary><div class="account-fields">';
    if(target.auth_username_supported)h+='<label>认证账号<input id="sipAccountAuth" class="inp" placeholder="留空时使用账号" autocomplete="off" value="'+esc(saved.auth_username||'')+'"'+blocked+'></label>';
    if(target.realm_supported!==false)h+='<label>认证域（可选）<input id="sipAccountRealm" class="inp" autocomplete="off" value="'+esc(saved.realm||'')+'"'+blocked+'></label>';
    h+='</div></details>';
  }
  h+='<div class="ops-actions"><button type="submit" class="btn-green"'+blocked+'>保存配置</button><span id="sipAccountFeedback" role="status">'+esc(!available?'等待客户端支持':sipConfigurationLabel(a)+(a.configuration_result?.detail?' · '+a.configuration_result.detail:''))+'</span></div></form>';
  if(integrated)h+='</details>';
  return h;
}
function toggleSipKeepPassword(){var keep=$('sipKeepPassword'),password=$('sipAccountPassword');if(!keep||!password)return;password.disabled=keep.checked;password.required=!keep.checked;if(keep.checked)password.value='';}
async function configureMultiSipAccount(event){
  event.preventDefault();var d=currentDev(),a=selectedSipAccount();if(!a||!maintenanceAvailable(d,'configure_sip'))return;
  if($('sipAccountForm').dataset.sipSelection!==a.target+'|'+a.account_id){renderOps();if($('sipAccountFeedback'))$('sipAccountFeedback').textContent='账号列表已变化，请检查所选账号后重新填写';return;}
  var selection=a.target+'|'+a.account_id,params={target:a.target,account_id:a.account_id,server:$('sipAccountServer').value.trim(),username:$('sipAccountUser').value.trim(),transport:$('sipAccountTransport').value,port:Number($('sipAccountPort').value)};
  if(a.target==='gateway'&&$('sipKeepPassword')&&$('sipKeepPassword').checked)params.keep_password=true;else params.password=$('sipAccountPassword').value;
  if($('sipAccountAuth')&&$('sipAccountAuth').value.trim())params.auth_username=$('sipAccountAuth').value.trim();
  if($('sipAccountRealm')&&$('sipAccountRealm').value.trim())params.realm=$('sipAccountRealm').value.trim();
  var button=$('sipAccountForm').querySelector('button[type=submit]');button.disabled=true;
  try{await fileApi('/api/elfremote/task',{device_id:d.id,type:'configure_sip',id:'sip-'+crypto.randomUUID(),params:params});if(selDev===d.id&&uiOf().sipSelection===selection&&$('sipAccountPassword')){$('sipAccountPassword').value='';$('sipAccountFeedback').textContent='已发送，等待设备配置';}loadDevices();}
  catch(e){if(selDev===d.id&&uiOf().sipSelection===selection&&$('sipAccountFeedback'))$('sipAccountFeedback').textContent=e.message;}
  finally{if(params.password)params.password='';if(button.isConnected)button.disabled=false;}
}
function pageSipAccount(dis){
  var device=currentDev();if(device&&Array.isArray(device.sip_targets))return pageMultiSipAccount(dis);
  var d=currentDev(),saved=d&&d.sip_account||{},t=d&&d.task||{},blocked=dis||(!d||!d.managed_sip_account||!maintenanceAvailable(d,'configure_sip')?' disabled':'');
  var h='<form id="sipAccountForm" class="account-fields" onsubmit="configureSipAccount(event)"><label>服务器<input id="sipAccountServer" class="inp" required autocomplete="off" placeholder="sip.example.com" value="'+esc(saved.server||'')+'"'+blocked+'></label><label>账号<input id="sipAccountUser" class="inp" required autocomplete="off" value="'+esc(saved.username||'')+'"'+blocked+'></label><label>认证账号<input id="sipAccountAuth" class="inp" autocomplete="off" placeholder="留空时使用账号" value="'+esc(saved.auth_username||'')+'"'+blocked+'></label><label>密码<input id="sipAccountPassword" class="inp" required type="password" autocomplete="new-password"'+blocked+'></label><label>连接方式<select id="sipAccountTransport" class="inp" onchange="document.getElementById(\'sipAccountPort\').value=this.value===\'tls\'?5061:5060"'+blocked+'>'+['tls','tcp','udp'].map(function(k){return '<option value="'+k+'"'+((saved.transport||'tls')===k?' selected':'')+'>'+k.toUpperCase()+'</option>';}).join('')+'</select></label><label>端口<input id="sipAccountPort" class="inp" type="number" min="1" max="65535" required value="'+(saved.port||5061)+'"'+blocked+'></label><div class="ops-actions"><button type="submit" class="btn-green"'+blocked+'>保存并登录</button><span id="sipAccountFeedback" role="status">'+esc(t.type==='configure_sip'?(t.detail||t.label):saved.updated_at?'上次注册成功 · '+sydney(saved.updated_at):d&&!d.managed_sip_account?'请更新客户端后使用':'尚未配置账号')+'</span></div></form>';
  return h;
}
async function configureSipAccount(event){
  event.preventDefault();var d=currentDev();if(!d||!d.managed_sip_account)return;
  var params={server:$('sipAccountServer').value.trim(),username:$('sipAccountUser').value.trim(),password:$('sipAccountPassword').value,transport:$('sipAccountTransport').value,port:Number($('sipAccountPort').value)};
  var auth=$('sipAccountAuth').value.trim();if(auth)params.auth_username=auth;
  var button=$('sipAccountForm').querySelector('button[type=submit]');button.disabled=true;
  try{await fileApi('/api/elfremote/task',{device_id:d.id,type:'configure_sip',id:'sip-'+crypto.randomUUID(),params:params});if(selDev===d.id&&$('sipAccountPassword')){$('sipAccountPassword').value='';$('sipAccountFeedback').textContent='已发送，等待设备登录';}loadDevices();}
  catch(e){if(selDev===d.id&&$('sipAccountFeedback'))$('sipAccountFeedback').textContent=e.message;}
  finally{params.password='';if(button.isConnected)button.disabled=false;}
}

function pageAlarm(dis){
  var device = currentDev(), alarm = device && device.alarm;
  var labels = {idle:'未播放',starting:'正在启动',playing:'播放中',completed:'播放结束',stopped:'已停止',interrupted:'播放中断',failed:'播放失败'};
  var h = '<div class="ops-actions">';
  h += '<button class="btn-green" onclick="alarmPlay()"'+dis+'>播放警报声</button>';
  h += '<button class="btn-gray" onclick="enqueueRepair(\'stop_alarm\')"'+dis+'>停止警报</button>';
  h += "</div>";
  h += '<div class="function-table"><table style="margin-top:.55rem"><thead><tr><th>最近播放时间</th><th>最长时长</th><th>状态</th></tr></thead><tbody>';
  if(!alarm || !alarm.started_at_ms) h += '<tr><td colspan="3" class="muted">还没有播放记录</td></tr>';
  else h += '<tr><td>'+sydney(alarm.started_at_ms)+'</td><td>'+esc(alarm.duration_ms/1000)+' 秒</td><td>'+esc(labels[alarm.state]||'未知')+'</td></tr>';
  h += "</tbody></table></div>";
  return h;
}

function pageLost(dis){
  if(currentDev()&&currentDev().product_id==='elfremote_gateway')return pageGatewayLost(dis);
  var d=currentDev(),m=d&&d.lost_mode||{},off=dis||(d&&d.managed_lost_safety_v1&&m.state!=='unknown'?'':' disabled'),exitOff=d&&(d.managed_lost_v2||d.managed_lost_safety_v1)?'':' disabled';
  var h='<div class="ops-actions" style="align-items:flex-end;gap:12px"><label style="flex:1;display:flex;flex-direction:column;gap:4px">锁屏显示文字<input id="lostMessage" class="inp" maxlength="300" value="'+esc(m.message||'')+'"'+off+'></label>';
  h+='<label style="display:flex;flex-direction:column;gap:4px">解锁密码<input id="lockPw" class="inp" type="password" autocomplete="new-password" placeholder="'+(m.enabled?'留空保留密码':'4至32位字母或数字')+'" style="width:180px"'+off+'></label><button class="btn-green" onclick="setLostMode(true)"'+off+'>启用</button><button class="btn-gray" onclick="setLostMode(false)"'+exitOff+'>退出</button></div>';
  h+='<div class="ops-actions" style="margin-top:16px"><label><input id="lostAutoWipe" type="checkbox" onchange="lostAutoChanged(this)"'+(m.auto_wipe_enabled?' checked':'')+(m.auto_wipe_enabled&&d&&d.managed_lost_safety_v1?'':off)+'> 自毁程序</label><span class="muted">失联或解除配对持续</span><input id="lostTimeout" class="inp" type="number" min="1" max="168" value="'+(m.timeout_hours||24)+'" style="width:70px"'+off+'><span class="muted">小时后清除；退出丢失模式同时关闭</span></div>';
  h+='<p class="muted">'+esc(({enabled:'已启用',disabled:'未启用',pending:'设置尚未完成',unknown:'设备状态暂未确认'})[m.state]||'设备状态暂未确认')+(m.deadline_at?' · '+esc(m.trigger==='manual'?'手动':m.trigger==='unpaired'?'未配对':'失联')+'清除时间 '+esc(new Date(m.deadline_at).toLocaleString('zh-CN',{timeZone:'Australia/Sydney',hour12:false})): '')+'</p>';
  h+='<p class="muted">'+(m.auto_wipe_enabled?'自毁程序：已开启':'自毁程序：'+(m.state==='unknown'?'未确认':'已关闭'))+'</p>';
  if(d&&d.safety_task)h+='<p class="muted">'+esc(d.safety_task.label)+' · '+esc(lostTaskText(d.safety_task.detail))+'</p>';
  if(m.wipe_state==='failed'||m.wipe_state==='started')h+='<p style="color:#fca5a5">'+(m.wipe_state==='failed'?'数据清除执行失败，尚未完成':'数据清除已开始，离线不代表已完成')+'</p>';
  if(d&&d.task&&['set_lost_mode','wipe_data'].includes(d.task.type))h+='<p class="muted">'+esc(d.task.label)+' · '+esc(lostTaskText(d.task.detail))+'</p>';
  h+='<div style="border-top:1px solid #334155;margin-top:20px;padding-top:16px"><p style="color:#fca5a5">永久清除设备内部数据，保留操作系统；此操作无法撤销。</p><div class="ops-actions"><input id="lostWipePhrase" class="inp" autocomplete="off" placeholder="请输入：擦除数据" oninput="lostWipeInput()" style="width:210px"><button id="lostWipeNext" class="btn-gray" style="background:#783c49;color:#fff" onclick="lostWipe()" disabled>继续</button></div></div>';
  return h;
}
function pageGatewayLost(dis){
  var d=currentDev(),state=d&&d.lost_message||{},task=d&&d.task,pending=task&&['show_lost_message','clear_lost_message'].includes(task.type)&&['pending','claimed','running'].includes(task.state);
  var off=dis||(pending?' disabled':'');
  var h='<div class="ops-actions" style="align-items:flex-end;gap:12px"><label style="flex:1;display:flex;flex-direction:column;gap:4px">锁屏显示文字<textarea id="gatewayLostMessage" class="inp" maxlength="500" rows="4"'+off+'>'+esc(state.message||'')+'</textarea></label>';
  h+='<button class="btn-green" onclick="gatewayShowLostMessage()"'+off+'>显示</button><button class="btn-gray" onclick="gatewayClearLostMessage()"'+off+'>清除</button></div>';
  h+='<p class="muted">'+(state.active?'丢失信息已显示':'丢失信息未显示')+(state.updated_at?' · '+esc(sydney(state.updated_at)):'')+'</p>';
  if(task&&['show_lost_message','clear_lost_message'].includes(task.type))h+='<p class="muted">'+esc(task.type_label)+' · '+esc(task.label)+(task.detail?' · '+esc(task.detail):'')+'</p>';
  return h;
}
function lostTaskText(detail){return ({'lost-enabled':'系统锁屏已启用','lost-disabled':'已退出并关闭自毁程序','lost-password-required':'请填写解锁密码','lost-current-password-required':'设备已有系统密码，请填写当前密码','lost-current-password-changed':'系统密码已改变，请先核对','lost-system-credential-unsupported':'该系统的锁屏接口尚未适配','lost-system-operation-failed':'系统操作失败，未确认完成','lost-boot-setting-unavailable':'无法读取开机解密设置，已停止操作','lost-boot-setting-failed':'开机解密设置未保存，已停止操作','lost-boot-password-required':'设备需要开机解密密码，暂不能远程更改锁屏','lost-system-lock-pending':'系统尚未确认锁屏，请检查状态','lost-system-password-failed':'系统未成功保存解锁密码'})[detail]||detail||'';}
function lostWipeInput(){var d=currentDev(),b=$('lostWipeNext');if(b)b.disabled=!d||!d.managed_wipe_v1||!d.managed_lost_safety_v1||d.lost_mode?.state==='unknown'||$('lostWipePhrase').value!=='擦除数据';}
async function lostWipe(){
  var d=currentDev(),id=d&&d.id,phrase=$('lostWipePhrase')&&$('lostWipePhrase').value;if(!id||phrase!=='擦除数据'||!d.managed_wipe_v1||!d.managed_lost_safety_v1||d.lost_mode?.state==='unknown')return;
  if(!confirm('第一次确认：清除 '+d.name+' 内部存储的账号、应用和文件，保留操作系统。是否继续？'))return;
  try{
    var p=await fileApi('/api/elfremote/task',{device_id:id,action:'prepare_wipe',phrase:phrase});
    if(!currentDev()||currentDev().id!==id)return;
    if(!confirm('第二次确认：立即永久清除 '+d.name+' 的内部数据，无法撤销。确定执行？'))return;
    if(!currentDev()||currentDev().id!==id)return;
    await fileApi('/api/elfremote/task',{device_id:id,id:crypto.randomUUID(),type:'wipe_data',params:{phrase:phrase,confirmation_id:p.confirmation.id}});loadDevices();
  }catch(e){alert(e.message||'清除请求未发送');}
}
function lostRecTable(u){
  var rows = u ? u.recs : [];
  var h = '<table><thead><tr><th>时间</th><th>类型</th><th>状态</th></tr></thead><tbody>';
  if(!rows.length) h += '<tr><td colspan="3" class="muted">暂无记录</td></tr>';
  else for(var i=0;i<rows.length;i++){
    var r=rows[i];
    h += "<tr><td>"+sydney(r.at)+"</td><td>"+esc(r.kind)+"</td><td>"+esc(r.state)+"</td></tr>";
  }
  h += "</tbody></table>";
  return h;
}
function lostPhotoTable(u){
  var rows = u ? u.photos : [];
  var h = '<table><thead><tr><th>时间</th><th>镜头</th><th>状态</th></tr></thead><tbody>';
  if(!rows.length) h += '<tr><td colspan="3" class="muted">暂无照片</td></tr>';
  else for(var i=0;i<rows.length;i++){
    var r=rows[i];
    h += "<tr><td>"+sydney(r.at)+"</td><td>"+esc(r.cam)+"</td><td>"+esc(r.state)+"</td></tr>";
  }
  h += "</tbody></table>";
  return h;
}

function needDev(){
  if(uiOf()) return true;
  return false;
}
function terminalBind(){
  var term=$("taskOut");
  if(term) term.scrollTop=term.scrollHeight;
  var inp=$("shellCmd");
  if(!inp) return;
  inp.onkeydown=function(e){
    if(e.key==="Enter"){ e.preventDefault(); shellSend(); return; }
    if(e.key==="ArrowUp"){ e.preventDefault(); shellHist(-1); return; }
    if(e.key==="ArrowDown"){ e.preventDefault(); shellHist(1); }
  };
}
function shellPrint(kind, text){
  var u=uiOf(); if(!u) return;
  if(!u.shell.lines) u.shell.lines=[];
  u.shell.lines.push({ k: kind, t: String(text) });
  if(u.shell.lines.length>500) u.shell.lines=u.shell.lines.slice(-400);
}
function shellLog(kind, text){
  shellPrint(kind, "["+sydney(nowIso())+"] "+text);
}
function shellNorm(raw){
  return String(raw||'').trim();
}
function shellHist(dir){
  var u=uiOf(); if(!u) return;
  var inp=$("shellCmd"); if(!inp) return;
  var h=u.shell.hist||[];
  if(!h.length) return;
  var i = u.shell.histI==null ? h.length : u.shell.histI;
  i += dir;
  if(i<0) i=0;
  if(i>h.length) i=h.length;
  u.shell.histI = i;
  inp.value = i<h.length ? h[i] : "";
}
var ADB_VIEW=null;
function disposeAdbView(){if(ADB_VIEW){ADB_VIEW.resize.disconnect();ADB_VIEW.terminal.dispose();ADB_VIEW=null;}}
function bindAdbView(){
  var u=uiOf(),el=$('adbTerm');if(!u||!el)return;
  if(typeof Terminal==='undefined'||typeof FitAddon==='undefined'){el.textContent='终端资源未加载，请刷新页面';return;}
  var adb=u.adb,terminal=new Terminal({fontSize:12,fontFamily:'Consolas, monospace',cursorBlink:true,disableStdin:!adb.connected,scrollback:1000,theme:{background:'#080f1a',foreground:'#d4deec'}}),fit=new FitAddon.FitAddon();
  el.textContent='';terminal.loadAddon(fit);terminal.open(el);fit.fit();
  terminal.write(adb.output||((adb.connecting?'ADB 连接中':'ADB 未连接')+'\r\n'));
  terminal.onData(function(data){adbWrite(u,data);});
  var resize=new ResizeObserver(function(){if(adb.observing){if(adb.observeSize)terminal.resize(adb.observeSize.columns,adb.observeSize.rows);return;}fit.fit();if(adb.connected&&adb.socket&&adb.socket.readyState===1)adb.socket.send(JSON.stringify({type:'resize',rows:terminal.rows,columns:terminal.cols}));});resize.observe(el);
  if(adb.observing&&adb.observeSize)terminal.resize(adb.observeSize.columns,adb.observeSize.rows);
  ADB_VIEW={u:u,terminal:terminal,resize:resize};
  var input=$('adbCmd');if(input)input.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();adbSendCommand();}if(e.ctrlKey&&e.key.toLowerCase()==='c'){e.preventDefault();adbWrite(u,'\x03');}};
}
function adbWrite(u,text){
  if(!u.adb.connected||!u.adb.socket||u.adb.socket.readyState!==1)return;
  var bytes=new TextEncoder().encode(text);if(bytes.length>65536)return;
  var encoded='';for(var i=0;i<bytes.length;i++)encoded+=String.fromCharCode(bytes[i]);
  u.adb.socket.send(JSON.stringify({type:'input',data:btoa(encoded)}));
}
function adbSendCommand(){var u=uiOf(),input=$('adbCmd');if(u&&input){adbWrite(u,input.value+'\n');input.value='';}}
function adbInterrupt(){var u=uiOf();if(u)adbWrite(u,'\x03');}
function adbAppend(u,text){u.adb.output=((u.adb.output||'')+text).slice(-131072);if(ADB_VIEW&&ADB_VIEW.u===u)ADB_VIEW.terminal.write(text);}
async function adbConnect(){
  var u=uiOf(),d=currentDev();if(!u||!d||u.adb.connecting||!d.managed_adb_session||d.enabled===false)return;
  var a=u.adb;a.connecting=true;a.connected=false;a.output='ADB 连接中\r\n';renderOps();
  try{
    var response=await fetch('/api/elfremote/adb/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device_id:d.id})}),result=await response.json();
    if(!response.ok||!result.ok)throw Error(result.msg||'ADB连接失败');
    var socket=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/elfremote/adb/browser?session_id='+encodeURIComponent(result.session_id)),decoder=new TextDecoder();a.socket=socket;
    socket.onmessage=function(event){if(a.socket!==socket)return;try{
      var message=JSON.parse(event.data);
      if(message.type==='ready'){a.connected=true;a.connecting=false;adbAppend(u,'ADB 已连接\r\n');if(selDev===d.id)renderOps();}
      else if(message.type==='output'){var raw=atob(message.data),bytes=Uint8Array.from(raw,function(c){return c.charCodeAt(0);});adbAppend(u,decoder.decode(bytes,{stream:true}));}
      else if(message.type==='closed'){a.connected=false;a.connecting=false;adbAppend(u,'\r\n'+(message.message||'ADB 已断开')+(message.exit!=null?' · 退出码 '+message.exit:'')+'\r\n');socket.close();if(selDev===d.id)renderOps();}
    }catch{socket.close();}};
    socket.onclose=function(){if(a.socket!==socket)return;var was=a.connected||a.connecting;a.connected=false;a.connecting=false;if(was)adbAppend(u,'\r\nADB连接已关闭\r\n');if(selDev===d.id)renderOps();};
    socket.onerror=function(){socket.close();};
  }catch(error){a.connected=false;a.connecting=false;adbAppend(u,error.message+'\r\n');if(selDev===d.id)renderOps();}
}
function adbDisconnect(){var u=uiOf();if(!u)return;var a=u.adb;if(a.socket)a.socket.close();a.connected=false;a.connecting=false;adbAppend(u,'\r\nADB 已断开\r\n');renderOps();}
// 总后台只读旁观：订阅服务器上独立用户 ADB 会话的输出副本；不建设备连接、不发输入与尺寸；关闭只断自己。
function adbObserve(){
  var u=uiOf(),d=currentDev();if(!u||!d||u.adb.observing||u.adb.connected||u.adb.connecting)return;
  var a=u.adb;a.observing=true;a.observeSize=null;a.output='旁观连接中\r\n';renderOps();
  var socket=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/elfremote/adb/observer?device_id='+encodeURIComponent(d.id)),decoder=new TextDecoder();a.observeSocket=socket;
  socket.onmessage=function(event){if(a.observeSocket!==socket)return;try{
    var m=JSON.parse(event.data);
    if(m.type==='observing'){if(m.rows&&m.columns)a.observeSize={rows:m.rows,columns:m.columns};adbAppend(u,'已开始旁观用户的 ADB 终端（只读，从'+(m.history?'最近一段':'现在')+'开始）\r\n');if(ADB_VIEW&&ADB_VIEW.u===u&&a.observeSize)ADB_VIEW.terminal.resize(a.observeSize.columns,a.observeSize.rows);}
    else if(m.type==='size'){a.observeSize={rows:m.rows,columns:m.columns};if(ADB_VIEW&&ADB_VIEW.u===u)ADB_VIEW.terminal.resize(m.columns,m.rows);}
    else if(m.type==='output'){var raw=atob(m.data),bytes=Uint8Array.from(raw,function(c){return c.charCodeAt(0);});adbAppend(u,decoder.decode(bytes,{stream:true}));}
    else if(m.type==='closed'){adbAppend(u,'\r\n用户的 ADB 会话已结束\r\n');socket.close();}
  }catch(e){socket.close();}};
  socket.onclose=function(){if(a.observeSocket!==socket)return;a.observing=false;a.observeSocket=null;if(selDev===d.id)renderOps();};
  socket.onerror=function(){socket.close();};
}
// 总后台锁定时自动进入只读旁观；用户开/关 ADB 会话时自动跟随，不需要点击。
function adbAutoObserve(){
  var u=uiOf(),d=currentDev();if(!u||!d||typeof ElfShare==='undefined')return;
  var locked=ElfShare.locked(d);
  if(locked&&d.adb_observable&&!u.adb.observing&&!u.adb.connected&&!u.adb.connecting&&!u.adb.observePending){u.adb.observePending=true;setTimeout(function(){u.adb.observePending=false;if(selDev===d.id&&!u.adb.observing)adbObserve();},300);}
  if(!locked&&u.adb.observing)adbObserveStop();
}
function adbObserveStop(){var u=uiOf();if(!u)return;var a=u.adb;if(a.observeSocket)a.observeSocket.close();a.observing=false;a.observeSocket=null;adbAppend(u,'\r\n已停止旁观\r\n');renderOps();}
// 通用终端只读：从服务器任务记录重建用户执行过的命令与结果，不逐字符实时，不发任务。
var OBSERVED_SHELL={};
function observedShellLines(d){
  var o=OBSERVED_SHELL[d.id];
  if(!o||Date.now()-o.at>5000){OBSERVED_SHELL[d.id]=o={at:Date.now(),lines:o?o.lines:[],loading:true};
    fetch('/api/elfremote/tasks?device_id='+encodeURIComponent(d.id)).then(function(r){return r.json();}).then(function(x){
      if(!x.ok)return;var lines=[],tasks=(x.tasks||[]).filter(function(t){return ['root_exec','pull_logs','heal_network','reboot','restart_adbd'].includes(t.type);}).slice(0,30).reverse();
      tasks.forEach(function(t){var r=t.result||{};lines.push({k:'in',t:t.type==='root_exec'?(t.params&&t.params.command||'(命令)'):(t.type_label||t.type)});var body=typeof r.text==='string'?r.text:'';if(body)lines.push({k:'out',t:body.length>8000?body.slice(0,8000)+'…（结果过长已截断）':body});lines.push({k:'sys',t:(t.label||t.state)+(t.detail?' · '+t.detail:'')+(r.exit_code!=null?' · 退出码 '+r.exit_code:'')+(t.completed_at?' · '+sydney(t.completed_at):'')});});
      var cur=OBSERVED_SHELL[d.id];if(cur){cur.lines=lines;cur.loading=false;}if(selDev===d.id)renderOps();
    }).catch(function(){var cur=OBSERVED_SHELL[d.id];if(cur)cur.loading=false;});
  }
  return o.lines.length?o.lines:[{k:'sys',t:o.loading?'正在读取用户的命令记录…':'用户尚未执行命令'}];
}
async function shellSend(){
  var u=uiOf(),d=currentDev(),inp=$('shellCmd');if(!u||!d)return;
  var raw=shellNorm(inp?inp.value:'');if(!raw||d.enabled===false||u.shell.pending||!d.managed_exec_tasks)return;
  var id=crypto.randomUUID();u.shell.pending=id;u.shell.cancelRequested=false;
  u.shell.hist=u.shell.hist||[];u.shell.hist.push(raw);u.shell.histI=u.shell.hist.length;
  if(inp)inp.value='';shellPrint('in',raw);renderOps();
  try {
    var r=await fetch('/api/elfremote/task',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device_id:d.id,type:'root_exec',id:id,params:{command:raw,timeout:30,cwd:'/'}})});
    var x=await r.json();if(!r.ok||!x.ok)throw Error(x.msg||'命令下发失败');
    u.shell.lines.push({k:'sys',t:'命令已发送，等待设备返回结果。'});
    watchCommand(d.id,id,u);
  } catch(e) {u.shell.lines.push({k:'sys',t:e.message+'；如网络中断，可刷新查询任务记录。'});u.shell.pending=null;}
  if(selDev===d.id)renderOps();
}
function commandResult(u,t){
  if(u.shell.lastResult===t.id)return;
  u.shell.lastResult=t.id;var result=t.result||{};
  if(result.text)u.shell.lines.push({k:'out',t:result.text});
  u.shell.lines.push({k:'sys',t:(t.detail||t.label)+(result.exit_code!=null?' · 退出码 '+result.exit_code:'')+(result.elapsed_ms!=null?' · '+(result.elapsed_ms/1000).toFixed(1)+'s':'')});
  if(u.shell.lines.length>500)u.shell.lines=u.shell.lines.slice(-400);
}
// 查询退避仅影响结果显示，不取消任务，也不重发设备命令。暂停不消耗查询预算。
function resultPollingActive(){
  return !(typeof document!=='undefined'&&document.hidden)&&!(typeof adminSession!=='undefined'&&adminSession.authenticated===false);
}
async function readResultJson(owner,key,url){
  var p=owner.resultPoll;
  if(!p||p.key!==key)p=owner.resultPoll={key:key,failures:0,next:0,attempts:0};
  if(!resultPollingActive()||p.next>Date.now()||p.busy)return null;
  p.attempts=(p.attempts||0)+1;
  p.busy=true;
  try{
    var r=await fetch(url),x;
    try{x=await readServiceJson(r);}
    catch(e){e.stopPolling=r.status===403||r.status===404;if(r.status===404)e.message='任务记录已不存在';throw e;}
    p.failures=0;p.next=0;return x;
  }catch(e){
    // 全局鉴权包装器收到401会先显示登录页并抛错；等待再次登录，不把原任务标成失败。
    if(typeof adminSession!=='undefined'&&adminSession.authenticated===false){p.attempts=Math.max(0,p.attempts-1);return null;}
    p.failures++;p.next=Date.now()+Math.max(e.retryAfter||0,Math.min(300000,15000*Math.pow(2,Math.min(5,p.failures-1))));throw e;
  }
  finally{p.busy=false;}
}
async function readWatchedTask(owner,deviceId,id){
  var x=await readResultJson(owner,deviceId+'/'+id,'/api/elfremote/tasks?'+new URLSearchParams({device_id:deviceId,task_id:id}));
  if(x&&!x.task){var missing=Error('任务记录已不存在');missing.stopPolling=true;throw missing;}
  return x;
}
async function watchCommand(deviceId,id,u){
  if(u.shell.pending!==id)return;
  try {
    var x=await readWatchedTask(u.shell,deviceId,id),t=x&&x.task;
    if(t&&['success','failed','rejected','expired'].includes(t.state)){
      commandResult(u,t);
      u.shell.pending=null;u.shell.cancelRequested=false;
      if(selDev===deviceId)renderOps();return;
    }
  } catch(e) {if(e.stopPolling){u.shell.pending=null;u.shell.lines.push({k:'sys',t:e.message});if(selDev===deviceId)renderOps();return;}}
  if(u.shell.pending===id)setTimeout(function(){watchCommand(deviceId,id,u);},2000);
}
async function cancelCommand(){
  var d=currentDev(),u=uiOf();if(!d||!u||!u.shell.pending)return;
  u.shell.cancelRequested=true;renderOps();
  try {
    var r=await fetch('/api/elfremote/task',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device_id:d.id,action:'cancel',task_id:u.shell.pending})});
    var x=await r.json();if(!r.ok||!x.ok)throw Error(x.msg||'停止请求失败');
  } catch(e){u.shell.cancelRequested=false;u.shell.lines.push({k:'sys',t:e.message});if(selDev===d.id)renderOps();}
}
function assignUpdate(choice){
  var d = currentDev();
  if(!d || !d.can_update || RELEASE_DEVICE!==d.id || updateBusy(d.update||{})) return;
  // 入参形如 "204:slim"；不传时取下拉当前值。老的纯版本码写法也接受，按精简包优先解释。
  var raw = String(choice===undefined ? ($("updVc") && $("updVc").value || '') : choice);
  var vc = parseInt(raw, 10), variant = raw.indexOf(':')>0 ? raw.split(':')[1] : '';
  var picked = RELEASES.find(function(r){return r.versionCode===vc && (!variant || (r.variant||'full')===variant);})
    || updateTarget(vc);
  if(RELEASE_STATE!=='ready' || !picked || picked.expired){ alert('请选择已发布版本'); return; }
  fetch("/api/elfremote/assign",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({device_id:d.id,channel:d.update_channel,versionCode:vc,variant:picked.variant||'full',request_id:crypto.randomUUID()})})
    .then(function(r){ return r.json(); })
    .then(function(x){
      if(!x.ok){ alert(x.msg || "下发失败"); return; }
      loadDevices();
    });
}
function enqueueRepair(type,params){
  var d = currentDev();
  if(!d) return;
  if(typeof ElfShare!=='undefined'&&ElfShare.locked(d)&&!/^(lost_|safety_|cancel_lost|lost)/.test(type)){alert('独立用户使用中，总后台只读');return Promise.resolve();}
  var run=null;
  var maintLabel={pull_logs:'拉取日志',heal_network:'强制自愈',reboot:'受控重启',restart_adbd:'重启adbd'}[type];
  if(MAINTENANCE_CAPS[type]){
    if(!maintenanceAvailable(d,type))return Promise.resolve();
    run={pending:true};MAINTENANCE_RUN[d.id]=run;
    if(maintLabel){var mu=uiOf();if(mu)shellPrint('sys','已下发「'+maintLabel+'」，等待设备执行…');}
    renderOps();
  }
  return fetch("/api/elfremote/task",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({device_id:d.id,type:type,params:params||{}})})
    .then(function(r){return r.json();})
    .then(function(x){
      if(!x.ok){if(run)run.error=true;alert(x.msg||'下发失败');return;}
      if(run)run.id=x.task && x.task.id;
      loadDevices();
      if(x.task&&x.task.id)watchMaintenanceTask(d.id,x.task.id,maintLabel);
      return x;
    }).catch(function(){if(run)run.error=true;alert('下发失败，请检查连接');})
    .finally(function(){if(run){run.pending=false;if(selDev===d.id)renderOps();}});
}
async function watchMaintenanceTask(deviceId,taskId,label){
  var owner={};
  for(var i=0;i<45;i++){
    await new Promise(function(r){setTimeout(r,2000);});
    try{var x=await readResultJson(owner,deviceId+'/'+taskId,'/api/elfremote/tasks?'+new URLSearchParams({device_id:deviceId,task_id:taskId}));
      if(x&&x.task&&['success','failed','rejected','expired'].includes(x.task.state)){
        var t=x.task,r=t.result||{},u=UI[deviceId];
        if(label&&u){var text=(label)+' · '+(t.label||t.state)+(t.detail?' · '+t.detail:'')+(r.artifact?' · 日志 '+(r.artifact.bytes/1000).toFixed(1)+' KB，见下方「下载日志」':'');u.shell=u.shell||{};u.shell.lines=u.shell.lines||[];u.shell.lines.push({k:'sys',t:text});var out=typeof r.text==='string'?r.text:'';if(out)u.shell.lines.push({k:'out',t:out.length>8000?out.slice(0,8000)+'…（结果过长已截断，完整内容见下方「下载日志」）':out});}
        loadDevices();return;
      }
    }catch(e){if(e.stopPolling)return;}
  }
}
// 判据是能力位，不是型号。原来这里卡 gatewayDevice(d)，于是 D31 上「启动/停止/测速」
// 三个按钮点了毫无反应——和先前修掉的那六处网关闸门是同一类错。
function proxyDeviceReady(d){return !!d&&d.managed_proxy_tasks===true&&d.enabled!==false;}
function enqueueProxyTask(type){
  var d=currentDev();if(!proxyDeviceReady(d))return Promise.resolve();
  return enqueueRepair(type,{});
}
function selectProxyNode(name){
  var d=currentDev();if(!proxyDeviceReady(d))return Promise.resolve();
  return enqueueRepair('select_proxy_node',{name:name});
}
function saveProxyApps(){
  var d=currentDev();if(!proxyDeviceReady(d))return Promise.resolve();
  var picked=[].slice.call(document.querySelectorAll('input.proxy-app:checked')).map(function(x){return x.value;});
  // 只拦管理程序本身，不拦整个 net.elfradio 命名空间——Zello 守护、自研 SIP 客户端
  // 都在那个命名空间里，它们走不走代理是使用者的选择。这份名单必须与
  // gateway-product.js 的 MANAGEMENT_PACKAGES 一致，有测试钉住。
  // 服务端也拦；这里先拦一次是为了当场说清理由，而不是让人看到一条无头无尾的下发失败。
  var managed=['net.elfradio.elfremote','net.elfradio.d31bootstrap','org.onetwoone.gateway'];
  var mine=picked.filter(function(x){return managed.some(function(n){return x===n||x.indexOf(n+'.')===0;});});
  if(mine.length){alert('管理程序不能走代理：'+mine.join('、'));return Promise.resolve();}
  return enqueueRepair('set_proxy_apps',{apps:picked});
}
function redeployProxyConfig(){
  var d=currentDev();if(!proxyDeviceReady(d))return Promise.resolve();
  var cfg=d.proxy_config;if(!cfg||!cfg.sha256)return Promise.resolve();
  return enqueueRepair('configure_proxy',{config_version:cfg.version,config_sha256:cfg.sha256,config_size:cfg.size});
}
function wifiScan(){
  enqueueRepair('scan_wifi');
}
function wifiPickIndex(index){
  var d=currentDev(), networks=d && d.wifi_scan && d.wifi_scan.networks;
  if(networks && networks[index]) wifiPick(networks[index].ssid);
}
function wifiPick(ssid){
  var u=uiOf(); if(!u) return;
  u.wifiSel=ssid;
  renderOps();
}
function wifiConnect(){
  var device=currentDev();
  if(gatewayDevice(device)){
    if(device.managed_wifi_config_tasks!==true)return;
  }else{
    if(!systemSettingAllowed(device,'wifi','connect'))return;
    if(device&&device.managed_system_settings)return runSystemSettings({group:'wifi',action:'set',key:'connect',value:{ssid:$('wifiSsid').value.trim(),password:$('wifiPw').value}});
  }
  var ssid=$('wifiSsid').value,password=$('wifiPw').value;
  return enqueueRepair('connect_wifi',{ssid:ssid,password:password});
}
function unavailableAction(name){alert(name+'尚未接通，未发送到设备');}
function contactRefresh(){var lockedDev=currentDev();if(lockedDev&&typeof ElfShare!=='undefined'&&ElfShare.locked(lockedDev)){alert('独立用户使用中，总后台只读已返回的通讯录');return;}if(contactsUsePages(currentDev()))return contactPageAction('open');return enqueueRepair('contacts_read');}
function contactAdd(){
  if(contactsUsePages(currentDev()))return;
  return enqueueRepair('contact_add',{name:$('cName').value,phone:$('cPhone').value});
}
function contactEdit(i){
  if(contactsUsePages(currentDev()))return;
  var d=currentDev(),c=d && d.contacts && d.contacts.items[i];if(!c) return;
  var name=prompt('姓名',c.name);if(name==null) return;
  var phone=prompt('号码',c.phone);if(phone==null) return;
  return enqueueRepair('contact_update',{id:c.id,name:name,phone:phone});
}
function contactDel(i){
  if(contactsUsePages(currentDev()))return;
  var d=currentDev(),c=d && d.contacts && d.contacts.items[i];if(c) return enqueueRepair('contact_delete',{id:c.id});
}
function configTaskStatus(d){
  var t=d && d.task;if(!t || !/^(connect_wifi|contacts_read|contact_add|contact_update|contact_delete)$/.test(t.type)) return '';
  var labels={'wifi-connected':'连接成功','wifi-timeout-rolled-back':'连接超时，已恢复原网络','wifi-connect-failed-rolled-back':'连接失败，已恢复原网络','wifi-interrupted-rolled-back':'操作中断，已恢复原网络','wifi-saved-use-empty-password':'该网络已保存，请将密码留空以复用原配置','wifi-disabled':'设备 Wi-Fi 已关闭','wifi-no-fallback-connection':'缺少可回退的原 Wi-Fi 连接','contacts-complete':'已完成并读取最新通信录'};
  var detail=(t.detail||'').replace(/^[A-Za-z]+Exception: /,'');
  return '<p class="muted">'+esc(t.type_label)+' · '+esc(t.label)+' · '+esc(labels[detail]||detail)+'</p>';
}
function locNow(){
  return enqueueRepair('locate_now');
}
function alarmPlay(){
  enqueueRepair('play_alarm');
}
function lostRec(){
  unavailableAction('远程录音');
}
async function lostAutoChanged(box){
  var d=currentDev(),m=d&&d.lost_mode||{};if(!d)return;
  if(box.checked){if(!m.auto_wipe_enabled)alert('选择时限后点击“启用”保存；当前尚未开启自毁程序。');return;}
  if(!m.auto_wipe_enabled)return;
  box.checked=true;box.disabled=true;
  await enqueueRepair('set_lost_mode',{version:2,enabled:!!m.enabled,cancel_auto:true,auto_wipe_enabled:false,timeout_hours:m.timeout_hours||24});
  if(currentDev()&&currentDev().id===d.id)renderOps();
}
function setLostMode(enabled){
  var d=currentDev(),m=d&&d.lost_mode||{};if(!d)return;
  var auto=enabled&&$('lostAutoWipe').checked,hours=Number($('lostTimeout').value)||24;
  if(enabled&&(!d.managed_lost_safety_v1||m.state==='unknown'||!m.revision))return;
  if(auto&&!confirm('启用 '+d.name+' 的自毁程序：失联或解除配对持续 '+hours+' 小时后清除设备数据。输入正确系统密码可在设备上取消。确定启用？'))return;
  return enqueueRepair('set_lost_mode',{version:2,enabled:enabled,message:enabled?$('lostMessage').value:'',password:enabled?$('lockPw').value:'',auto_wipe_enabled:auto,timeout_hours:hours,...(enabled?{expected_revision:m.revision}:{})});
}
function gatewayShowLostMessage(){
  var d=currentDev(),box=$('gatewayLostMessage'),message=box?box.value.trim():'';
  if(!d||!gatewayDevice(d)||d.managed_lost_message_v1!==true)return;
  if(!message||message.length>500){alert('请填写1至500个字符的锁屏文字');return;}
  return enqueueRepair('show_lost_message',{message:message});
}
function gatewayClearLostMessage(){
  var d=currentDev();if(!d||!gatewayDevice(d)||d.managed_lost_message_v1!==true)return;
  return enqueueRepair('clear_lost_message',{});
}
function lostVideo(cam){
  unavailableAction('远程录像');
}
function lostPhoto(cam){
  unavailableAction('远程拍照');
}
function lostTalk(){
  unavailableAction('远程对讲');
}
function lostLock(){
  unavailableAction('远程锁机');
}
function lostUnlock(){
  unavailableAction('远程解锁');
}

function stubAct(){
  if(!deviceReady()) return;
}

function openEdit(){
  var d = currentDev(); if(!d) return;
  $("edName").value = d.name;
  fillModelSelect($("edModel"), d.model_id);
  $("edErr").innerText = "";
  show("editWrap");
}
function closeEdit(){ hide("editWrap"); }
function saveEdit(){
  var d = currentDev(); if(!d) return;
  var name = $("edName").value.trim();
  var model_id = $("edModel").value;
  fetch("/api/devices/update",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:d.id,name:name,model_id:model_id})})
  .then(function(r){return r.json();}).then(function(x){
    if(!x.ok){ $("edErr").innerText=x.msg||"保存失败"; return; }
    closeEdit(); loadDevices();
  });
}
function setEnabled(on){
  var d = currentDev(); if(!d) return;
  fetch("/api/devices/update",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:d.id,enabled:on})})
  .then(function(r){return r.json();}).then(function(){ loadDevices(); });
}
function delDev(){
  var d = currentDev(); if(!d) return;
  if(!confirm("确定解除配对「"+d.name+"」？在线时仍可管理，离线后不再保留列表项。")) return;
  fetch("/api/devices/delete",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:d.id,confirm:true})})
  .then(function(r){return r.json();}).then(function(x){
    if(!x.ok){ alert(x.msg||"删除失败"); return; }
    selDev=""; loadDevices();
  });
}

function fillModelSelect(sel, val){
  var h = "";
  for(var i=0;i<MODELS.length;i++){
    var m = MODELS[i];
    h += '<option value="'+esc(m.id)+'"'+(m.id===val?" selected":"")+">"+esc(m.name)+"</option>";
  }
  sel.innerHTML = h || '<option value="">请先添加型号</option>';
}

function pairCodeOk(){
  return /^\d{6}$/.test(String($("pairCode") ? $("pairCode").value : "").replace(/\s+/g, ""));
}
function syncAddButtons(){
  var ok = pairCodeOk();
  ["btnPair", "btnSave"].forEach(function(id){
    var b = $(id);
    if(!b) return;
    b.disabled = !ok;
  });
}
function openAdd(){
  fillModelSelect($("dModel"), MODELS[0] ? MODELS[0].id : "");
  $("dName").value=""; $("pairCode").value="";
  if($("pairErr")) $("pairErr").innerText="";
  show("addWrap");
  var inp = $("pairCode");
  if(inp && !inp._pairBound){
    inp._pairBound = true;
    inp.addEventListener("input", syncAddButtons);
    inp.addEventListener("keyup", syncAddButtons);
    inp.addEventListener("paste", function(){ setTimeout(syncAddButtons, 0); });
  }
  syncAddButtons();
}
function closeAdd(){ hide("addWrap"); }

function openPairSelected(){
  var d = currentDev();
  if(!d || d.paired!==false) return;
  openAdd();
  $("dName").value = d.name || "";
  fillModelSelect($("dModel"), d.model_id);
  $("pairCode").focus();
}

function saveManual(){ submitPair(); }
function submitPair(){
  if(!pairCodeOk()){
    $("pairErr").innerText = "请填写六位数字配对码";
    syncAddButtons();
    return;
  }
  var body = {
    code: $("pairCode").value.trim(),
    name: $("dName").value.trim(),
    model_id: $("dModel").value || "mdl_d22"
  };
  fetch("/api/devices/pair",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
  .then(function(r){return r.json();}).then(function(d){
    if(!d.ok){ $("pairErr").innerText=d.msg||"配对失败"; return; }
    closeAdd();
    selDev = d.device && d.device.id;
    loadDevices();
  }).catch(function(){ $("pairErr").innerText="请求失败"; });
}

function addModel(){
  var name = $("mName").value.trim();
  var note = $("mNote").value.trim();
  fetch("/api/device-models",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:name,note:note,power_type:$("mPower").value})})
  .then(function(r){return r.json();}).then(function(d){
    if(!d.ok){ alert(d.msg||"失败"); return; }
    MODELS = d.models; renderOps();
  });
}
function editModel(id){
  var cur=null; for(var i=0;i<MODELS.length;i++) if(MODELS[i].id===id) cur=MODELS[i];
  if(!cur) return;
  var name = prompt("型号名称", cur.name); if(name==null) return;
  name = name.trim(); if(!name) return;
  fetch("/api/device-models",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:id,name:name,note:cur.note||"",icon:cur.icon||""})})
  .then(function(r){return r.json();}).then(function(d){
    if(!d.ok){ alert(d.msg||"失败"); return; }
    MODELS = d.models; renderOps();
  });
}
function delModel(id){
  if(!confirm("删除该型号？")) return;
  fetch("/api/device-models",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete",id:id})})
  .then(function(r){return r.json();}).then(function(d){
    if(!d.ok){ alert(d.msg||"失败"); return; }
    MODELS = d.models; renderOps();
  });
}

var lastPollAt=0,devicePollFailures=0,devicePollRetryAt=0,deviceRefreshAt=0;
function deviceRetryDelay(){return devicePollFailures?Math.min(300000,15000*Math.pow(2,Math.min(devicePollFailures-1,5))):0;}
var panelEvents=typeof window!=='undefined'&&window.createPanelEvents?window.createPanelEvents({
  active:function(){return adminSession.authenticated&&!document.hidden;},
  allowed:function(){return Date.now()>=Math.max(devicePollRetryAt,lastPollAt+deviceRetryDelay());},
  refresh:function(){return deviceLoad?deviceLoad.then(loadDevices):loadDevices();}
}):null;
checkAuth();
setTimeout(function(){ if(typeof L!=="undefined") renderMap(); }, 200);
function devicePollDelay(){
  if(devicePollRetryAt>Date.now())return Math.max(0,devicePollRetryAt-lastPollAt);
  if(devicePollFailures)return deviceRetryDelay();
  if(panelEvents&&panelEvents.connected())return Math.max(0,deviceRefreshAt-lastPollAt);
  var active=DEV.some(function(d){return (updateBusy(d.update||{})&&(!d.update.expires_at||d.update.expires_at>Date.now())&&(!d.update.updated_at||Date.now()-Date.parse(d.update.updated_at)<120000)) || (d.task&&['pending','claimed','running'].includes(d.task.state)&&(!d.task.expires_at||d.task.expires_at>Date.now()));});
  return active?3000:30000;
}
setInterval(function(){
  if(panelEvents)panelEvents.tick();
  if(adminSession.authenticated && !document.hidden && Date.now()-lastPollAt>=devicePollDelay()){
    lastPollAt=Date.now();loadDevices();
  }
}, 2000);
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',function(){
  if(panelEvents)panelEvents.tick();
  if(!document.hidden&&adminSession.authenticated&&Date.now()-lastPollAt>=devicePollDelay())loadDevices();
});

if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("keydown",function(e){if(e.key==="Escape"&&MEDIA_HISTORY.device)closeMediaHistory();});
