#!/usr/bin/env python3
"""라이브(modoohub.com) 검증: EN 전환 푸터/공통 UI, 콘솔 오류, 레이아웃 스크린샷."""
import os
import sys

from playwright.sync_api import sync_playwright

BASE = "https://modoohub.com"
SHOTS = "/workspace/browser"


def hangul_texts(pg):
    return pg.evaluate(r"""() => {
      const H = /[\uAC00-\uD7A3]/;
      const out = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        if (!H.test(n.nodeValue)) continue;
        const el = n.parentElement;
        if (!el) continue;
        const t = el.tagName.toLowerCase();
        if (t === 'script' || t === 'style' || t === 'noscript') continue;
        if (el.checkVisibility && !el.checkVisibility({checkOpacity:false, checkVisibilityCSS:true})) continue;
        out.push({
          text: n.nodeValue.replace(/\s+/g,' ').trim().slice(0,80),
          id: el.id || '', cls: (typeof el.className === 'string' ? el.className : '').split(' ')[0],
          footer: !!el.closest('footer'), header: !!el.closest('header'),
          langToggle: !!(el.closest('.lang-toggle'))
        });
      }
      return out;
    }""")


def main():
    pages = sys.argv[1:] or ["ulid-generator.html", "json-formatter.html", "loan-calc.html", "index.html", "salary.html"]
    os.makedirs(SHOTS, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        for rel in pages:
            for label, vp in (("desktop", {"width": 1280, "height": 900}), ("mobile", {"width": 390, "height": 844})):
                ctx = b.new_context(locale="ko-KR", viewport=vp)
                pg = ctx.new_page()
                errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("console", lambda m: errs.append("console: " + m.text) if m.type == "error" else None)
                pg.add_init_script("try{localStorage.setItem('modoo_lang','ko')}catch(e){}")
                url = f"{BASE}/{rel}"
                pg.goto(url, wait_until="load", timeout=45000)
                pg.wait_for_timeout(1200)
                ko = hangul_texts(pg)
                footer_ko_before = sum(1 for i in ko if i["footer"])
                btn = pg.query_selector(".lang-toggle")
                switched = False
                if btn:
                    btn.click()
                    pg.wait_for_timeout(900)
                    switched = True
                en = hangul_texts(pg)
                footer_ko_after = sum(1 for i in en if i["footer"])
                other = [i for i in en if not i["footer"] and i["cls"] != "vh" and not i["langToggle"]]
                lang = pg.evaluate("document.documentElement.lang")
                overflow = pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                shot = f"{SHOTS}/live_{label}_{rel.replace('.html','').replace('/','_')}_en.png"
                pg.screenshot(path=shot, full_page=False)
                print(f"== {rel} [{label}] lang={lang} toggle={switched} footer-ko {footer_ko_before}->{footer_ko_after} "
                      f"other-ko={len(other)} overflowX={overflow} errs={len(errs)}")
                for e in errs[:3]:
                    print("   ERR:", e[:140])
                for i in other[:6]:
                    print("   KO:", i["id"], i["cls"], "|", i["text"])
                ctx.close()
        b.close()


if __name__ == "__main__":
    main()
