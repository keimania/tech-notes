# 📘 소프트웨어 엔지니어링 올인원 (Software Engineering All-in-One · v4.0)
> **컴퓨터 기초 원리부터 최신 클라우드·인공지능 아키텍처까지, 단 1권(약 185만 자 · 33,196라인 · 335개 다이어그램 · 332개 실전 코드 · 282개 비교표 · 103개 심층 면접 Q&A)으로 마스터하는 모바일 친화형 개발자 필독서**

🌐 **라이브 모바일 웹 리더 바로가기:** **[https://keimania.github.io/tech-notes/](https://keimania.github.io/tech-notes/)**

---

## 📱 모바일·데스크톱 웹 리더 (Web Reader v4.0) 안내

본 저장소는 스마트폰(iOS / Android)과 데스크톱 어디서나 최적의 독서·학습 경험을 제공하는 **반응형 웹 애플리케이션([index.html](./index.html))**을 기본 탑재하고 있습니다.

### 🌟 웹 리더 v4.0 주요 기능
1. **모바일 15배 고속 로딩(청크 지연 로딩 & 백그라운드 프리페치)**: 초기 로딩 시 단 **11.7KB**의 경량 매니페스트(`data/manifest.js`)만 먼저 내려받고, 열람 중인 파트(`data/partXX.json`)만 온디맨드로 불러온 뒤 인접 파트를 유휴 시간에 자동 프리페치합니다. *(로컬 `file://` 직접 열기 시 `book-data.js` 자동 폴백 지원)*
2. **학습 진도율 트래커 & 섹션 북마크**:
   - 사이드바 상단 학습 진도 바(`0 / 10 파트 완료`) 및 파트 하단 **학습 완료 체크 버튼** 제공
   - 모든 `H2` 소제목 옆 별표(`☆` / `★`)로 중요 주제를 저장하고 사이드바 **`북마크`** 탭에서 즉시 점프
3. **엄지존(Thumb-Zone) 하단 내비게이션 & 데스크톱 우측 고정 목차(Scroll-Spy)**: 한 손 모바일 조작 + 와이드 화면 실시간 목차 추적 + 좌우 스와이프 제스처 + 키보드 단축키(`←`/`→`, `/`, `Ctrl+K`, `T`).
4. **3가지 시각 테마 · 4단계 글자 크기 · 인쇄/PDF 저장**:
   - ☀️ **라이트** / 📖 **세피아(눈 보호)** / 🌙 **다크 모드** (Mermaid 11 다이어그램 테마 자동 재렌더링)
   - 🖨️ **`@media print` 최적화**: 불필요한 내비게이션을 자동 숨김 처리하여 깔끔하게 PDF 저장/인쇄 가능
5. **전권 섹션 단위 즉시 통합 검색 (`Ctrl + K` 또는 `/`)**:
   - 10개 파트 755개 세부 섹션(`data/search-index.json`)을 실시간 검색하고 결과 클릭 시 해당 소제목으로 즉시 이동·하이라이트합니다.
6. **인터랙티브 다이어그램 확대 모달 (`－` / `100%` / `＋`) & 코드 원터치 복사 & PWA 홈 화면 설치**:
   - **335개 Mermaid 다이어그램** 전체 화면 줌 + **332개 프로덕션 코드** 원터치 복사 + 모바일 홈 화면 앱 실행 지원.

---

## 📚 전체 목차 및 파트별 바로가기 (v4.0 최종 레퍼런스 완결판)

| 파트 | 주제 | 핵심 수록 내용 (v4.0 최종 레퍼런스) | 분량 / 다이어그램 | 파일 링크 |
| :---: | :--- | :--- | :---: | :---: |
| **PART 01** | **소프트웨어 개발** | CS 8학기 로드맵·**5대 개발 도구 생태계**, FSM 도메인·**경량 RFC/Design Doc 템플릿**, SDLC·**장애 골든타임 15분 Slack 템플릿**, **PR 코드 리뷰 Good/Bad**, **AI 에이전트 Spec-Driven 1시간 캡스톤 미니 랩** & Q&A 13선 | 2,898줄 · Mermaid 20 | [01_소프트웨어_개발.md](./01_소프트웨어_개발.md) |
| **PART 02** | **소프트웨어의 종류와 특징** | Ring 0/3·RTOS·**eBPF XDP C 커널 코드 & Rust→Wasm**, **iOS Swift `WKWebView`/Android 브릿지·Universal/App Links JSON**·KMP, **Zod+tRPC Contract-First**, **RSC Streaming·`PerformanceObserver` Web Vitals RUM**, **PWA VAPID Push·IndexedDB Background Sync** & Q&A 8선 | 4,135줄 · Mermaid 19 | [02_소프트웨어의_종류와_특징.md](./02_소프트웨어의_종류와_특징.md) |
| **PART 03** | **개발 언어 및 프레임워크** | **5대 언어 비동기 병렬 1:1 비교 코드**, C/C++ 메모리·`vtable`, SOLID, **Java 8→25 LTS·ClassLoader·JMM**, React Fiber·**React 19(Compiler/`use()`/Actions)·상태관리 4대장**, **모바일 MVI·Offline-First**, **서버 3종 Graceful Shutdown**, Python `uv`/No-GIL, **TS 고급 타입 4선**, npm 공급망 보안, **JVM GC 로그 판독·누수 4대 리팩터링** & Q&A 10선 | 3,644줄 · Mermaid 35 | [03_개발_언어_및_프레임워크.md](./03_개발_언어_및_프레임워크.md) |
| **PART 04** | **개발할 때 알아야 하는 필수 지식** | 자료구조·**AVL/RBT·Skip List·Union-Find·Segment/Fenwick·Trie·LRU**, **GoF 디자인 패턴 6선**, OpenAPI·**GraphQL DataLoader·gRPC 양방향 스트리밍**, **REST 멱등성 상태 머신**, **`asyncPool` 동시성 풀·SWR**, **데이터 포맷 8대장·SAX/`ijson` 스트리밍 파싱**, **Webhook 송신자·FCM/APNs**, **A*·위상정렬·Consistent Hashing 코드** & Q&A 12선 | 3,491줄 · Mermaid 33 | [04_개발_필수_지식.md](./04_개발_필수_지식.md) |
| **PART 05** | **소프트웨어 공학** | **SPACE/DevEx·굿하트의 법칙**, 응집/결합도·**디자인 시스템·Module Federation MFE**, **대규모 애자일(Spotify/LeSS/SAFe)**, **Prometheus Multi-Window Burn-Rate YAML·Terraform State Locking**, **Argo Rollouts 자동 카나리 YAML**·DevSecOps, **DDD·ArchUnit·CQRS/Event Sourcing**, **변이 테스트·Playwright E2E**, **`git bisect run`·SSH 커밋 서명·`worktree`** & Q&A 10선 | 3,173줄 · Mermaid 34 | [05_소프트웨어_공학.md](./05_소프트웨어_공학.md) |
| **PART 06** | **컴퓨터 구조와 운영체제의 이해** | **가상화·Firecracker MicroVM·Unikernel**, 파이프라이닝·분기예측, NVMe·CXL, MESI·OOM(137)·`mmap`, **시분할·Linux 6.6+ EEVDF/CFS·NUMA 튜닝**, **파일시스템 4대장(`ext4`/`XFS`/`Btrfs`/`ZFS`)·`blk-mq`**, **ELF PLT/GOT·프로세스 7상태·`/proc/<pid>` 해부**, **`SO_REUSEPORT` vs 워크스틸링·Thundering Herd**, CAS·`jstack`, SIMD·Compressed OOPs & Q&A 10선 | 2,693줄 · Mermaid 24 | [06_컴퓨터_구조와_운영체제.md](./06_컴퓨터_구조와_운영체제.md) |
| **PART 07** | **데이터베이스 기술** | **OLTP(행) vs OLAP(열)·TSDB**, CBO·InnoDB vs PostgreSQL, ERD·UUID v7·Soft Delete, **InnoDB 내구성 튜닝 & PostgreSQL `AUTOVACUUM`/XID Wraparound**, **`EXPLAIN ANALYZE` 3종 슬로우 쿼리 튜닝 워크샵**·`pgvector`, HikariCP·N+1, **NoSQL 4대장 실전 쿼리**·NewSQL, 행 단위 정규화·`JSONB GIN`, 백업·`gh-ost`, **현업 DBA 5분 장애 응급 처치 SQL 치트시트** & Q&A 10선 | 3,563줄 · Mermaid 45 | [07_데이터베이스_기술.md](./07_데이터베이스_기술.md) |
| **PART 08** | **네트워크 기술** | **고트래픽 `/etc/sysctl.conf` 튜닝**, **`dig +trace`·DNSSEC/DoH/DoT·Split-Horizon**, Nginx `nginx.conf`, **`Vary` 파편화·Origin Shield/Request Collapsing**, 프레이밍·TCP 20B·Nagle, **HTTP/3 QUIC Connection Migration & QPACK**·TLS 1.3, CRP·CWV, 세션·**RS256 JWKS 키 로테이션·PASETO**·OAuth2 PKCE, **ARP/BGP 사고·L4 DSR**, Reactor/Proactor·`io_uring`, DDoS·mTLS, **프로덕션 WebSocket & WebTransport** & Q&A 10선 | 3,078줄 · Mermaid 30 | [08_네트워크_기술.md](./08_네트워크_기술.md) |
| **PART 09** | **아키텍처** | **C4 모델·품질 트레이드오프 매트릭스**, DAU 1,000만 아키텍처 진화, **스타벅스 가상 대기열 Redis ZSET(Python/Java+Lua) 실전 코드**, Redis 캐시 방어·분산 락·펜싱 토큰, **OpenTelemetry W3C `traceparent` 분산 추적**·Outbox/CQRS/Federation, 멀티 리전·Expand/Contract, **Spring Cloud Gateway & Envoy YAML**, **Priority Load Shedding & SEV-1~4 온콜 런북** & Q&A 10선 | 3,125줄 · Mermaid 46 | [09_아키텍처.md](./09_아키텍처.md) |
| **PART 10** | **클라우드, 빅데이터, 인공지능** | **Terraform AWS VPC/EC2 & 12-Factor**, AWS Nitro·FinOps·VPC/IAM/CloudFront OAC, **SaaS 멀티 테넌시(Silo/Bridge/Pool + PostgreSQL RLS SQL)**, **AWS/GCP/Azure 10대 서비스 대조표**, **S3→SQS→Lambda `Partial Batch Response`**, 컨테이너 커널·멀티스테이지 Docker·K8s QoS/Karpenter, Iceberg·dbt/DuckDB, **3단계 추천 시스템·A/B 테스트(SRM)**, **MoE·Native Multimodal·Speculative Decoding·FastMCP & 안전 ReAct 에이전트 Python 코드** & Q&A 10선 | 3,396줄 · Mermaid 49 | [10_클라우드_빅데이터_인공지능.md](./10_클라우드_빅데이터_인공지능.md) |
| **단권 통합본** | **전체 1권 풀버전** | 위 10개 파트 전 내용을 단 한 권으로 엮은 마스터 파일 (33,196라인 · 약 185만 자 · 3.09MB) | **33,196줄 · 3.09MB** | [full_book.md](./full_book.md) |

---

## 💻 로컬 실행 및 리빌드 방법

```bash
# 마크다운 수정 후 통합본(full_book.md), 청크 데이터(data/*.json), 검색 인덱스 및 자동 품질 감사 실행
python build_site.py

# 로컬 웹서버 실행 (포트 8000)
python -m http.server 8000
```

---

## 🗺️ 추천 학습 로드맵

```mermaid
flowchart LR
    A["입문/전체 조망<br/>(PART 01, 02)"] --> B["프로그래밍 & 필수 지식<br/>(PART 03, 04)"]
    B --> C["하드웨어 & 네트워크<br/>(PART 06, 08)"]
    C --> D["데이터 & 소프트웨어 공학<br/>(PART 07, 05)"]
    D --> E["대규모 아키텍처 & 클라우드·AI<br/>(PART 09, 10)"]
```

---
*Created & Orchestrated with Antigravity AI Multi-Agent System (v4.0 Definitive Reference Edition)*
