#!/usr/bin/env python3
"""modoo-tool(모두허브) 정적 무결성 검사 — CI에서 push/PR마다 실행.

검사 항목
 1. 내부 링크·리소스(CSS/JS/이미지)·앵커 대상 존재
 2. sitemap.xml ↔ 실제 배포 HTML 집합 일치(+ lastmod 형식·noindex URL·스텁 제외)
 3. JSON-LD 파싱과 BreadcrumbList/FAQPage/ItemList 스펙 검사
 4. 카테고리 11개 허브 ↔ related.js CATEGORY_MAP 개수·링크 일치
 5. title/description 중복, canonical 자기참조, hreflang 상호참조
 6. 배포 금지 내부 문서(CLAUDE.md·audit/** 등) 노출 여부, robots.txt 차단
 7. 폰트 슬라이스(fonts.css unicode-range)가 페이지 문자를 덮는지

사용:
    python3 audit/verify_site.py              # 오류 있으면 exit 1
    python3 audit/verify_site.py --verbose    # 경고 전부 출력
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from html.parser import HTMLParser
from urllib.parse import urldefrag, urljoin, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://modoohub.com"
SKIP_DIRS_ALWAYS = {".git", "node_modules", ".serena", "__pycache__"}
# CATEGORY_MAP에는 대표 페이지로 canonical 통합된 noindex 중복 도구 7개가 함께 있다.
# 노출 도구 = 319 - 7 = 312. (2026-12-20 기준)
TOTAL_TOOL_ENTRIES = 319
HIDDEN_INTEGRATED = {
    "apr-calculator", "emi-calculator", "gst-calculator", "loan-payoff-calculator",
    "salary-per-hour-calculator", "salary-reverse", "sip-calculator",
}
VISIBLE_TOOLS = TOTAL_TOOL_ENTRIES - len(HIDDEN_INTEGRATED)
# 노출 도구 슬러그 → 영문 정적 도구 파일명(확장자 제외).
# loan-calc의 영문 쌍은 기존 loan-calculator-en.html이고, loan-calculator-en은 자기 자신이 영문판이다.
EN_TOOL_EXCEPTIONS = {"loan-calc": "loan-calculator-en", "loan-calculator-en": "loan-calculator-en"}


def en_tool_file(slug):
    return EN_TOOL_EXCEPTIONS.get(slug) or (slug + "-en")

errors: list[str] = []
warnings: list[str] = []


def err(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


# --------------------------------------------------------------------------- #
# HTML 파싱
# --------------------------------------------------------------------------- #
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tags = []            # (tag, {attr: value})
        self.ids = set()
        self.text_parts = []
        self.jsonld = []
        self._stack = []          # 열린 태그 이름
        self._in_script = None
        self._buf = []
        self._skip_depth = 0

    def handle_starttag(self, tag, attrs):
        d = {k: (v if v is not None else "") for k, v in attrs}
        self.tags.append((tag, d))
        if d.get("id"):
            self.ids.add(d["id"])
        if tag == "a" and d.get("name"):
            self.ids.add(d["name"])
        if tag in ("script", "style"):
            self._stack.append(tag)
            if tag == "script":
                self._in_script = d.get("type", "")
                self._buf = []
            else:
                self._skip_depth += 1
        elif tag in ("textarea",):
            self._skip_depth += 1

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag in ("script", "style", "textarea"):
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self._stack:
            while self._stack:
                top = self._stack.pop()
                if top == "script":
                    if self._in_script is not None:
                        body = "".join(self._buf)
                        if "ld+json" in (self._in_script or ""):
                            self.jsonld.append(body)
                        self._in_script = None
                        self._buf = []
                else:
                    self._skip_depth = max(0, self._skip_depth - 1)
                if top == tag:
                    break
        elif tag == "textarea":
            self._skip_depth = max(0, self._skip_depth - 1)

    def handle_data(self, data):
        if self._in_script is not None:
            self._buf.append(data)
        elif self._skip_depth == 0:
            self.text_parts.append(data)

    @property
    def text(self):
        return " ".join(self.text_parts)


def parse_page(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        raw = fh.read()
    p = Page()
    p.feed(raw)
    p.raw = raw
    return p


# --------------------------------------------------------------------------- #
# 파일 집합
# --------------------------------------------------------------------------- #
def read_excludes():
    cfg = os.path.join(ROOT, "_config.yml")
    excluded = set()
    if not os.path.exists(cfg):
        return excluded
    in_exclude = False
    for line in open(cfg, encoding="utf-8"):
        s = line.strip()
        if s.startswith("exclude:"):
            in_exclude = True
            continue
        if in_exclude:
            if s.startswith("- "):
                excluded.add(s[2:].strip().strip("'\"").rstrip("/"))
            elif s and not s.startswith("#"):
                in_exclude = False
    return excluded


def deploy_files(excludes):
    """GitHub Pages(Jekyll)가 실제로 서빙하는 파일 경로 집합(레포 루트 기준, / 시작)."""
    served = set()
    for base, dirs, files in os.walk(ROOT):
        rel_base = os.path.relpath(base, ROOT)
        rel_base = "" if rel_base == "." else rel_base.replace(os.sep, "/")
        top = rel_base.split("/")[0]
        if top in SKIP_DIRS_ALWAYS:
            dirs[:] = []
            continue
        dirs[:] = [d for d in dirs
                   if d not in SKIP_DIRS_ALWAYS and not d.startswith(".")]
        pruned = []
        for d in dirs:
            rel = f"{rel_base}/{d}" if rel_base else d
            if rel in excludes or d in excludes:
                continue
            pruned.append(d)
        dirs[:] = pruned
        for name in files:
            rel = f"{rel_base}/{name}" if rel_base else name
            if name.startswith("_") or name.startswith("."):
                continue
            if rel in excludes:
                continue
            served.add("/" + rel)
    return served


def html_pages(served):
    return sorted(p for p in served if p.endswith(".html"))


# --------------------------------------------------------------------------- #
# 1. 링크·리소스·앵커
# --------------------------------------------------------------------------- #
LINK_ATTRS = {"a": "href", "link": "href", "script": "src", "img": "src",
              "source": "src", "iframe": "src", "video": "src", "audio": "src",
              "form": "action"}


def resolve(target, page_url, served):
    """사이트 내 경로 문자열 → 서빙 경로(존재하는 것) 또는 None."""
    if target in served:
        return target
    if target.endswith("/"):
        cand = target + "index.html"
        return cand if cand in served else None
    if "." not in os.path.basename(target):
        for suffix in (".html", "/index.html"):
            cand = target + suffix
            if cand in served:
                return cand
    return None


def to_site_path(href, page_path):
    page_url = SITE + page_path
    absolute = urljoin(page_url, href)
    parsed = urlparse(absolute)
    if parsed.netloc and parsed.netloc not in ("modoohub.com", "www.modoohub.com"):
        return None, ""
    path = parsed.path or "/"
    return path, parsed.fragment


def check_links(pages, served, strict_anchors=True):
    page_map = {p: parse_page(os.path.join(ROOT, p.lstrip("/"))) for p in pages}
    broken = 0
    anchor_missing = 0
    for path, page in page_map.items():
        for tag, attrs in page.tags:
            attr = LINK_ATTRS.get(tag)
            if not attr or attr not in attrs:
                continue
            href = attrs[attr].strip()
            if not href or href.startswith(("mailto:", "tel:", "javascript:", "data:")):
                continue
            if href.startswith("#"):
                target_path, frag = path, href[1:]
                if frag and frag != "top" and frag not in page.ids \
                        and frag not in page.raw:
                    anchor_missing += 1
                    warn(f"앵커 대상 없음(동일 페이지): {path} → #{frag}")
                continue
            if href.startswith(("blob:", "filesystem:")) or re.match(
                    r"https?://(?:localhost|127\.0\.0\.1)(?::\d+)?(?:/|$)", href):
                broken += 1
                err(f"런타임 전용 URL이 정적 HTML에 박힘: {path} → {href[:80]}")
                continue
            if href.startswith(("http://", "https://")) and "modoohub.com" not in href:
                continue
            target_path, frag = to_site_path(href, path)
            if target_path is None:
                continue
            resolved = resolve(target_path, path, served)
            if resolved is None:
                broken += 1
                err(f"깨진 내부 링크: {path} → {href}")
                continue
            if frag and resolved.endswith(".html") and resolved in page_map:
                tp = page_map[resolved]
                if frag not in tp.ids and frag not in tp.raw:
                    anchor_missing += 1
                    if strict_anchors:
                        err(f"앵커 대상 없음: {path} → {href}")
                    else:
                        warn(f"앵커 대상 없음: {path} → {href}")
        # srcset
        for tag, attrs in page.tags:
            if "srcset" in attrs:
                for part in attrs["srcset"].split(","):
                    url = part.strip().split(" ")[0]
                    if not url or url.startswith(("data:", "http")):
                        continue
                    target_path, _ = to_site_path(url, path)
                    if target_path and resolve(target_path, path, served) is None:
                        broken += 1
                        err(f"깨진 srcset 리소스: {path} → {url}")
    print(f"[1] 링크·리소스: HTML {len(pages)}개 / 깨짐 {broken} / 앵커 누락 {anchor_missing}")


def check_css_urls(served):
    bad = 0
    for path in sorted(p for p in served if p.endswith(".css")):
        css = open(os.path.join(ROOT, path.lstrip("/")), encoding="utf-8",
                   errors="replace").read()
        for m in re.finditer(r"url\(\s*['\"]?(/[^'\")]+)['\"]?\s*\)", css):
            ref = m.group(1)
            if resolve(ref, path, served) is None:
                bad += 1
                err(f"CSS url() 대상 없음: {path} → {ref}")
    print(f"[1b] CSS url(): 깨짐 {bad}")


# --------------------------------------------------------------------------- #
# 2. sitemap
# --------------------------------------------------------------------------- #
def parse_sitemap():
    path = os.path.join(ROOT, "sitemap.xml")
    out = []
    tree = ET.parse(path)
    ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
    for url in tree.getroot().findall(f"{ns}url"):
        loc = url.findtext(f"{ns}loc", "").strip()
        lastmod = url.findtext(f"{ns}lastmod", "").strip()
        out.append({"loc": loc, "lastmod": lastmod})
    return out


def check_sitemap(pages, served, page_map):
    entries = parse_sitemap()
    locs = [e["loc"] for e in entries]
    dup = [u for u, c in Counter(locs).items() if c > 1]
    for u in dup:
        err(f"sitemap 중복 URL: {u}")

    def site_path(loc):
        p = urlparse(loc).path or "/"
        return "/index.html" if p == "/" else p

    in_sitemap = {site_path(u) for u in locs}
    noindex = {p for p, pg in page_map.items()
               if any(t == "meta" and a.get("name", "").lower() == "robots"
                      and "noindex" in a.get("content", "").lower()
                      for t, a in pg.tags)}
    expect = {p for p in pages if p not in noindex and p != "/404.html"
              and not re.match(r"/naver[0-9a-f]+\.html$", p)}
    missing = sorted(expect - in_sitemap)
    extra = sorted(in_sitemap - expect)
    for p in missing[:20]:
        err(f"sitemap 누락: {p}")
    if len(missing) > 20:
        err(f"sitemap 누락 {len(missing)}건(상위 20건만 표시)")
    for p in extra[:20]:
        err(f"sitemap에 있으나 색인 대상 아님: {p}")
    if len(extra) > 20:
        err(f"sitemap 초과 {len(extra)}건(상위 20건만 표시)")
    for e in entries:
        # lastmod는 sitemap 스펙상 선택 사항이다. 없는 것은 날짜를 주장하지
        # 않는 것이며 날짜를 지어내는 것보다 낫다. 있는 경우에만 형식을 검사한다.
        if e["lastmod"] and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", e["lastmod"]):
            err(f"sitemap lastmod 형식 오류: {e['loc']} ({e['lastmod']!r})")
    print(f"[2] sitemap: {len(entries)} URL / 누락 {len(missing)} / 초과 {len(extra)} "
          f"/ noindex {len(noindex)}")
    return entries


# --------------------------------------------------------------------------- #
# 3. JSON-LD
# --------------------------------------------------------------------------- #
def walk(node):
    if isinstance(node, dict):
        yield node
        for v in node.values():
            yield from walk(v)
    elif isinstance(node, list):
        for v in node:
            yield from walk(v)


def check_jsonld(page_map):
    bad = 0
    crumbs = 0
    faqs = 0
    lists = 0
    for path, page in page_map.items():
        for block in page.jsonld:
            try:
                data = json.loads(block)
            except json.JSONDecodeError as exc:
                bad += 1
                err(f"JSON-LD 파싱 실패: {path} ({exc})")
                continue
            for node in walk(data):
                t = node.get("@type")
                types = t if isinstance(t, list) else [t]
                if "BreadcrumbList" in types:
                    crumbs += 1
                    items = node.get("itemListElement") or []
                    if not isinstance(items, list) or not items:
                        err(f"BreadcrumbList itemListElement 없음: {path}")
                        continue
                    for i, item in enumerate(items, start=1):
                        if item.get("position") != i:
                            err(f"BreadcrumbList position 불일치: {path} "
                                f"({i}번째 → {item.get('position')})")
                        if not item.get("name"):
                            err(f"BreadcrumbList name 없음: {path}")
                        if "url" in item and "item" not in item:
                            err(f"BreadcrumbList가 item 대신 url 사용: {path}")
                        if i < len(items) and not item.get("item"):
                            err(f"BreadcrumbList item(URL) 없음: {path} pos {i}")
                elif "FAQPage" in types:
                    faqs += 1
                    ents = node.get("mainEntity") or []
                    if not ents:
                        err(f"FAQPage mainEntity 없음: {path}")
                    for q in ents:
                        if not q.get("name"):
                            err(f"FAQPage Question name 없음: {path}")
                        ans = (q.get("acceptedAnswer") or {}).get("text") or ""
                        if len(ans.strip()) < 10:
                            err(f"FAQPage Answer text 부족: {path} / {q.get('name')}")
                elif "ItemList" in types:
                    lists += 1
                    items = node.get("itemListElement") or []
                    n = node.get("numberOfItems")
                    if n is not None and n != len(items):
                        err(f"ItemList numberOfItems({n}) != 항목 수({len(items)}): {path}")
        # FAQ 본문 ↔ JSON-LD 질문 일치(경고)
        if '"FAQPage"' in page.raw:
            for q in re.findall(r'Q\.\s*([^?<>]{5,110}\?)', page.text):
                norm = lambda t: re.sub(r"\s+", " ", t.replace("\\", "")
                                        .replace("\u2019", "'").replace("\u2018", "'")
                                        .replace("\u201c", '"').replace("\u201d", '"'))
                key = norm(q).strip()[:24]
                if key and key not in norm(page.raw):
                    warn(f"FAQ 본문 질문이 JSON-LD에 없음: {path} / {key}")
    print(f"[3] JSON-LD: 파싱실패 {bad} / Breadcrumb {crumbs} / FAQ {faqs} / ItemList {lists}")


# --------------------------------------------------------------------------- #
# 4. 카테고리
# --------------------------------------------------------------------------- #
def category_map():
    raw = open(os.path.join(ROOT, "related.js"), encoding="utf-8").read()
    start = raw.find("CATEGORY_MAP = {")
    end = raw.find("};", start)
    body = raw[start:end]
    pairs = re.findall(r"'([^']+)'\s*:\s*'([^']+)'", body)
    return dict(pairs)


def item_list_urls(page):
    """JSON-LD ItemList의 itemListElement url 목록(없으면 None)."""
    for block in page.jsonld:
        try:
            data = json.loads(block)
        except json.JSONDecodeError:
            continue
        for node in walk(data):
            t = node.get("@type")
            types = t if isinstance(t, list) else [t]
            if "ItemList" in types:
                return [it.get("url", "") for it in (node.get("itemListElement") or [])]
    return None


def check_categories(pages, page_map, served):
    cmap = category_map()
    print(f"[4] CATEGORY_MAP 항목 {len(cmap)}")
    if len(cmap) != TOTAL_TOOL_ENTRIES:
        err(f"CATEGORY_MAP 항목이 {TOTAL_TOOL_ENTRIES}개가 아님: {len(cmap)}")
    by_cat = defaultdict(list)
    for slug, cat in cmap.items():
        by_cat[cat].append(slug)
        if resolve(f"/{slug}.html", "/", served) is None:
            err(f"CATEGORY_MAP 항목의 파일 없음: {slug}.html")
    # noindex+canonical 통합 페이지(중복 도구)는 허브 목록·미분류 검사에서 제외한다.
    # 이들은 실재하는 도구이지만 의도적으로 허브에서 내렸고 대표 페이지로 canonical을
    # 지정했으므로, 허브 카드 수가 CATEGORY_MAP 항목 수와 일치하지 않는 것은 정상이다.
    noindex_slugs = {
        p[1:-5] for p, pg in page_map.items()
        if p.startswith("/") and p.endswith(".html")
        and any(t == "meta" and a.get("name", "").lower() == "robots"
                and "noindex" in a.get("content", "").lower()
                for t, a in pg.tags)
    }
    integrated = noindex_slugs & set(cmap)
    if integrated != HIDDEN_INTEGRATED:
        err(f"CATEGORY_MAP 속 noindex 통합 도구가 예상과 다름: {sorted(integrated ^ HIDDEN_INTEGRATED)}")
    visible = [s for s in cmap if s not in noindex_slugs]
    if len(visible) != VISIBLE_TOOLS:
        err(f"노출 도구 수가 {VISIBLE_TOOLS}개가 아님: {len(visible)}")
    secondary = ("/index.html", "/about.html", "/contact.html", "/privacy.html",
                 "/terms.html", "/404.html")
    en_tool_files = {en_tool_file(s) for s in visible}
    ko_tool_pages = {p for p in pages
                     if p.count("/") == 1 and p not in secondary
                     and not p.endswith("-en.html")
                     and 'http-equiv="refresh"' not in page_map[p].raw
                     and not re.match(r"/naver[0-9a-f]+\.html$", p)}
    cat_files = {p for p in pages if p.startswith("/category/")}
    en_cat_files = {p for p in cat_files if p.endswith("-en.html")}
    ko_cat_files = cat_files - en_cat_files
    expected_ko_cats = {f"/category/{c}.html" for c in by_cat}
    if ko_cat_files != expected_ko_cats:
        err(f"카테고리 페이지 집합 불일치: {sorted(ko_cat_files ^ expected_ko_cats)}")
    expected_en_cats = {f"/category/{c}-en.html" for c in by_cat}
    if en_cat_files != expected_en_cats:
        err(f"영문 카테고리 허브 집합 불일치: {sorted(en_cat_files ^ expected_en_cats)}")

    # --- 한국어 허브 11개 ---
    listed = set()
    for path in sorted(ko_cat_files):
        page = page_map[path]
        cat = path.split("/")[-1][:-5]
        want = sorted(s for s in by_cat.get(cat, []) if s not in noindex_slugs)
        # 본문 카드 링크(../slug.html)
        links = set()
        for tag, attrs in page.tags:
            if tag != "a":
                continue
            m = re.fullmatch(r"\.\./([a-z0-9\-]+)\.html", attrs.get("href", ""))
            if m and m.group(1) in cmap:      # 툴 페이지만 대상(푸터·스텁 제외)
                links.add(m.group(1))
        listed |= links
        if links != set(want):
            miss = sorted(set(want) - links)
            ext = sorted(links - set(want))
            err(f"{cat}: CATEGORY_MAP {len(want)}개 vs 페이지 링크 {len(links)}개 "
                f"(누락 {miss[:6]} / 초과 {ext[:6]})")
        # ItemList numberOfItems · 표기 개수
        m = re.search(r'"numberOfItems":\s*(\d+)', page.raw)
        if not m:
            err(f"{cat}: ItemList numberOfItems 없음")
        elif int(m.group(1)) != len(want):
            err(f"{cat}: numberOfItems {m.group(1)} != CATEGORY_MAP {len(want)}")
        counts = re.findall(r"(?:도구|계산기)\s*(\d+)개", page.text) + \
                 re.findall(r"(\d+)개\s*(?:도구|계산기)", page.text)
        counts = [c for c in counts if c != "312"]
        if counts and str(len(want)) not in counts:
            err(f"{cat}: 본문 표기 {sorted(set(counts))}개 != CATEGORY_MAP {len(want)}")
        elif not counts:
            warn(f"{cat}: 본문에 'N개' 개수 표기 없음")
        if not any("BreadcrumbList" in b for b in page.jsonld):
            err(f"{cat}: BreadcrumbList 없음")
    not_listed = (ko_tool_pages - {f'/{slug}.html' for slug in listed}
                  - {f'/{s}.html' for s in noindex_slugs})
    if not_listed:
        err(f"어느 카테고리에도 없는 툴 페이지 {len(not_listed)}개: "
            f"{sorted(not_listed)[:8]}")

    # --- 영문 카테고리 허브 11개 + 영문 정적 도구 페이지 311개 ---
    en_listed = set()
    for path in sorted(en_cat_files):
        page = page_map[path]
        cat = path.split("/")[-1][:-8]          # '-en.html' 제거
        want = sorted(s for s in by_cat.get(cat, []) if s not in noindex_slugs)
        want_files = {en_tool_file(s) for s in want}
        links = set()
        ko_links = set()
        for tag, attrs in page.tags:
            if tag != "a":
                continue
            m = re.fullmatch(r"\.\./([a-z0-9\-]+)\.html", attrs.get("href", ""))
            if not m:
                continue
            slug = m.group(1)
            if slug in en_tool_files:
                links.add(slug)
            elif slug in cmap:
                ko_links.add(slug)
        if ko_links:
            err(f"{cat}-en: 영문 허브 카드가 한국어 도구 페이지를 가리킴 {sorted(ko_links)[:6]}")
        if links != want_files:
            miss = sorted(want_files - links)
            ext = sorted(links - want_files)
            err(f"{cat}-en: 영문 카드 {len(links)}개 vs 기대 {len(want_files)}개 "
                f"(누락 {miss[:6]} / 초과 {ext[:6]})")
        en_listed |= links
        m = re.search(r'"numberOfItems":\s*(\d+)', page.raw)
        if not m:
            err(f"{cat}-en: ItemList numberOfItems 없음")
        elif int(m.group(1)) != len(want):
            err(f"{cat}-en: numberOfItems {m.group(1)} != CATEGORY_MAP {len(want)}")
        urls = item_list_urls(page)
        want_urls = [f"{SITE}/{en_tool_file(s)}.html" for s in want]
        if urls is None:
            err(f"{cat}-en: ItemList 없음")
        elif sorted(urls) != sorted(want_urls):
            n_ko = sum(1 for u in urls if u.endswith(tuple(f"/{s}.html" for s in want) + ()))
            diff = len(set(want_urls) - set(urls))
            err(f"{cat}-en: ItemList URL이 영문 도구와 불일치(기대 {len(want_urls)} / 실제 {len(urls)} / 누락 {diff})")
        counts = re.findall(r"(\d+)\s*(?:tools|calculators)\b", page.text, re.I)
        counts = [c for c in counts if c != "312"]
        if counts and str(len(want)) not in counts:
            err(f"{cat}-en: 본문 표기 {sorted(set(counts))} != CATEGORY_MAP {len(want)}")
        elif not counts:
            warn(f"{cat}-en: 본문에 'N tools/calculators' 표기 없음")
        if not any("BreadcrumbList" in b for b in page.jsonld):
            err(f"{cat}-en: BreadcrumbList 없음")

    expected_en_pages = {f"/{f}.html" for f in en_tool_files}
    actual_en_pages = {p for p in pages if p.count("/") == 1 and p.endswith("-en.html")
                       and not re.match(r"/naver[0-9a-f]+\.html$", p)
                       and p not in secondary}
    if actual_en_pages != expected_en_pages:
        miss = sorted(expected_en_pages - actual_en_pages)
        ext = sorted(actual_en_pages - expected_en_pages)
        err(f"영문 도구 정적 페이지 집합 불일치(기대 {len(expected_en_pages)} / 실제 {len(actual_en_pages)}): "
            f"누락 {miss[:6]} / 초과 {ext[:6]}")
    not_en_listed = expected_en_pages - {f"/{s}.html" for s in en_listed}
    if not_en_listed:
        err(f"어느 영문 카테고리에도 없는 EN 툴 페이지 {len(not_en_listed)}개: "
            f"{sorted(not_en_listed)[:8]}")


# --------------------------------------------------------------------------- #
# 5. 메타데이터
# --------------------------------------------------------------------------- #
def meta(page, name):
    for tag, attrs in page.tags:
        if tag == "meta" and attrs.get("name", "").lower() == name:
            return attrs.get("content", "")
    return ""


def check_meta(pages, page_map):
    titles = defaultdict(list)
    descs = defaultdict(list)
    canon = defaultdict(list)
    no_title = 0

    def is_secondary(path, page):
        """리다이렉트 스텁·네이버 인증 파일은 title/canonical 중복 검사에서 제외."""
        return ('http-equiv="refresh"' in page.raw
                or re.match(r"/naver[0-9a-f]+\.html$", path) is not None)

    def is_noindex(page):
        """robots noindex 페이지(통합된 중복 도구)는 canonical 중복 검사에서 제외."""
        return any(t == "meta" and a.get("name", "").lower() == "robots"
                   and "noindex" in a.get("content", "").lower()
                   for t, a in page.tags)

    for path, page in page_map.items():
        if is_secondary(path, page):
            continue
        t = re.search(r"<title[^>]*>(.*?)</title>", page.raw, re.S)
        title = re.sub(r"\s+", " ", t.group(1)).strip() if t else ""
        if not title:
            no_title += 1
            err(f"title 없음: {path}")
        titles[title].append(path)
        d = meta(page, "description")
        if d:
            descs[d].append(path)
        for tag, attrs in page.tags:
            if tag == "link" and attrs.get("rel") == "canonical" and attrs.get("href"):
                # noindex 통합 페이지는 대표 페이지와 canonical을 공유하므로 중복 검사에서 제외
                if not is_noindex(page):
                    canon[attrs["href"]].append(path)
    for t, ps in titles.items():
        if len(ps) > 1:
            err(f"title 중복({len(ps)}): {ps[:4]} → {t[:50]}")
    for d, ps in descs.items():
        if len(ps) > 1:
            err(f"description 중복({len(ps)}): {ps[:4]}")
    for href, ps in canon.items():
        if len(ps) > 1:
            err(f"canonical 중복({len(ps)}): {ps[:4]} → {href}")
    # 자기참조 확인
    bad_self = 0
    no_og_url = 0
    bad_og_url = 0
    for path, page in page_map.items():
        hrefs = [a["href"] for tag, a in page.tags
                 if tag == "link" and a.get("rel") == "canonical"]
        if path == "/404.html" or is_secondary(path, page) or is_noindex(page):
            continue
        want = SITE + ("/" if path == "/index.html" else path)
        if not hrefs:
            err(f"canonical 없음: {path}")
        elif hrefs[0] != want:
            bad_self += 1
            warn(f"canonical 자기참조 아님: {path} → {hrefs[0]}")
        # og:url 은 canonical 과 같아야 한다(누락도 오류)
        ogurls = [a.get("content", "") for t, a in page.tags
                  if t == "meta" and a.get("property") == "og:url"]
        if not ogurls:
            no_og_url += 1
            err(f"og:url 없음: {path}")
        elif ogurls[0] != (hrefs[0] if hrefs else want):
            bad_og_url += 1
            err(f"og:url ≠ canonical: {path} → {ogurls[0]}")
    # hreflang 대상 존재
    bad_alt = 0
    for path, page in page_map.items():
        for tag, a in page.tags:
            if tag == "link" and a.get("rel") == "alternate" and a.get("hreflang") \
                    and a.get("hreflang") != "x-default":
                p = urlparse(a["href"]).path or "/"
                if resolve(p, path, set(page_map)) is None:
                    bad_alt += 1
                    err(f"hreflang 대상 없음: {path} → {a['href']}")
    print(f"[5] 메타: title 없음 {no_title} / og:url 누락 {no_og_url} / og:url≠canonical {bad_og_url} / title중복 "
          f"{sum(1 for v in titles.values() if len(v) > 1)} / canonical 비자기참조 {bad_self}"
          f" / hreflang 깨짐 {bad_alt}")


# --------------------------------------------------------------------------- #
# 6. 배포 금지 파일
# --------------------------------------------------------------------------- #
INTERNAL_DOCS = ["CLAUDE.md", "MAINTENANCE.md", "PROMOTION_PLAN.md", "REDESIGN_PLAN.md",
                 "SESSION_NOTES.md", "REFACTOR-P2A-lang-i18n.md",
                 "CONTENT_AUDIT_PROGRESS.md", "EN_TRANSLATION_PROGRESS.md",
                 "GUIDES_EXPANSION_PROGRESS.md", "tool-list.md", "audit/REPORT.md",
                 "audit/full_scan.csv", "design-mockups/DESIGN_DIRECTION.md",
                 "build-fonts.sh", "_config.yml", "_redirects"]


def check_serving(served):
    leaked = [p for p in served if p.lstrip("/") in INTERNAL_DOCS]
    for p in leaked:
        err(f"내부 문서가 배포 대상에 포함됨: {p}")
    robots = open(os.path.join(ROOT, "robots.txt"), encoding="utf-8").read()
    if "Disallow: /audit/" not in robots:
        err("robots.txt에 Audit 차단 없음")
    if not re.search(r"Disallow:\s*/\*\.md", robots):
        err("robots.txt에 *.md 차단 없음")
    print(f"[6] 배포: 서빙 파일 {len(served)} / 내부문서 노출 {len(leaked)}")


# --------------------------------------------------------------------------- #
# 7. 폰트 슬라이스 커버리지
# --------------------------------------------------------------------------- #
EMOJI_OK = [(0x1F000, 0x1FAFF), (0x2600, 0x27BF), (0xFE0F, 0xFE0F),
            (0x200D, 0x200D), (0xE000, 0xF8FF), (0xFFFD, 0xFFFD),
            (0x1F1E6, 0x1F1FF)]


def check_fonts(pages, page_map):
    css = open(os.path.join(ROOT, "fonts.css"), encoding="utf-8").read()
    faces = re.findall(r"@font-face\{([^}]*)\}", css)
    ranges = []
    files = []
    weights = set()
    for f in faces:
        if "'Noto Sans KR'" not in f:
            continue
        src = re.search(r"url\('([^']+)'\)", f)
        ur = re.search(r"unicode-range:([^;}]+)", f)
        w = re.search(r"font-weight:([^;}]+)", f)
        if src:
            files.append(src.group(1))
            fp = os.path.join(ROOT, src.group(1).lstrip("/"))
            if not os.path.exists(fp):
                err(f"폰트 파일 없음: {src.group(1)}")
            elif open(fp, "rb").read(4) != b"wOF2":
                err(f"woff2 형식 아님: {src.group(1)}")
        if w and w.group(1).strip().isdigit():
            weights.add(int(w.group(1)))
        if ur:
            for part in ur.group(1).split(","):
                m = re.fullmatch(r"U\+([0-9A-Fa-f]+)(?:-([0-9A-Fa-f]+))?",
                                 part.strip())
                if m:
                    lo = int(m.group(1), 16)
                    hi = int(m.group(2), 16) if m.group(2) else lo
                    ranges.append((lo, hi))
    if not ranges:
        err("fonts.css에 Noto Sans KR unicode-range 슬라이스 없음")
        return
    missing_weights = {400, 600, 700} - weights
    if missing_weights:
        err(f"Noto Sans KR 웨이트 누락: {sorted(missing_weights)}")
    missing = Counter()
    for path, page in page_map.items():
        for ch in set(page.raw):
            cp = ord(ch)
            if any(lo <= cp <= hi for lo, hi in ranges):
                continue
            if any(lo <= cp <= hi for lo, hi in EMOJI_OK):
                continue
            if cp < 0x20 or cp == 0xFEFF:     # 제어문자·BOM
                continue
            missing[ch] += 1
    if missing:
        warn("폰트 슬라이스에 없는 문자(시스템 폰트로 대체): "
             + " ".join(f"{c}(U+{ord(c):04X})" for c, _ in missing.most_common(12)))
    total = sum(os.path.getsize(os.path.join(ROOT, f.lstrip("/")))
                for f in files if os.path.exists(os.path.join(ROOT, f.lstrip("/"))))
    print(f"[7] 폰트: @font-face {len(files)}개 / 웨이트 {sorted(weights)} / "
          f"전체 {total/1024:.0f} KB / 미커버 문자 {len(missing)}종")


# --------------------------------------------------------------------------- #
# 8. 영문 정적 페이지 한글 잔재(허용 목록 포함)
# --------------------------------------------------------------------------- #
# 언어 전환 버튼 문구는 의도된 한국어 표시이므로 검사에서 제외한다.
EN_LANG_SWITCH_TEXT = {"🌐 한국어", "한국어", "🌐 KO"}
# 한국어 예시·용어 병기가 의도된 영문 도구(허용 목록). UI 문구는 허용하지 않는다.
# 새 용어 예시가 생기면 이유를 주석으로 함께 기록한다.
EN_EXAMPLE_SLUGS = {
    "age-calculator", "ai-email-generator", "ai-resume-generator", "ai-token-counter",
    "anagram-checker", "color-contrast-checker", "find-replace", "freelancer-rate-calculator",
    "keyword-extractor", "lorem-ipsum-generator", "markdown-chat-exporter", "ngram-analyzer",
    "regex-tester", "remove-duplicate-words", "savings-calc", "sentence-counter",
    "text-reverser", "text-similarity-checker", "unicode-converter", "unicode-inspector",
    "unit-converter", "url-decoder", "url-encoder", "word-counter", "wpm-calculator",
}
# 예시 입력 placeholder는 허용한다(언어 변환 예시).
EN_ATTR_HANGUL_ALLOW = {("unicode-converter", "placeholder"), ("unicode-inspector", "placeholder")}


def check_en_hangul(page_map):
    han = re.compile(r"[가-힣]")
    attr_hits = 0
    text_hits = 0
    for path, page in page_map.items():
        is_root_en = path.count("/") == 1 and path.endswith("-en.html")
        is_cat_en = path.startswith("/category/") and path.endswith("-en.html")
        if not (is_root_en or is_cat_en):
            continue
        slug = path.rsplit("/", 1)[-1][:-8]        # '-en.html' 제거
        for tag, attrs in page.tags:
            for a in ("aria-label", "alt", "placeholder", "title"):
                v = attrs.get(a, "")
                if han.search(v) and (slug, a) not in EN_ATTR_HANGUL_ALLOW:
                    attr_hits += 1
                    err(f"영문 페이지 속성 한글: {path} <{tag} {a}=\"{v[:30]}\">")
            if tag == "meta" and attrs.get("property") == "og:site_name" and han.search(attrs.get("content", "")):
                attr_hits += 1
                err(f"영문 페이지 og:site_name 한글: {path} → {attrs.get('content')}")
            if tag == "meta" and attrs.get("name", "").lower() == "keywords" and han.search(attrs.get("content", "")):
                attr_hits += 1
                err(f"영문 페이지 meta keywords 한글: {path}")
        if is_root_en and slug not in EN_EXAMPLE_SLUGS:
            txt = page.text
            for sw in EN_LANG_SWITCH_TEXT:
                txt = txt.replace(sw, " ")
            if han.search(txt):
                text_hits += 1
                sample = han.findall(txt)
                err(f"영문 페이지 정적 본문 한글: {path} ({len(sample)}자, 허용 목록에 없음)")
    print(f"[8] 영문 한글 잔재: 속성 {attr_hits} / 본문 {text_hits}")


# --------------------------------------------------------------------------- #
def _i18n_ko_spans(raw):
    """EN 정적 판의 _i18n = { ko:{...}, en:{...} } 중 데드 ko 블록 범위."""
    def match_brace(open_pos):
        i, depth, n = open_pos, 0, len(raw)
        while i < n:
            c = raw[i]
            if c in "\"'`":
                q = c; i += 1
                while i < n:
                    if raw[i] == "\\": i += 2; continue
                    if raw[i] == q: break
                    i += 1
            elif c == "{": depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0: return i
            i += 1
        return n - 1
    spans = []
    for m in re.finditer(r"_i18n\s*=\s*\{", raw):
        obj_open = raw.find("{", m.start())
        obj_close = match_brace(obj_open)
        mk = re.search(r"\bko\s*:\s*\{", raw[obj_open:obj_close])
        if not mk: continue
        ko_open = raw.find("{", obj_open + mk.start())
        spans.append((ko_open, match_brace(ko_open) + 1))
    return spans


EN_LINK_SKIP = {"privacy.html", "about.html", "contact.html", "terms.html",
                "guides/index.html", "index.html", "404.html", "../index.html", "/index.html", "/"}


def check_en_links(served):
    """[9] EN 정적 판(정적 HTML + _i18n.en)이 영문 쌍이 있는 KO 페이지로 링크하지 않는지."""
    leak = 0
    pat = re.compile(r'(?<![.\w$-])href=(\\?["\'])([^"\'\\?#<>\s]+?\.html)((?:[?#][^"\'\\<>]*)?)\1')
    skip_targets = {"privacy.html", "about.html", "contact.html", "terms.html",
                    "guides/index.html", "index.html", "404.html"}
    for path in sorted(served):
        if not path.endswith("-en.html"):
            continue
        rel = path.lstrip("/")
        if not (rel.count("/") == 0 or rel.startswith("category/") or rel.startswith("guides/")):
            continue
        raw = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        spans = _i18n_ko_spans(raw)
        code_spans = [(m.start(), m.end()) for m in re.finditer(r"<script\b.*?</script>|<style\b.*?</style>", raw, re.S)]
        base = os.path.dirname(rel)
        for m in pat.finditer(raw):
            if any(a <= m.start() < b for a, b in spans) or any(a <= m.start() < b for a, b in code_spans):
                continue
            h, tail = m.group(2), m.group(3) or ""
            if h.startswith(("http", "//", "/")) or "$" in h or "{" in h or "lang=" in tail:
                continue
            if h.endswith("-en.html"):
                continue
            ts = raw.rfind("<", 0, m.start()); te = raw.find(">", m.end())
            tag = raw[ts:te + 1] if ts >= 0 and te >= 0 else ""
            if any(x in tag for x in ('hreflang="ko"', "hreflang='ko'", 'lang="ko"', "lang='ko'", "lang-toggle")):
                continue
            cand = os.path.normpath(os.path.join(base, h)).replace("\\", "/")
            if cand.startswith("..") or cand == rel:
                continue
            if os.path.basename(cand) in skip_targets or cand in skip_targets:
                continue
            encand = "loan-calculator-en.html" if cand == "loan-calc.html" else cand[:-5] + "-en.html"
            if not os.path.exists(os.path.join(ROOT, encand)):
                continue
            leak += 1
            err(f"영문 페이지가 한국어 페이지로 링크(영문 쌍 존재): {rel} → {h}")
    print(f"[9] 영문→한국어 내부 링크 누수: {leak}")


def check_en_jsonld_urls(page_map):
    """[10] EN 페이지 JSON-LD의 절대 URL이 KO 페이지를 가리키지 않는지."""
    bad = 0
    for path in sorted(page_map):
        if not path.endswith("-en.html"):
            continue
        rel = path.lstrip("/")
        if not (rel.count("/") == 0 or rel.startswith("category/") or rel.startswith("guides/")):
            continue
        raw = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        for b in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', raw, re.S):
            if len(b) > 60000:
                continue
            for u in re.findall(r'https://modoohub\.com/[A-Za-z0-9_\-/]+\.html', b):
                if u.endswith("-en.html"):
                    continue
                bad += 1
                err(f"영문 페이지 JSON-LD가 한국어 URL을 가리킴: {path} → {u}")
    print(f"[10] 영문 JSON-LD 한국어 URL: {bad}")


def check_ko_webapp_lang(page_map):
    """[11] KO 색인 가능 루트 페이지의 WebApplication JSON-LD가 영문만인지."""
    bad = 0
    for path, page in sorted(page_map.items()):
        if path.endswith("-en.html") or path.count("/") != 1:
            continue
        if path == "/404.html" or re.match(r"/naver[0-9a-f]+\.html$", path):
            continue
        if any(t == "meta" and a.get("name", "").lower() == "robots" and "noindex" in a.get("content", "").lower()
               for t, a in page.tags):
            continue
        if 'http-equiv="refresh"' in page.raw:
            continue
        for b in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', page.raw, re.S):
            if len(b) > 60000 or "WebApplication" not in b:
                continue
            try:
                d = json.loads(b)
            except Exception:
                continue
            if isinstance(d, dict) and d.get("@type") == "WebApplication":
                txt = json.dumps(d, ensure_ascii=False)
                if len(txt) > 150 and not re.search(r"[가-힣]", txt):
                    bad += 1
                    err(f"KO 페이지 WebApplication 스키마가 영문만: {path}")
    print(f"[11] KO WebApplication 영문 스키마: {bad}")


LANG_ROUTE_SKIP = {"/index.html", "/about.html", "/contact.html", "/terms.html", "/privacy.html", "/404.html"}


def check_lang_route(page_map):
    """[12] hreflang 쌍(ko/en)이 있는 페이지는 브라우저 언어(navigator.language)로 언어를 바꾸지 않는다.

    Googlebot은 en-US 로케일로 렌더링하므로, KO 페이지가 navigator.language 로 영어로 전환되면
    KO/EN 두 URL 이 같은 영문 DOM 으로 렌더링돼 '중복 페이지, Google이 다른 표준 선택' 이 발생한다.
    언어는 URL(hreflang)이 결정하고, 사용자가 토글을 누른 경우(?lang=/localStorage)에만 바뀌어야 한다.
    """
    bad = 0
    for path, page in sorted(page_map.items()):
        if path in LANG_ROUTE_SKIP:
            continue
        has_alt = any(t == "link" and a.get("rel") == "alternate" and a.get("hreflang") in ("ko", "en")
                      for t, a in page.tags)
        if not has_alt:
            continue
        if "navigator.language" in page.raw:
            bad += 1
            err(f"hreflang 페이지가 브라우저 언어(navigator.language)로 자동 전환: {path}")
    print(f"[12] hreflang 페이지 브라우저-언어 자동전환: {bad}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--verbose", action="store_true")
    ap.add_argument("--no-strict-anchors", action="store_true")
    args = ap.parse_args()

    excludes = read_excludes()
    served = deploy_files(excludes)
    pages = html_pages(served)
    page_map = {p: parse_page(os.path.join(ROOT, p.lstrip("/"))) for p in pages}

    check_links(pages, served, strict_anchors=not args.no_strict_anchors)
    check_css_urls(served)
    check_sitemap(pages, served, page_map)
    check_jsonld(page_map)
    check_categories(pages, page_map, served)
    check_meta(pages, page_map)
    check_serving(served)
    check_fonts(pages, page_map)
    check_en_hangul(page_map)
    check_en_links(served)
    check_en_jsonld_urls(page_map)
    check_ko_webapp_lang(page_map)
    check_lang_route(page_map)

    print()
    for w in warnings[:400] if args.verbose else warnings[:10]:
        print("WARN ", w)
    if not args.verbose and len(warnings) > 10:
        print(f"WARN  ... 외 {len(warnings)-10}건 (--verbose로 전체 출력)")
    for e in errors[:60]:
        print("ERROR", e)
    if len(errors) > 60:
        print(f"ERROR ... 외 {len(errors)-60}건")
    print(f"\n결과: ERROR {len(errors)} / WARN {len(warnings)}")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
