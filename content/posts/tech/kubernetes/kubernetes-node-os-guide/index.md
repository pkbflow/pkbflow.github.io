---
title: "Kubernetes 노드 OS는 어떤 걸 많이 쓸까? (Ubuntu · RHEL/Rocky · Debian · 컨테이너 전용 OS 비교)"
date: 2026-12-19T14:45:00+09:00
draft: false
tags: ["kubernetes", "linux", "ubuntu", "debian", "rocky-linux", "rhel", "rhcos", "bottlerocket", "talos"]
description: "Kubernetes 클러스터의 노드 OS로 Ubuntu, Debian, RHEL/Rocky 같은 범용 리눅스와 RHCOS·Bottlerocket·Talos 같은 컨테이너 전용(불변) OS 중 무엇을 언제 많이 쓰는지, 클라우드·온프레미스 실무 기준과 필수 커널 설정을 정리합니다."
toc: true
---

# Kubernetes 노드 OS는 어떤 걸 많이 쓸까?

Kubernetes를 직접 구축하거나 클라우드(EKS·AKS·GKE)에 노드 풀을 만들 때 "노드 OS로 Ubuntu를 써야 하나? Rocky Linux나 Debian은 어떨까? 컨테이너 전용 OS는 또 뭐지?"라는 질문을 자주 하게 된다.

결론부터 말하면, Kubernetes 노드 OS는 크게 **① 익숙한 범용 리눅스**(Ubuntu · RHEL/Rocky · Debian)와 **② 컨테이너 실행에만 최적화한 경량·불변(Immutable) OS** 두 축으로 나뉘어 사용된다.

---

## 1. 플랫폼별 실제 노드 OS 선택 현황

실무에서 노드 OS는 **클러스터를 어디에 구축하느냐**(클라우드 관리형 vs OpenShift vs 온프레미스)에 따라 사실상 방향이 정해지는 경우가 많다.

| 환경 / 플랫폼 | 주로 쓰이는 노드 OS | 특징 |
| --- | --- | --- |
| **온프레미스 자체 구축 (`kubeadm` / Rancher / k3s)** | **Ubuntu Server LTS**, **Rocky Linux / RHEL**, **Debian** | 기존 사내 서버 운영 팀이 익숙한 리눅스 계열을 그대로 선택 |
| **AWS EKS** | **Amazon Linux 2023**, **Bottlerocket**, Ubuntu LTS | AWS 공식 최적화 이미지(AL2023)와 보안 경량 OS(Bottlerocket) 비중 높음 |
| **Azure AKS** | **Ubuntu LTS**, **Azure Linux** *(구 CBL-Mariner)* | Ubuntu 기본 제공 + MS 자체 경량 리눅스(Azure Linux) 확장 |
| **GCP GKE** | **Container-Optimized OS (COS)**, Ubuntu LTS | Google이 관리하는 불변(Immutable) 컨테이너 전용 OS 기본 채택 |
| **Red Hat OpenShift** | **RHEL CoreOS (RHCOS)** *(Control Plane 필수)* | OS 업그레이드까지 Kubernetes가 선언형으로 자동 관리 |

---

## 2. 범용 리눅스 노드 OS 비교 (Ubuntu vs RHEL/Rocky vs Debian)

온프레미스 VM이나 베어메탈에서 직접 클러스터를 꾸릴 때 가장 많이 쓰이는 3가지 범용 리눅스다.

| 구분 | Ubuntu Server LTS | RHEL / Rocky Linux | Debian |
| --- | --- | --- | --- |
| **패키지 / 계열** | Debian 계열 (`apt`) | RHEL 계열 (`dnf`) | Debian 원본 (`apt`) |
| **K8s 생태계 친화성** | **레퍼런스·튜토리얼·최신 커널 지원 매우 풍부** | 국내 금융·공공·대기업 표준 환경과 호환성 높음 | 가볍고 안정적, 불필요한 데몬 적음 |
| **장점** | `kubeadm` 문서·커뮤니티 예제가 가장 많아 트러블슈팅이 빠름 | 기존 RHEL/CentOS 운영팀의 습관·보안 정책(SELinux) 유지 가능 | 최소 설치가 깔끔하고 패키지 변화가 적어 예측 가능성이 높음 |
| **고려할 점** | 자동 업데이트(`unattended-upgrades`)가 커널/패키지를 의도치 않게 건드리지 않게 관리 필요 | RHEL은 유료 구독 필요, SELinux·firewalld 정책을 K8s 네트워킹에 맞게 점검 필요 | 최신 커널 기능(eBPF/Cilium 등)이 필요할 때 버전 확인 필요 |

* **Ubuntu Server LTS**: Kubernetes 공식 문서와 대부분의 CNI(Cilium, Calico), GPU(NVIDIA) 가이드가 Ubuntu 기준으로 가장 먼저 정리되는 경우가 많아 **온프레미스·학습·AI/GPU 노드에서 선택 비중이 매우 높다.**
* **RHEL / Rocky Linux**: 이미 사내 서버 전체가 RHEL/Rocky 표준이고 보안 에이전트·운영 스크립트가 RPM 계열이라면, 노드 OS도 통일하는 편이 유지보수가 훨씬 단순하다. *(상세 차이는 [RHEL vs Rocky Linux 정리](/posts/rhel-vs-rocky-linux/) 참고)*
* **Debian**: Ubuntu의 기반이 되는 배포판으로, Snap 같은 부가 요소 없이 더 가볍고 보수적인 안정성을 선호하는 엔지니어들이 온프레미스·홈랩 노드로 꾸준히 선택한다.

---

## 3. 요즘 주목받는 흐름: 컨테이너 전용 · 불변(Immutable) OS

Kubernetes 노드에는 사실 `curl`, 컴파일러, 수많은 리눅스 유틸리티가 필요 없다. 노드는 **커널 + 컨테이너 런타임 + kubelet**만 안정적으로 돌리면 되기 때문이다. 여기서 등장한 것이 **불변(Immutable) 컨테이너 전용 OS**다.

| OS | 주체 / 주 사용처 | 핵심 특징 |
| --- | --- | --- |
| **RHEL CoreOS (RHCOS)** | Red Hat OpenShift | 파일시스템 대부분이 읽기 전용이며, OS 패치도 클러스터 내부에서 자동 롤링 적용 |
| **Bottlerocket** | AWS (EKS 중심) | 불필요한 셸/패키지를 제거해 공격 면적 최소화, API 기반 업데이트 |
| **Container-Optimized OS (COS)** | Google Cloud (GKE 기본) | Chromium OS 기반 경량·읽기 전용 루트 파일시스템 |
| **Talos Linux** | 오픈소스 (온프레미스·베어메탈) | **SSH와 셸 자체가 아예 없음** — 모든 노드 제어를 보안 API(`talosctl`)로만 수행 |

* **장점**: 패키지가 최소한이라 **보안 취약점(CVE) 공격 면적이 크게 줄고**, 누군가 SSH로 노드에 들어가 수동으로 설정을 꼬아놓는 **구성 드리프트**(Configuration Drift)를 원천 차단한다.
* **주의점**: 장애 시 기존처럼 SSH로 접속해 `vi`나 `tcpdump`로 바로 디버깅하던 습관이 통하지 않으므로, 처음에는 운영 방식 전환에 적응 기간이 필요하다.

---

## 4. 범용 리눅스에 K8s 노드를 직접 올릴 때 필수 체크 3가지

Ubuntu, Debian, Rocky Linux 중 무엇을 고르든 `kubeadm` 등으로 직접 노드를 구성할 때는 OS 공통으로 아래 3가지를 반드시 점검한다.

```bash
# 1) Swap 비활성화 (kubelet 기본 요건 — /etc/fstab에서도 swap 항목 주석 처리)
sudo swapoff -a

# 2) 컨테이너 네트워크/오버레이용 커널 모듈 로드
cat <<EOF | sudo tee /etc/modules-load.d/k8s.conf
overlay
br_netfilter
EOF
sudo modprobe overlay
sudo modprobe br_netfilter

# 3) 포워딩 및 브리지 트래픽 sysctl 활성화
cat <<EOF | sudo tee /etc/sysctl.d/k8s.conf
net.bridge.bridge-nf-call-iptables  = 1
net.bridge.bridge-nf-call-ip6tables = 1
net.ipv4.ip_forward                 = 1
EOF
sudo sysctl --system
```

* 위 설정 외에 **컨테이너 런타임(`containerd` / `CRI-O`)과 `kubelet`의 cgroup 드라이버를 `systemd`로 일치**시켜야 리소스 제한과 OOM 제어가 안정적으로 동작한다.

---

## 5. 실무 선택 기준 요약

* **온프레미스 직접 구축 · 레퍼런스/GPU 지원 중시**: **Ubuntu Server LTS**
* **사내 표준이 RHEL 계열이거나 기존 보안/운영 체계 통일이 중요할 때**: **RHEL / Rocky Linux**
* **가볍고 군더더기 없는 보수적 안정성을 원할 때**: **Debian**
* **클라우드 관리형(EKS·AKS·GKE)이나 OpenShift 환경**: **플랫폼 기본 권장 OS**(AL2023·Bottlerocket·COS·RHCOS)를 우선 채택하는 것이 호환성과 유지보수 면에서 가장 안전하다.

---

## 정리

* Kubernetes 노드 OS는 **범용 리눅스**(Ubuntu · RHEL/Rocky · Debian)와 **컨테이너 전용 불변 OS**(RHCOS · Bottlerocket · COS · Talos) 두 갈래로 나뉜다.
* 온프레미스에서는 **Ubuntu LTS**와 **RHEL/Rocky**가 가장 많이 쓰이며, 클라우드와 대규모 엔터프라이즈로 갈수록 보안·자동 업그레이드에 유리한 **컨테이너 전용 OS** 채택이 늘고 있다.
* 어떤 범용 OS를 쓰더라도 **Swap 비활성화, 커널 네트워크 모듈(`overlay`/`br_netfilter`), `systemd` cgroup 일치** 세 가지는 공통 기본기다.
