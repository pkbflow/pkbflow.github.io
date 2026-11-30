---
title: "[DevOps] CI/CD 도구 Top 3 비교: GitHub Actions vs GitLab CI vs Jenkins (+ Jenkins 직접 설치·실행)"
date: 2026-12-01T01:35:00+09:00
draft: false
tags: ["devops", "ci-cd", "github-actions", "gitlab-ci", "jenkins", "argocd"]
description: "실무에서 가장 많이 쓰이는 CI/CD 도구 Top 3(GitHub Actions, GitLab CI, Jenkins)의 구조와 장단점을 비교하고, Docker로 Jenkins를 직접 설치해 첫 파이프라인 동작까지 확인합니다."
toc: true
---

# CI/CD 도구 Top 3 비교: GitHub Actions vs GitLab CI vs Jenkins

코드를 커밋한 뒤 사람이 매번 직접 빌드하고 서버에 접속해 배포하는 방식은 규모가 커질수록 실수와 장애로 이어진다. 이 과정을 자동화하는 것이 **CI(지속적 통합) / CD(지속적 배포)**이며, 실무에서는 주로 **GitHub Actions**, **GitLab CI**, **Jenkins** 세 가지가 가장 널리 쓰인다.

이 글에서는 Top 3 도구의 아키텍처와 선택 기준을 비교한 뒤, 설치형 대표 주자인 **Jenkins를 Docker로 직접 띄워 첫 파이프라인이 성공(`Finished: SUCCESS`)하는 과정까지 확인**한다.

---

## 1. 한눈에 보는 아키텍처 차이

세 도구의 가장 큰 차이는 **Git 저장소와의 결합도**와 **직접 서버를 운영해야 하는가(SaaS vs 설치형)**이다.

```text
[GitHub Actions]
GitHub Push/PR → GitHub 관리형 Runner (클라우드) → 빌드/배포

[GitLab CI/CD]
GitLab Push/MR → GitLab 내장 CI → GitLab Runner (사내 서버/K8s) → 빌드/배포

[Jenkins]
Git (GitHub/GitLab 등) ──Webhook──▶ Jenkins Controller ──▶ Agent 노드 → 빌드/배포
```

* **GitHub Actions**: GitHub 저장소에 내장된 SaaS형 CI/CD. 별도 서버 구축 없이 `.github/workflows/*.yml`만 두면 바로 동작한다.
* **GitLab CI/CD**: 코드 저장소, 이슈, 컨테이너 레지스트리, CI/CD가 하나로 묶인 올인원 플랫폼. 사내 자체 구축(Self-hosted)과 폐쇄망에 매우 강하다.
* **Jenkins**: 어떤 Git 저장소와도 붙일 수 있는 독립형 오픈소스 자동화 서버. 방대한 플러그인 생태계와 자유로운 Groovy 스크립트(`Jenkinsfile`)가 강점이다.

---

## 2. Top 3 핵심 비교표

| 구분 | GitHub Actions | GitLab CI/CD | Jenkins |
| --- | --- | --- | --- |
| **운영 방식** | 클라우드 SaaS 중심 (Self-hosted Runner 가능) | SaaS + 자체 설치형(Self-hosted) 모두 강력 | **직접 설치·운영 (On-Premise)** |
| **설정 파일** | `.github/workflows/*.yml` | `.gitlab-ci.yml` | `Jenkinsfile` (Groovy) 또는 UI 설정 |
| **초기 구축 난이도** | 매우 쉬움 (서버 관리 불필요) | 보통 (GitLab + Runner 구성) | 높음 (서버·플러그인·권한 직접 관리) |
| **폐쇄망 / 온프레미스** | 제한적 (Enterprise 필요) | **매우 적합** | **매우 적합** |
| **생태계 / 확장성** | Marketplace 액션 풍부 | 내장 기능(Registry, Security 등) 통합 | **플러그인 생태계 및 커스터마이징 자유도 높음** |
| **운영 유지보수 부담** | 낮음 | 중간 | 높음 (플러그인 호환성·보안 패치 주기적 관리) |
| **대표 사용 환경** | 스타트업, 클라우드 네이티브, 오픈소스 | 대기업·금융 자체 DevOps 플랫폼 | 레거시, 공공·금융, 복잡한 멀티 서버 배포 |

---

## 3. 설정 문법 비교 (같은 빌드 작업 기준)

### GitHub Actions (`.github/workflows/ci.yml`)

```yaml
name: CI
on: [push]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: echo "Build & Test"
```

### GitLab CI (`.gitlab-ci.yml`)

```yaml
stages: [build, test]

build-job:
  stage: build
  image: alpine:latest
  script:
    - echo "Build app"
```

### Jenkins (`Jenkinsfile` — Declarative Pipeline)

```groovy
pipeline {
    agent any
    stages {
        stage('Build') {
            steps {
                echo 'Build app'
            }
        }
        stage('Test') {
            steps {
                echo 'Run tests'
            }
        }
    }
}
```

---

## 4. 직접 설치 및 동작 확인: Jenkins LTS 로컬 실습

GitHub Actions는 설치가 필요 없고 GitLab CE는 로컬 메모리를 크게 차지하는 반면, **Jenkins LTS**는 Docker(또는 Podman) 한 줄로 가볍게 띄워 파이프라인 동작 원리를 바로 검증할 수 있다.

### Step 1. Docker로 Jenkins LTS 실행

```bash
docker run -d \
  --name jenkins-lab \
  -p 8080:8080 \
  -p 50000:50000 \
  -v jenkins_home:/var/jenkins_home \
  jenkins/jenkins:lts-jdk21
```

* `8080`: 웹 관리 콘솔 포트
* `50000`: 외부 Agent(워커 노드) 통신 포트
* `jenkins_home`: 컨테이너를 재시작해도 설정과 잡(Job)이 유지되도록 볼륨 마운트

### Step 2. 초기 관리자 비밀번호 확인 및 접속

컨테이너가 기동되면 컨테이너 내부 시크릿 파일에서 초기 잠금 해제 비밀번호를 확인한다(`docker logs jenkins-lab` 출력에서도 확인할 수 있다).

```bash
docker exec jenkins-lab cat /var/jenkins_home/secrets/initialAdminPassword
```

1. 브라우저에서 `http://localhost:8080` 접속
2. 출력된 초기 비밀번호 입력
3. **Install suggested plugins** 선택 → 관리자 계정 생성 완료

### Step 3. 첫 Declarative Pipeline 생성 및 실행 확인

1. 좌측 메뉴 **`+ 새로운 Item`** 클릭
2. 이름에 `hello-ci-pipeline` 입력 → **`Pipeline`** 선택 후 확인
3. 하단 **Pipeline Script** 영역에 아래 스크립트 입력 후 저장

```groovy
pipeline {
    agent any

    stages {
        stage('1. Checkout') {
            steps {
                echo '소스 코드 체크아웃 단계'
            }
        }
        stage('2. Build') {
            steps {
                sh 'uname -a && date'
                echo '애플리케이션 빌드 완료'
            }
        }
        stage('3. Test') {
            steps {
                echo '단위 테스트 통과'
            }
        }
        stage('4. Deploy') {
            steps {
                echo '배포 검증 완료'
            }
        }
    }
}
```

4. 좌측 **`지금 빌드`** 클릭 → 빌드 번호(`#1`) → **`Console Output`** 확인

```text
[Pipeline] stage
[Pipeline] { (1. Checkout)
소스 코드 체크아웃 단계
[Pipeline] }
[Pipeline] stage
[Pipeline] { (2. Build)
+ uname -a
Linux ... x86_64 GNU/Linux
애플리케이션 빌드 완료
[Pipeline] }
...
Finished: SUCCESS
```

스테이지 뷰(Stage View)에 4개 단계가 모두 초록색으로 통과되고 마지막에 **`Finished: SUCCESS`**가 찍히면 정상 동작 확인 완료다.

### Step 4. 실습 종료 후 정리

```bash
docker rm -f jenkins-lab
docker volume rm jenkins_home
```

---

## 5. 실무 선택 기준 (+ Kubernetes 환경의 Argo CD)

* **이미 GitHub를 쓰고 있고 서버 관리 부담을 줄이고 싶다면**: **GitHub Actions**
* **사내 폐쇄망에서 Git + 이슈 + 레지스트리 + CI/CD를 통합하고 싶다면**: **GitLab CI/CD**
* **기존 사내 인프라·멀티 Git 저장소·복잡한 승인/배치 파이프라인을 자유롭게 제어해야 한다면**: **Jenkins**

> **참고 — Kubernetes 실무에서는 CI와 CD를 나눈다 (Argo CD)**  
> Kubernetes 운영 환경에서는 GitHub Actions · GitLab CI · Jenkins가 **CI(테스트 → 컨테이너 이미지 빌드 → 레지스트리 푸시)**까지만 담당하고, 실제 클러스터 배포(**CD**)는 **Argo CD**가 Git 매니페스트 변경을 감지해 동기화하는 **GitOps 패턴**이 표준처럼 자리 잡았다. 이렇게 분리하면 CI 서버에 운영 클러스터 관리자 권한을 직접 넘기지 않아도 되어 보안상 유리하다.

---

## 정리

* **GitHub Actions**는 빠른 도입과 낮은 운영 부담이 강점인 클라우드 환경의 대표적인 CI/CD 도구다.
* **GitLab CI/CD**는 저장소부터 배포까지 한 번에 묶어 관리할 수 있는 올인원·온프레미스 친화 플랫폼이다.
* **Jenkins**는 운영·보안 패치 관리 비용이 들지만 다양한 레거시·폐쇄망 환경에 맞출 수 있는 유연성이 큰 강점이다.
* Kubernetes 환경이라면 위 도구로 **CI**를 구성하고, **Argo CD**로 **CD**를 분리하는 구조까지 함께 고려하는 것이 좋다.
