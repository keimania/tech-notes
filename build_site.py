import os
import json
import re


def extract_h2_sections(content: str):
    """Extract H2 headings while ignoring fenced code blocks."""
    sections = []
    in_fence = False
    for line in content.splitlines():
        st = line.strip()
        if st.startswith("```"):
            in_fence = not in_fence
            continue
        if not in_fence and st.startswith("## "):
            sections.append(st[3:].strip())
    return sections


def audit_markdown(fname: str, content: str):
    """Run automated quality checks on each chapter."""
    warnings = []
    lines = content.splitlines()

    # 1. Balanced code fences
    fence_count = sum(1 for ln in lines if ln.strip().startswith("```"))
    if fence_count % 2 != 0:
        warnings.append(f"UNBALANCED CODE FENCES ({fence_count})")

    # 2. Mermaid checks
    mermaids = list(re.finditer(r"```mermaid\r?\n([\s\S]*?)```", content))
    seq_semi = 0
    lit_nl = 0
    for m in mermaids:
        body = m.group(1)
        mlines = [l.strip() for l in body.splitlines() if l.strip() and not l.strip().startswith("%%")]
        mtype = mlines[0].split()[0] if mlines else ""
        if mtype == "sequenceDiagram":
            seq_semi += sum(1 for l in mlines[1:] if ";" in l)
        lit_nl += sum(1 for l in mlines if "\\n" in l)
    if seq_semi:
        warnings.append(f"mermaid seq-semicolon={seq_semi}")
    if lit_nl:
        warnings.append(f"mermaid literal-\\n={lit_nl}")

    # 3. Residual LaTeX outside code blocks
    no_code = re.sub(r"```[\s\S]*?```", "", content)
    no_code = re.sub(r"`[^`\n]+`", "", no_code)
    dollars = re.findall(r"\$[^\$\n]{1,60}\$", no_code)
    if dollars:
        warnings.append(f"latex-dollars={len(dollars)}")

    # 4. Table column parity
    in_fence = False
    expected_cols = None
    bad_tables = 0
    for ln in lines:
        st = ln.strip()
        if st.startswith("```"):
            in_fence = not in_fence
            expected_cols = None
            continue
        if in_fence:
            continue
        if st.startswith("|") and st.endswith("|"):
            cols = len(re.findall(r"(?<!\\)\|", st)) - 1
            if expected_cols is None:
                expected_cols = cols
            elif cols != expected_cols:
                bad_tables += 1
        else:
            expected_cols = None
    if bad_tables:
        warnings.append(f"table-col-mismatch={bad_tables}")

    return len(mermaids), warnings


def build():
    dir_path = os.path.dirname(os.path.abspath(__file__))

    part_files = [
        ("part01", "PART 01. 소프트웨어 개발", "01_소프트웨어_개발.md", "CS 전공 커리큘럼, 소프트웨어 개발의 본질, SDLC 7단계, 엔지니어 성장 로드맵 및 AI 시대 에이전틱 코딩 역량"),
        ("part02", "PART 02. 소프트웨어의 종류와 특징", "02_소프트웨어의_종류와_특징.md", "시스템·임베디드·미들웨어 계층, 웹/앱/네이티브/하이브리드·KMP 아키텍처, 프론트-백엔드 협업 및 PWA"),
        ("part03", "PART 03. 개발 언어 및 프레임워크", "03_개발_언어_및_프레임워크.md", "AOT/JIT/인터프리터, C/C++ 메모리·vtable, 객체지향 SOLID, JVM, React Fiber, 동시성 모델, Python/TS, npm, GC"),
        ("part04", "PART 04. 개발 필수 지식", "04_개발_필수_지식.md", "자료구조·해시·Trie·LRU, 핵심 용어 계층, OpenAPI & RESTful, 동기/비동기·CORS, JSON/Protobuf, SSE/Webhook, 알고리즘"),
        ("part05", "PART 05. 소프트웨어 공학", "05_소프트웨어_공학.md", "방법론 진화·기술부채, 응집/결합도, 애자일, SRE·DevOps·플랫폼 엔지니어링, CI/CD·DevSecOps, DDD·클린 아키텍처, 테스트, Git"),
        ("part06", "PART 06. 컴퓨터 구조와 운영체제", "06_컴퓨터_구조와_운영체제.md", "파이프라이닝·분기예측, NVMe·MESI 캐시·거짓공유, 가상메모리·CoW·OOM, CFS 스케줄링, 커널·Zero-Copy, IPC, CAS·데드락, 64비트"),
        ("part07", "PART 07. 데이터베이스 기술", "07_데이터베이스_기술.md", "옵티마이저·InnoDB vs PostgreSQL, ERD·UUID v7, ACID·MVCC·락, B+Tree·EXPLAIN·벡터 인덱스, HikariCP·N+1, NoSQL·NewSQL·샤딩, 정규화, 백업·Online DDL"),
        ("part08", "PART 08. 네트워크 기술", "08_네트워크_기술.md", "TCP 혼잡제어·TIME_WAIT, DNS·GSLB, Nginx Event-Driven, HTTP/1.1~3·TLS 1.3, 브라우저 렌더링, OAuth2·Passkey, CIDR/NAT, epoll/io_uring, 제로트러스트, WebSocket"),
        ("part09", "PART 09. 아키텍처", "09_아키텍처.md", "1,000만 사용자 아키텍처 진화·용량산정, 스타벅스 분산 시스템 비유, Redis 캐시 방어·분산 락, MSA·Outbox·CQRS, 무중단 배포·Expand/Contract, API Gateway, SRE 장애대응"),
        ("part10", "PART 10. 클라우드, 빅데이터, AI", "10_클라우드_빅데이터_인공지능.md", "Nitro·FinOps·AWS VPC/IAM/S3, 서버리스, 리눅스 컨테이너 커널·멀티스테이지 Docker·K8s, 레이크하우스·Modern Data Stack, 추론형 LLM·Context Engineering·Advanced RAG·MCP·vLLM"),
    ]

    book_data = []
    total_chars = 0
    total_lines = 0
    total_bytes = 0
    total_sections = 0
    total_mermaids = 0
    all_warnings = []

    full_book_path = os.path.join(dir_path, "full_book.md")
    with open(full_book_path, "w", encoding="utf-8") as full_out:
        full_out.write("# 📖 소프트웨어 엔지니어링 올인원 (Software Engineering All-in-One)\n\n")
        full_out.write("> 컴퓨터 기초 원리부터 최신 클라우드·인공지능 아키텍처까지, 단 1권으로 완성하는 개발자 필독서 (v3.0 마스터 완결판)\n\n")
        full_out.write("---\n\n")
        full_out.write("## 📑 전체 목차 (Table of Contents)\n\n")
        for pid, title, fname, desc in part_files:
            full_out.write(f"- **{title}**: [{fname}]({fname}) — *{desc}*\n")
        full_out.write("\n---\n\n")

        for pid, title, fname, desc in part_files:
            fpath = os.path.join(dir_path, fname)
            if not os.path.exists(fpath):
                print(f"Warning: File {fname} not found!")
                continue

            with open(fpath, "r", encoding="utf-8") as f:
                content = f.read()

            sections = extract_h2_sections(content)
            lines = content.splitlines()
            m_count, warns = audit_markdown(fname, content)
            if warns:
                all_warnings.append((fname, warns))

            bsize = os.path.getsize(fpath)
            reading_min = max(5, round(len(content) / 1800))

            total_chars += len(content)
            total_lines += len(lines)
            total_bytes += bsize
            total_sections += len(sections)
            total_mermaids += m_count

            warn_str = f" | WARN: {', '.join(warns)}" if warns else " | CLEAN"
            print(
                f"[{pid.upper()}] {fname:28} : {len(lines):5,}L | {len(content):7,}c | {len(sections):2} H2 | {m_count:2} mermaid | ~{reading_min}m{warn_str}"
            )

            book_data.append(
                {
                    "id": pid,
                    "title": title,
                    "filename": fname,
                    "description": desc,
                    "sectionCount": len(sections),
                    "charCount": len(content),
                    "readingMinutes": reading_min,
                    "sections": sections,
                    "content": content,
                }
            )

            full_out.write("\n\n---\n\n")
            full_out.write(content)
            full_out.write("\n\n")

    out_js = os.path.join(dir_path, "book-data.js")
    with open(out_js, "w", encoding="utf-8") as f:
        f.write("// Auto-generated book data for mobile & desktop reader (v3.0)\n")
        f.write("window.BOOK_METADATA = {\n")
        f.write('  title: "소프트웨어 엔지니어링 올인원",\n')
        f.write('  subtitle: "컴퓨터 기초 원리부터 최신 클라우드·인공지능 아키텍처까지 (v3.0 마스터 완결판)",\n')
        f.write(f"  totalParts: {len(book_data)},\n")
        f.write(f"  totalSections: {total_sections},\n")
        f.write(f"  totalLines: {total_lines},\n")
        f.write(f"  totalChars: {total_chars},\n")
        f.write(f"  totalMermaids: {total_mermaids}\n")
        f.write("};\n\n")
        f.write("window.BOOK_DATA = " + json.dumps(book_data, ensure_ascii=False) + ";\n")

    print("=" * 92)
    print(
        f"TOTAL ACROSS 10 PARTS : {total_lines:,} lines | {total_chars:,} chars | {total_bytes:,} bytes | {total_sections} H2 sections | {total_mermaids} Mermaid diagrams"
    )
    print(f"full_book.md size     : {os.path.getsize(full_book_path):,} bytes")
    print(f"book-data.js size     : {os.path.getsize(out_js):,} bytes")
    if all_warnings:
        print(f"AUDIT WARNINGS        : {len(all_warnings)} file(s) need attention!")
    else:
        print("AUDIT STATUS          : 100% CLEAN (0 warnings across all 10 chapters!)")
    print("=" * 92)


if __name__ == "__main__":
    build()
