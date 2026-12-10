<#
AIOX-REGRESSION-GUARD :: scripts/deploy.ps1 (template)
Uso:
  powershell -File scripts/deploy.ps1 --dry-run
  powershell -File scripts/deploy.ps1 --target vercel           # preview
  powershell -File scripts/deploy.ps1 --target vercel --prod    # produção (exige confirmação humana)
  powershell -File scripts/deploy.ps1 --target cloudflare --dir dist --project <nome>
  powershell -File scripts/deploy.ps1 --target local            # apenas valida testes + build
Regras: nunca pula testes; produção exige digitar DEPLOY (Gate de Aprovações).
#>
$ErrorActionPreference = 'Stop'
$DryRun = $false; $Target = 'local'; $Prod = $false; $Dir = 'dist'; $Project = ''
for ($i = 0; $i -lt $args.Count; $i++) {
  switch ($args[$i]) {
    { $_ -in '--dry-run', '-DryRun' } { $DryRun = $true }
    { $_ -in '--target', '-Target' } { $i++; $Target = $args[$i] }
    { $_ -in '--prod', '-Prod' } { $Prod = $true }
    { $_ -in '--dir', '-Dir' } { $i++; $Dir = $args[$i] }
    { $_ -in '--project', '-Project' } { $i++; $Project = $args[$i] }
    default { throw "Argumento desconhecido: $($args[$i])" }
  }
}
if ($Target -notin 'vercel', 'cloudflare', 'local') { throw "--target deve ser vercel|cloudflare|local" }

$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Step([string]$label, [string]$cmd) {
  Write-Host "==> $label :: $cmd" -ForegroundColor Cyan
  if ($DryRun) { return }
  & cmd /c $cmd
  if ($LASTEXITCODE -ne 0) { throw "Falhou: $label (exit $LASTEXITCODE)" }
}

function Has-NpmScript([string]$name) {
  if (-not (Test-Path package.json)) { return $false }
  $p = Get-Content package.json -Raw | ConvertFrom-Json
  return ($null -ne $p.scripts -and $null -ne $p.scripts.$name -and $p.scripts.$name -notmatch 'no test specified')
}

Write-Host "Deploy :: target=$Target prod=$Prod dry-run=$DryRun root=$Root" -ForegroundColor Yellow

# 1) Validação pré-deploy (testes + build)
if (Test-Path package.json) {
  if (Has-NpmScript 'test') { Step 'Testes' 'npm test --silent' }
  if (Has-NpmScript 'build') { Step 'Build' 'npm run build' }
}
elseif ((Test-Path requirements.txt) -or (Test-Path pyproject.toml)) {
  if (Test-Path tests) { Step 'Testes' 'python -m pytest -q' }
}
elseif ((Test-Path tests) -and (Get-ChildItem tests -Recurse -Filter '*.test.js' -ErrorAction SilentlyContinue)) {
  $files = (Get-ChildItem tests -Recurse -Filter '*.test.js' | ForEach-Object { '"' + $_.FullName + '"' }) -join ' '
  Step 'Testes' "node --test $files"
}

# 2) Deploy
switch ($Target) {
  'local' { Write-Host 'Target local: validação concluída, nenhum deploy remoto.' -ForegroundColor Green }
  'vercel' {
    if ($Prod) {
      if ($DryRun) { Write-Host '==> (dry-run) vercel deploy --prod' -ForegroundColor Cyan; break }
      $ok = Read-Host 'PRODUÇÃO na Vercel. Digite DEPLOY para confirmar'
      if ($ok -ne 'DEPLOY') { throw 'Deploy de produção cancelado pelo usuário.' }
      Step 'Vercel (produção)' 'npx --yes vercel deploy --prod'
    }
    else { Step 'Vercel (preview)' 'npx --yes vercel deploy' }
  }
  'cloudflare' {
    $proj = if ($Project) { "--project-name $Project" } else { '' }
    $branch = if ($Prod) { '' } else { '--branch preview' }
    if ($Prod -and -not $DryRun) {
      $ok = Read-Host 'PRODUÇÃO no Cloudflare Pages. Digite DEPLOY para confirmar'
      if ($ok -ne 'DEPLOY') { throw 'Deploy de produção cancelado pelo usuário.' }
    }
    Step 'Cloudflare Pages' "npx --yes wrangler pages deploy $Dir $proj $branch"
  }
}
Write-Host 'Concluído.' -ForegroundColor Green
