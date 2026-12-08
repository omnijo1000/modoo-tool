#!/usr/bin/env python3
"""언어 토글 클릭 후 상태 검증 (KO → EN → KO) + 콘솔 오류 수집.

사용: python3 audit/verify_lang_toggle.py ulid-generator.html json-formatter.html
"""
from __future__ import annotations

import functools
import http.server
import os
import socketserver
import sys
import threading
from urllib.parse import quote

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOT_DIR = os.path.join(os.path.dirname(ROOT), "browser")

HANGUL_JS = r"""
() => {
  const H = /[\uAC00-\uD7A3]/;
  const skip = el => {
    const t = el.tagName.toLowerCase();
    return t==='script'||t==='style'||t==='noscript';
  };
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (!H.test(n.nodeValue)) continue;
    const el = n.parentElement;
    if (!el || skip(el)) continue;
    if (el.checkVisibility && !el.checkVisibility({checkOpacity:false, checkVisibilityCSS:true})) continue;
    out.push({
      text: n.nodeValue.replace(/\s+/g,' ').trim().slice(0,90),
      id: el.id || '',
      cls: (typeof el.className==='string'? el.className : '').split(' ')[0],
      footer: !!el.closest('footer'), header: !!el.closest('header')
    });
  }
  return out;
}
"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    pages = sys.argv[1:] or ["ulid-generator.html"]
    handler = functools.partial(Quiet, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    os.makedirs(SHOT_DIR, exist_ok=True)

    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        for rel in pages:
            ctx = b.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR")
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append("console.error: " + m.text) if m.type == "error" else None)
            pg.goto(f"http://127.0.0.1:{port}/{quote(rel)}", wait_until="load")
            pg.wait_for_timeout(500)
            ko = pg.evaluate(HANGUL_JS)
            btn = pg.query_selector(".lang-toggle")
            if btn:
                btn.click()
                pg.wait_for_timeout(600)
            en = pg.evaluate(HANGUL_JS)
            en_lang = pg.evaluate("document.documentElement.lang")
            foot_en = [i for i in en if i["footer"]]
            shot = os.path.join(SHOT_DIR, f"toggle_{rel.replace('/', '_').replace('.html','')}_en.png")
            pg.screenshot(path=shot, full_page=False)
            # back to Korean
            btn = pg.query_selector(".lang-toggle")
            if btn:
                btn.click()
                pg.wait_for_timeout(500)
            ko2 = pg.evaluate(HANGUL_JS)
            foot_ko2 = [i for i in ko2 if i["footer"]]
            print(f"=== {rel}")
            print(f"  lang after toggle: {en_lang};  KO nodes {len(ko)} → EN nodes {len(en)} → KO again {len(ko2)}")
            print(f"  EN footer Korean: {len(foot_en)} | back-to-KO footer Korean: {len(foot_ko2)}")
            print(f"  JS errors: {len(errs)}")
            for e in errs[:5]:
                print("   ", e[:160])
            for i in foot_en[:6]:
                print("   EN-FOOT-KO:", i["text"])
            ctx.close()
        b.close()
    httpd.shutdown()


if __name__ == "__main__":
    main()
