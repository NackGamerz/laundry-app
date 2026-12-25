# Menghentikan aplikasi dan menghapus jadwal otomatisnya. Data dan backup tidak dihapus.
# powershell -ExecutionPolicy Bypass -File scripts\windows\lepas.ps1
. "$PSScriptRoot\umum.ps1"
Assert-Admin
foreach ($name in @($TaskApp, $TaskBackup)) {
    if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) {
        Stop-ScheduledTask -TaskName $name
        Unregister-ScheduledTask -TaskName $name -Confirm:$false
    }
}
Write-Host 'Aplikasi tidak lagi jalan otomatis. Data dan backup masih ada.' -ForegroundColor Green
