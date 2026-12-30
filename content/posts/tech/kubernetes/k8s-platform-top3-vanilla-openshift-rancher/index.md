---
title: "엔터프라이즈 Kubernetes 플랫폼 주요 3종 비교: Vanilla K8s vs OpenShift vs Rancher"
date: 2026-12-16T21:20:00+09:00
draft: false
tags: ["kubernetes", "openshift", "rancher", "vanilla-k8s", "paas", "infra"]
description: "온프레미스·엔터프라이즈 환경에서 Kubernetes를 도입할 때 가장 자주 비교하는 3대 선택지(Vanilla Kubernetes, Red Hat OpenShift, SUSE Rancher)의 구조, 보안, 운영 난이도 및 선택 기준을 정리합니다."
toc: true
---

# 엔터프라이즈 Kubernetes 플랫폼 주요 3종 비교: Vanilla K8s vs OpenShift vs Rancher

Kubernetes를 실제 기업 인프라에 도입하려고 하면 "그냥 오픈소스 Kubernetes를 직접 설치해서 쓰면 되는 것 아닌가? 왜 OpenShift나 Rancher를 따로 검토하지?"라는 고민을 반드시 만나게 된다.

순수 Kubernetes는 컨테이너 오케스트레이션 **핵심 엔진**만 제공하기 때문에, 실제 운영에 필요한 **보안 정책, 웹 콘솔, 내장 레지스트리, 멀티 클러스터 관리, 모니터링·로깅, 벤더 기술 지원**을 어떻게 채우느냐에 따라 플랫폼 선택이 갈린다.

이 글에서는 온프레미스·하이브리드 실무에서 가장 자주 비교하는 **Vanilla Kubernetes(순수 K8s)**, **Red Hat OpenShift**, **SUSE Rancher** 세 가지를 객관적으로 정리한다.

---

## 1. 한눈에 보는 구조 차이

```text
[Vanilla Kubernetes (kubeadm 등)]
직접 OS 준비 → containerd + kubeadm 설치 → CNI·Ingress·모니터링·보안 직접 조합

[Red Hat OpenShift]
RHEL CoreOS(RHCOS) + CRI-O + K8s + 보안(SCC) + 웹 콘솔 + Route + 레지스트리 + 모니터링 (올인원 상용)

[SUSE Rancher]
여러 클러스터(온프레미스 K8s/RKE2/K3s + EKS·AKS·GKE)를 하나의 중앙 웹 콘솔로 통합 관리
```

* **Vanilla Kubernetes**: 공식 업스트림 Kubernetes(`kubeadm` 등)를 직접 설치하고, CNI(Calico/Cilium), Ingress(Nginx), 모니터링(Prometheus/Grafana) 등을 팀이 원하는 대로 조합해 운영하는 방식이다.
* **Red Hat OpenShift**: Kubernetes 위에 엔터프라이즈 보안(기본 Non-root, SCC), 통합 웹 콘솔, 자체 이미지 레지스트리, Route(라우터), Operator 생태계, 24x7 벤더 기술 지원까지 패키징한 **올인원 컨테이너 플랫폼**(PaaS)이다.
* **SUSE Rancher**: 특정 배포판 하나에 묶이기보다 **온프레미스(RKE2/K3s)부터 클라우드(EKS·AKS·GKE)까지 여러 Kubernetes 클러스터를 한 화면에서 통합 관리**하는 데 강점이 있는 오픈소스 기반 관리 플랫폼이다.

---

## 2. 엔터프라이즈 Kubernetes 플랫폼 주요 3종 비교표

| 구분 | Vanilla Kubernetes | Red Hat OpenShift | SUSE Rancher |
| --- | --- | --- | --- |
| **성격** | 순수 업스트림 K8s 직접 구축 | 올인원 엔터프라이즈 K8s 플랫폼 (PaaS) | 멀티 클러스터 통합 관리 플랫폼 |
| **라이선스 / 비용** | **무료 오픈소스** | **유료 구독 (고가)** *(오픈소스 업스트림 OKD 별도)* | **오픈소스 무료** *(상용 기술 지원 SUSE Rancher Prime 별도)* |
| **기본 구성 요소** | 핵심 엔진만 제공 (애드온 직접 설치) | **콘솔·레지스트리·Route·모니터링·보안 기본 통합** | 통합 UI, RBAC, 앱 카탈로그, RKE2/K3s 배포 지원 |
| **기본 보안 수준** | 기본 설정이 느슨해 직접 강화 필요 | **매우 엄격 (기본 Non-root · SCC · SELinux 연동)** | 중앙 인증(AD/LDAP)·멀티 클러스터 RBAC 편리 |
| **CLI / 리소스 차이** | 표준 `kubectl`, `Ingress` | `oc` CLI (`kubectl` 호환), `Route`·`Project` 등 확장 개념 | 표준 `kubectl` + Rancher 웹 UI |
| **운영 난이도** | 초기 설계·업그레이드·장애 대응 부담 큼 | 설치·업그레이드 체계적 (단, OpenShift 고유 개념 학습 필요) | UI 기반 클러스터 관리·권한 제어 직관적 |
| **국내 주요 도입처** | 전담 인프라팀이 있는 IT 기업, 학습·홈랩 | **금융권(은행·카드·증권), 공공기관, 대기업 핵심망** | 멀티 클러스터·하이브리드 환경, 비용 절감형 온프레미스 |

---

## 3. 각각의 강점과 실무 주의점

### Vanilla Kubernetes — 최대 자유도와 벤더 종속성 제로

* **강점**: 특정 벤더에 종속되지 않고 라이선스 비용이 없으며, 필요한 애드온(Cilium, Argo CD, Prometheus 등)을 원하는 버전으로 자유롭게 설계할 수 있다.
* **주의점**: 클러스터 업그레이드, 인증서 갱신, 보안 기준 수립, 장애 원인 추적을 모두 내부 인력이 직접 책임져야 한다. 전담 K8s 운영 인력이 부족하면 유지보수 피로도가 빠르게 커진다.

---

### Red Hat OpenShift — 금융·공공에서 선택받는 올인원 플랫폼

* **강점**: 보안 감사 요건이 까다로운 금융·공공 환경에서 **기본 Non-root 실행 강제(SCC)**, 통합 모니터링·로깅, 안정적인 업그레이드 경로, 그리고 Red Hat 공식 기술 지원(SLA)이 큰 신뢰 요소로 작용한다. 또한 웹 콘솔이 잘 정리되어 있어 개발자·운영자 협업 화면이 풍부하다.
* **주의점**: 구독 비용이 높고 리소스 요구량이 크다. 또한 일반 Docker/Vanilla K8s에서 `root` 권한으로 돌아가던 이미지를 OpenShift에 그대로 올리면 SCC 보안 정책에 걸려 수정이 필요한 경우가 많다.

```bash
# OpenShift에서는 표준 kubectl 대신 확장 기능(oc login, oc new-project 등)이 포함된 oc CLI를 주로 사용
oc login https://api.cluster.example.com:6443
oc get projects
oc get pods,routes
```

---

### SUSE Rancher — 멀티 클러스터 통합 관리와 현실적인 도입 비용

* **강점**: 온프레미스(RKE2, K3s)와 클라우드(EKS, AKS, GKE)에 흩어진 여러 클러스터를 **하나의 웹 UI에서 통합 모니터링·권한(RBAC) 관리**할 수 있다. 오픈소스 무료로 시작할 수 있고, 필요할 때만 SUSE 유료 기술 지원(Rancher Prime)을 붙일 수 있어 비용 유연성이 좋다.
* **주의점**: OpenShift처럼 모든 기업용 애드온이 단일 벤더 철학으로 꽉 묶여 있는 PaaS라기보다 관리 레이어 성격이 강하므로, 세부 CI/CD·보안 스택 설계는 여전히 팀의 기준이 필요하다.

> **참고 — 클라우드 관리형 K8s & 국내 플랫폼**  
> 퍼블릭 클라우드 환경이라면 Control Plane 운영 부담이 없는 **AWS EKS**, **Azure AKS**, **GCP GKE**, **네이버 클라우드 NKS** 같은 관리형 서비스를 쓰는 경우가 가장 많다. 국내 온프레미스·공공 영역에서는 **K-PaaS**(구 PaaS-TA)나 국산 상용 컨테이너 플랫폼(Cocktail Cloud 등)도 함께 검토된다.

---

## 4. 실무 선택 기준

* **K8s 전담 엔지니어가 있고 비용·자유도·표준 생태계를 최우선으로 둘 때**: **Vanilla Kubernetes** *(또는 클라우드라면 EKS/AKS/GKE)*
* **금융·공공·대기업에서 엄격한 보안 기본값, 올인원 콘솔, 공식 벤더 SLA가 필수일 때**: **Red Hat OpenShift**
* **온프레미스와 클라우드의 여러 클러스터를 한 UI로 편하게 관리하면서 비용을 줄이고 싶을 때**: **SUSE Rancher**

---

## 정리

* **Vanilla K8s**는 자유롭고 무료이지만 운영·보안·업그레이드 책임을 팀이 직접 져야 한다.
* **OpenShift**는 비용과 무게감이 있지만 보안·콘솔·기술 지원이 한 번에 갖춰진 엔터프라이즈 올인원 플랫폼이다.
* **Rancher**는 여러 클러스터의 통합 관리와 직관적인 UI, 유연한 비용 구조가 강점이다.
* 다음 글([Kubernetes 노드 OS는 어떤 걸 많이 쓸까?](/posts/kubernetes-node-os-guide/))에서는 이러한 Kubernetes 클러스터의 **노드(Worker/Control Plane)에 실제로 어떤 리눅스 OS를 많이 쓰는지** 정리한다.
