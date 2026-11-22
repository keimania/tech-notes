# 📘 소프트웨어 엔지니어링 올인원 (Software Engineering All-in-One · v3.0)
> **컴퓨터 기초 원리부터 최신 클라우드·인공지능 아키텍처까지, 단 1권(약 138만 자 · 23,942라인 · 290개 다이어그램 · 101개 실전 면접 Q&A)으로 마스터하는 모바일 친화형 개발자 필독서**

🌐 **라이브 모바일 웹 리더 바로가기:** **[https://keimania.github.io/tech-notes/](https://keimania.github.io/tech-notes/)**

---

## 📱 모바일·데스크톱 웹 리더 (Web Reader v3.0) 안내

본 저장소는 스마트폰(iOS / Android)과 데스크톱 어디서나 최적의 독서 경험을 제공하는 **반응형 웹 애플리케이션([index.html](./index.html))**을 기본 탑재하고 있습니다.

### 🌟 웹 리더 주요 기능
1. **엄지존(Thumb-Zone) 하단 내비게이션 & 데스크톱 우측 고정 목차(Scroll-Spy)**: 모바일에서는 한 손으로 `[이전]`, `[목차]`, `[검색]`, `[섹션]`, `[다음]`을 조작하고, 데스크톱 와이드 화면에서는 우측 고정 목차가 현재 읽고 있는 섹션을 실시간 추적합니다.
2. **좌우 스와이프 제스처 & 읽기 위치 자동 저장**: 화면을 좌우로 밀어 파트를 전환하며, 마지막으로 읽던 파트와 스크롤 위치가 브라우저에 자동 저장됩니다.
3. **3가지 시각 테마 & 4단계 글자 크기 조절**:
   - ☀️ **라이트 모드** / 📖 **세피아(Sepia) 눈 보호 모드** / 🌙 **다크 모드** (Mermaid 다이어그램도 테마에 맞춰 자동 재렌더링!)
   - 🔠 **4단계 폰트 스케일링** (14.5px ~ 20px)
4. **전권 섹션 단위 즉시 통합 검색 (`Ctrl + K`)**:
   - 10개 파트 138만 자 전체 섹션에서 키워드를 즉시 탐색하고, 결과 클릭 시 해당 소제목 위치로 정확히 스크롤·하이라이트합니다.
5. **인터랙티브 다이어그램 확대 모달 (`－` / `100%` / `＋`)**:
   - 본문 내 **290개 Mermaid 아키텍처·시퀀스·ERD 다이어그램**을 전체 화면으로 열어 자유롭게 확대·축소할 수 있습니다.
6. **코드 원터치 복사 & PWA 홈 화면 추가**:
   - 모든 실전 코드 블록 상단에 `[📋 복사]` 버튼이 제공되며, 모바일 '홈 화면에 추가'를 통해 앱처럼 실행할 수 있습니다.

---

## 📚 전체 목차 및 파트별 바로가기 (v3.0 마스터 완결판)

| 파트 | 주제 | 핵심 수록 내용 (v3.0 심화 보강판) | 분량 / 다이어그램 | 파일 링크 |
| :---: | :--- | :--- | :---: | :---: |
| **PART 01** | **소프트웨어 개발** | CS 8학기 로드맵 & 6개월 자습 플랜, FSM 도메인 모델링 & 결제 4단계 코드 진화, SDLC 7단계 산출물·Feature Flag, 주니어→스태프 성장 매트릭스, AI 에이전틱 코딩 5대 안티패턴 & Q&A 13선 | 2,033줄 · Mermaid 15 | [01_소프트웨어_개발.md](./01_소프트웨어_개발.md) |
| **PART 02** | **소프트웨어의 종류와 특징** | Ring 0/3 · 펌웨어/드라이버/RTOS 코드, **Wasm & eBPF**, RN JSI/Fabric vs Flutter Impeller vs **KMP**, 슈퍼앱 WebView 3대 트러블슈팅, BFF & Contract-First, Streaming SSR · Optimistic UI · CWV(INP), PWA vs TWA vs Capacitor & Q&A 8선 | 2,752줄 · Mermaid 18 | [02_소프트웨어의_종류와_특징.md](./02_소프트웨어의_종류와_특징.md) |
| **PART 03** | **개발 언어 및 프레임워크** | AOT/JIT/인터프리터, C 메모리/패딩/버퍼오버플로우, C++ `vtable`/스마트포인터, **SOLID 5대 원칙**, JVM & 미니 IoC 컨테이너, ESM/Vite/Rolldown, 이벤트 루프, React Fiber & `useState` 구현, **Rust**·동시성 4대 모델, Python `uv`/No-GIL, TS, `pnpm` 공급망 보안, ZGC & Q&A 10선 | 2,594줄 · Mermaid 32 | [03_개발_언어_및_프레임워크.md](./03_개발_언어_및_프레임워크.md) |
| **PART 04** | **개발할 때 알아야 하는 필수 지식** | 자료구조·해시 충돌·캐시 지역성·**Trie/Bloom Filter/LRU `O(1)`**, OpenAPI 자동생성 & OWASP BOLA 보안, REST 성숙도·HATEOAS·`202 Accepted`, 동기/비동기·CORS Preflight, JSON/NDJSON/Protobuf 와이어 포맷, SSE `Last-Event-ID` & Webhook 큐, 5대 알고리즘 & Q&A 10선 | 2,289줄 · Mermaid 24 | [04_개발_필수_지식.md](./04_개발_필수_지식.md) |
| **PART 05** | **소프트웨어 공학** | 개발 방법론·브룩스/역콘웨이 법칙, 응집도 7단계·결합도 6단계, 기술 부채 4분면, 애자일·Shape Up·리틀의 법칙, SRE(Error Budget)·IDP·Toil, **CI/CD & DevSecOps(SBOM/Cosign)**, **DDD & ArchUnit**, 테스트 더블·Pact·k6·PBT·Flaky, Git 내부 객체·`worktree` & Q&A 10선 | 2,311줄 · Mermaid 28 | [05_소프트웨어_공학.md](./05_소프트웨어_공학.md) |
| **PART 06** | **컴퓨터 구조와 운영체제의 이해** | CPU 5단계 파이프라이닝·분기예측, **NVMe 64K 큐·WAF·CXL**, **MESI 캐시 일관성·거짓 공유**, 가상메모리·Page Fault·CoW·**OOM Killer(137)**·`mmap`, CFS 스케줄링, Load Average(`R+D`) 3분 진단, Zero-Copy, 6대 IPC, CAS·`StampedLock`·`jstack` 덤프, SIMD·DOD·Compressed OOPs & Q&A 10선 | 2,267줄 · Mermaid 19 | [06_컴퓨터_구조와_운영체제.md](./06_컴퓨터_구조와_운영체제.md) |
| **PART 07** | **데이터베이스 기술** | CBO 옵티마이저·InnoDB vs PostgreSQL, 실전 ERD·**UUID v7**·Soft Delete 유니크, ACID·MVCC·비관적/낙관적 락·데드락, B+Tree·`EXPLAIN`·ICP·**`pgvector` HNSW 벡터 인덱스**, HikariCP & JPA N+1, NoSQL·**NewSQL(Spanner/TiDB)**·샤딩, 행 단위 정규화 & `JSONB GIN`, 백업·`gh-ost` Online DDL·DR Drill & Q&A 10선 | 2,686줄 · Mermaid 42 | [07_데이터베이스_기술.md](./07_데이터베이스_기술.md) |
| **PART 08** | **네트워크 기술** | TCP 3/4-Way·`TIME_WAIT`/`CLOSE_WAIT`, DNS 8종·GSLB, Apache vs Nginx(`epoll`) `nginx.conf`, 다층 캐시, 바이너리/텍스트 프레이밍·Sticky Packet, TCP 20B 헤더·Nagle/Delayed ACK, **TLS 1.3**, CRP & CWV, 세션 고정·CHIPS·**OAuth2 PKCE·Passkey**, CIDR/NAT, Reactor/Proactor·Netty·`io_uring`, DDoS·mTLS·제로트러스트, WebSocket & Q&A 10선 | 2,278줄 · Mermaid 26 | [08_네트워크_기술.md](./08_네트워크_기술.md) |
| **PART 09** | **아키텍처** | DAU 1,000만 용량 산정 & 5단계 아키텍처 진화, 스타벅스 분산 시스템(대기열/배압/DLQ/멱등성), Redis ZSET·캐시 3대 재앙 방어·**분산 락 & 펜싱 토큰**, MSA·Outbox/CDC·CQRS·Kafka 순서·Snowflake ID, 멀티 리전 Active-Active·Expand/Contract·`preStop: sleep 10`, Lua Rate Limiter, 27배 Retry Storm & 카오스 엔지니어링 & Q&A 10선 | 2,301줄 · Mermaid 42 | [09_아키텍처.md](./09_아키텍처.md) |
| **PART 10** | **클라우드, 빅데이터, 인공지능** | AWS Nitro·FinOps, VPC(SG/NACL/NAT GW)·IAM Role/IRSA/OIDC·S3 Presigned URL/CloudFront OAC, 서버리스 비교, 리눅스 컨테이너 커널(Namespaces/cgroups/OverlayFS)·멀티스테이지 Docker·K8s QoS/Karpenter, Iceberg 레이크하우스·Modern Data Stack(dbt/DuckDB), **추론형 LLM·Context Engineering·Prompt Caching·Structured Outputs·Advanced RAG·AI 에이전트(MCP)·AI Eval(RAGAS)·vLLM(TTFT/TPOT)** & Q&A 10선 | 2,431줄 · Mermaid 44 | [10_클라우드_빅데이터_인공지능.md](./10_클라우드_빅데이터_인공지능.md) |
| **단권 통합본** | **전체 1권 풀버전** | 위 10개 파트 전 내용을 단 한 권으로 엮은 마스터 파일 (23,942라인 · 약 138만 자 · 2.38MB) | **23,942줄 · 2.38MB** | [full_book.md](./full_book.md) |

---

## 💻 로컬 실행 및 리빌드 방법

```bash
# 마크다운 수정 후 통합본(full_book.md) 및 웹 데이터(book-data.js) 리빌드 & 자동 품질 감사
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
*Created & Orchestrated with Antigravity AI Multi-Agent System (v3.0 Master Edition)*
