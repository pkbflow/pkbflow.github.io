---
title: "[Database] 인메모리 캐시 Top 3 비교: Redis vs Valkey vs Memcached (+ Valkey 직접 설치·실행)"
date: 2026-12-03T01:52:00+09:00
draft: false
tags: ["database", "cache", "redis", "valkey", "memcached", "caffeine", "performance"]
description: "실무 백엔드에서 가장 널리 쓰이는 분산 인메모리 캐시 Top 3(Redis, Valkey, Memcached)의 구조·라이선스·선택 기준을 비교하고, Docker로 Valkey를 직접 띄워 TTL·자료구조·메모리 정책까지 확인합니다."
toc: true
---

# 인메모리 캐시 Top 3 비교: Redis vs Valkey vs Memcached

트래픽이 늘어나면 가장 먼저 병목이 생기는 곳은 대부분 RDBMS다. 매 요청마다 디스크 I/O와 복잡한 조인을 반복하는 대신, 자주 읽히는 데이터를 메모리에 올려두고 밀리초(ms) 단위로 응답하는 계층이 **인메모리 캐시(In-Memory Cache)**다.

실무 분산 캐시 환경에서는 오랫동안 널리 쓰여 온 **Redis**, Redis 7.2.4에서 분기해 Linux Foundation 산하로 자리 잡은 **Valkey**, 그리고 단순·초경량 멀티스레드 캐시의 대표 주자인 **Memcached** 세 가지가 자주 비교된다. 이 글에서는 세 제품의 아키텍처와 라이선스·운영 차이를 정리하고, **Docker로 Valkey를 직접 띄워 기본 캐시 동작과 메모리 정책까지 확인**한다.

---

## 1. 한눈에 보는 구조 및 스레드 모델 차이

```text
[Cache-Aside 기본 흐름]
Client → WAS → (1) 캐시 조회 (Hit 시 즉시 반환)
            └─ (2) Miss 시 DB 조회 → 캐시 저장(TTL 설정) → 반환
```

* **Redis**: 핵심 명령 처리는 싱글 스레드 이벤트 루프(네트워크 I/O 스레드 보조) 기반이며, String뿐 아니라 **Hash, List, Set, Sorted Set, Streams** 등 풍부한 자료구조와 디스크 영속성(RDB/AOF), 복제·클러스터 기능을 제공한다.
* **Valkey**: 2024년 Redis 라이선스 변경 직후 마지막 BSD 버전(Redis 7.2.4)을 기반으로 포크된 **Linux Foundation 산하 오픈소스 프로젝트**다. RESP 프로토콜과 기존 Redis 클라이언트 라이브러리(Lettuce, Jedis, ioredis 등)와 높은 호환성을 유지하면서 독립적으로 성능·메모리 효율 개선을 이어가고 있다.
* **Memcached**: 자료구조를 단순 Key-Value(문자열/바이트)로 한정하는 대신 **멀티스레드 구조**와 Slab Allocator 메모리 관리를 사용해 단순 대량 읽기/쓰기 캐싱에 특화되어 있다.

---

## 2. 인메모리 캐시 Top 3 핵심 비교표

| 구분 | Redis | Valkey | Memcached |
| --- | --- | --- | --- |
| **라이선스** | 7.4+ RSALv2 / SSPLv1 *(Redis 8부터 AGPLv3 옵션 추가)* | **BSD 3-Clause (Linux Foundation)** | **BSD 3-Clause** |
| **지원 자료구조** | String, Hash, List, Set, ZSet, Streams 등 풍부 | Redis와 동일한 풍부한 자료구조 | 단순 Key-Value (최대 값 크기 기본 1MB) |
| **영속성 (Persistence)** | 지원 (RDB 스냅샷 / AOF 로그) | 지원 (RDB 스냅샷 / AOF 로그) | **미지원 (순수 휘발성 캐시)** |
| **스레드 모델** | 명령 처리 싱글 스레드 + I/O 스레드 | 명령 처리 싱글 스레드 + I/O 스레드 개선 | **멀티스레드 (CPU 코어 수평 활용)** |
| **복제 / 클러스터** | Sentinel, Redis Cluster 내장 | Sentinel, Valkey Cluster 내장 | 서버 자체 클러스터 없음 (클라이언트 샤딩) |
| **클라우드 매니지드** | AWS ElastiCache, Redis Cloud 등 | **AWS ElastiCache, GCP, Azure 등 주요 CSP 지원 확대** | AWS ElastiCache for Memcached 등 |
| **주요 사용처** | 캐시, 세션 저장소, 분산 락, 랭킹(ZSet), Rate Limit | BSD 오픈소스 정책이 중요한 Redis 대체·신규 구축 | 대용량 단순 HTML/객체 캐싱, 멀티코어 단순 조회 |

---

## 3. 각각의 강점과 실무 주의점

### Redis — 가장 넓은 생태계와 풍부한 기능

* **강점**: 캐시를 넘어 세션 스토어, 분산 락(Redlock/SET NX), 실시간 랭킹(Sorted Set), Rate Limiter, Pub/Sub까지 다목적으로 활용할 수 있어 국내 레퍼런스가 가장 풍부하다.
* **주의점**: 2024년 3월 라이선스 변경 이후, Redis 8부터는 **AGPLv3** 옵션이 추가되었지만 수정 버전을 네트워크 서비스로 제공할 때의 소스 공개 의무 등 기업 법무 검토가 필요할 수 있다. 도입 시 사용 버전과 클라우드/자체 호스팅 라이선스 조건을 확인하는 것이 안전하다.

---

### Valkey — BSD 라이선스 유지와 높은 호환성

* **강점**: Linux Foundation 거버넌스 아래 **BSD 3-Clause 라이선스**를 유지하고 있으며, 기존 Redis 7.2 계열의 명령어·프로토콜·클라이언트와 거의 그대로 호환되어 전환 부담이 적다. AWS ElastiCache 등 주요 클라우드 매니지드 서비스에서도 공식 엔진으로 빠르게 채택되고 있다.
* **주의점**: 시간이 지나며 Redis 8 이후의 독자 모듈/신기능과 점차 차이가 생길 수 있으므로, Redis 전용 상용 모듈에 의존하는 환경이라면 사전 호환성 점검이 필요하다.

---

### Memcached — 단순함과 멀티스레드 효율

* **강점**: 영속성·복잡한 자료구조·스크립팅을 과감히 덜어낸 덕분에 단순 Key-Value 캐시 용도에서 멀티코어를 고르게 활용하며 구조가 매우 단순하다.
* **주의점**: 재시작 시 모든 데이터가 초기화되고 서버 측 복제(Replication)나 복잡한 자료구조를 지원하지 않으므로, 세션 저장소·분산 락·랭킹 같은 용도에는 적합하지 않다.

> **참고 — 실무의 2단 캐싱: 로컬 캐시(Caffeine / Ehcache) + 분산 캐시**  
> 아주 자주 조회되고 변경이 적은 데이터(예: 공통 코드, 설정값)는 매번 네트워크를 타고 Redis/Valkey에 가는 비용조차 아끼기 위해, 애플리케이션 JVM 메모리 안에 **Caffeine** 같은 로컬 캐시(L1)를 두고 분산 캐시(L2)와 함께 조합하는 **2-Tier 캐시 구조**도 자주 쓰인다. 다만 서버 인스턴스 간 데이터 일관성(무효화 동기화) 설계가 함께 필요하다.

---

## 4. 직접 설치 및 동작 확인: Valkey 로컬 실습

기존 Redis와 동일한 명령 체계를 유지하는 **Valkey**를 Docker로 띄워, 실무에서 반드시 함께 잡는 **최대 메모리(`maxmemory`) 및 제거 정책(`allkeys-lru`)**을 적용한 뒤 동작을 확인한다.

### Step 1. Docker로 Valkey 실행 (메모리 상한 및 LRU 정책 지정)

```bash
docker run -d \
  --name valkey-lab \
  -p 6379:6379 \
  valkey/valkey:8-alpine \
  valkey-server --maxmemory 128mb --maxmemory-policy allkeys-lru
```

* `--maxmemory 128mb`: 캐시가 호스트 메모리를 무한정 점유하지 않도록 상한 지정
* `--maxmemory-policy allkeys-lru`: 메모리가 가득 차면 가장 오래 사용되지 않은 키부터 자동 제거

### Step 2. `valkey-cli`로 기본 캐시(TTL) 및 Hash 자료구조 검증

```bash
# 1) 연결 상태 확인
docker exec valkey-lab valkey-cli PING

# 2) TTL 60초짜리 문자열 캐시 저장 · 조회 · 남은 수명 확인
docker exec valkey-lab valkey-cli SET user:1001:profile '{"name":"PKB","role":"infra"}' EX 60
docker exec valkey-lab valkey-cli GET user:1001:profile
docker exec valkey-lab valkey-cli TTL user:1001:profile

# 3) Hash 자료구조 저장 및 조회
docker exec valkey-lab valkey-cli HSET session:abc userId 1001 theme dark
docker exec valkey-lab valkey-cli HGETALL session:abc
```

```text
# 출력 예시
PONG
OK
{"name":"PKB","role":"infra"}
(integer) 60
(integer) 2
1) "userId"
2) "1001"
3) "theme"
4) "dark"
```

### Step 3. 실무 핵심 점검: 메모리 설정 및 사용량 확인

장애 예방을 위해 현재 적용된 `maxmemory` 정책과 메모리 사용량을 확인한다.

```bash
docker exec valkey-lab valkey-cli INFO memory | grep -E "used_memory_human|maxmemory_human|maxmemory_policy"
```

```text
# 출력 예시 (사용량은 환경에 따라 약간 다름)
used_memory_human:1.18M
maxmemory_human:128.00M
maxmemory_policy:allkeys-lru
```

### Step 4. 실습 종료 후 정리

```bash
docker rm -f valkey-lab
```

---

## 5. 실무 선택 기준 & 캐시 운영 3대 주의사항

* **풍부한 자료구조·세션·분산 락·기존 레퍼런스 활용 (라이선스 요건 충족 시)**: **Redis**
* **BSD 라이선스 준수, 신규 클라우드/자체 호스팅 오픈소스 캐시 구축**: **Valkey**
* **영속성·자료구조가 불필요한 순수 대량 Key-Value 읽기 캐시**: **Memcached**

캐시를 운영에 붙일 때 가장 자주 발생하는 장애 원인 3가지는 사전에 막아두어야 한다.

1. **`maxmemory` 및 Eviction 정책 미설정**: 기본 설정(`noeviction`)으로 메모리가 가득 차면 모든 쓰기 요청이 OOM 에러를 뱉으며 서비스 장애로 번진다. 순수 캐시라면 `allkeys-lru` 또는 `volatile-lru` 정책을 명시한다.
2. **Cache Stampede (Thundering Herd)**: 인기 키의 TTL이 만료되는 순간 수천 개의 요청이 동시에 DB로 몰려 DB가 뻗는 현상이다. TTL에 약간의 랜덤 지터(Jitter)를 주거나 분산 락·사전 갱신 전략으로 완화한다.
3. **운영 중 `KEYS *` 명령 사용 금지**: 싱글 스레드 특성상 수백만 개의 키가 있는 운영 인스턴스에서 `KEYS *`를 치면 그 시간 동안 전체 서비스가 멈춘다. 조회가 필요할 때는 반드시 논블로킹 커서 방식인 **`SCAN`**을 사용한다.

---

## 정리

* **Redis**는 다양한 자료구조와 성숙한 생태계로 다목적 인메모리 저장소 역할을 수행한다.
* **Valkey**는 Redis 7.2 기반의 Linux Foundation 포크로, BSD 3-Clause 라이선스와 높은 호환성 덕분에 빠르게 채택이 늘고 있다.
* **Memcached**는 영속성 없는 순수 멀티스레드 Key-Value 캐시에 특화된 경량 대안이다.
* 어떤 캐시를 쓰든 **`maxmemory` 정책, TTL 지터 설계, `KEYS *` 대신 `SCAN` 사용**은 실무 운영의 기본 수칙이다.
