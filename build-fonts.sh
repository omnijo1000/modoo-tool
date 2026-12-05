#!/bin/bash
# 모두허브 웹폰트 재생성.
#
# 2026-12 개편: Noto Sans KR 을 **가변 폰트(wght 100-900) 1벌 × unicode-range 4슬라이스**로
# 다시 만들었다. 페이지가 실제로 쓰는 문자만 담아, 예전처럼 웨이트별 600~685KB 정적
# 파일을 통째로 받지 않는다(한국어 페이지 약 154KB, 영어 페이지 약 27KB).
# 상세 로직·슬라이스 정의는 audit/build_fonts_subsets.py 를 참고.
#
# DM Mono(400/500, 각 13KB)는 그대로 두며, 버전을 올릴 때만 아래 URL 로 다시 받는다.
#
# 준비: python3 -m pip install 'fonttools[woff]' brotli
# 사용: bash build-fonts.sh
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

python3 audit/build_fonts_subsets.py

# DM Mono 재생성(선택) — 주석을 풀고 실행하면 fonts/dmmono-*.woff2 를 새로 만든다.
# SRC="$(mktemp -d)"; UR="U+0020-00FF,U+0100-017F,U+2000-206F,U+2190-21FF,U+2212"
# for pair in "400 https://fonts.gstatic.com/s/dmmono/v16/aFTU7PB1QTsUX8KYthqQBA.woff2" \
#             "500 https://fonts.gstatic.com/s/dmmono/v16/aFTR7PB1QTsUX8KYvumzEYOtbQ.woff2"; do
#   set -- $pair
#   curl -sSL -o "$SRC/dm-$1.woff2" "$2"
#   python3 -m fontTools.subset "$SRC/dm-$1.woff2" --unicodes="$UR" \
#     --flavor=woff2 --with-zopfli --output-file="fonts/dmmono-$1.woff2"
# done
# rm -rf "$SRC"

du -sh fonts
