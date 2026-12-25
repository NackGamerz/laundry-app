# Menjadikan laptop ini server FreshPol: aplikasi jalan sendiri saat laptop menyala, backup dua kali sehari.
# Aman dijalankan berulang kali.
# powershell -ExecutionPolicy Bypass -File scripts\windows\pasang.ps1
. "$PSScriptRoot\umum.ps1"
Assert-Admin
Set-Location $Root

Write-Step 'Memeriksa kebutuhan'
$node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
if (-not $node) { throw 'Node.js belum terpasang. Pasang Node.js 22 LTS dari nodejs.org.' }
$major = [int]((& $node --version).TrimStart('v').Split('.')[0])
if ($major -lt 22) { throw "Node.js versi $major terlalu lama. Pasang versi 22 LTS dari nodejs.org." }
if (-not (Test-Path "$Root\.env")) { throw 'File .env belum ada. Ikuti langkah 4 di docs\PANDUAN-LOCALHOST.md.' }
$pg = Get-Service -Name 'postgresql*' -ErrorAction SilentlyContinue
if (-not $pg) { throw 'PostgreSQL belum terpasang.' }
$pg | Set-Service -StartupType Automatic
$pg | Where-Object { $_.Status -ne 'Running' } | Start-Service

Write-Step 'Menyiapkan aplikasi (beberapa menit)'
Stop-App
Build-App
Invoke-Checked 'npm.cmd' @('run', 'setup')

Write-Step 'Memasang jadwal otomatis'
# S4U: jalan sebagai pengguna ini walau belum ada yang login, tanpa menyimpan password Windows.
$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType S4U -RunLevel Limited

$action = New-ScheduledTaskAction -Execute $node -Argument 'scripts\server-lokal.mjs' -WorkingDirectory $Root
# Dicek tiap 5 menit: kalau aplikasi berhenti, dinyalakan lagi; kalau masih jalan, diabaikan.
$triggers = @(
    (New-ScheduledTaskTrigger -AtStartup),
    (New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Minutes 5))
)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero)
Register-ScheduledTask -TaskName $TaskApp -Action $action -Trigger $triggers -Settings $settings -Principal $principal -Force | Out-Null

$action = New-ScheduledTaskAction -Execute $node -Argument 'scripts\backup.mjs' -WorkingDirectory $Root
$triggers = @(
    (New-ScheduledTaskTrigger -Daily -At '14:00'),
    (New-ScheduledTaskTrigger -Daily -At '20:30')
)
# StartWhenAvailable: kalau laptop mati pada jamnya, backup jalan setelah laptop menyala lagi.
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 1)
Register-ScheduledTask -TaskName $TaskBackup -Action $action -Trigger $triggers -Settings $settings -Principal $principal -Force | Out-Null

Write-Step 'Mengatur laptop agar tidak tidur saat dicas'
Invoke-Checked 'powercfg.exe' @('/change', 'standby-timeout-ac', '0')
Invoke-Checked 'powercfg.exe' @('/change', 'hibernate-timeout-ac', '0')

Write-Step 'Menyalakan aplikasi'
Start-App
$shortcut = Join-Path ([Environment]::GetFolderPath('Desktop')) 'FreshPol.url'
Set-Content -Path $shortcut -Encoding ASCII -Value @('[InternetShortcut]', "URL=http://localhost:$Port")

Write-Step 'Backup pertama'
# Lewat jadwalnya, supaya sekaligus terbukti backup otomatisnya berfungsi.
Start-ScheduledTask -TaskName $TaskBackup
# 267009 = masih berjalan, 267011 = belum pernah jalan.
for ($i = 0; $i -lt 120; $i++) {
    Start-Sleep -Seconds 1
    $result = (Get-ScheduledTaskInfo -TaskName $TaskBackup).LastTaskResult
    if ((Get-ScheduledTask -TaskName $TaskBackup).State -eq 'Ready' -and $result -notin 267009, 267011) { break }
}
if ($result -ne 0) {
    throw "Aplikasi sudah jalan, tetapi backup gagal. Kirim isi file $Root\logs\backup.log ke Claude."
}
Get-Content "$Root\logs\backup.log" -Tail 2

Write-Host ''
Write-Host "SELESAI. Buka http://localhost:$Port atau ikon FreshPol di desktop." -ForegroundColor Green
