# 도구 영어 정적 페이지(SLUG-en.html) 생성 도구

한국어 도구 페이지를 `?lang=en`으로 렌더링한 결과를 `SLUG-en.html`로 저장한다(2026-12-17, 310개).
한국어 페이지를 고치면 영어판이 낡으므로 아래 순서로 다시 만든다.

1. `python3 -m http.server 8766` (저장소 루트) + `chrome --headless=new --remote-debugging-port=9444` (새 프로필)
2. `cd scripts/en-tools && WSMOD=<ws 모듈 경로> node gen_en.js SLUG ...` → `gen_out/SLUG.json` (저장소는 비운 상태로 렌더링)
3. `python3 build_tool_en.py [SLUG ...]` → `../../SLUG-en.html`
   - 한글이 남은 `<meta description>`은 `desc_en_*.py`에 영어를 추가해야 한다(없으면 `FLAG no EN desc`).
   - 시작 시 행을 append 하는 페이지는 `RESET`/`RESET_OUTER`에 컨테이너 id 등록(원본 상태로 되돌림).
4. `PORT=9444 OUT=v.jsonl node verify_en.js SLUG ...` → 한국어 브라우저·빈 저장소로 영어판을 열어 원래 `?lang=en` 렌더링과 비교
   (본문 텍스트·요소 수·JS 오류·`hreflang`). 무작위 생성기 몇 개와 결과 카드 3개의 텍스트 차이는 정상.

주의: 렌더링한 DOM을 저장하므로 공용 스크립트가 만든 노드(`#mh-consent`, `a.skip-link`, `style#rt-style`,
`style#mh-layout-fix`, `.rt-section`, `script[data-rt-bc]`)는 빌더가 제거한다. 공용 스크립트가 새 노드를 만들면 여기도 고칠 것.
`gen_out/`은 중간 산출물이라 커밋하지 않는다.
