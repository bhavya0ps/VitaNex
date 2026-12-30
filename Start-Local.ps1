$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if ($env:DATABASE_URL) { throw 'DATABASE_URL is set. Open a fresh local terminal without this variable.' }
if (!(Test-Path 'node_modules')) {
    npm.cmd ci
    if ($LASTEXITCODE) { throw 'Installation failed' }
}
if (!(Test-Path '.relay')) {
    node backend/manage.js demo
    if ($LASTEXITCODE) { throw 'Database setup failed' }
    Write-Host 'Save the private access keys above before closing this window.'
}
node backend/local.js
