$ErrorActionPreference = "Stop"

foreach ($tool in @("node", "npm", "cargo", "rustc")) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        throw "Missing prerequisite: $tool. Install Node.js 22 and the stable Rust toolchain, then run this script again."
    }
}

Write-Host "Installing locked frontend dependencies..." -ForegroundColor Cyan
npm ci

Write-Host "Building frontend and checking TypeScript..." -ForegroundColor Cyan
npm run build

Write-Host "Running Rust tests..." -ForegroundColor Cyan
Push-Location (Join-Path $PSScriptRoot "src-tauri")
try {
    cargo test --locked
} finally {
    Pop-Location
}

Write-Host "Building the Windows NSIS installer..." -ForegroundColor Cyan
npx tauri build --bundles nsis

$installer = Join-Path $PSScriptRoot "src-tauri\target\release\bundle\nsis"
Get-ChildItem $installer -Filter "*setup.exe" | ForEach-Object {
    Write-Host "Installer created: $($_.FullName)" -ForegroundColor Green
}
