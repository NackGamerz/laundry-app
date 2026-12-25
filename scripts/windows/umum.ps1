# Fungsi bersama untuk pasang.ps1, perbarui.ps1, dan lepas.ps1.
# Tulis hanya huruf ASCII di file .ps1: Windows PowerShell 5.1 salah membaca huruf lain.
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$TaskApp = 'FreshPol Aplikasi'
$TaskBackup = 'FreshPol Backup'
$Port = 3000

function Write-Step([string]$Text) {
    Write-Host ''
    Write-Host "== $Text" -ForegroundColor Cyan
}

function Assert-Admin {
    $me = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
    if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        throw 'Buka PowerShell dengan klik kanan > Run as administrator, lalu ulangi perintah ini.'
    }
}

function Invoke-Checked([string]$Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Perintah gagal: $Program $($Arguments -join ' ')" }
}

function Test-PortUsed {
    [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

function Stop-App {
    if (Get-ScheduledTask -TaskName $TaskApp -ErrorAction SilentlyContinue) {
        # Dinonaktifkan dulu, supaya jadwal 5 menitan tidak menyalakannya lagi di tengah pembaruan.
        Disable-ScheduledTask -TaskName $TaskApp | Out-Null
        Stop-ScheduledTask -TaskName $TaskApp
    }
    for ($i = 0; $i -lt 10 -and (Test-PortUsed); $i++) { Start-Sleep -Seconds 1 }
    if (Test-PortUsed) {
        throw "Port $Port masih dipakai program lain. Tutup jendela 'npm run dev' (Ctrl+C), lalu ulangi."
    }
}

function Start-App {
    Enable-ScheduledTask -TaskName $TaskApp | Out-Null
    Start-ScheduledTask -TaskName $TaskApp
    for ($i = 0; $i -lt 60; $i++) {
        Start-Sleep -Seconds 1
        try {
            $r = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/login" -UseBasicParsing -TimeoutSec 5
            if ($r.StatusCode -eq 200) { return }
        } catch { }
    }
    throw "Aplikasi belum menjawab. Kirim isi file $Root\logs\server.log ke Claude."
}

function Build-App {
    Invoke-Checked 'npm.cmd' @('ci')
    Invoke-Checked 'npx.cmd' @('prisma', 'generate')
    Invoke-Checked 'npm.cmd' @('run', 'build')
}

# rd lebih cepat dari Remove-Item dan tahan nama file panjang di node_modules.
function Remove-Folder([string]$Path) {
    Invoke-Checked 'cmd.exe' @('/c', 'rd', '/s', '/q', $Path)
}
