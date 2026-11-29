# PkbFlow 블로그 운영 가이드

이 문서는 **100% 자체 제작 Hugo 테마(Option 04 · Tech Magazine Bento)** 기반으로 전환된 `pkbflow.github.io`의 일상 운영, 글 작성, 광고 연동, 보안 관리 및 복구 절차를 정리한 매뉴얼입니다.

---

## 1. 디렉터리 구조 한눈에 보기

외부 테마(`themes/PaperMod`)와 `.gitmodules`를 완전히 제거하고 모든 코드를 저장소 내부에서 직접 소유합니다.

```text
pkbflow.github.io/
├── hugo.yaml                     # 사이트 설정 · 댓글(Giscus) · 광고 Kill Switch 중앙 제어
├── new-post.ps1                  # 새 글 1줄 생성 스크립트
├── BLOG_OPERATIONS_GUIDE.md      # 본 운영 가이드
├── WRITING_GUIDE.md              # 글 작성 빠른 치트시트
├── .github/workflows/hugo.yaml   # GitHub Pages 자동 빌드·배포 워크플로우 (main push 시)
├── archetypes/                   # 새 글 표준 마크다운 템플릿 (tech.md / life.md)
├── assets/
│   ├── css/
│   │   ├── tokens.css            # 색상(라이트/다크), 폰트, 강조색 디자인 토큰
│   │   ├── main.css              # 반응형 레이아웃 · Bento · 카드 · 본문 · 광고 슬롯 CSS
│   │   └── syntax.css            # Hugo Chroma 코드 문법 하이라이팅
│   └── js/
│       └── main.js               # 다크모드 · 코드 복사 · ⌘K 검색 · 목차 Scroll-spy
├── layouts/                      # 100% 자체 Hugo HTML 템플릿
│   ├── index.html                # 홈 (1페이지 Bento + 2열 카드 + 페이지네이션)
│   ├── index.json                # ⌘K 검색용 경량 인덱스 (외부 검색 라이브러리 0)
│   ├── _default/                 # baseof, list, single, track(Tech/Life), terms
│   └── partials/                 # header, footer, post-card, pagination, ad-slot, comments, search-modal
└── content/
    ├── about.md                  # About 페이지
    ├── tech/_index.md            # 상단 [Tech] 탭 페이지
    ├── life/_index.md            # 상단 [Life] 탭 페이지
    └── posts/
        ├── tech/                 # 여기에 넣으면 자동으로 [Tech] 탭 분류
        │   ├── container/        # 자동 Category: Container
        │   └── kubernetes/       # 자동 Category: Kubernetes
        └── life/                 # 여기에 넣으면 자동으로 [Life] 탭 분류
            ├── sports/           # 자동 Category: Sports (글이 1개 이상일 때 노출)
            └── review/           # 자동 Category: Review (글이 1개 이상일 때 노출)
```

---

## 2. 새 글 작성 및 발행 절차

### 방법 A: 스크립트로 1초 만에 생성 (권장)

PowerShell에서 저장소 루트(`pkbflow.github.io`)로 이동한 뒤 실행합니다.

```powershell
# Tech 글 생성
.\new-post.ps1 tech container docker-compose-tips "Docker Compose 실무 팁"
.\new-post.ps1 tech kubernetes k8s-hpa "HPA 오토스케일링 정리"
.\new-post.ps1 tech sql postgres-explain "EXPLAIN ANALYZE 실행 계획 분석"

# Life 글 생성 (스포츠 · 취미 · 리뷰 · 독서 · 일상)
.\new-post.ps1 life sports running-log-01 "퇴근 후 5km 러닝 기록"
.\new-post.ps1 life review keyboard-review "로우프로파일 키보드 실사용 후기"
```

* 아직 없는 카테고리(예: `sql`, `java`, `hobby`, `book`)를 입력하면 폴더와 자동 분류용 `_index.md`까지 알아서 만들어 줍니다.
* 글의 최종 URL은 폴더 깊이와 무관하게 항상 **`/posts/<Slug>/`**로 고정됩니다.

### 방법 B: 직접 파일 생성

`content/posts/tech/<카테고리>/<글폴더명>/index.md` 또는 `content/posts/life/<카테고리>/<글폴더명>/index.md`를 직접 만들어 넣으면 폴더의 `cascade` 설정을 통해 `track`과 `categories`가 자동 적용됩니다.

```yaml
---
title: "[Kubernetes] 글 제목"
date: 2026-05-10T21:00:00+09:00
draft: false
tags: ["kubernetes", "troubleshooting"]
description: "홈 카드와 검색 결과에 보일 1~2줄 요약"
toc: true
# pinned: true   # 홈 상단 큰 대표 카드에 고정하고 싶을 때만 주석 해제
---
```

### 이미지 첨부 규칙

글과 같은 폴더(`index.md` 옆)에 이미지를 넣고 상대 경로로 참조하면 관리와 이동이 가장 깔끔합니다.

```markdown
![아키텍처 구조](architecture.png)
```

---

## 3. 로컬 확인 및 배포 (GitHub Pages)

### 1) 로컬 미리보기

```powershell
hugo server
```

브라우저에서 `http://localhost:1313/`을 열어 PC/모바일 화면(`F12`)과 다크모드를 확인합니다.  
초안(`draft: true`) 글까지 같이 보려면 `hugo server -D`를 실행합니다.

### 2) 커밋 메시지 표준 양식

모든 커밋은 아래 통일된 양식을 사용합니다. (`.gitmessage` 템플릿 파일로 저장소에 포함되어 있습니다.)

```text
<type>(<scope>): <변경 내용 한 줄 요약>
```

| Type | 용도 | 예시 |
|---|---|---|
| `post` | 새 글 작성 | `post(container): Docker vs Podman vs containerd 비교 글 추가` |
| `edit` | 기존 글 내용 수정·보완 | `edit(kubernetes): Deployment 예제 및 오타 수정` |
| `ui` | 디자인·레이아웃·CSS/JS 변경 | `ui(theme): 자체 4번 Bento 테마 적용 및 PaperMod 제거` |
| `ads` | 광고 슬롯·수익화 설정 | `ads(config): 글 하단 광고 슬롯 활성화` |
| `sec` | 보안 강화·취약점 대응 | `sec(js): 인라인 스크립트 및 innerHTML 제거` |
| `chore` | 설정(`hugo.yaml`)·문서·CI | `chore(docs): 블로그 운영 및 커밋 가이드 추가` |

* **Scope 예시**: `kubernetes`, `container`, `sql`, `sports`, `review`, `theme`, `js`, `config`, `docs`, `ci`
* Git 기본 템플릿으로 등록해 두려면 최초 1회 실행:
  ```powershell
  git config commit.template .gitmessage
  ```

### 3) 실제 배포 (`main` 브랜치 Push)

**방법 A: `publish.ps1` 도우미 사용 (권장 — Hugo 빌드 검증 후 표준 커밋 자동 생성)**

```powershell
# 커밋만 하기
.\publish.ps1 post container "Docker Compose 실무 팁 추가"

# Hugo 빌드 검증 + 표준 커밋 + 원격 푸시 한 번에
.\publish.ps1 post container "Docker Compose 실무 팁 추가" -Push
```

**방법 B: 직접 Git 명령어 실행**

```powershell
git status
git add .
git commit -m "post(container): Docker Compose 실무 팁 추가"
git push origin main
```

`main` 브랜치에 Push하면 GitHub Actions(`.github/workflows/hugo.yaml`)가 자동으로 `hugo --minify`를 실행해 `https://pkbflow.github.io/`에 배포합니다. (약 30~60초 소요)

---

## 4. 기존 백업에서 남은 글(SQL · Java 등) 추후 옮겨오기

이전 PaperMod 버전의 전체 백업은 아래 2곳에 이중 보관되어 있습니다.

1. **로컬 백업 폴더**: `C:\Users\SO-PKB0623\Desktop\LAB\AI\GEMINI\PRJ\BLOG\backups\20261130_papermod_full_backup\`
2. **Git 백업 브랜치**: `backup-papermod-20261130`

예를 들어 기존 SQL 글을 나중에 옮기고 싶을 때는:
1. `.\new-post.ps1 tech sql` 또는 `content/posts/tech/sql/_index.md` 준비
2. 백업 폴더의 `content/posts/sql/...` 글 폴더를 `content/posts/tech/sql/` 아래로 복사
3. `hugo server`로 확인 후 커밋·푸시

---

## 5. 광고 슬롯 운영 (중앙 Kill Switch)

모든 광고 설정은 `hugo.yaml`과 `layouts/partials/ad-slot.html` 두 파일로 완전히 격리되어 있습니다.

### `hugo.yaml` 설정

```yaml
params:
  ads:
    enabled: false       # true로 바꾸면 실제 광고 스크립트 로드 (긴급 차단 시 false)
    preview: false       # true로 바꾸면 로컬에서 광고 자리 플레이스홀더만 표시
    top: true            # 홈 1페이지 · 글 상단 배너
    bottom: true         # 글 하단 배너 (핵심 수익 자리)
    infeed: true         # 목록 카드 사이 네이티브 슬롯 (페이지당 최대 2개)
    toc: true            # PC 우측 고정 목차 하단 (220×220, 모바일 자동 숨김)
    sideRails: true      # 1440px+ 와이드 PC 좌우 레일 (좁은 화면 자동 숨김)
    adsenseClient: ""    # 승인 후 "ca-pub-XXXXXXXXXXXXXXXX" 입력
```

### 실제 AdSense / 애드핏 연동 절차

1. `hugo.yaml`의 `adsenseClient`에 본인 퍼블리셔 ID 입력
2. `layouts/partials/ad-slot.html`의 `{{- if $enabled -}}` 블록 안에 광고 단위 코드(`<ins class="adsbygoogle" ...>`) 삽입
3. `enabled: true`, `preview: false`로 변경 후 배포
4. 문제 발생 시 `enabled: false` 한 줄만 바꾸어 즉시 전체 광고 스크립트 차단 가능

---

## 6. 디자인 커스터마이징

* **색상 / 다크모드 / 폰트 변경**: `assets/css/tokens.css`의 CSS 변수(`--accent`, `--life-accent`, `--bg`, `--surface`)만 수정하면 사이트 전체에 일괄 반영됩니다.
* **한 페이지당 카드 개수 변경**: `hugo.yaml`의 `pagination.pagerSize` 값(기본 `8`) 수정
* **댓글(Giscus) 끄기**: 전체 끄기는 `hugo.yaml`의 `params.comments.enabled: false`, 특정 글만 끄기는 해당 글 Frontmatter에 `comments: false` 추가

---

## 7. 보안 및 유지보수 체크리스트

1. **외부 의존성 최소화 유지**: 테마 서브모듈, 외부 폰트 CDN, 외부 검색 JS(Fuse.js 등)를 추가하지 않는 원칙을 유지합니다.
2. **마크다운 보안**: `hugo.yaml`의 `markup.goldmark.renderer.unsafe: false`를 유지해 임의 HTML/스크립트 주입을 방지합니다.
3. **무결성 검증(SRI)**: 자체 번들 CSS/JS는 Hugo Pipes의 `fingerprint`를 통해 SRI 해시가 자동 적용됩니다.
4. **긴급 원복 방법**: 문제가 생기면 Git에서 이전 버전으로 즉시 복구할 수 있습니다.
   ```powershell
   git checkout backup-papermod-20261130
   ```
