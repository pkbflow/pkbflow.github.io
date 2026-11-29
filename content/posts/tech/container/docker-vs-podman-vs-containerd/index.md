---
title: "[Container] 컨테이너 런타임 Top 3 비교: Docker vs Podman vs containerd"
date: 2026-05-03T21:15:00+09:00
draft: false
tags: ["container", "docker", "podman", "containerd", "cri-o"]
description: "가장 대중적인 컨테이너 도구·런타임 Top 3(Docker, Podman, containerd)의 아키텍처 차이, 보안 특성, Kubernetes 연동 구조와 실무 선택 기준을 정리합니다."
toc: true
---

# 컨테이너 런타임 Top 3 비교: Docker vs Podman vs containerd

컨테이너를 처음 접할 때는 대부분 **Docker**로 시작하지만, 실제 Kubernetes 클러스터나 보안 규정이 엄격한 엔터프라이즈 리눅스 환경으로 넘어가면 **containerd**와 **Podman**을 반드시 마주하게 된다.

세 도구는 모두 OCI(Open Container Initiative) 표준 이미지를 실행하지만, **구조(데몬 유무), 보안 모델, 그리고 주로 쓰이는 위치**가 명확히 다르다.

---

## 1. 한눈에 보는 아키텍처 차이

가장 큰 차이는 **중앙 데몬(`daemon`)이 존재하는가**와 **Kubernetes CRI(Container Runtime Interface)를 직접 구현하는가**에 있다.

```text
[Docker]
docker CLI → dockerd (root 데몬) → containerd → runc → Container

[Podman]
podman CLI → (데몬 없음, fork/exec) → conmon → crun / runc → Container

[containerd + Kubernetes]
kubelet → (CRI 직접 호출) → containerd → runc → Container
```

* **Docker**: 사실 내부적으로 `containerd`를 호출하는 상위 올인원 플랫폼이다.
* **Podman**: 중앙 데몬 없이 CLI가 직접 컨테이너를 실행(Daemonless)하며, 기본으로 일반 사용자 권한(Rootless) 실행을 지원한다.
* **containerd**: Docker에서 핵심 컨테이너 수명주기 관리 엔진만 분리해 CNCF에 기증한 표준 런타임이다.

---

## 2. Top 3 핵심 비교표

| 구분 | Docker | Podman | containerd |
| --- | --- | --- | --- |
| **주요 역할** | 개발자 친화 올인원 컨테이너 플랫폼 | 데몬 없는 보안 강화 Docker 대안 | Kubernetes·클라우드 표준 저수준 런타임 |
| **중앙 데몬** | 있음 (`dockerd`, 기본 root) | **없음 (Daemonless)** | 있음 (`containerd`) |
| **Rootless 보안** | 별도 설정 필요 | **기본 지원 (핵심 강점)** | Kubernetes/nerdctl 환경별 지원 |
| **Docker CLI 호환** | 원본 | 매우 높음 (`alias docker=podman`) | `ctr` / `nerdctl` / `crictl` 별도 사용 |
| **Kubernetes 연동** | `dockershim` 제거(v1.24+)로 직접 미사용 | 주로 로컬/단일 서버 또는 Pod YAML 생성 | **CRI 직접 지원 (사실상 K8s 표준)** |
| **대표 사용 환경** | 로컬 개발, Docker Compose, 입문 | RHEL / Rocky Linux, 보안 강화 서버 | EKS · GKE · AKS · 자체 K8s 운영 클러스터 |

---

## 3. 각각의 강점과 한계

### Docker — 가장 넓은 생태계와 개발 편의성

* **강점**: `docker compose`, Docker Desktop, 방대한 레퍼런스 덕분에 로컬 개발 환경 구성이 가장 빠르다.
* **주의할 점**: 상시 떠 있는 `dockerd` 데몬이 기본 `root` 권한으로 동작하므로, 데몬 장애가 전체 컨테이너에 영향을 주거나 권한 상승 공격 면적이 될 수 있다. 또한 Docker Desktop은 기업 규모에 따라 유료 라이선스 확인이 필요하다.

---

### Podman — 데몬 제거와 Rootless 보안

* **강점**: `dockerd` 같은 중앙 데몬이 없어 단일 장애점(SPOF)이 줄고, 일반 유저 권한(Rootless)으로 컨테이너를 띄워 보안 사고 피해를 최소화한다.
* **특징**: Kubernetes와 동일한 **Pod 단위 실행**을 자체 지원하며, 로컬에서 띄운 컨테이너를 바로 K8s YAML로 추출할 수도 있다.

```bash
# Docker와 거의 동일한 명령어 체계
podman run -d --name web -p 8080:80 nginx

# 실행 중인 컨테이너/Pod를 Kubernetes YAML로 바로 생성
podman generate kube web > web-pod.yaml
```

---

### containerd — Kubernetes 운영 환경의 표준

* **강점**: 이미지 빌드·CLI 편의 기능 같은 무거운 계층을 덜어내고 **이미지 pull, 컨테이너 생성/실행/종료**에만 집중해 가볍고 안정적이다.
* **Kubernetes와의 관계**: Kubernetes v1.24부터 `dockershim`이 제거되면서, 현재 대부분의 관리형(EKS, GKE, AKS) 및 온프레미스 K8s 노드는 `kubelet → containerd` 직결 구조를 사용한다.

```bash
# Kubernetes 노드에서 containerd 컨테이너/이미지 직접 점검 (crictl)
crictl ps
crictl images
crictl logs <container-id>
```

---

## 4. 실무에서는 어떻게 선택할까?

* **로컬 개발 · 빠른 테스트**: **Docker** (또는 라이선스 이슈를 피하고 싶다면 **Podman**)
* **RHEL / Rocky Linux 기반 단일 서버 · 보안 규정 엄격 환경**: **Podman** (+ `systemd` 연동)
* **Kubernetes 운영 클러스터 노드 런타임**: **containerd**

> **참고 — CRI-O는 언제 등장할까?**  
> Kubernetes 운영 런타임으로 `containerd` 외에 **CRI-O**도 자주 언급된다. CRI-O는 이름(CRI + OCI) 그대로 **오직 Kubernetes CRI 구현 하나에만 특화**해 만든 경량 런타임이며, 주로 **Red Hat OpenShift** 환경의 기본 런타임으로 사용된다.

---

## 정리

* **Docker**는 개발 편의성과 생태계가 가장 강력한 올인원 도구다.
* **Podman**은 데몬 없는(Daemonless) · 비루트(Rootless) 구조로 보안과 서버 운영 안정성이 뛰어나다.
* **containerd**는 불필요한 기능을 뺀 경량 표준 엔진으로, 현재 **Kubernetes 클러스터의 기본 런타임** 역할을 맡고 있다.
* 세 도구는 모두 **OCI 표준 이미지**를 공유하므로, Docker나 Podman으로 빌드한 이미지를 Kubernetes(`containerd` / `CRI-O`) 환경에 그대로 배포할 수 있다.
