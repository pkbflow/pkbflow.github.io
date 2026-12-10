---
title: "[Linux] RHEL vs Rocky Linux 핵심 정리: 왜 비슷하고, 실무에서는 무엇이 다른가?"
date: 2026-12-03T12:58:00+09:00
draft: false
tags: ["linux", "rhel", "rocky-linux", "centos", "infra", "os"]
description: "명령어도 패키지 구조도 거의 똑같아서 헷갈리기 쉬운 RHEL과 Rocky Linux의 탄생 배경, CentOS Stream과의 차이, 라이선스·기술 지원·실무 선택 기준을 깔끔하게 정리합니다."
toc: true
---

# RHEL vs Rocky Linux 핵심 정리: 왜 비슷하고, 실무에서는 무엇이 다른가?

리눅스 서버를 다루다 보면 **RHEL(Red Hat Enterprise Linux)**과 **Rocky Linux**가 명령어(`dnf`, `firewalld`, `systemctl`)부터 디렉터리 구조까지 거의 똑같아서 *"결국 같은 OS 아닌가? 왜 하나는 유료고 하나는 무료지?"* 하고 헷갈리기 쉽다.

이 글에서는 **왜 둘이 거의 동일하게 동작하는지(탄생 배경)**부터 **실무에서 돈 주고 RHEL을 쓰는 이유와 Rocky Linux를 선택하는 기준**까지 헷갈리는 핵심 포인트만 짚어 정리한다.

---

## 1. 왜 둘이 거의 똑같을까? (CentOS → Rocky Linux 배경)

원래 흐름을 한 줄로 보면 이해가 빠르다.

```text
Fedora (실험/최신)
  └─▶ CentOS Stream (RHEL 다음 마이너 버전의 업스트림 · 프리뷰 성격)
        └─▶ RHEL (Red Hat 상용 릴리스 · 유료 구독 + 기술 지원)
              └─▶ Rocky Linux (RHEL과 1:1 바이너리 호환을 목표로 만든 무료 배포판)
```

1. 과거에는 **CentOS Linux**가 RHEL의 무료 호환 배포판 역할을 맡아 국내 온프레미스·호스팅 서버에서 엄청나게 많이 쓰였다.
2. 그러나 Red Hat이 CentOS Linux의 방향을 **CentOS Stream(RHEL의 업스트림)**으로 전환하고 기존 CentOS 7/8의 지원을 종료(EOL)하면서, 무료로 안정적인 RHEL 호환 버전을 쓰던 기업들이 대안을 찾게 되었다.
3. 이때 CentOS 공동 창시자가 참여해 **"RHEL과 버그 단위까지 호환되는 무료 엔터프라이즈 리눅스"**를 목표로 출범한 프로젝트가 **Rocky Linux**(RESF, Rocky Enterprise Software Foundation 운영)다.

즉, **기술적 뿌리와 패키지 구조는 RHEL에서 출발했기 때문에 사용법이 거의 같고**, 차이는 **비용·기술 지원(SLA)·인증·운영 책임 주체**에서 갈린다.

---

## 2. RHEL vs Rocky Linux 핵심 차이 비교표

| 구분 | RHEL (Red Hat Enterprise Linux) | Rocky Linux |
| --- | --- | --- |
| **운영 주체** | Red Hat (IBM 자회사 · 상용 벤더) | RESF (커뮤니티 · 비영리 성격 재단) |
| **비용 / 라이선스** | **유료 구독(Subscription)** *(개인 개발자용 제한 무료 플랜 별도)* | **무료 오픈소스** |
| **장애 시 기술 지원 (SLA)** | **공식 24x7 벤더 지원·핫픽스·책임 보장** | 커뮤니티 포럼/문서 중심 *(별도 서드파티 유료 지원 계약 필요)* |
| **상용 SW 공식 인증** | **Oracle, JEUS, WebLogic, 보안 에이전트 등 공식 인증 폭넓음** | RHEL 호환으로 대다수 동작하나 **벤더 공식 인증 여부는 개별 확인 필요** |
| **보안 패치 / CVE 대응** | Red Hat 보안팀의 신속한 백포팅 패치·공식 권고(Errata) | RHEL 릴리스 이후 빌드·검증을 거쳐 반영 (약간의 시차 발생 가능) |
| **관리·진단 부가 기능** | `subscription-manager`, Red Hat Insights, Satellite 등 | 기본 오픈소스 도구 중심 (Red Hat 전용 SaaS 도구 미포함) |
| **확장 수명 (EUS/ELS)** | 유료 애드온으로 특정 마이너 버전 장기 고정·연장 지원 가능 | 메이저 버전 기본 지원 주기 중심 |

---

## 3. 실무에서 가장 헷갈리는 질문 4가지 (FAQ)

### Q1. 명령어와 설정 파일은 정말 똑같나요?

**실무 운영 명령어의 95% 이상은 동일하다.**

* 패키지 관리: `dnf install`, `rpm -qa`
* 서비스 관리: `systemctl enable --now <service>`, `journalctl`
* 방화벽 / 보안: `firewall-cmd`, `SELinux` (`getenforce`, `semanage`)
* 경로: `/etc/yum.repos.d/`, `/etc/sysconfig/` 등

차이가 나는 부분은 `subscription-manager`처럼 **Red Hat 구독·저장소 등록에 관련된 전용 명령어**와 일부 상용 애드온뿐이다.

---

### Q2. CentOS Stream과 Rocky Linux는 뭐가 다른가요?

둘 다 무료 RHEL 계열이지만 **위치(시점)가 반대**다.

* **CentOS Stream**: 앞으로 나올 RHEL 업데이트가 **먼저 반영되는 업스트림**이다. 변화가 빠르고 RHEL 개발 흐름을 미리 검증하는 용도에 가깝다.
* **Rocky Linux**: 이미 정식 검증되어 출시된 **RHEL을 따라가는 다운스트림**이다. 운영 서버의 안정성과 예측 가능성을 중시할 때 선택한다.

---

### Q3. 2023년 Red Hat 소스 공개 정책 변경 이후에도 Rocky Linux를 써도 되나요?

2023년 Red Hat이 RHEL 소스 코드 공개 경로를 고객 포털 중심으로 제한하면서 커뮤니티 호환 배포판의 지속 가능성에 우려가 제기된 적이 있다. 이후 Rocky Linux(RESF)는 Red Hat UBI(Universal Base Image), CentOS Stream, 합법적 클라우드 이미지 등 허용된 경로를 활용해 **RHEL과의 호환성을 유지하는 방식으로 배포를 이어가고 있다.**  
다만 향후 정책 변화 리스크까지 엄격하게 따지는 금융·공공 핵심 시스템이라면 애초에 공식 RHEL 구독을 선택하는 편이 안전하다.

---

### Q4. 그렇다면 실무에서는 언제 RHEL을 쓰고, 언제 Rocky Linux를 쓰나요?

현업에서 가장 흔하고 현실적인 기준은 **"장애 시 벤더 책임(SLA)과 상용 SW 인증이 필요한가?"**다.

| 상황 | 권장 선택 | 이유 |
| --- | --- | --- |
| 금융·공공·대기업 **핵심 운영 서버** | **RHEL** | 장애 시 벤더 기술 지원(SLA), 보안 감사 대응, Oracle/JEUS 등 상용 SW 공식 지원 요건 |
| 운영은 RHEL인데 **개발·스테이징·테스트 VM** 비용을 줄이고 싶을 때 | **Rocky Linux** | 운영(RHEL)과 명령어·패키지 환경을 거의 동일하게 맞추면서 구독 비용 절감 |
| 사내 도구 서버(Jenkins, 모니터링, 내부 위키), 개인 홈랩·학습 VM | **Rocky Linux** | 무료이면서 엔터프라이즈 리눅스(`dnf`, `firewalld`, `SELinux`) 실무 감각 그대로 학습·운영 |

---

## 4. 직접 확인해 보기: Rocky Linux 내부의 RHEL 호환 흔적

Docker로 `rockylinux/rockylinux:9` 컨테이너를 잠깐 실행해 `/etc/os-release`를 보면 RHEL 계열 호환성을 명시하는 `ID_LIKE` 필드를 직접 확인할 수 있다.

```bash
docker run --rm rockylinux/rockylinux:9 sh -c '
  cat /etc/os-release | grep -E "^(NAME|VERSION|ID|ID_LIKE|PLATFORM_ID)="
  cat /etc/redhat-release
'
```

```text
# 출력 예시
NAME="Rocky Linux"
VERSION="9.x (Blue Onyx)"
ID="rocky"
ID_LIKE="rhel centos fedora"
PLATFORM_ID="platform:el9"
Rocky Linux release 9.x (Blue Onyx)
```

`ID_LIKE="rhel centos fedora"`와 `PLATFORM_ID="platform:el9"`, 그리고 `/etc/redhat-release` 파일이 그대로 존재하기 때문에 RHEL 9용으로 패키징된 대부분의 소프트웨어와 스크립트가 별도 수정 없이 동일하게 동작한다.

---

## 정리

* **기술적 사용법(`dnf`, `firewalld`, `SELinux`, `systemd`)은 RHEL과 Rocky Linux가 거의 같다.**
* 둘을 가르는 본질적 차이는 **"유료 구독 기반의 벤더 SLA·상용 SW 공식 인증(RHEL)"** vs **"무료 커뮤니티 기반의 높은 호환성(Rocky Linux)"**이다.
* 그래서 실무에서는 **운영 핵심망은 RHEL, 개발·검증·사내 VM 및 학습 환경은 Rocky Linux**로 조합해 쓰는 경우가 매우 많다.
* 다음 실습에서는 이 Rocky Linux 9 VM 환경에 Jenkins LTS를 직접 설치하고 운영하는 과정을 다룬다.
