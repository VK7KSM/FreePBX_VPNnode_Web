# 在 K6 上以管理员身份运行一次：注册并启动计划任务「elfRemote Proxy Panel」。
# 开机即启动，身份 LOCAL SERVICE（最小权限，不需要保存任何账户密码），任务优先级 7（低于正常），不限运行时长。
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$name = 'elfRemote Proxy Panel'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument ('-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "{0}"' -f (Join-Path $root 'supervise.ps1')) `
  -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId 'NT AUTHORITY\LOCALSERVICE' -LogonType ServiceAccount
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -Priority 7 `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $settings `
  -Description '代理面板 s.elfradio.net（web-dev）。说明见 C:\elfpanel 与仓库 k6-proxy-panel/README.md' -Force | Out-Null
Start-ScheduledTask -TaskName $name
Write-Output ('已注册并启动：' + $name)
