---
title: "Apache Spark란 무엇인가? 인메모리 분산 처리 특징과 언제 사용하는지 정리"
date: 2026-12-28T20:50:00+09:00
draft: false
tags: ["spark", "pyspark", "bigdata", "etl", "data-platform", "kubernetes"]
description: "대규모 데이터를 메모리 기반으로 빠르게 분산 처리하는 Apache Spark의 핵심 특징, 주요 모듈, Hadoop·Kubernetes와의 관계 및 실무 활용 시점을 간단히 정리합니다."
toc: true
---

# Apache Spark란 무엇인가?

**Apache Spark**(스파크)는 대용량 데이터를 여러 서버에 나누어 **빠르게 가공·집계·분석하기 위한 통합 분산 연산 엔진**이다.

기존 [Hadoop](/posts/what-is-apache-hadoop/)의 MapReduce는 연산 중간 결과를 매 단계 디스크(HDFS)에 읽고 쓰느라 속도가 느렸는데, Spark는 **중간 결과를 메모리(RAM)에 올려 처리**(In-Memory)하는 구조로 배치·SQL·스트리밍 처리 속도를 크게 끌어올렸다.

---

## 1. Spark는 저장소가 아니라 "연산 엔진"이다

처음 접할 때 가장 많이 헷갈리는 부분은 "Spark에 데이터를 저장하나?"라는 점이다. **Spark 자체에는 영구 스토리지가 없다.** 외부 저장소에서 데이터를 읽어 분산 계산한 뒤 결과를 다시 저장소에 쓰는 구조다.

```text
[데이터 저장소]                    [Spark 클러스터 (연산)]              [결과 저장소]
HDFS / AWS S3 / RDBMS / Kafka  ──▶  Driver ──▶ Executor (다수 노드)  ──▶  S3 / DW / DB
                                       ▲
                                  실행 환경(자원 관리):
                                  Kubernetes / Hadoop YARN / Standalone
```

* **Driver**: 전체 작업 실행 계획(DAG)을 세우고 각 노드에 태스크를 분배하는 컨트롤러
* **Executor**: 워커 노드에서 실제로 데이터를 메모리에 올려 병렬 연산을 수행하는 프로세스
* **실행 환경 유연성**: 예전에는 Hadoop **YARN** 위에서 많이 돌렸지만, 최근에는 **Kubernetes**나 클라우드 관리형 서비스(AWS EMR, Databricks 등) 위에서 S3와 연결해 실행하는 구성이 매우 흔하다.

---

## 2. 주요 기능 모듈

Spark 하나만으로 데이터 엔지니어링의 핵심 작업을 대부분 처리할 수 있다.

| 모듈 | 역할 | 실무 활용 예시 |
| --- | --- | --- |
| **Spark SQL / DataFrame** | SQL 문법과 테이블 형태로 대용량 데이터 조회·조인·집계 | 일별 매출 집계, 대용량 로그 ETL 정제 |
| **Structured Streaming** | Kafka 등에서 들어오는 실시간 스트림 데이터를 연속 처리 | 실시간 이상 거래 탐지, 실시간 지표 집계 |
| **MLlib** | 분산 머신러닝 라이브러리 | 대규모 추천·분류 모델 학습 및 피처 생성 |
| **PySpark / Scala / Java API** | Python(`PySpark`), Scala, Java, SQL 등 다양한 언어 지원 | 데이터 엔지니어·분석가가 Python으로 분산 작업 작성 |

---

## 3. 언제 사용하고, 언제 안 써도 될까?

### Spark가 잘 맞는 경우
* **단일 서버 메모리로 감당 안 되는 대용량 ETL**: 수십 GB~수십 TB 규모의 로그·거래 데이터를 매일 정제하고 조인·집계해야 할 때
* **여러 소스의 데이터 통합 가공**: RDBMS, Kafka, S3(Parquet/JSON/CSV)에 흩어진 데이터를 한 번에 읽어 표준 포맷으로 변환할 때
* **반복 연산이 많은 분석·ML 파이프라인**: 중간 데이터를 메모리에 캐싱해 반복 계산할 때 MapReduce 대비 효율이 매우 높다.
* **배치와 스트리밍을 한 엔진으로 통일하고 싶을 때**: Spark SQL과 Structured Streaming이 같은 API 모델을 공유한다.

### 굳이 Spark를 쓰지 않아도 되는 경우
* **소규모 데이터 처리 (수백 MB ~ 수 GB 수준)**: Python `pandas`/`Polars`나 일반 DB SQL 쿼리 한 방이 훨씬 빠르고 단순하다. Spark는 클러스터 기동과 셔플(Shuffle) 오버헤드가 있다.
* **단순 실시간 웹 API 응답**: Spark는 대량 처리용 엔진이므로, 사용자 요청에 수 ms 안에 응답해야 하는 일반 서비스 백엔드 용도가 아니다.
* **스케줄링·작업 의존성 관리 목적**: "매일 새벽 3시에 작업 A가 끝나면 B를 돌려줘" 같은 워크플로우 제어는 Spark의 역할이 아니라 [**Apache Airflow**](/posts/what-is-apache-airflow/)의 역할이다.

---

## 정리

* **Apache Spark**는 대용량 데이터를 메모리 기반으로 빠르게 병렬 계산하는 **분산 연산 엔진**이다.
* 자체 스토리지가 없으므로 **HDFS, S3, Kafka, DB** 같은 저장소와 함께 쓰며, **YARN이나 Kubernetes** 위에서 실행된다.
* 실제 운영에서는 보통 [**Apache Airflow**](/posts/what-is-apache-airflow/)가 정해진 시간에 Spark 작업(Job)을 실행하고 성공/실패를 관리하는 조합으로 가장 많이 사용된다.
