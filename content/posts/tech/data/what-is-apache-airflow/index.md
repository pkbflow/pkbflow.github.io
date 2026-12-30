---
title: "Apache Airflow란 무엇인가? DAG 기반 워크플로우 오케스트레이션과 언제 사용하는지 정리"
date: 2026-12-30T15:40:00+09:00
draft: false
tags: ["airflow", "dag", "workflow", "orchestration", "etl", "data-platform"]
description: "데이터 파이프라인과 배치 작업의 순서·스케줄·재시도를 코드로 관리하는 Apache Airflow의 핵심 개념(DAG, Operator)과 언제 사용하는지, Spark·Hadoop과의 관계를 간단히 정리합니다."
toc: true
---

# Apache Airflow란 무엇인가?

실무에서 배치 작업이 몇 개 없을 때는 리눅스 `cron`으로도 충분하다. 하지만 작업이 수십·수백 개로 늘어나면 곧바로 한계가 찾아온다.

* *"작업 A와 B가 둘 다 끝나야 C를 돌려야 하는데, B가 실패하면 어떡하지?"*
* *"새벽에 실패한 배치를 3번 자동 재시도하고, 그래도 안 되면 슬랙 알림을 보내고 싶다."*
* *"어제 장애로 누락된 3일 치 배치를 날짜별로 다시 채워(Backfill) 돌려야 한다."*

**Apache Airflow**(에어플로우)는 이런 복잡한 배치·데이터 파이프라인을 **Python 코드로 정의하고, 정해진 순서와 일정에 따라 실행·모니터링·재시도해 주는 워크플로우 오케스트레이션 플랫폼**이다.

---

## 1. 핵심 개념: DAG과 지휘자(Orchestrator) 역할

Airflow의 모든 워크플로우는 **DAG(Directed Acyclic Graph, 방향성 비순환 그래프)** 형태로 표현된다. 쉽게 말해 **순환하지 않고 한 방향으로 흐르는 작업 순서도**다.

```text
             ┌──▶ [Task B: Spark 로그 정제] ──┐
[Task A: 수집]                                ├──▶ [Task D: 마트 적재] ──▶ [Task E: 완료 알림]
             └──▶ [Task C: DB 스냅샷 추출]  ──┘
```

| 개념 | 설명 |
| --- | --- |
| **DAG** | 여러 작업(Task)의 실행 순서·의존성·스케줄(`0 2 * * *` 등)을 담은 Python 파일 |
| **Task / Operator** | 실제 실행되는 개별 작업 단위 (`BashOperator`, `PythonOperator`, `SparkSubmitOperator`, `KubernetesPodOperator` 등) |
| **Scheduler** | DAG 스케줄과 의존성을 감시하다가 실행 시점이 되면 Worker에 작업을 배정 |
| **Web UI** | 전체 파이프라인의 성공/실패 현황, 실행 로그, 소요 시간, 수동 재실행을 한눈에 보는 관리자 화면 |
| **Backfill** | 과거 특정 기간의 배치를 날짜 단위로 소급 재실행하는 기능 |

### 간단한 DAG 코드 감 잡기

```python
from datetime import datetime
from airflow import DAG
from airflow.operators.bash import BashOperator

with DAG(
    dag_id="daily_sales_pipeline",
    start_date=datetime(2026, 1, 1),
    schedule="0 2 * * *",  # 매일 새벽 2시 실행
    catchup=False,
) as dag:
    extract = BashOperator(task_id="extract_raw", bash_command="echo extract")
    transform = BashOperator(task_id="spark_transform", bash_command="echo spark-submit ...")
    load = BashOperator(task_id="load_warehouse", bash_command="echo load")

    # 실행 순서(의존성)를 파이썬 연산자로 직관적으로 정의
    extract >> transform >> load
```

---

## 2. Airflow가 "직접" 하지 않는 일 (중요한 주의점)

Airflow를 처음 도입할 때 가장 흔한 실수는 **Airflow Worker 안에서 대용량 데이터를 직접 가공**하려는 것이다.

* Airflow는 **데이터를 직접 처리하는 엔진이 아니라 지휘자**(Orchestrator)다.
* 대용량 데이터 변환은 **[Apache Spark](/posts/what-is-apache-spark/)** 클러스터나 DB 쿼리 엔진, 혹은 별도 Kubernetes Pod에 위임(`SparkSubmitOperator`, `KubernetesPodOperator`)하고, Airflow는 **실행 트리거 · 상태 추적 · 재시도 · 알림**에만 집중하는 것이 정석이다.

```text
[Airflow]  ──(실행 지시 & 상태 감시)──▶  [Spark / DB / K8s Pod]  ──▶  [Hadoop HDFS / S3 / DW]
  지휘자                                    실제 연산 수행                   데이터 저장
```

---

## 3. 언제 사용하고, 언제 안 써도 될까?

### Airflow가 잘 맞는 경우
* **복잡한 의존성이 얽힌 배치·ETL 파이프라인**: 여러 수집·가공·적재 작업이 선후 관계를 가지며 매일/매시간 돌아가야 할 때
* **재시도 · 알림 · 소급 실행(Backfill)이 중요한 운영 환경**: 실패 지점부터 이어서 재실행하거나, 웹 UI로 전체 배치 이력을 추적해야 할 때
* **이기종 시스템 연동**: Spark Job 실행, DB 프로시저 호출, API 수집, S3 업로드, Slack 알림을 한 흐름으로 엮고 싶을 때

### 굳이 Airflow를 도입하지 않아도 되는 경우
* **단순한 주기 실행 몇 개뿐일 때**: 의존성이 거의 없는 간단한 스크립트 3~5개라면 리눅스 `cron`이나 **Kubernetes CronJob**만으로 충분하다.
* **초 단위 실시간 이벤트 처리**: Airflow는 배치·스케줄 중심 도구이므로, 밀리초~초 단위 실시간 스트리밍에는 [Kafka](/posts/kafka-vs-rabbitmq-vs-redis-streams/) + Spark Streaming / Flink가 적합하다.
* **순수 소스 코드 빌드·배포(CI/CD)**: 애플리케이션 빌드·테스트·배포 파이프라인은 [GitHub Actions · GitLab CI · Jenkins](/posts/github-actions-vs-gitlab-ci-vs-jenkins/) 같은 CI/CD 도구가 더 자연스럽다.

---

## 정리

* **Apache Airflow**는 복잡한 배치·데이터 파이프라인의 실행 순서(DAG), 스케줄, 재시도, 모니터링을 Python 코드로 관리하는 **워크플로우 오케스트레이터**다.
* 직접 무거운 연산을 하기보다 [**Apache Spark**](/posts/what-is-apache-spark/)나 DB·컨테이너에 작업을 위임하고 전체 흐름을 지휘하는 역할로 쓴다.
* 셋을 한 줄로 정리하면 **[Hadoop](/posts/what-is-apache-hadoop/)은 분산 저장·자원 기반**, **[Spark](/posts/what-is-apache-spark/)는 고속 분산 연산**, **Airflow는 전체 작업 지휘**다.
