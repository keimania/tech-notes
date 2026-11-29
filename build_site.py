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


def build_search_chunks(part_id: str, part_idx: int, part_title: str, content: str):
    """Split part content by H2/H3 outside code fences for fast client-side section search."""
    chunks = []
    lines = content.splitlines()
    in_fence = False
    heading_idx = 0
    cur_title = part_title
    cur_hid = ""
    cur_buf = []

    def flush():
        text = "\n".join(cur_buf).strip()
        if not text and not cur_title:
            return
        # Compact whitespace for lean search index
        compact = re.sub(r"\s+", " ", text)
        chunks.append(
            {
                "p": part_idx,
                "id": part_id,
                "h": cur_hid,
                "t": cur_title,
                "b": compact,
            }
        )

    for ln in lines:
        st = ln.strip()
        if st.startswith("```"):
            in_fence = not in_fence
            cur_buf.append(ln)
            continue
        if not in_fence and re.match(r"^#{2,3}\s+", st):
            if cur_buf:
                flush()
            heading_idx += 1
            cur_title = re.sub(r"^#{2,3}\s+", "", st).strip()
            cur_hid = f"sec-{heading_idx}"
            cur_buf = []
        else:
            cur_buf.append(ln)
    if cur_buf:
        flush()
    return chunks


def audit_markdown(fname: str, content: str):
    """Run automated quality checks on each chapter."""
    warnings = []
    lines = content.splitlines()

    # 1. Balanced code fences & no mid-line inline triple backticks (allow blockquote-nested > ```)
    fence_count = sum(1 for ln in lines if ln.strip().startswith("```"))
    if fence_count % 2 != 0:
        warnings.append(f"UNBALANCED CODE FENCES ({fence_count})")
    inline_tri = sum(
        1
        for ln in lines
        if "```" in ln and not ln.strip().startswith("```") and not re.match(r"^>\s*```", ln.strip())
    )
    if inline_tri:
        warnings.append(f"inline-triple-backtick={inline_tri}")

    # 2. Mermaid checks (line-anchored fenced blocks only)
    mermaids = list(re.finditer(r"^```mermaid[ \t]*\r?\n([\s\S]*?)^```[ \t]*$", content, re.MULTILINE))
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
    no_code = re.sub(r"^```[^\n]*\r?\n[\s\S]*?^```[ \t]*$", "", content, flags=re.MULTILINE)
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
    data_dir = os.path.join(dir_path, "data")
    os.makedirs(data_dir, exist_ok=True)

    part_files = [
        ("part01", "PART 01. 소프트웨어 개발", "01_소프트웨어_개발.md", "CS 커리큘럼·개발 환경, FSM 도메인·RFC 설계서, SDLC·장애 소통, PR 리뷰, AI 에이전틱 캡스톤"),
        ("part02", "PART 02. 소프트웨어의 종류와 특징", "02_소프트웨어의_종류와_특징.md", "시스템·eBPF·Wasm 실전 코드, iOS/Android WebView 브릿지·KMP, Contract-First, Streaming SSR·CWV, PWA Push"),
        ("part03", "PART 03. 개발 언어 및 프레임워크", "03_개발_언어_및_프레임워크.md", "5대 언어 병렬 비교, C/C++ 메모리, SOLID, Java LTS·JMM, React 19·상태관리, 모바일 MVI, Rust, TypeScript 고급, GC 로그"),
        ("part04", "PART 04. 개발 필수 지식", "04_개발_필수_지식.md", "자료구조·Skip List·Union-Find·LRU, GoF 패턴, OpenAPI·GraphQL DataLoader·gRPC, 동시성 풀·SWR, Protobuf/Avro/Arrow, 알고리즘"),
        ("part05", "PART 05. 소프트웨어 공학", "05_소프트웨어_공학.md", "SPACE/DevEx, 디자인시스템·MFE, 애자일 스케일링, SRE Burn-Rate·Terraform, Argo Rollouts 카나리, CQRS/ES, 변이테스트·Playwright, Git"),
        ("part06", "PART 06. 컴퓨터 구조와 운영체제", "06_컴퓨터_구조와_운영체제.md", "가상화·MicroVM, 파이프라이닝, NVMe·CXL, MESI·OOM·mmap, EEVDF/CFS·NUMA, ext4/ZFS, ELF/PLT·`/proc`, SO_REUSEPORT·CAS, SIMD"),
        ("part07", "PART 07. 데이터베이스 기술", "07_데이터베이스_기술.md", "OLTP/OLAP·TSDB, ERD·UUID v7, ACID·InnoDB 내구성·PostgreSQL Vacuum/XID, EXPLAIN 튜닝·pgvector, HikariCP·N+1, NoSQL 4대 실전 쿼리, DBA 치트시트"),
        ("part08", "PART 08. 네트워크 기술", "08_네트워크_기술.md", "sysctl 튜닝, DNSSEC/DoH/dig, Nginx·Origin Shield/Vary, HTTP/3 QUIC Migration, TLS 1.3, OAuth2/JWKS/PASETO, BGP/DSR, Reactor/io_uring, WebSocket/WebTransport"),
        ("part09", "PART 09. 아키텍처", "09_아키텍처.md", "C4 모델·1,000만 아키텍처, 스타벅스 Redis ZSET 대기열 코드, Redis 분산 락·펜싱 토큰, OpenTelemetry Trace, Envoy/SCG Gateway, Load Shedding·SEV 런북"),
        ("part10", "PART 10. 클라우드, 빅데이터, AI", "10_클라우드_빅데이터_인공지능.md", "Terraform IaC·12-Factor, SaaS 멀티테넌시 RLS, AWS/GCP/Azure 대조, Lambda SQS, Docker/K8s QoS·Karpenter, Iceberg·추천/A-B 테스트, MoE·Speculative Decoding·MCP 에이전트"),
    ]

    book_data = []
    manifest_parts = []
    search_index = []
    total_chars = 0
    total_lines = 0
    total_bytes = 0
    total_sections = 0
    total_mermaids = 0
    all_warnings = []

    full_book_path = os.path.join(dir_path, "full_book.md")
    with open(full_book_path, "w", encoding="utf-8") as full_out:
        full_out.write("# 📖 소프트웨어 엔지니어링 올인원 (Software Engineering All-in-One)\n\n")
        full_out.write("> 컴퓨터 기초 원리부터 최신 클라우드·인공지능 아키텍처까지, 단 1권으로 완성하는 개발자 필독서 (v4.0 최종 레퍼런스 완결판)\n\n")
        full_out.write("---\n\n")
        full_out.write("## 📑 전체 목차 (Table of Contents)\n\n")
        for pid, title, fname, desc in part_files:
            full_out.write(f"- **{title}**: [{fname}]({fname}) — *{desc}*\n")
        full_out.write("\n---\n\n")

        for idx, (pid, title, fname, desc) in enumerate(part_files):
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

            part_meta = {
                "id": pid,
                "title": title,
                "filename": fname,
                "description": desc,
                "sectionCount": len(sections),
                "charCount": len(content),
                "readingMinutes": reading_min,
                "sections": sections,
            }
            manifest_parts.append(part_meta)

            part_full = dict(part_meta, content=content)
            book_data.append(part_full)

            # Write individual lazy-loaded JSON chunk for fast mobile loading
            part_json_path = os.path.join(data_dir, f"{pid}.json")
            with open(part_json_path, "w", encoding="utf-8") as pf:
                json.dump(part_full, pf, ensure_ascii=False)

            # Collect section-level search index chunks
            search_index.extend(build_search_chunks(pid, idx, title, content))

            full_out.write("\n\n---\n\n")
            full_out.write(content)
            full_out.write("\n\n")

    metadata = {
        "title": "소프트웨어 엔지니어링 올인원",
        "subtitle": "컴퓨터 기초 원리부터 최신 클라우드·인공지능 아키텍처까지 (v4.0 최종 레퍼런스 완결판)",
        "version": "4.0",
        "totalParts": len(book_data),
        "totalSections": total_sections,
        "totalLines": total_lines,
        "totalChars": total_chars,
        "totalMermaids": total_mermaids,
    }

    # 1. Lightweight manifest.js (~15 KB) for instant initial page load on mobile!
    manifest_js_path = os.path.join(data_dir, "manifest.js")
    with open(manifest_js_path, "w", encoding="utf-8") as mf:
        mf.write("// Lightweight manifest for instant mobile First Paint (v4.0)\n")
        mf.write("window.BOOK_METADATA = " + json.dumps(metadata, ensure_ascii=False) + ";\n")
        mf.write("window.BOOK_MANIFEST = " + json.dumps(manifest_parts, ensure_ascii=False) + ";\n")

    # 2. Lazy-loaded search-index.json for instant full-text search
    search_json_path = os.path.join(data_dir, "search-index.json")
    with open(search_json_path, "w", encoding="utf-8") as sf:
        json.dump(search_index, sf, ensure_ascii=False)

    # 3. Monolithic book-data.js preserved as local file:// offline fallback
    out_js = os.path.join(dir_path, "book-data.js")
    with open(out_js, "w", encoding="utf-8") as f:
        f.write("// Full fallback bundle for local file:// access (v4.0)\n")
        f.write("window.BOOK_METADATA = " + json.dumps(metadata, ensure_ascii=False) + ";\n")
        f.write("window.BOOK_DATA = " + json.dumps(book_data, ensure_ascii=False) + ";\n")

    print("=" * 94)
    print(
        f"TOTAL ACROSS 10 PARTS : {total_lines:,} lines | {total_chars:,} chars | {total_bytes:,} bytes | {total_sections} H2 sections | {total_mermaids} Mermaid diagrams"
    )
    print(f"data/manifest.js      : {os.path.getsize(manifest_js_path):,} bytes (instant mobile initial JS!)")
    print(f"data/search-index.json: {os.path.getsize(search_json_path):,} bytes ({len(search_index)} searchable sections)")
    print(f"full_book.md size     : {os.path.getsize(full_book_path):,} bytes")
    print(f"book-data.js size     : {os.path.getsize(out_js):,} bytes (file:// fallback)")
    if all_warnings:
        print(f"AUDIT WARNINGS        : {len(all_warnings)} file(s) need attention!")
    else:
        print("AUDIT STATUS          : 100% CLEAN (0 warnings across all 10 chapters!)")
    print("=" * 94)


if __name__ == "__main__":
    build()
