# Fabrique CommunicationFacile.apk avec les outils Android places dans .\outils-android
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$bt = Get-ChildItem 'outils-android' -Recurse -Filter aapt2.exe -ErrorAction SilentlyContinue | Select-Object -First 1
$jar = Get-ChildItem 'outils-android' -Recurse -Filter android.jar -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $bt -or -not $jar) { throw 'Outils Android absents du dossier outils-android.' }
$bt = $bt.DirectoryName; $jar = $jar.FullName
function Invoke-Etape { param([string]$Exe, [string[]]$Liste) & $Exe @Liste; if ($LASTEXITCODE -ne 0) { throw "Echec : $Exe" } }
if (Test-Path build) { Remove-Item build -Recurse -Force }
New-Item -ItemType Directory build\classes | Out-Null
$src = 'app\src\main'
Invoke-Etape "$bt\aapt2.exe" @('compile', '--dir', "$src\res", '-o', 'build\res.zip')
Invoke-Etape "$bt\aapt2.exe" @('link', '-o', 'build\base.apk', '-I', $jar, '--manifest', "$src\AndroidManifest.xml", '-A', "$src\assets", '--java', 'build\gen', 'build\res.zip')
Invoke-Etape 'javac' (@('-encoding', 'UTF-8', '-source', '8', '-target', '8', '-Xlint:-options', '-parameters', '-bootclasspath', "$jar;$bt\core-lambda-stubs.jar", '-d', 'build\classes', "build\gen\ca\communicationfacile\app\R.java") + @(Get-ChildItem "$src\java" -Recurse -Filter *.java | ForEach-Object { $_.FullName }))
Invoke-Etape 'jar' @('cf', 'build\classes.jar', '-C', 'build\classes', '.')
Invoke-Etape 'java' @('-cp', "$bt\lib\d8.jar", 'com.android.tools.r8.D8', '--release', '--min-api', '24', '--lib', $jar, '--output', 'build', 'build\classes.jar')
Push-Location build; try { Invoke-Etape 'jar' @('uf', 'base.apk', 'classes.dex') } finally { Pop-Location }
Invoke-Etape "$bt\zipalign.exe" @('-f', '4', 'build\base.apk', 'build\aligne.apk')
# La cle et son mot de passe sont secrets et doivent etre gardes :
# sans eux, impossible de mettre a jour l'application deja installee.
if (-not (Test-Path cle.keystore) -or -not (Test-Path cle-motdepasse.txt)) { throw 'cle.keystore ou cle-motdepasse.txt manque. Remets ta copie de sauvegarde ici.' }
$env:CF_CLE = (Get-Content cle-motdepasse.txt -Raw).Trim()
try { Invoke-Etape 'java' @('-jar', "$bt\lib\apksigner.jar", 'sign', '--ks', 'cle.keystore', '--ks-pass', 'env:CF_CLE', '--out', 'CommunicationFacile.apk', 'build\aligne.apk') }
finally { Remove-Item Env:CF_CLE }
Invoke-Etape 'java' @('-jar', "$bt\lib\apksigner.jar", 'verify', 'CommunicationFacile.apk')
Write-Output "Pret : $PSScriptRoot\CommunicationFacile.apk"
