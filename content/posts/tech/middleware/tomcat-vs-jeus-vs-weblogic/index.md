---
title: "[Middleware] 국내 실무 WAS Top 3 비교: Tomcat vs JEUS vs WebLogic (+ Tomcat 직접 설치·실행)"
date: 2026-12-01T01:45:00+09:00
draft: false
tags: ["middleware", "was", "tomcat", "jeus", "weblogic", "jboss", "apm"]
description: "국내 IT·공공·금융 실무에서 가장 많이 쓰이는 WAS Top 3(Apache Tomcat, Tmax JEUS, Oracle WebLogic)의 아키텍처와 장단점을 비교하고, Docker로 Tomcat을 직접 설치해 동작과 핵심 설정을 확인합니다."
toc: true
---

# 국내 실무 WAS Top 3 비교: Tomcat vs JEUS vs WebLogic

Java 기반 백엔드 시스템을 운영하다 보면 웹 서버(Web Server) 뒤에서 비즈니스 로직과 DB 트랜잭션을 처리하는 **WAS(Web Application Server)**를 반드시 다루게 된다.

국내 실무 환경에서는 클라우드·스타트업 진영의 **Apache Tomcat**과, 공공·금융·대기업 상용 진영의 **JEUS(티맥스소프트)**·**WebLogic(Oracle)**이 대표적인 Top 3를 이룬다. 이 글에서는 세 제품의 구조적 차이와 실무 선택 기준을 비교하고, 오픈소스 대표인 **Tomcat을 Docker로 직접 설치해 동작과 핵심 설정(`server.xml`)까지 검증**한다.

---

## 1. Web Server + WAS 기본 아키텍처

실무에서는 정적 리소스 처리, SSL 종료, 로드밸런싱, 보안 격리(DMZ)를 위해 앞단에 **웹 서버(WS)**를 두고 뒷단에 **WAS**를 배치하는 3-Tier 구조를 많이 사용한다.

```text
[오픈소스 / 클라우드 표준]
Client → Nginx / Apache HTTPd ──▶ Apache Tomcat (또는 Spring Boot 내장 Tomcat) → DB

[국내 공공 / 금융 상용 표준]
Client → WebtoB ──▶ JEUS (Domain / Managed Server 클러스터) → DB

[대형 금융 / 글로벌 엔터프라이즈]
Client → OHS (Oracle HTTP Server) / Apache ──▶ WebLogic (Admin + Managed Server) → DB
```

* **Apache Tomcat**: 엄밀히는 **Servlet/JSP Container**이지만, Spring Framework/Spring Boot와 결합해 실무에서는 가장 널리 쓰이는 경량 WAS 역할을 수행한다.
* **JEUS**: Jakarta EE(구 Java EE) 전체 스펙을 구현한 국산 상용 Full WAS. 국내 공공·금융권 상용 환경에서 높은 비중으로 쓰이며 보통 같은 벤더의 **WebtoB**와 세트로 구성한다.
* **Oracle WebLogic**: 대형 은행·보험·통신·제조 계열의 핵심 기간계 시스템에서 오랜 기간 검증된 글로벌 상용 Full WAS.

---

## 2. 국내 실무 WAS Top 3 핵심 비교표

| 구분 | Apache Tomcat | Tmax JEUS | Oracle WebLogic |
| --- | --- | --- | --- |
| **분류** | 오픈소스 경량 WAS (Servlet Container) | 국산 상용 Full WAS | 글로벌 상용 Full WAS |
| **Jakarta EE 지원** | Servlet / JSP / WebSocket 중심 | **Full Profile (EJB, JMS, JTA 등)** | **Full Profile (EJB, JMS, JTA 등)** |
| **라이선스 / 비용** | **무료 (Apache 2.0)** | 유료 (코어/CPU 기반 + 유지보수) | 유료 (고가, 프로세서 기반 + 유지보수) |
| **클러스터링 / 세션 복제** | 기본 제공은 단순 (실무는 **Redis 세션** 권장) | **자체 세션 클러스터링·Failover 강력** | **자체 클러스터링·분산 트랜잭션(XA) 강력** |
| **관리 콘솔 / CLI** | 기본 Manager 앱 수준 (경량) | **WebAdmin + `jeusadmin` CLI** | **Admin Console + WLST 스크립트** |
| **컨테이너 / K8s 친화성** | **매우 높음 (기동 빠름, 경량)** | 지원 (최신 버전 컨테이너 환경 지원) | 지원 (WebLogic Kubernetes Operator) |
| **국내 주요 도입처** | 스타트업, IT 플랫폼, 클라우드 MSA | **공공기관, 금융권, 대기업 SI** | 대형 은행·보험·통신·제조 핵심 레거시 |

---

## 3. 각각의 강점과 실무 주의점

### Apache Tomcat — 가벼움과 클라우드 표준

* **강점**: 라이선스 비용이 없고 기동 속도가 빠르며, Spring Boot 내장 WAS와 Docker/Kubernetes 환경에 가장 자연스럽게 녹아든다.
* **주의점**: 엔터프라이즈급 중앙 관리 콘솔이나 벤더 기술 지원(SLA)이 기본 제공되지 않으며, 대규모 멀티 인스턴스 세션 공유는 보통 **Redis** 같은 외부 저장소와 함께 설계한다.

---

### Tmax JEUS — 국내 공공·금융의 표준과 한글 기술 지원

* **강점**: WebtoB와 전용 프로토콜로 긴밀히 연동되며, 장애 발생 시 국내 벤더 엔지니어의 신속한 한글 기술 지원과 패치를 받을 수 있다. WebAdmin UI와 `jeusadmin` CLI로 다수 Managed Server를 중앙 제어하기 편리하다.
* **주의점**: 상용 라이선스 및 연간 유지보수 비용이 발생하며, 최근 클라우드·MSA 전환 추세에 따라 신규 서비스에서는 Tomcat이나 오픈소스 대안과 비용 대비 효용을 비교 검토하는 경우가 많다.

---

### Oracle WebLogic — 대규모 분산 트랜잭션과 고가용성

* **강점**: Oracle DB와의 연동 안정성(GridLink DataSource), 분산 트랜잭션(XA), 대규모 클러스터링 및 고가용성 기능이 수십 년간 금융·통신 핵심망에서 검증되어 있다.
* **주의점**: 라이선스 및 유지보수 비용이 매우 높고 구조가 무거워, 최근에는 클라우드 네이티브 전환(U2L / 탈상용화) 프로젝트의 주요 마이그레이션 대상이 되기도 한다.

> **참고 — 상용 WAS 탈피 시 자주 검토되는 대안: JBoss EAP / WildFly & IBM WebSphere**  
> 최근 금융·공공에서 JEUS나 WebLogic 비용을 줄이면서도 엔터프라이즈 기술 지원(구독)을 유지하고 싶을 때 Red Hat의 **JBoss EAP**(오픈소스 업스트림: **WildFly**)를 많이 검토한다. 또한 일부 대형 시중은행과 글로벌 제조사에는 IBM **WebSphere**도 여전히 운영 중이다.

---

## 4. 직접 설치 및 동작 확인: Apache Tomcat 10.1 로컬 실습

JEUS와 WebLogic은 상용 라이선스/평가판 신청이 필요하지만, **Apache Tomcat**은 Docker 한 줄로 즉시 설치해 요청 처리와 핵심 스레드 설정을 검증할 수 있다.

### Step 1. Docker로 Tomcat 실행

```bash
docker run -d \
  --name tomcat-lab \
  -p 8081:8080 \
  tomcat:10.1-jdk21
```

### Step 2. 샘플 웹 페이지 배포 및 동작 확인

공식 `tomcat` Docker 이미지는 보안상 기본 `webapps/`가 비어 있으므로, 간단한 `ROOT` 컨텍스트 페이지를 만들어 바로 동작을 확인한다.

```bash
docker exec tomcat-lab bash -c 'mkdir -p /usr/local/tomcat/webapps/ROOT && echo "<h1>PkbFlow Tomcat OK</h1>" > /usr/local/tomcat/webapps/ROOT/index.html'
```

`curl`로 HTTP 상태 코드와 응답 본문을 확인한다.

```bash
curl -i http://localhost:8081/
```

```text
HTTP/1.1 200
Content-Type: text/html
Content-Length: 27

<h1>PkbFlow Tomcat OK</h1>
```

브라우저에서 `http://localhost:8081/`에 접속해도 `PkbFlow Tomcat OK`가 정상 출력된다.

### Step 3. 실무 핵심 설정(`server.xml`) 확인

WAS 장애 대응과 튜닝 시 가장 먼저 확인하는 `conf/server.xml`의 Connector 설정을 조회한다.

```bash
docker exec tomcat-lab grep -n -A 5 'Connector port="8080"' /usr/local/tomcat/conf/server.xml
```

실무 트래픽 튜닝 시 주로 조정하는 4가지 파라미터는 다음과 같다. *(기본값은 Tomcat 버전 및 커넥터 종류(NIO 등)에 따라 다를 수 있다.)*

| 파라미터 | 기본값 | 의미 및 튜닝 포인트 |
| --- | --- | --- |
| `maxThreads` | `200` | 동시에 요청을 처리할 최대 워커 스레드 수 (DB 커넥션 풀 크기와 균형 중요) |
| `maxConnections` | `8192` | NIO Connector가 동시에 수용할 최대 TCP 연결 수 |
| `acceptCount` | `100` | `maxConnections` 초과 시 OS 백로그 큐에서 대기시킬 연결 수 (초과 시 연결 거부/타임아웃) |
| `connectionTimeout` | `20000` (ms) | 요청 수신 대기 타임아웃 (느린 클라이언트로 인한 리소스 점유 방지) |

### Step 4. 실습 종료 후 정리

```bash
docker rm -f tomcat-lab
```

---

## 5. 실무 선택 기준 & APM 모니터링 핵심 포인트

* **신규 클라우드 · Kubernetes · Spring Boot 서비스**: **Apache Tomcat** (+ Redis 세션)
* **공공·금융 규정상 상용 기술 지원(SLA)과 WebtoB 연동이 필수인 경우**: **JEUS**
* **기존 Oracle DB 중심 대형 기간계 유지·고도화**: **WebLogic** *(신규 전환 시 JBoss EAP / Tomcat 검토)*

어떤 WAS를 쓰더라도 **APM(Application Performance Monitoring)** 관점에서 장애 시 먼저 봐야 할 3대 지표는 동일하다.

1. **Active Thread 추이**: `maxThreads` 한계에 근접했다면 외부 API 지연이나 DB 락 대기를 우선 의심한다.
2. **JDBC Connection Pool (Active / Pending)**: 커넥션 풀 고갈이 WAS 스레드 병목으로 전파되는 경우가 가장 흔하다.
3. **JVM Heap & GC Pause (STW)**: Full GC가 길어지면 모든 WAS가 동일하게 응답 지연 및 헬스체크 실패를 겪는다.

---

## 정리

* **Apache Tomcat**은 경량·무료·클라우드 친화성으로 현대 웹 서비스와 Spring Boot 환경에서 가장 널리 쓰인다.
* **JEUS**는 국내 공공·금융권 대표 상용 WAS로 WebtoB 연동과 국내 기술 지원 체계가 강점이다.
* **WebLogic**은 대형 금융·기간계에서 검증된 고가용성·분산 트랜잭션이 강점이지만 라이선스 비용과 무거움이 부담이다.
* 제품명과 설정 파일은 달라도 **워커 스레드 풀 · DB 커넥션 풀 · JVM 메모리** 3가지를 이해하면 어떤 WAS로 옮겨가도 운영 원리는 같다.
