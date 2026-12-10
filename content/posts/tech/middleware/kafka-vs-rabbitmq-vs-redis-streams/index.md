---
title: "[Middleware] 실무 메시지 큐 Top 3 비교: Apache Kafka vs RabbitMQ vs Redis Streams (+ Kafka KRaft 직접 설치·실행)"
date: 2026-12-03T01:40:00+09:00
draft: false
tags: ["middleware", "message-queue", "kafka", "rabbitmq", "redis-streams", "sqs", "event-driven"]
description: "백엔드·분산 시스템 실무에서 가장 널리 쓰이는 메시지 큐·브로커 Top 3(Apache Kafka, RabbitMQ, Redis Streams)의 구조와 차이를 비교하고, 공식 Docker 이미지(KRaft 모드)로 Kafka를 직접 띄워 토픽 생성과 메시지 송수신까지 확인합니다."
toc: true
---

# 실무 메시지 큐 Top 3 비교: Apache Kafka vs RabbitMQ vs Redis Streams

서비스 규모가 커지면 주문·결제·알림·로그 수집 같은 작업을 모두 동기 API 호출로 처리하기 어렵다. 뒷단 서버가 잠시 느려지거나 트래픽이 몰리면 앞단까지 연쇄 장애로 번지기 때문이다.

이 결합을 끊고 트래픽을 완충하기 위해 **메시지 큐(Message Queue) / 이벤트 브로커**를 도입한다. 실무에서는 목적과 규모에 따라 **Apache Kafka**, **RabbitMQ**, **Redis Streams**가 가장 자주 비교된다. 이 글에서는 세 도구의 동작 모델과 선택 기준을 정리하고, **공식 `apache/kafka` Docker 이미지(KRaft 모드)로 직접 토픽을 만들고 메시지를 주고받는 과정까지 검증**한다.

---

## 1. 한눈에 보는 동작 구조 차이

세 도구는 모두 비동기 메시지를 전달하지만, **메시지를 소비한 뒤 지우는가(Queue) / 디스크 로그에 남겨두는가(Log)**와 **Pull / Push 모델**이 근본적으로 다르다.

```text
[Apache Kafka — 분산 커밋 로그 · Pull 모델]
Producer → Topic (Partition 0, 1, 2 · 디스크 순차 기록) ◀── Consumer Group (Offset 기준 Pull, 재처리 가능)

[RabbitMQ — 전통적 메시지 브로커 · Push/라우팅 중심]
Producer → Exchange (Direct/Topic/Fanout 라우팅) → Queue ──▶ Consumer (ACK 확인 후 큐에서 삭제)

[Redis Streams — 인메모리 경량 로그 · Consumer Group 지원]
Producer → XADD (메모리 스트림) ◀── XREADGROUP (Consumer Group 처리 · 초저지연)
```

* **Apache Kafka**: 메시지를 디스크 기반 분산 로그(Partition)에 순차 저장하고, Consumer가 자신의 **Offset**을 관리하며 가져가는(Pull) 구조다. 소비 후에도 설정된 보관 기간(Retention) 동안 메시지가 남아 있어 **재처리(Replay)와 다수 컨슈머 그룹의 독립 소비**가 가능하다.
* **RabbitMQ**: AMQP 기반의 전통적 메시지 브로커로, **Exchange와 Binding**을 이용한 정교한 라우팅·우선순위 큐·지연 큐·메시지별 ACK/NACK 처리에 강하다. 일반적으로 소비 완료(ACK)된 메시지는 큐에서 제거된다.
* **Redis Streams**: Redis 5.0부터 내장된 Append-only 로그 자료구조다. 이미 Redis를 캐시로 운영 중이라면 별도 브로커 클러스터를 새로 구축하지 않고도 **가벼운 비동기 이벤트 파이프라인**을 빠르게 붙일 수 있다.

---

## 2. 실무 메시지 큐 Top 3 핵심 비교표

| 구분 | Apache Kafka | RabbitMQ | Redis Streams |
| --- | --- | --- | --- |
| **핵심 모델** | 분산 이벤트 스트리밍 로그 (Pull) | 메시지 브로커 / 작업 큐 (Push 중심) | 인메모리 스트림 로그 (Pull/Blocking) |
| **메시지 보관 및 재처리** | **보관 기간 내 반복 재처리 가능 (Offset 이동)** | 소비(ACK) 후 삭제가 기본 *(Streams 큐 타입 별도)* | 메모리 허용 범위 내 보관·재조회 가능 |
| **라우팅 유연성** | Topic + Partition 키 기반 단순 라우팅 | **Exchange(Direct/Topic/Headers) 매우 유연** | 스트림 키 단위 단순 구조 |
| **처리량 / 지연 특성** | **대용량 스트림 처리량 매우 높음** | 중소~대규모 트랜잭션 작업 큐에 안정적 | **인메모리 기반 초저지연 (단, 메모리 용량 제약)** |
| **순서 보장 단위** | **파티션(Partition) 단위 순서 보장** | 단일 큐·단일 컨슈머 기준 보장 | 스트림 키 단위 ID 순 보장 |
| **운영 난이도** | 높음 *(최신 KRaft로 ZooKeeper 제거되며 완화)* | 중간 (클러스터·미러링/Quorum Queue 관리) | 낮음 (기존 Redis 인프라 재활용 가능) |
| **대표 사용처** | 로그·클릭스트림 수집, MSA 이벤트 버스, CDC | 결제/이메일/배치 작업 큐, 복잡한 라우팅 | 경량 알림, 실시간 채팅·피드, 소규모 이벤트 큐 |

---

## 3. 각각의 강점과 실무 주의점

### Apache Kafka — 대용량 이벤트 스트리밍과 재처리

* **강점**: 디스크 순차 쓰기(Sequential I/O)와 Zero-copy 전송 구조 덕분에 초당 수십만 건 이상의 대용량 이벤트 처리에 유리하다. 같은 토픽을 결제 서비스·통계 파이프라인·검색 색인기가 각자의 Consumer Group으로 독립 구독할 수 있다.
* **주의점**: 파티션 수보다 컨슈머 인스턴스를 많이 늘려도 초과 컨슈머는 유휴 상태로 남는다. 또한 배포 시 발생하는 **컨슈머 리밸런싱(Rebalancing)**과 **메시지 중복 전달(At-Least-Once)**을 전제로 컨슈머 측 **멱등성(Idempotency)** 설계가 필수다.

---

### RabbitMQ — 정교한 작업 큐와 세밀한 실패 처리

* **강점**: `Direct`, `Topic`, `Fanout` Exchange 조합으로 조건별 라우팅을 브로커 단에서 깔끔하게 풀 수 있고, 개별 메시지 단위의 ACK, 재시도, **DLX(Dead Letter Exchange)** 구성이 직관적이다.
* **주의점**: 큐에 소비되지 않은 메시지가 과도하게 쌓이면 메모리 압박과 성능 저하가 발생하기 쉽다. 따라서 장기 보관이나 대용량 스트림 재처리 용도보다는 **빠르게 소비되는 작업 큐(Task Queue)**에 더 적합하다.

---

### Redis Streams — 가장 가벼운 도입과 초저지연

* **강점**: 이미 운영 중인 Redis에 별도 미들웨어를 추가 설치하지 않고 바로 쓸 수 있어 초기 구축·운영 비용이 매우 낮다. `XGROUP` / `XREADGROUP`으로 기본적인 Consumer Group 패턴도 지원한다.
* **주의점**: 기본적으로 메모리 기반이므로 메시지가 무한정 쌓이지 않도록 `MAXLEN`(길이 제한) 정책을 반드시 걸어야 하며, 금융 결제처럼 **강한 내구성(Durability)과 영구 보관**이 최우선인 핵심 트랜잭션 용도로는 신중하게 검토해야 한다.

> **참고 — 클라우드 매니지드 & 기타 대안: AWS SQS / SNS · NATS**  
> AWS 환경에서 브로커 서버를 직접 운영하고 싶지 않다면 **AWS SQS(큐) + SNS(Pub/Sub)** 조합이 유지보수 부담을 크게 줄여준다. 또한 경량 클라우드 네이티브 마이크로서비스 간 초고속 통신에서는 **NATS (JetStream)**도 점차 많이 검토된다.

---

## 4. 직접 설치 및 동작 확인: Apache Kafka (KRaft 모드) 로컬 실습

과거 Kafka는 ZooKeeper를 함께 띄워야 해서 로컬 실습이 번거로웠지만, 최신 공식 **`apache/kafka`** Docker 이미지는 **KRaft 모드(단일 컨테이너)**로 바로 기동된다.

### Step 1. 공식 Apache Kafka 단일 노드 실행

```bash
docker run -d \
  --name kafka-lab \
  -p 9092:9092 \
  apache/kafka:latest
```

컨테이너가 정상 기동될 때까지 몇 초 기다린 뒤 로그를 확인한다.

```bash
docker logs --tail 20 kafka-lab
```

### Step 2. 토픽 생성 및 파티션 구조 확인

공식 이미지의 CLI 도구는 `/opt/kafka/bin/` 아래에 들어 있다. 파티션 3개짜리 `order-events` 토픽을 생성한다.

```bash
docker exec kafka-lab /opt/kafka/bin/kafka-topics.sh \
  --create \
  --topic order-events \
  --partitions 3 \
  --replication-factor 1 \
  --bootstrap-server localhost:9092

# 생성된 토픽 상세 확인
docker exec kafka-lab /opt/kafka/bin/kafka-topics.sh \
  --describe \
  --topic order-events \
  --bootstrap-server localhost:9092
```

```text
Topic: order-events   PartitionCount: 3   ReplicationFactor: 1
  Topic: order-events   Partition: 0   Leader: 1   Replicas: 1   Isr: 1
  Topic: order-events   Partition: 1   Leader: 1   Replicas: 1   Isr: 1
  Topic: order-events   Partition: 2   Leader: 1   Replicas: 1   Isr: 1
```

### Step 3. 메시지 발행(Produce) 및 소비(Consume) 검증

테스트 메시지 2건을 발행한 뒤, Consumer Group(`order-worker`)으로 처음부터 소비해 본다.

```bash
# 1) 메시지 2건 발행
printf '{"orderId":101,"status":"PAID"}\n{"orderId":102,"status":"PAID"}\n' | \
  docker exec -i kafka-lab /opt/kafka/bin/kafka-console-producer.sh \
    --topic order-events \
    --bootstrap-server localhost:9092

# 2) Consumer Group으로 2건 소비 후 자동 종료
docker exec kafka-lab /opt/kafka/bin/kafka-console-consumer.sh \
  --topic order-events \
  --group order-worker \
  --from-beginning \
  --max-messages 2 \
  --bootstrap-server localhost:9092
```

```text
{"orderId":101,"status":"PAID"}
{"orderId":102,"status":"PAID"}
Processed a total of 2 messages
```

### Step 4. 실무 핵심 모니터링 지표: Consumer Group Lag 확인

실무 장애 대응 시 가장 먼저 조회하는 **Consumer Group의 Offset과 Lag(미처리 잔량)**을 확인한다.

```bash
docker exec kafka-lab /opt/kafka/bin/kafka-consumer-groups.sh \
  --describe \
  --group order-worker \
  --bootstrap-server localhost:9092
```

```text
GROUP         TOPIC         PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG
order-worker  order-events  0          1               1               0
order-worker  order-events  1          1               1               0
order-worker  order-events  2          0               0               0
```

*(파티션별 배분은 기본 파티셔너에 따라 달라질 수 있으며, 모든 파티션의 `LAG`가 `0`이면 정상 소비 완료 상태다.)*

### Step 5. 실습 종료 후 정리

```bash
docker rm -f kafka-lab
```

---

## 5. 실무 선택 기준 & 운영 핵심 체크포인트

* **대용량 로그·데이터 파이프라인, 다수 서비스가 같은 이벤트를 구독, 재처리 필요**: **Apache Kafka**
* **복잡한 라우팅 규칙, 작업 큐(이메일·정산·배치), 개별 메시지 재시도/DLQ 중심**: **RabbitMQ**
* **이미 Redis를 사용 중이고 소규모·초저지연 비동기 처리가 필요할 때**: **Redis Streams**
* **브로커 운영 인력이 없고 AWS 중심 서비스일 때**: **AWS SQS / SNS**

어떤 메시지 큐를 운영하든 실무 장애를 막기 위해 반드시 챙겨야 할 3가지는 공통이다.

1. **지연(Lag / Queue Depth) 알람**: 컨슈머가 죽거나 DB 병목으로 소비 속도가 떨어질 때 가장 먼저 이상 신호가 나타난다.
2. **DLQ(Dead Letter Queue) 분리**: 파싱 오류 등 영구 실패 메시지가 전체 파티션/큐 소비를 막는(Poison Pill) 현상을 방지한다.
3. **컨슈머 멱등성(Idempotency)**: 네트워크 재시도나 리밸런싱으로 같은 메시지가 두 번 전달되어도 결과가 중복 반영되지 않도록 설계한다.

---

## 정리

* **Apache Kafka**는 디스크 기반 분산 로그와 Offset 재처리 구조로 대용량 이벤트 스트리밍에 강점이 있다.
* **RabbitMQ**는 유연한 Exchange 라우팅과 세밀한 ACK·작업 큐 제어에 적합하다.
* **Redis Streams**는 기존 Redis 환경에서 가장 가볍고 빠르게 도입할 수 있는 초저지연 스트림 대안이다.
* 브로커 선택만큼 중요한 것은 **Lag 모니터링, DLQ 격리, 컨슈머 멱등성 설계**다.
