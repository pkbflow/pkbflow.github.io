---
title: "[Cloud] 국내 실무 클라우드(CSP) Top 3 비교: AWS vs Microsoft Azure vs Naver Cloud (+ LocalStack AWS 로컬 실습)"
date: 2026-12-01T02:15:00+09:00
draft: false
tags: ["cloud", "aws", "azure", "ncp", "gcp", "localstack", "eks", "aks"]
description: "국내 민간·대기업·공공·금융 실무에서 가장 많이 쓰이는 클라우드 Top 3(AWS, Microsoft Azure, Naver Cloud Platform)의 서비스 매핑과 선택 기준을 비교하고, Docker LocalStack으로 과금 없이 AWS S3 동작을 직접 확인합니다."
toc: true
---

# 국내 실무 클라우드(CSP) Top 3 비교: AWS vs Microsoft Azure vs Naver Cloud

국내 IT 인프라 현장에서 클라우드(CSP, Cloud Service Provider)를 도입할 때 가장 자주 비교하는 3대 플랫폼은 **AWS(Amazon Web Services)**, **Microsoft Azure**, 그리고 국내 공공·금융 특화 강자인 **Naver Cloud Platform(NCP)**이다.

*(참고: 자주 혼동되는 **AKS**는 Microsoft의 클라우드 플랫폼 전체 이름이 아니라, **Microsoft Azure 내부의 관리형 Kubernetes 서비스(Azure Kubernetes Service)**를 뜻한다.)*

이 글에서는 국내 실무 관점으로 세 클라우드의 장단점과 핵심 서비스 이름 매핑을 정리하고, **Docker 기반 LocalStack으로 과금 없이 AWS S3 버킷 생성·파일 업로드 동작을 직접 확인**한다.

---

## 1. 국내 실무 클라우드 Top 3 핵심 비교표

| 구분 | AWS | Microsoft Azure | Naver Cloud (NCP) |
| --- | --- | --- | --- |
| **국내 시장 포지션** | **민간·스타트업·IT 플랫폼에서 높은 채택률** | **대기업·제조·엔터프라이즈에서 높은 채택률** | **공공(CSAP)·금융·국내 특화 영역 강세** |
| **국내 리전** | 서울 리전 (`ap-northeast-2`) | 한국 중부(서울) · 남부(부산) | 한국 리전 (자체 데이터센터 운영) |
| **핵심 강점** | 방대한 서비스 수·생태계·국내 레퍼런스 | M365 · Entra ID(AD) · Windows · Azure OpenAI 연동 | **공공 CSAP 인증·금융 규제 대응·한글 기술 지원** |
| **글로벌 확장성** | **매우 높음 (전 세계 다수 리전 운영)** | **매우 높음 (전 세계 다수 리전 운영)** | 아시아 중심·일부 해외 리전 |
| **비용 / 결제** | 달러(USD) 과금, FinOps 관리 중요 | 기업 계약(EA) 연동 할인 강점 | **원화(KRW) 세금계산서·국내 정산 편리** |
| **대표 도입처** | IT 서비스, 이커머스, 게임, 글로벌 서비스 | 대기업 그룹사, 제조, 하이브리드 AD 환경 | **공공기관, 지자체, 국내 금융·의료·B2G** |

---

## 2. 실무 필수 서비스 이름 1:1 매핑표

멀티 클라우드나 이직/프로젝트 전환 시 가장 먼저 헷갈리는 것이 **같은 역할인데 이름이 다른 핵심 서비스**다.

| 역할 | AWS | Microsoft Azure | Naver Cloud (NCP) |
| --- | --- | --- | --- |
| **가상 서버 (VM)** | EC2 | Virtual Machines | Server |
| **관리형 Kubernetes** | **EKS** | **AKS** | **NKS** |
| **오브젝트 스토리지** | **S3** | Blob Storage | Object Storage |
| **관리형 RDBMS** | RDS / Aurora | Azure Database (PG/MySQL) | Cloud DB for MySQL / PostgreSQL |
| **가상 네트워크** | VPC | VNet | VPC |
| **로드밸런서** | ELB (ALB / NLB) | Load Balancer / App Gateway | Load Balancer |
| **권한 / 인증 관리** | IAM | Microsoft Entra ID / RBAC | Sub Account |
| **모니터링 / 로그** | CloudWatch | Azure Monitor | Cloud Insight |

---

## 3. 각각의 강점과 실무 주의점

### AWS — 생태계와 인력 풀의 사실상 표준

* **강점**: 신규 기능 출시 속도가 가장 빠르고, Terraform·Kubernetes(EKS)·APM·보안 솔루션 대부분이 AWS를 1순위로 지원한다. 국내 개발자·인프라 엔지니어 레퍼런스가 가장 풍부하다.
* **주의점**: NAT Gateway 트래픽 비용, 리전 간 데이터 전송(Data Transfer) 비용 등 숨은 네트워크 과금이 쌓이기 쉬우므로 초기부터 예산 알림(AWS Budgets)과 태깅 규칙을 잡아야 한다.

---

### Microsoft Azure — 대기업 하이브리드 & AI 연동 강자

* **강점**: 이미 사내에서 Active Directory(Entra ID), Microsoft 365, Windows Server, MSSQL을 쓰는 기업이라면 계정·권한·라이선스(Azure Hybrid Benefit) 연동 효율이 매우 높다. 또한 엔터프라이즈 보안이 적용된 **Azure OpenAI** 도입 때문에 Azure를 병행하는 국내 기업도 많다.
* **주의점**: 리소스 그룹(Resource Group)과 구독(Subscription) 계층 구조가 AWS와 다르므로, 초기 Landing Zone 권한 설계를 깔끔하게 잡아두는 것이 중요하다.

---

### Naver Cloud Platform (NCP) — 공공·금융·국내 규제 대응 특화

* **강점**: 공공기관 클라우드 보안인증(**CSAP**)과 금융보안원 가이드라인 대응이 빠르며, 장애 발생 시 **한국어 기술 지원과 원화 정산**이 매우 매끄럽다. 네이버 지도, SENS(문자/알림톡), CLOVA 등 국내 특화 API 연동도 강점이다.
* **주의점**: 글로벌 최첨단 매니지드 서비스 종류나 해외 리전 커버리지는 AWS/Azure 대비 적으므로, 글로벌 진출 서비스라면 AWS/Azure와 역할을 나누는 멀티 클라우드 전략을 검토한다.

> **참고 — 글로벌 3위 GCP(Google Cloud)와 국내 공공 대안(KT·NHN Cloud)**  
> 글로벌 기준 Top 3에는 **GCP(Google Cloud)**가 들어가며, 국내에서도 **BigQuery(빅데이터 분석)**, **GKE(Kubernetes 완성도)**, **Vertex AI(Gemini)** 강점으로 데이터·AI 팀에서 많이 채택한다. 또한 국내 공공·금융권에서는 NCP와 함께 **KT Cloud**, **NHN Cloud**도 주요 선택지로 경쟁한다.

---

## 4. 직접 설치 및 동작 확인: LocalStack으로 AWS S3 로컬 실습 (과금 0원)

실제 클라우드 계정에 카드를 등록하고 요금 폭탄을 걱정하기 전에, **LocalStack**을 Docker로 띄우면 내 PC에서 **실제 AWS CLI로 S3 버킷 생성·업로드·조회 동작**을 무료로 검증할 수 있다.

### Step 1. Docker로 LocalStack 실행

> **주의 (이미지 인증 정책 확인)**: `localstack/localstack:latest` 통합 이미지는 무료 티어라도 실행 시 **계정에서 발급한 `LOCALSTACK_AUTH_TOKEN`** 환경 변수가 요구될 수 있다. 정책은 버전에 따라 달라질 수 있으므로 [app.localstack.cloud](https://app.localstack.cloud/) 공식 가이드를 함께 확인한다.

```bash
docker run -d \
  --name localstack-lab \
  -p 4566:4566 \
  -e LOCALSTACK_AUTH_TOKEN="<발급받은_무료_토큰>" \
  -e SERVICES=s3 \
  localstack/localstack:latest
```

* `4566`: LocalStack이 모든 AWS API 요청을 받는 단일 엔드포인트 포트

### Step 2. AWS CLI로 로컬 S3 버킷 생성 및 파일 업로드 확인

컨테이너 안에 기본 포함된 `awslocal` CLI(로컬 엔드포인트 `http://localhost:4566` 자동 연결)를 사용해 바로 테스트한다.

```bash
# 1) S3 버킷 생성
docker exec localstack-lab awslocal s3 mb s3://pkbflow-lab-bucket

# 2) 테스트 파일 생성 후 업로드
docker exec localstack-lab sh -c 'echo "hello-aws-s3" > /tmp/test.txt && awslocal s3 cp /tmp/test.txt s3://pkbflow-lab-bucket/test.txt'

# 3) 버킷 내 객체 목록 및 내용 조회
docker exec localstack-lab awslocal s3 ls s3://pkbflow-lab-bucket/
docker exec localstack-lab awslocal s3 cp s3://pkbflow-lab-bucket/test.txt -
```

```text
make_bucket: pkbflow-lab-bucket
upload: ../../../tmp/test.txt to s3://pkbflow-lab-bucket/test.txt
2026-12-01 02:15:00         13 test.txt
hello-aws-s3
```

실제 AWS 계정이나 과금 없이도 로컬에서 `S3` API 동작과 애플리케이션 연동 테스트를 동일하게 검증할 수 있다.

### Step 3. 실습 종료 후 정리

```bash
docker rm -f localstack-lab
```

---

## 5. 실무 선택 기준

* **민간 IT 서비스 · 스타트업 · 글로벌 확장 · 폭넓은 생태계**: **AWS**
* **대기업 사내 AD(Entra ID) · M365 · Windows · Azure OpenAI 연동**: **Microsoft Azure**
* **국내 공공(CSAP) · 금융 컴플라이언스 · 한글 지원 · 국내 특화 API**: **Naver Cloud Platform (NCP)**
* **데이터 웨어하우스(BigQuery) · AI(Gemini/Vertex AI) · GKE 중심**: **GCP**

---

## 정리

* **AWS**는 풍부한 서비스 생태계와 국내 인력 풀을 갖춘 대표적인 퍼블릭 클라우드다.
* **Microsoft Azure**는 대기업 엔터프라이즈 환경(AD/M365/AI)과의 통합성이 강점이며, **AKS**는 그 안의 관리형 Kubernetes 서비스다.
* **Naver Cloud(NCP)**는 공공·금융 규제 대응, 원화 정산, 국내 특화 서비스에서 확실한 강점을 가진다.
* 클라우드 서비스 이름은 달라도 **VM · K8s(EKS/AKS/NKS) · Object Storage · Managed DB · VPC · IAM** 6대 축으로 매핑해 두면 어떤 CSP로 옮겨가도 빠르게 적응할 수 있다.
