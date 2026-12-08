#!/usr/bin/env python3
"""EN 모드에서 남는 한글 텍스트 전수 스캔.

로컬 HTTP 서버로 저장소를 서빙하고, 각 HTML 페이지를 `?lang=en` + localStorage(modoo_lang=en)
상태로 렌더링한 뒤 body 안에서 한글이 남은 텍스트 노드를 수집한다.

사용:
    python3 audit/scan_en_korean.py                 # 전체(루트+category+guides 등)
    python3 audit/scan_en_korean.py ulid-generator.html salary.html
    python3 audit/scan_en_korean.py --json out.json
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
from urllib.parse import quote

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {".git", "node_modules", ".serena", "__pycache__", "design-mockups", "promotion", "audit"}

COLLECT_JS = r"""
() => {
  const errs = (window.__scanErrors || []).slice();
  const HANGUL = /[\u3131-\u318E\uAC00-\uD7A3]/;
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.nodeValue;
    if (!t || !HANGUL.test(t)) continue;
    const el = n.parentElement;
    if (!el) continue;
    const tag = el.tagName.toLowerCase();
    if (['script', 'style', 'noscript', 'template'].includes(tag)) continue;
    // 숨김 요소 제외 (조상 display:none 포함)
    try {
      if (el.checkVisibility && !el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) continue;
    } catch (e) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (!el.getClientRects().length) continue;
    }
    out.push({
      text: t.replace(/\s+/g, ' ').trim().slice(0, 120),
      tag,
      id: el.id || '',
      cls: (el.className && typeof el.className === 'string') ? el.className.slice(0, 60) : '',
      inFooter: !!el.closest('footer'),
      inHeader: !!el.closest('header'),
      path: (() => { const p = []; let e = el; for (let i = 0; i < 4 && e && e !== document.body; i++) { p.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0,2).join('.') : '')); e = e.parentElement; } return p.join('>'); })()
    });
  }
  return {texts: out, errs};
}
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def iter_pages():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith('.')]
        for f in sorted(filenames):
            if f.endswith('.html'):
                yield os.path.relpath(os.path.join(dirpath, f), ROOT)


def scan(pages, timeout_ms=15000):
    httpd, port = start_server()
    results = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--no-sandbox"])
            ctx = browser.new_context()
            ctx.add_init_script("try{localStorage.setItem('modoo_lang','en');}catch(e){}\nwindow.__scanErrors=[];window.addEventListener('error',function(e){window.__scanErrors.push((e.message||'')+' @'+(e.filename||'')+':'+(e.lineno||''))});window.addEventListener('unhandledrejection',function(e){window.__scanErrors.push('unhandled: '+e.reason)});")
            BLOCK=("googletagmanager","googlesyndication","google-analytics","doubleclick","adservice","facebook.net")
            def _route(route):
                u=route.request.url
                if "127.0.0.1" not in u and any(b in u for b in BLOCK):
                    return route.abort()
                return route.continue_()
            ctx.route("**/*", _route)
            page = ctx.new_page()

            for rel in pages:
                url = f"http://127.0.0.1:{port}/{quote(rel)}?lang=en"
                try:
                    page.goto(url, wait_until="load", timeout=timeout_ms)
                    page.wait_for_timeout(600)
                    data = page.evaluate(COLLECT_JS)
                    items, errors = data["texts"], data["errs"]
                except Exception as e:
                    items = [{"text": f"<NAVIGATION ERROR: {e}>", "tag": "", "id": "", "cls": "", "inFooter": False, "inHeader": False, "path": ""}]
                    errors = [f"navigation: {e}"]
                results[rel] = {"korean": items, "errors": errors}
            browser.close()
    finally:
        httpd.shutdown()
    return results


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pages", nargs="*")
    ap.add_argument("--json")
    ap.add_argument("--footer-only", action="store_true")
    args = ap.parse_args()

    pages = args.pages or list(iter_pages())
    results = scan(pages)

    bad = 0
    for rel, r in results.items():
        items = r["korean"]
        if args.footer_only:
            items = [i for i in items if i.get("inFooter")]
        if items:
            bad += 1
            print(f"\n=== {rel}  ({len(items)}건)")
            for i in items[:40]:
                loc = ("FOOTER " if i.get("inFooter") else "") + ("HEADER " if i.get("inHeader") else "")
                print(f"  {loc}{i['tag']}#{i['id']}.{i['cls']} :: {i['text']}")
            if len(items) > 40:
                print(f"  ... 외 {len(items)-40}건")
    print(f"\n총 {len(results)}페이지 중 한글 잔존 {bad}페이지")
    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(results, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
