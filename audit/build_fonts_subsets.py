#!/usr/bin/env python3
"""Build the self-hosted Noto Sans KR webfont slices used by fonts.css.

Approach
--------
* Source: Noto Sans KR **variable** TTF (wght 100-900) from google/fonts (OFL 1.1).
* The site only uses ~4,100 distinct characters, so we subset the variable font to
  exactly the characters that appear in the deployed HTML, split into four
  `unicode-range` slices (Latin/core, Hangul, CJK ideographs, Kana). The browser then
  downloads only the slices a page actually needs, and one variable file covers every
  weight (100-900) instead of six 600-680 KB static files.
* Output: fonts/notosanskr-{core,hangul,cjk,kana}.woff2 + fonts/notosanskr-slices.css
  (fragment that fonts.css includes / that this script prints).

Usage (needs `fonttools[woff]` + brotli):
    python3 audit/build_fonts_subsets.py            # build
    python3 audit/build_fonts_subsets.py --check    # dry run: report sizes only

Re-run whenever page copy adds characters that are not in the current slices (the
site-wide verification script reports if a rendered glyph is missing from the font).
"""
import argparse
import os
import subprocess
import sys
import tempfile
import urllib.request

FONTS_CSS_HEAD = '''/* MODOO HUB - self-hosted webfonts (Noto Sans KR variable + DM Mono)
   Noto Sans KR is one variable file per unicode-range slice (wght 100-900), so a page
   downloads only the slices it renders and every weight costs no extra bytes.
   Slice sizes now: core ~24 KB / hangul ~126 KB / cjk ~419 KB / kana ~33 KB.
   Source: Google Fonts (OFL 1.1). Rebuild: python3 audit/build_fonts_subsets.py
   (this file's Noto block is generated - edit the script, not the block). */

/* ---- Noto Sans KR (variable, unicode-range slices) ---- */
'''

FONTS_CSS_TAIL = '''
/* ---- DM Mono (Latin only) ---- */
@font-face{font-family:'DM Mono';font-style:normal;font-weight:400;font-display:swap;src:url('/fonts/dmmono-400.woff2') format('woff2');}
@font-face{font-family:'DM Mono';font-style:normal;font-weight:500;font-display:swap;src:url('/fonts/dmmono-500.woff2') format('woff2');}
'''

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_DIR = os.path.join(ROOT, "fonts")
CACHE = os.path.expanduser("~/.cache/modoo-fontbuild")
VAR_URL = ("https://github.com/google/fonts/raw/main/ofl/notosanskr/"
           "NotoSansKR%5Bwght%5D.ttf")
VAR_PATH = os.path.join(CACHE, "NotoSansKR-wght.ttf")

SKIP_DIRS = {".git", "node_modules", "fonts", "audit", "promotion", "design-mockups",
             ".serena"}

# Slice → list of inclusive code point ranges. Order matters: first match wins.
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
              (0x2B00, 0x2BFF), (0x3000, 0x303F), (0x3300, 0x33FF), (0xFE00, 0xFE0F),
              (0xFE30, 0xFE4F), (0xFF00, 0xFFEF)]),
]


def site_chars():
    chars = set()
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            # .js 문자열도 화면에 주입되므로 문자 집합에 포함한다(related.js 등).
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
    small. The slack in a merged range only ever spans characters the site does not
    use, so it cannot pull a slice a page would otherwise not need.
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

    src = ensure_source()
    os.makedirs(FONT_DIR, exist_ok=True)
    css_lines = []
    total = 0
    for name, _ in SLICES:
        if not buckets[name]:
            continue
        codepoints = sorted(ord(c) for c in buckets[name])
        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False) as fh:
            fh.write(",".join("U+%04X" % cp for cp in codepoints))
            listfile = fh.name
        out = os.path.join(FONT_DIR, "notosanskr-%s.woff2" % name)
        cmd = [sys.executable, "-m", "fontTools.subset", src,
               "--unicodes-file=%s" % listfile, "--flavor=woff2", "--with-zopfli",
               "--name-IDs=*", "--notdef-outline", "--layout-features=kern,liga,clig,calt,ccmp,locl,mark,mkmk,rvrn",
               "--output-file=%s" % out]
        if args.check:
            cmd.append("--no-subset-tables=*") if False else None
            print("would build %s (%d cp)" % (os.path.basename(out), len(codepoints)))
            os.unlink(listfile)
            continue
        subprocess.run(cmd, check=True)
        os.unlink(listfile)
        size = os.path.getsize(out)
        total += size
        css_lines.append(
            "@font-face{font-family:'Noto Sans KR';font-style:normal;"
            "font-weight:100 900;font-display:swap;"
            "src:url('/fonts/notosanskr-%s.woff2') format('woff2');"
            "unicode-range:%s;}" % (name, ranges_from(codepoints)))
        print("  built %-26s %7.1f KB" % (os.path.basename(out), size / 1024.0))

    if args.check:
        return
    print("total font payload (all slices): %.1f KB" % (total / 1024.0))

    css_path = os.path.join(ROOT, "fonts.css")
    with open(css_path, "w", encoding="utf-8") as fh:
        fh.write(FONTS_CSS_HEAD)
        fh.write("\n".join(css_lines) + "\n")
        fh.write(FONTS_CSS_TAIL)
    print("wrote %s (%.1f KB)" % (os.path.relpath(css_path, ROOT),
                                  os.path.getsize(css_path) / 1024.0))


if __name__ == "__main__":
    main()
