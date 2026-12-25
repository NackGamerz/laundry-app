# Mengambil versi terbaru aplikasi. Data dibackup dulu.
# powershell -ExecutionPolicy Bypass -File scripts\windows\perbarui.ps1
. "$PSScriptRoot\umum.ps1"
Assert-Admin
Set-Location $Root
if (-not (Get-ScheduledTask -TaskName $TaskApp -ErrorAction SilentlyContinue)) { throw 'Jalankan pasang.ps1 dulu.' }

Write-Step 'Backup data'
Invoke-Checked 'npm.cmd' @('run', 'backup')

Write-Step 'Mengambil versi terbaru'
$old = (& git.exe rev-parse HEAD)
Invoke-Checked 'git.exe' @('pull', '--ff-only')

Write-Step 'Memasang versi terbaru (aplikasi berhenti beberapa menit)'
$folders = @('node_modules', '.next')
Stop-App
try {
    # Versi lama disimpan dulu, supaya bisa langsung dipakai lagi kalau pemasangan gagal (misalnya internet putus).
    foreach ($f in $folders) {
        if (Test-Path "$Root\$f.lama") { Remove-Folder "$Root\$f.lama" }
        if (Test-Path "$Root\$f") { Move-Item "$Root\$f" "$Root\$f.lama" }
    }
    Build-App
    Invoke-Checked 'npm.cmd' @('run', 'db:migrate')
    Start-App
} catch {
    $reason = $_.Exception.Message
    Write-Step 'Pembaruan gagal, kembali ke versi lama'
    Stop-App
    foreach ($f in $folders) {
        if (Test-Path "$Root\$f.lama") {
            if (Test-Path "$Root\$f") { Remove-Folder "$Root\$f" }
            Move-Item "$Root\$f.lama" "$Root\$f"
        }
    }
    Invoke-Checked 'git.exe' @('reset', '--keep', $old)
    Start-App
    throw "Pembaruan gagal: $reason. Aplikasi jalan lagi dengan versi lama."
}
foreach ($f in $folders) { if (Test-Path "$Root\$f.lama") { Remove-Folder "$Root\$f.lama" } }

Write-Host ''
Write-Host 'SELESAI. Aplikasi sudah versi terbaru.' -ForegroundColor Green
