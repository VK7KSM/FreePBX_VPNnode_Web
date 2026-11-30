# 代理面板守护：由计划任务「elfRemote Proxy Panel」在开机时以 LOCAL SERVICE 身份启动。
# 退出就重启；1 分钟内退出算一次快速失败，连续 5 次快速失败后歇 10 分钟再试，避免在出错时空转占 CPU。
# 只写 logs\supervisor.log 与 logs\stderr.log，两者超过 1 MB 各轮转 1 份。
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = Join-Path $root 'node\node.exe'
$logs = Join-Path $root 'logs'
New-Item -ItemType Directory -Force -Path $logs | Out-Null
$sup = Join-Path $logs 'supervisor.log'
$err = Join-Path $logs 'stderr.log'
function Rotate($f) { if ((Test-Path $f) -and (Get-Item $f).Length -gt 1MB) { Move-Item -Force $f "$f.1" } }
function Note($m) { Rotate $sup; Add-Content -Path $sup -Value ("{0} {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $m) -Encoding UTF8 }

$quick = 0
Note '守护启动'
while ($true) {
  Rotate $err
  $started = Get-Date
  $p = Start-Process -FilePath $node -ArgumentList @('--max-old-space-size=160', (Join-Path $root 'runner.mjs')) `
        -WorkingDirectory $root -NoNewWindow -PassThru -RedirectStandardOutput 'NUL' -RedirectStandardError $err
  try { $p.PriorityClass = 'BelowNormal' } catch {}
  $p.WaitForExit()
  $ran = ((Get-Date) - $started).TotalSeconds
  Note ("面板进程退出，代码 {0}，运行 {1:N0} 秒" -f $p.ExitCode, $ran)
  if ($ran -lt 60) { $quick++ } else { $quick = 0 }
  if ($quick -ge 5) { Note '连续 5 次快速失败，歇 10 分钟'; Start-Sleep -Seconds 600; $quick = 0 } else { Start-Sleep -Seconds 10 }
}
