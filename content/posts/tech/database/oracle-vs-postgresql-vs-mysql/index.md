---
title: "[Database] 국내 실무 RDBMS Top 3 비교: Oracle vs PostgreSQL vs MySQL (+ PostgreSQL 직접 설치·실행)"
date: 2026-12-01T02:02:00+09:00
draft: false
tags: ["database", "rdbms", "oracle", "postgresql", "mysql", "mariadb", "explain"]
description: "국내 금융·대기업·클라우드 실무에서 가장 많이 쓰이는 RDBMS Top 3(Oracle, PostgreSQL, MySQL/MariaDB)의 구조와 선택 기준을 비교하고, Docker로 PostgreSQL을 직접 설치해 인덱스 실행 계획(EXPLAIN ANALYZE)까지 검증합니다."
toc: true
---

# 국내 실무 RDBMS Top 3 비교: Oracle vs PostgreSQL vs MySQL (MariaDB)

애플리케이션 서버는 수평 확장이 비교적 쉽지만, 상태를 저장하는 **데이터베이스(RDBMS)**는 한 번 선택하면 수년 이상 서비스의 성능·비용·안정성을 좌우한다.

대한민국 실무 시장은 크게 **금융·공공·대기업 핵심망에 널리 쓰이는 Oracle**, **탈오라클(U2L)·클라우드 전환 시 우선 검토되는 PostgreSQL**, 그리고 **국내 IT 서비스·웹 플랫폼에서 대중적인 MySQL(및 MariaDB)**이 대표 3축을 이룬다. 세 DB의 구조와 실무 차이를 비교한 뒤, **PostgreSQL을 Docker로 직접 띄워 테이블 생성부터 `EXPLAIN ANALYZE` 인덱스 검증까지 확인**한다.

---

## 1. 아키텍처 및 트랜잭션 처리 차이

세 DB는 모두 SQL 표준과 ACID 트랜잭션을 지원하지만, **프로세스/스레드 모델과 MVCC(다중 버전 동시성 제어) 구현 방식**이 다르다.

```text
[Oracle Database]
SGA (공유 메모리) + Undo Tablespace 기반 MVCC + RAC(Active-Active 클러스터)

[PostgreSQL]
클라이언트별 프로세스 모델 + 테이블 내 튜플 버전(MVCC) + Autovacuum 정리 + 확장성(Extension)

[MySQL / MariaDB (InnoDB)]
클라이언트별 스레드 모델 + Undo Log 기반 MVCC + Clustered Index(PK 중심 B+Tree)
```

* **Oracle**: Undo Tablespace 기반의 정교한 MVCC와 **RAC(Real Application Clusters)** 고가용성 아키텍처로 금융·통신 핵심망에서 독보적 신뢰도를 가진다.
* **PostgreSQL**: 표준 SQL 준수율과 옵티마이저(복잡한 조인·윈도우 함수·CTE) 성능이 매우 뛰어나며, Oracle과 문법·기능 호환성이 높아 **국내 '탈오라클' 전환 시 가장 먼저 검토**된다.
* **MySQL (MariaDB)**: 가벼운 스레드 모델과 빠른 읽기/쓰기 성능, 압도적인 국내 개발자 풀 덕분에 이커머스·커뮤니티·스타트업 서비스에서 가장 널리 쓰인다.

---

## 2. 국내 실무 RDBMS Top 3 핵심 비교표

| 구분 | Oracle Database | PostgreSQL | MySQL / MariaDB |
| --- | --- | --- | --- |
| **라이선스 / 비용** | 상용 (고가, 코어/옵션별 과금) | **완전 오픈소스 (PostgreSQL License)** | 오픈소스 (GPLv2, 상용 Enterprise 별도) |
| **인덱스 / 스토리지 구조** | Heap Table + B-Tree/Bitmap 등 | Heap Table + **B-Tree, GIN, GiST, BRIN 등** | **InnoDB Clustered Index (PK 기준 정렬)** |
| **복잡한 쿼리 / 옵티마이저** | **최상급 (파티셔닝·힌트·통계 강력)** | **매우 우수 (Hash/Merge Join·병렬 쿼리)** | 단순 OLTP에 강함 (8.0+에서 기능 대폭 개선) |
| **고가용성(HA) 구성** | **RAC (Active-Active)**, Data Guard | Patroni / Streaming Replication / RDS·Aurora | Replication / Group Replication / RDS·Aurora |
| **운영 시 핵심 주의점** | 라이선스 감사 및 높은 유지보수 비용 | **Dead Tuple(VACUUM)·커넥션 풀(PgBouncer)** | Secondary Index 조회 비용·대규모 JOIN 튜닝 |
| **국내 주요 도입처** | **은행·카드·보험·공공·대기업 핵심망** | **탈오라클 전환, 클라우드 신규 서비스, AI/벡터(pgvector)** | **국내 IT 플랫폼, 스타트업, 이커머스, 중소/중견** |

---

## 3. 각각의 강점과 실무 주의점

### Oracle Database — 엔터프라이즈 신뢰성의 기준

* **강점**: RAC 기반 무중단 고가용성, 정교한 실행 계획과 AWR/ASH 성능 진단 도구 덕분에 초고난도 금융·기간계 운영에서 여전히 대체가 쉽지 않다.
* **주의점**: CPU 코어 수와 옵션(RAC, Partitioning 등)에 따라 비용이 기하급수적으로 늘어나며, 클라우드 환경에서는 라이선스 정책이 부담으로 작용한다.

---

### PostgreSQL — 가장 빠르게 성장하는 표준 오픈소스 DB

* **강점**: 무료 오픈소스이면서도 복잡한 분석/조인 쿼리, JSONB, 전문 검색, 지리 정보(PostGIS), AI 벡터 검색(`pgvector`)까지 폭넓게 지원한다.
* **주의점**: `UPDATE`/`DELETE` 시 기존 행을 바로 지우지 않고 Dead Tuple로 남기는 MVCC 구조 때문에 **Autovacuum 모니터링**이 중요하며, 프로세스 기반이라 대량 커넥션 환경에서는 **PgBouncer** 같은 커넥션 풀러를 앞단에 두는 것이 정석이다.

---

### MySQL (MariaDB) — 국내 IT 서비스의 가장 친숙한 선택지

* **강점**: InnoDB의 Clustered Index 구조 덕분에 Primary Key 기반 단건 조회와 범위 조회가 매우 빠르고, 국내 레퍼런스·인력·클라우드 매니지드(AWS RDS/Aurora) 생태계가 탄탄하다.
* **주의점**: 테이블의 PK 크기가 커지면 모든 보조 인덱스(Secondary Index) 용량도 함께 커지므로 PK 설계(단조 증가 정수 등)가 중요하다.

> **참고 — 국내 시장의 또 다른 주자: Tibero & MS SQL Server**  
> 국내 공공·금융권에서는 Oracle 문법·구조와 높은 호환성을 제공하는 국산 상용 DB **Tibero(티맥스티베로)**가 탈오라클 상용 대안으로 많이 도입되며, Windows/.NET 기반 기업 내부 시스템에서는 **Microsoft SQL Server(MSSQL)**도 꾸준히 사용된다.

---

## 4. 직접 설치 및 동작 확인: PostgreSQL 16 로컬 실습

클라우드와 탈오라클 전환의 핵심인 **PostgreSQL 16**을 Docker로 띄워, 대량 더미 데이터를 넣고 **인덱스 유무에 따른 실행 계획(`EXPLAIN ANALYZE`) 차이**까지 직접 확인한다.

### Step 1. Docker로 PostgreSQL 16 실행

```bash
docker run -d \
  --name pg-lab \
  -e POSTGRES_USER=pkb \
  -e POSTGRES_PASSWORD=pkbpass \
  -e POSTGRES_DB=study \
  -p 5432:5432 \
  postgres:16-alpine
```

### Step 2. 접속 및 테스트 데이터 10만 건 생성

```bash
docker exec -it pg-lab psql -U pkb -d study
```

`psql` 프롬프트에서 아래 SQL을 실행한다.

```sql
CREATE TABLE orders (
    order_id BIGSERIAL PRIMARY KEY,
    customer_id INT NOT NULL,
    status VARCHAR(20) NOT NULL,
    amount INT NOT NULL,
    created_at TIMESTAMP NOT NULL
);

INSERT INTO orders (customer_id, status, amount, created_at)
SELECT
    (random() * 5000)::INT + 1,
    CASE WHEN g % 5 = 0 THEN 'CANCELLED' ELSE 'PAID' END,
    (random() * 100000)::INT + 1000,
    NOW() - (g || ' seconds')::INTERVAL
FROM generate_series(1, 100000) AS g;

ANALYZE orders;
```

### Step 3. 인덱스 적용 전 vs 후 실행 계획 검증 (`EXPLAIN ANALYZE`)

먼저 인덱스 없이 특정 고객의 결제 완료 주문을 조회해 본다.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, amount, created_at
FROM orders
WHERE customer_id = 1024 AND status = 'PAID'
ORDER BY created_at DESC
LIMIT 10;
```

```text
-- 출력 예시 (random 데이터 특성상 행 수와 실행 시간은 환경마다 달라짐)
-- 인덱스 적용 전 (테이블 전체 10만 건을 훑는 Seq Scan 발생)
Limit  (actual time=12.40..12.41 rows=10 loops=1)
  -> Sort ...
       -> Seq Scan on orders  (actual time=0.03..12.35 rows=17 loops=1)
            Filter: ((customer_id = 1024) AND (status = 'PAID'))
            Rows Removed by Filter: 99983
```

이제 동등 조건(`customer_id`, `status`)을 앞에, 정렬 조건(`created_at DESC`)을 뒤에 둔 복합 인덱스를 생성하고 다시 확인한다.

```sql
CREATE INDEX idx_orders_cust_status_created
ON orders (customer_id, status, created_at DESC);

EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, amount, created_at
FROM orders
WHERE customer_id = 1024 AND status = 'PAID'
ORDER BY created_at DESC
LIMIT 10;
```

```text
-- 인덱스 적용 후 (정렬 단계 제거 + Index Scan으로 0.1ms 미만 완료)
Limit  (actual time=0.04..0.06 rows=10 loops=1)
  -> Index Scan using idx_orders_cust_status_created on orders
       Index Cond: ((customer_id = 1024) AND (status = 'PAID'))
       Buffers: shared hit=4
```

`Seq Scan (Rows Removed by Filter: 99983)`이 사라지고 **단 몇 개의 버퍼 블록만 읽고 0.1ms 이내에 종료**되는 것을 직접 눈으로 확인할 수 있다.

### Step 4. 실습 종료 후 정리

```bash
docker rm -f pg-lab
```

---

## 5. 실무 선택 기준

* **기존 대형 금융·공공 핵심망 유지 및 Active-Active(RAC) 필수 환경**: **Oracle Database**
* **오라클 비용 절감(탈오라클), 복잡한 쿼리/분석, 신규 클라우드 표준**: **PostgreSQL**
* **빠른 웹 서비스(OLTP), 기존 MySQL 생태계·개발 인력 활용 극대화**: **MySQL / MariaDB**

---

## 정리

* **Oracle**은 압도적인 안정성과 RAC·진단 기능으로 국내 핵심 기간계 시장을 지키고 있다.
* **PostgreSQL**은 표준 SQL, 강력한 옵티마이저, 확장성, 오픈소스 라이선스 덕분에 국내 신규 구축과 탈오라클 전환의 대표적인 대안으로 자리 잡았다.
* **MySQL / MariaDB**는 가볍고 빠른 OLTP 성능과 넓은 생태계로 국내 IT 서비스에서 가장 대중적인 RDBMS다.
* 어떤 RDBMS를 쓰든 실무 성능 튜닝의 출발점은 **실행 계획(`EXPLAIN ANALYZE`)과 버퍼 I/O를 직접 눈으로 검증하는 습관**이다.
