<#
.SYNOPSIS
  PkbFlow 새 글 생성 스크립트 (폴더 위치에 따라 Tech/Life 및 카테고리 자동 분류)

.EXAMPLE
  .\new-post.ps1 tech container docker-compose-guide "Docker Compose 실무 정리"
  .\new-post.ps1 tech kubernetes k8s-hpa "Kubernetes HPA 동작 원리"
  .\new-post.ps1 life sports running-log-01 "퇴근 후 5km 러닝 기록"
  .\new-post.ps1 life review keyboard-review "로우프로파일 키보드 실사용 후기"
#>
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet("tech", "life")]
  [string]$Track,

  [Parameter(Mandatory = $true)]
  [string]$Category,

  [Parameter(Mandatory = $true)]
  [string]$Slug,

  [string]$Title = ""
)

$ErrorActionPreference = "Stop"
$catLower = $Category.ToLower()
$catTitle = (Get-Culture).TextInfo.ToTitleCase($catLower)
$catIndex = Join-Path $PSScriptRoot "content\posts\$Track\$catLower\_index.md"

# 새 카테고리 폴더면 cascade _index.md 자동 생성
if (-not (Test-Path $catIndex)) {
  $catDir = Split-Path $catIndex -Parent
  New-Item -ItemType Directory -Force -Path $catDir | Out-Null
  @"
---
title: "$catTitle"
cascade:
  - _target:
      kind: page
    track: "$Track"
    categories: ["$catTitle"]
---
"@ | Set-Content -Path $catIndex -Encoding UTF8
  Write-Host "[NEW CATEGORY] $catIndex 생성 완료" -ForegroundColor Cyan
}

$targetDir = Join-Path $PSScriptRoot "content\posts\$Track\$catLower\$Slug"
$targetFile = Join-Path $targetDir "index.md"
if (Test-Path $targetFile) {
  Write-Error "이미 존재하는 글입니다: $targetFile"
  exit 1
}

New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
$now = Get-Date -Format "yyyy-MM-ddTHH:mm:ss+09:00"
$finalTitle = if ($Title) { $Title } else { $Slug }

if ($Track -eq "tech") {
  $content = @"
---
title: "[$catTitle] $finalTitle"
date: $now
draft: false
tags: ["$catLower"]
description: "여기에 글의 1~2줄 핵심 요약을 작성하세요."
toc: true
---

## 1. 배경 / 왜 필요한가

여기에 핵심 개념을 2~3줄로 작성합니다.

---

## 2. 핵심 원리 및 구조

``````text
동작 흐름 요약
``````

---

## 3. 실습 / 적용 예시

``````bash
# 핵심 명령어 또는 코드
``````

---

## 정리

* 핵심 요약 1
* 핵심 요약 2
"@
} else {
  $content = @"
---
title: "$finalTitle"
date: $now
draft: false
tags: ["$catLower"]
description: "여기에 글의 1~2줄 요약을 작성하세요."
toc: false
---

## 한 줄 요약

이 글을 쓰게 된 계기나 핵심 소감을 가볍게 적습니다.

---

## 본문

### 포인트 1

내용을 작성합니다.

### 포인트 2

| 항목 | 평가 | 메모 |
| --- | --- | --- |
| 장점 | 만족 |  |
| 아쉬운 점 | 보통 |  |

---

## 마무리

* 다시 기억해 둘 점 1
* 다시 기억해 둘 점 2
"@
}

$content | Set-Content -Path $targetFile -Encoding UTF8
Write-Host "[OK] 새 글 생성 완료: $targetFile" -ForegroundColor Green
Write-Host "     예상 URL: /posts/$Slug/" -ForegroundColor DarkGray
