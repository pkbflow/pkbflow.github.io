<#
.SYNOPSIS
  PkbFlow 표준 커밋 양식 검증 + Hugo 빌드 확인 + 커밋/푸시 도우미

.EXAMPLE
  .\publish.ps1 post container "Docker Compose 실무 팁 추가"
  .\publish.ps1 edit kubernetes "Pod 기본 글 오타 수정"
  .\publish.ps1 sec js "인라인 스크립트 및 innerHTML 제거" -Push
#>
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet("post", "edit", "ui", "ads", "sec", "chore")]
  [string]$Type,

  [Parameter(Mandatory = $true)]
  [string]$Scope,

  [Parameter(Mandatory = $true)]
  [string]$Message,

  [switch]$Push
)

$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {
  Write-Host "[1/3] Hugo 프로덕션 빌드 검증 중..." -ForegroundColor Cyan
  $tmpOut = Join-Path $env:TEMP "pkbflow-publish-check"
  hugo --noBuildLock --destination $tmpOut --minify --cleanDestinationDir
  if ($LASTEXITCODE -ne 0) {
    Write-Error "Hugo 빌드 실패! 커밋을 중단합니다."
    exit 1
  }

  $commitMsg = "${Type}($($Scope.ToLower())): $Message"
  Write-Host "[2/3] Git 커밋: $commitMsg" -ForegroundColor Green
  git add -A
  git commit -m $commitMsg

  if ($Push) {
    Write-Host "[3/3] origin main 푸시 중..." -ForegroundColor Cyan
    git push origin main
    Write-Host "[DONE] 배포 푸시 완료! GitHub Actions에서 자동 빌드됩니다." -ForegroundColor Green
  } else {
    Write-Host "[3/3] 로컬 커밋 완료. 배포하려면: git push origin main (또는 -Push 옵션 사용)" -ForegroundColor Yellow
  }
} finally {
  Pop-Location
}
