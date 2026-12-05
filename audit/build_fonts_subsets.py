#!/usr/bin/env python3
"""Build the self-hosted Noto Sans KR webfont files used by fonts.css.

What this does
--------------
1. Source: Noto Sans KR **variable** TTF (wght 100-900) from google/fonts (OFL 1.1).
2. For each weight the UI actually uses (400/500/600/700/800/900) and each
   `unicode-range` slice (core / hangul / cjk / kana), it instances the variable font at
   that weight and subsets it to the characters the site really renders.
3. The browser therefore downloads only the (weight x slice) files a page needs:
   a Korean tool page that uses 400/600/700 fetches ~3 small files instead of six
   600-685 KB static files, and an English page fetches only the Latin slices.

Static instances are used (rather than one variable file) on purpose: instanced files
render identically in every browser, while a variable file whose default instance is
wght=100 would render all text thin in any renderer that ignores the axis.

Usage (needs `fonttools[woff]` + brotli):
    python3 audit/build_fonts_subsets.py            # build
    python3 audit/build_fonts_subsets.py --check    # list what would be built
"""
import argparse
import os
import subprocess
import sys
import tempfile
import urllib.request

FONTS_CSS_HEAD = '''/* MODOO HUB - self-hosted webfonts (Noto Sans KR + DM Mono)
   Noto Sans KR: 6 weights x 4 unicode-range slices, subset to the characters the site
   renders. A page downloads only the weights and slices it actually uses, so a Korean
   tool page fetches roughly 70-220 KB of Hangul instead of 600-685 KB per weight.
   Source: Google Fonts (OFL 1.1). Rebuild: python3 audit/build_fonts_subsets.py
   (this file is generated - edit the script, not this file). */

/* ---- Noto Sans KR ---- */
'''

FONTS_CSS_TAIL = '''
/* ---- DM Mono (Latin only) ---- */
@font-face{font-family:'DM Mono';font-style:normal;font-weight:400;font-display:swap;src:url('/fonts/dmmono-400.woff2') format('woff2');}
@font-face{font-family:'DM Mono';font-style:normal;font-weight:500;font-display:swap;src:url('/fonts/dmmono-500.woff2') format('woff2');}
'''

WEIGHTS = (400, 500, 600, 700, 800, 900)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR = os.path.join(ROOT, "fonts")
CACHE = os.path.expanduser("~/.cache/modoo-fontbuild")
VAR_URL = ("https://github.com/google/fonts/raw/main/ofl/notosanskr/"
           "NotoSansKR%5Bwght%5D.ttf")
VAR_PATH = os.path.join(CACHE, "NotoSansKR-wght.ttf")

SKIP_DIRS = {".git", "node_modules", "fonts", "audit", "promotion", "design-mockups",
             ".serena"}

# Slice -> inclusive code point ranges. Order matters: first match wins.
SLICES = [
    ("hangul", [(0x1100, 0x11FF), (0x3130, 0x318F), (0xA960, 0xA97F),
                (0xAC00, 0xD7A3), (0xD7B0, 0xD7FF)]),
    ("kana", [(0x3040, 0x30FF)]),
    ("cjk", [(0x3400, 0x4DBF), (0x4E00, 0x9FFF), (0xF900, 0xFAFF)]),
    ("core", [(0x0000, 0x024F), (0x02B0, 0x02FF), (0x0300, 0x036F),
              (0x0370, 0x03FF), (0x0400, 0x04FF), (0x0590, 0x05FF),
              (0x0600, 0x06FF), (0x0900, 0x0EFF), (0xFB50, 0xFDFF),
              (0x1E00, 0x1EFF), (0x2000, 0x206F), (0x2070, 0x209F),
              (0x20A0, 0x20BF), (0x20D0, 0x20FF), (0x2100, 0x214F),
              (0x2150, 0x218F), (0x2190, 0x21FF), (0x2200, 0x22FF),
              (0x2300, 0x23FF), (0x2460, 0x24FF), (0x2500, 0x25FF),
              (0x2600, 0x27BF), (0x27F0, 0x27FF), (0x2900, 0x297F),
              (0x2B00, 0x2BFF), (0x3000, 0x303F), (0x3300, 0x33FF),
              (0xFE00, 0xFE0F), (0xFE30, 0xFE4F), (0xFF00, 0xFFEF)]),
]


def site_chars():
    chars = set()
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            # .js strings are injected into the page too (related.js etc.)
            if name.endswith((".html", ".js")):
                with open(os.path.join(base, name), encoding="utf-8",
                          errors="ignore") as fh:
                    chars |= set(fh.read())
    return chars


def slice_of(cp):
    for name, ranges in SLICES:
        for lo, hi in ranges:
            if lo <= cp <= hi:
                return name
    return None


def ranges_from(codepoints, gap=32):
    """Compact "U+AC00-D7A3" style ranges for a sorted list of code points.

    Runs separated by less than `gap` code points are merged, which keeps the CSS
    small. The slack only spans characters the site does not use, so it cannot pull a
    slice a page would otherwise skip.
    """
    out, start, prev = [], None, None
    for cp in sorted(codepoints):
        if start is None:
            start = prev = cp
        elif cp - prev <= gap:
            prev = cp
        else:
            out.append((start, prev))
            start = prev = cp
    if start is not None:
        out.append((start, prev))
    return ", ".join("U+%04X" % a if a == b else "U+%04X-%04X" % (a, b) for a, b in out)


def ensure_source():
    os.makedirs(CACHE, exist_ok=True)
    if not os.path.exists(VAR_PATH):
        print("downloading Noto Sans KR variable TTF ...", file=sys.stderr)
        urllib.request.urlretrieve(VAR_URL, VAR_PATH)
    return VAR_PATH


def instance(weight, tmpdir):
    """가변 폰트를 지정 웨이트로 고정한 TTF 경로."""
    out = os.path.join(tmpdir, "inst-%d.ttf" % weight)
    subprocess.run([sys.executable, "-m", "fontTools.varLib.instancer", VAR_PATH,
                    "wght=%d" % weight, "-o", out, "--quiet"], check=True)
    return out


def subset(inst_ttf, codepoints, out_path):
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as fh:
        fh.write(",".join("U+%04X" % cp for cp in codepoints))
        listfile = fh.name
    try:
        subprocess.run([sys.executable, "-m", "fontTools.subset", inst_ttf,
                        "--unicodes-file=" + listfile, "--flavor=woff2",
                        "--with-zopfli", "--desubroutinize", "--notdef-outline",
                        "--name-IDs=1,2,3,4,6", "--recalc-bounds",
                        "--output-file=" + out_path], check=True)
    finally:
        os.unlink(listfile)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="measure only, do not write")
    args = ap.parse_args()

    chars = site_chars()
    buckets = {name: set() for name, _ in SLICES}
    unmapped = set()
    for ch in chars:
        name = slice_of(ord(ch))
        (buckets[name] if name else unmapped).add(ch)

    print("characters used on site: %d" % len(chars))
    for name, _ in SLICES:
        print("  %-7s %5d chars" % (name, len(buckets[name])))
    print("  outside slices (system font fallback): %d %r"
          % (len(unmapped), "".join(sorted(unmapped))[:60]))

    ensure_source()
    os.makedirs(FONT_DIR, exist_ok=True)
    css_lines = []
    per_weight = {}
    total = 0
    with tempfile.TemporaryDirectory() as tmpdir:
        for weight in WEIGHTS:
            inst_ttf = instance(weight, tmpdir)
            wsum = 0
            for name, _ in SLICES:
                if not buckets[name]:
                    continue
                codepoints = sorted(ord(c) for c in buckets[name])
                out = os.path.join(FONT_DIR, "notosanskr-%d-%s.woff2" % (weight, name))
                if args.check:
                    print("would build %s (%d cp)" % (os.path.basename(out), len(codepoints)))
                    continue
                subset(inst_ttf, codepoints, out)
                size = os.path.getsize(out)
                wsum += size
                css_lines.append(
                    "@font-face{font-family:'Noto Sans KR';font-style:normal;"
                    "font-weight:%d;font-display:swap;"
                    "src:url('/fonts/notosanskr-%d-%s.woff2') format('woff2');"
                    "unicode-range:%s;}" % (weight, weight, name, ranges_from(codepoints)))
            if args.check:
                continue
            per_weight[weight] = wsum
            total += wsum
            print("  %d: %5.1f KB (core+hangul+cjk+kana)" % (weight, wsum / 1024.0))

    if args.check:
        return
    print("all weights together: %.1f KB" % (total / 1024.0))
    hangul = {w: os.path.getsize(os.path.join(FONT_DIR, "notosanskr-%d-hangul.woff2" % w))
              for w in WEIGHTS}
    core = {w: os.path.getsize(os.path.join(FONT_DIR, "notosanskr-%d-core.woff2" % w))
            for w in WEIGHTS}
    print("Korean page using 400/600/700: %.0f KB (hangul %d+%d+%d, core %d+%d+%d)"
          % ((hangul[400] + hangul[600] + hangul[700] + core[400] + core[600]
              + core[700]) / 1024.0, hangul[400] // 1024, hangul[600] // 1024,
             hangul[700] // 1024, core[400] // 1024, core[600] // 1024,
             core[700] // 1024))
    print("English page using 400/700: %.0f KB"
          % ((core[400] + core[700]) / 1024.0))

    css_path = os.path.join(ROOT, "fonts.css")
    with open(css_path, "w", encoding="utf-8") as fh:
        fh.write(FONTS_CSS_HEAD)
        fh.write("\n".join(css_lines) + "\n")
        fh.write(FONTS_CSS_TAIL)
    print("wrote %s (%.1f KB)" % (os.path.relpath(css_path, ROOT),
                                  os.path.getsize(css_path) / 1024.0))


if __name__ == "__main__":
    main()
