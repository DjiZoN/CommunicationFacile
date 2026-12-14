# Publie une nouvelle version sur GitHub. Exemple :
#   .\publier.ps1 -Notes "Nouveaux pictogrammes"
param([Parameter(Mandatory = $true)][string]$Notes)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Invoke-Etape { param([string]$Exe, [string[]]$Liste) & $Exe @Liste; if ($LASTEXITCODE -ne 0) { throw "Echec : $Exe $($Liste[0])" } }
$utf8 = New-Object Text.UTF8Encoding $false
$manifeste = Join-Path $PSScriptRoot 'app\src\main\AndroidManifest.xml'
$texte = [IO.File]::ReadAllText($manifeste, $utf8)
$code = [int][regex]::Match($texte, 'versionCode="(\d+)"').Groups[1].Value
$nom = [regex]::Match($texte, 'versionName="([\d.]+)"').Groups[1].Value

# Si cette version est deja publiee, on passe a la suivante (1.1 devient 1.2).
$tags = @(& gh release list --limit 100 --json tagName --jq '.[].tagName')
if ($LASTEXITCODE -ne 0) { throw 'GitHub ne repond pas. Verifie Internet et la connexion (gh auth login).' }
if ($tags -contains "v$nom") {
  $p = $nom.Split('.'); $p[-1] = [string]([int]$p[-1] + 1); $nom = $p -join '.'; $code++
  $texte = $texte -replace 'versionCode="\d+"', "versionCode=`"$code`"" -replace 'versionName="[\d.]+"', "versionName=`"$nom`""
  [IO.File]::WriteAllText($manifeste, $texte, $utf8)
}

& "$PSScriptRoot\fabriquer-apk.ps1"

$ligne = ($Notes -replace '[\r\n\\]+', ' ').Trim()
$hash = (Get-FileHash CommunicationFacile.apk -Algorithm SHA256).Hash.ToLower()
[IO.File]::WriteAllText("$PSScriptRoot\build\version.txt", "code=$code`nversion=$nom`nsha256=$hash`nnotes=$ligne`n", $utf8)
[IO.File]::WriteAllText("$PSScriptRoot\build\notes.md", "$ligne`n`nSHA-256 : ``$hash```n", $utf8)

Invoke-Etape 'git' @('add', '-A')
if (& git ls-files -- '*.keystore' 'cle-motdepasse.txt') { throw 'ARRET : la cle secrete allait etre publiee.' }
& git diff --cached --quiet
if ($LASTEXITCODE -ne 0) { Invoke-Etape 'git' @('commit', '-q', '-m', "Version $nom") }
Invoke-Etape 'git' @('push', '-q', '-u', 'origin', 'main')
$sha = & git rev-parse HEAD
Invoke-Etape 'gh' @('release', 'create', "v$nom", 'CommunicationFacile.apk', 'build\version.txt', '--target', $sha, '--title', "Version $nom", '--notes-file', 'build\notes.md')
Write-Output "Version $nom publiee."
