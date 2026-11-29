# PkbFlow 글 작성 가이드

폴더 위치만 맞추면 **`Tech` / `Life` 구분과 카테고리가 자동으로 분류**됩니다.

---

## 1. 폴더 구조 (넣기만 하면 자동 분류)

```text
content/posts/
├── tech/                  ← 여기에 넣으면 자동으로 [Tech] 탭에 노출
│   ├── container/         ← 자동으로 Category: Container
│   ├── kubernetes/        ← 자동으로 Category: Kubernetes
│   ├── sql/               ← (새 폴더 추가 시 자동 확장)
│   └── ...
└── life/                  ← 여기에 넣으면 자동으로 [Life] 탭에 노출
    ├── sports/            ← 자동으로 Category: Sports
    ├── review/            ← 자동으로 Category: Review
    ├── hobby/
    └── ...
```

> URL은 폴더 깊이와 무관하게 항상 `/posts/<글폴더명>/`으로 고정됩니다.  
> 나중에 카테고리를 옮겨도 기존 링크와 검색 노출(SEO)이 깨지지 않습니다.

---

## 2. 가장 빠른 글 생성 방법 (명령어 1줄)

PowerShell에서 아래처럼 실행하면 **현재 시간 + 양식 + 폴더**가 자동으로 만들어집니다.

```powershell
# Tech 글 예시
.\new-post.ps1 tech container docker-compose-guide "Docker Compose 실무 정리"
.\new-post.ps1 tech kubernetes k8s-hpa "HPA 오토스케일링 정리"

# Life 글 예시 (없는 카테고리를 입력하면 폴더와 _index.md도 자동 생성!)
.\new-post.ps1 life sports running-log-01 "퇴근 후 5km 러닝 기록"
.\new-post.ps1 life review desk-setup "데스크 셋업 및 키보드 후기"
```

---

## 3. 직접 파일 만들어 넣을 때 최소 양식

스크립트 없이 직접 `content/posts/tech/container/글이름/index.md`를 만들어 넣어도 됩니다.  
(`track`과 `categories`는 폴더에서 자동 상속되므로 생략해도 됩니다!)

```yaml
---
title: "[Container] 글 제목"
date: 2026-05-10T21:00:00+09:00
draft: false
tags: ["docker", "container"]
description: "목록 카드에 보일 1~2줄 요약"
toc: true
---
```

* **홈 상단 큰 대표 카드 고정**: Frontmatter에 `pinned: true` 한 줄 추가 (없으면 최신 글 자동 노출)
* **이미지를 글에 넣을 때**: 같은 글 폴더(`index.md` 옆)에 이미지 파일을 두고 `![설명](image.png)`로 참조
