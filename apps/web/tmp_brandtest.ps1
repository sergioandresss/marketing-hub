$ErrorActionPreference = "Continue"
$base = "http://localhost:3000"
$hdr = Join-Path $env:TEMP "b_hdr.txt"
$bodyf = Join-Path $env:TEMP "b_body.txt"
$saJar = Join-Path $env:TEMP "b_sa.jar"
$ownerJar = Join-Path $env:TEMP "b_owner.jar"
$saJson = Join-Path $env:TEMP "b_sa.json"
$ownerJson = Join-Path $env:TEMP "b_owner.json"
$updJson = Join-Path $env:TEMP "b_upd.json"
$resetJson = Join-Path $env:TEMP "b_reset.json"

'{"email":"dev@marketinghub.local","password":"Dev-SuperAdmin-2026"}' | Set-Content -NoNewline -Encoding ascii $saJson
'{"email":"owner@marketinghub.local","password":"Dev-Owner-2026"}' | Set-Content -NoNewline -Encoding ascii $ownerJson
'{"action":"update","portalName":"Marca Demo","logoUrl":"https://example.com/logo.png","primaryColor":"#1D4ED8","secondaryColor":"#FACC15"}' | Set-Content -NoNewline -Encoding ascii $updJson
'{"action":"update","portalName":"","logoUrl":"","primaryColor":"","secondaryColor":""}' | Set-Content -NoNewline -Encoding ascii $resetJson

function Status { (Get-Content $hdr)[0] }
function Body { Get-Content $bodyf -Raw }

curl.exe -s -D $hdr -o $bodyf -c $saJar -X POST "$base/api/auth/login" -H "Content-Type: application/json" --data "@$saJson" | Out-Null
curl.exe -s -D $hdr -o $bodyf -c $ownerJar -X POST "$base/api/auth/login" -H "Content-Type: application/json" --data "@$ownerJson" | Out-Null

Write-Output "=== 1) SUPERADMIN edita branding (update) ==="
curl.exe -s -D $hdr -o $bodyf -b $saJar -X PATCH "$base/api/superadmin/agencies/default" -H "Content-Type: application/json" --data "@$updJson" | Out-Null
Write-Output ("  " + (Status))
Write-Output ("  " + (Body))

Write-Output "=== 2) /api/auth/me (OWNER) refleja el branding ==="
curl.exe -s -D $hdr -o $bodyf -b $ownerJar "$base/api/auth/me" | Out-Null
$me = Body | ConvertFrom-Json
Write-Output ("  portalName=" + $me.agency.portalName)
Write-Output ("  logoUrl=" + $me.agency.logoUrl)
Write-Output ("  primaryColor=" + $me.agency.primaryColor)
Write-Output ("  secondaryColor=" + $me.agency.secondaryColor)

Write-Output "=== 3) OWNER NO puede editar branding (espera 403) ==="
curl.exe -s -D $hdr -o $bodyf -b $ownerJar -X PATCH "$base/api/superadmin/agencies/default" -H "Content-Type: application/json" --data "@$updJson" | Out-Null
Write-Output ("  " + (Status))

Write-Output "=== 4) Reset branding a null (cadenas vacias) ==="
curl.exe -s -D $hdr -o $bodyf -b $saJar -X PATCH "$base/api/superadmin/agencies/default" -H "Content-Type: application/json" --data "@$resetJson" | Out-Null
$r = Body | ConvertFrom-Json
Write-Output ("  portalName=" + ($r.agency.portalName -eq $null ? "null" : $r.agency.portalName))
Write-Output ("  primaryColor=" + ($r.agency.primaryColor -eq $null ? "null" : $r.agency.primaryColor))
