#!/usr/bin/env python3
"""sitemap.xml 의 lastmod 를 실제 파일 수정 이력에 맞춘다.

각 <loc> 에 대해 그 파일의 마지막 git 커밋 날짜(`git log` 1회 스캔)를 쓰고, 아직
커밋되지 않은 변경이 있으면 오늘 날짜를 쓴다. sitemap 의 주석·순서·다른 태그는 그대로 둔다.

    python3 audit/gen_sitemap_lastmod.py            # 갱신(쓰기)
    python3 audit/gen_sitemap_lastmod.py --check    # 드리프트만 보고(항상 exit 0)
    python3 audit/gen_sitemap_lastmod.py --check --strict   # 드리프트 있으면 exit 1
"""
from __future__ import annotations

import argparse
import datetime
import os
import re
import subprocess
import sys
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITEMAP = os.path.join(ROOT, "sitemap.xml")


def commit_dates():
    """{path: 마지막 커밋 날짜} — git log 를 한 번만 돌린다(최신 커밋이 먼저 나온다)."""
    out = subprocess.run(["git", "log", "--pretty=format:\x01%cs", "--name-only"],
                         cwd=ROOT, capture_output=True, text=True)
    dates = {}
    if out.returncode != 0:
        return dates
    current = None
    for line in out.stdout.splitlines():
        if line.startswith("\x01"):
            current = line[1:].strip()
        elif line.strip() and current:
            dates.setdefault(line.strip(), current)
    return dates


def dirty_paths():
    out = subprocess.run(["git", "status", "--porcelain"], cwd=ROOT,
                         capture_output=True, text=True)
    dirty = set()
    for line in out.stdout.splitlines():
        if len(line) > 3:
            dirty.add(line[3:].strip().strip('"'))
    return dirty


def file_for_loc(loc):
    path = urlparse(loc).path or "/"
    return "index.html" if path == "/" else path.lstrip("/")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="드리프트만 보고")
    ap.add_argument("--strict", action="store_true", help="드리프트가 있으면 exit 1")
    args = ap.parse_args()

    today = datetime.date.today().isoformat()
    dates = commit_dates()
    dirty = dirty_paths()
    text = open(SITEMAP, encoding="utf-8").read()
    drift, updated, unknown, missing = [], 0, [], []

    def repl(match):
        nonlocal updated
        block = match.group(0)
        loc = re.search(r"<loc>\s*([^<]+?)\s*</loc>", block)
        if not loc:
            return block
        rel = file_for_loc(loc.group(1))
        if not os.path.exists(os.path.join(ROOT, rel)):
            missing.append(loc.group(1))
            return block
        want = dates.get(rel, today)
        if rel not in dates:
            unknown.append(rel)
        if rel in dirty:
            want = max(want, today)
        cur = re.search(r"<lastmod>\s*([^<]*?)\s*</lastmod>", block)
        if cur and cur.group(1) == want:
            return block
        drift.append((rel, cur.group(1) if cur else None, want))
        if args.check:
            return block
        updated += 1
        if cur:
            return block.replace(cur.group(0), "<lastmod>%s</lastmod>" % want)
        return re.sub(r"(<loc>[^<]*</loc>)", r"\1\n    <lastmod>%s</lastmod>" % want, block)

    new_text = re.sub(r"<url>.*?</url>", repl, text, flags=re.S)

    for m in missing:
        print(f"ERROR sitemap URL의 파일이 없음: {m}", file=sys.stderr)

    if args.check:
        for rel, old, want in drift[:40]:
            print(f"DRIFT {rel}: {old} -> {want}")
        if len(drift) > 40:
            print(f"DRIFT ... 외 {len(drift) - 40}건")
        print(f"sitemap lastmod 드리프트 {len(drift)}건 / URL "
              f"{len(re.findall(r'<loc>', text))}개")
        sys.exit(1 if (drift and args.strict) or missing else 0)

    if new_text != text:
        with open(SITEMAP, "w", encoding="utf-8") as fh:
            fh.write(new_text)
    print(f"lastmod 갱신 {updated}건 / URL {len(re.findall(r'<loc>', new_text))}개"
          + (f" / 변경 없음 {len(re.findall(r'<lastmod>', new_text)) - updated}건"
             if updated else ""))
    if unknown:
        print(f"git 이력 없는 파일 {len(unknown)}건 → 오늘 날짜 사용: {unknown[:5]}")
    sys.exit(1 if missing else 0)


if __name__ == "__main__":
    main()
