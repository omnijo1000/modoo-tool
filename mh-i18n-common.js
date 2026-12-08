/* mh-i18n-common.js — 공통 UI 언어 보정 (EN 모드에서 남는 한글 정리)
 *
 * 도구 페이지의 인라인 i18n 사전은 본문 일부만 교체하고 푸터 링크·고지문·일부 라벨은
 * 그대로 두는 경우가 많다. 이 스크립트는 아래 사전에 <b>정확히 일치</b>하는 텍스트
 * 노드만 현재 언어(html[lang])에 맞춰 바꾸고, 한국어로 돌아오면 원문을 복원한다.
 * 페이지 사전·마크업은 건드리지 않는다.
 *
 * 사용: </head> 앞에 <script src="/mh-i18n-common.js" defer></script>
 */
(function () {
  'use strict';

  var STORE_KEY = 'modoo_lang';

  // 한국어 원문 → 영어 (텍스트 노드 전체가 일치할 때만 적용)
  var EN = {
    // ── 푸터 링크·고지문 ──
    '개인정보처리방침': 'Privacy Policy',
    '소개': 'About',
    '문의': 'Contact',
    '이용약관': 'Terms',
    '홈으로': 'Home',
    '← 도구 목록': '← All Tools',
    '모두의 툴 · 무료 ·': 'Modoo Hub · Free ·',
    '무료 · 총 319가지 도구 ·': 'Free · 319 tools ·',
    '© 2026 MODOO HUB · 무료 온라인 도구 모음 ·': '© 2026 MODOO HUB · Free online tools ·',
    '모든 데이터는 브라우저에서만 처리됩니다 · 서버로 전송되지 않습니다 ·': 'All data is processed in your browser only · never sent to a server ·',
    '모든 처리는 브라우저에서만 이루어집니다 · 서버로 전송되지 않습니다 ·': 'All processing happens in your browser · nothing is sent to a server ·',
    '모든 변환은 브라우저에서 처리됩니다 ·': 'All conversions are processed in your browser ·',
    '모든 해시는 브라우저에서 처리됩니다 · 서버로 전송되지 않습니다 ·': 'All hashing happens in your browser · nothing is sent to a server ·',
    '모든 디코딩은 브라우저에서만 처리됩니다 · 서버로 전송되지 않습니다 ·': 'All decoding happens in your browser only · nothing is sent to a server ·',
    '참고용 계산기 · 정확한 예정일은 산부인과 초음파 검사로 확인하세요 ·': 'Reference calculator · confirm the due date with an ultrasound scan ·',
    'JavaScript RegExp 기준 · 실시간 처리, 서버 전송 없음 ·': 'JavaScript RegExp syntax · processed live, nothing sent to a server ·',
    '공휴일은 미포함 · 영업일 계산은 주말만 제외 ·': 'Public holidays not included · business days exclude weekends only ·',
    '표준 cron(5필드) 기준 · Spring @Scheduled는 앞에 초(0~59) 필드 추가 필요 ·': 'Standard 5-field cron · Spring @Scheduled needs a leading seconds field (0–59) ·',
    '계산 결과는 참고용입니다 · 실제 대출 조건은 금융기관에 문의하세요 ·': 'Results are for reference · ask your lender for actual loan terms ·',
    '러닝 페이스 계산기 · 마라톤 · 하프마라톤 · 5K · 10K ·': 'Running Pace Calculator · Marathon · Half · 5K · 10K ·',
    '하루 권장 수분 섭취량 계산기 ·': 'Daily Water Intake Calculator ·',
    // ── 헤더·접근성 ──
    '← 모두의 툴': '← All Tools',
    '← 모든 도구': '← All Tools',
    '본문 바로가기': 'Skip to content',
    // ── 페이지 사전에서 빠진 공통 라벨 ──
    '복사': 'Copy',
    '모델': 'Model',
    'GPT-4o (레거시)': 'GPT-4o (legacy)',
    '단위': 'Unit',
    '연비 / 가격': 'Efficiency / Price',
    '자르기': 'Crop',
    '회전': 'Rotate',
    '워터마크': 'Watermark',
    'HTML 소스': 'HTML source',
    '직접 입력': 'Enter manually',
    '*필수': '*Required',
    'v4 (랜덤)': 'v4 (random)',
    '임의 ASCII 문자': 'arbitrary ASCII characters',
    '/월': '/mo',
    '텍스트': 'Text',
    '이름을 입력하세요': 'Enter your name',
    '직함': 'Title',
    '포스트 내용이 여기에 표시됩니다.': 'Your post will appear here.',
    '자기소개서가 여기에 표시됩니다.': 'Your cover letter will appear here.',
    '제품 설명이 여기에 표시됩니다.': 'Your product description will appear here.',
    '이력서가 여기에 표시됩니다.': 'Your resume will appear here.',
    '제목이 여기에 표시됩니다': 'Your subject line will appear here',
    '발신자 → 수신자': 'From → To',
    '이메일 유형을 선택하고 내용을 입력한 후 생성 버튼을 클릭하세요.': 'Choose an email type, enter the details, then press Generate.'
  };

  // 제목(h1~h3) 안에서 스팬 밖에 남는 짧은 한글 조각 — 페이지 사전이 스팬만 번역해
  // "이모지 Counter"처럼 섞여 보이는 경우를 바로잡는다.
  var WORDS = {
    '이미지': 'Image',
    '텍스트': 'Text',
    '이모지': 'Emoji',
    '키워드': 'Keyword',
    '프롬프트': 'Prompt',
    '유니코드': 'Unicode',
    '메타': 'Meta',
    '유튜브': 'YouTube',
    '줄': 'Line',
    'N-그램': 'N-gram',
    '랜덤 단어': 'Random Word',
    '특수 문자': 'Special Characters',
    '불용어': 'Stopword',
    '사이트맵': 'Sitemap',
    'AI 채팅': 'AI Chat',
    '단어 빈도': 'Word Frequency',
    '투명': 'Transparent',
    '변환기': 'Converter',
    '계산기': 'Calculator',
    '생성기': 'Generator',
    '검사기': 'Checker',
    '시뮬레이터': 'Simulator',
    '자주 묻는 질문 (FAQ)': 'Frequently Asked Questions (FAQ)',
    '자주 묻는 질문': 'Frequently Asked Questions'
  };

  var HEAD_SEL = 'h1, h2, h3';
  var originals = new WeakMap();
  var headOriginals = new WeakMap();
  var touched = new WeakSet();
  var headTouched = new WeakSet();

  function currentLang() {
    var l = (document.documentElement.lang || '').slice(0, 2).toLowerCase();
    if (l === 'en' || l === 'ko') return l;
    try {
      var u = (new URLSearchParams(location.search).get('lang') || '').slice(0, 2).toLowerCase();
      if (u === 'en' || u === 'ko') return u;
      var s = (localStorage.getItem(STORE_KEY) || localStorage.getItem('lang') || '').slice(0, 2).toLowerCase();
      if (s === 'en' || s === 'ko') return s;
    } catch (e) {}
    return (navigator.language || '').slice(0, 2).toLowerCase() === 'ko' ? 'ko' : 'en';
  }

  function applyText(lang) {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      var el = n.parentElement;
      if (!el) continue;
      var tag = el.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'template') continue;
      if (!originals.has(n) && !/[\uAC00-\uD7A3]/.test(n.nodeValue)) continue;
      if (!originals.has(n)) originals.set(n, n.nodeValue);
      var original = originals.get(n);
      var m = original.match(/^(\s*)([\s\S]*?)(\s*)$/);
      var core = (m ? m[2] : original).replace(/\s+/g, ' ');
      if (lang === 'en') {
        if (EN[core] === undefined) continue; // 사전에 없는 노드는 다른 스크립트가 맡는다
        var en = m ? m[1] + EN[core] + m[3] : EN[core];
        if (n.nodeValue !== en) n.nodeValue = en;
        touched.add(n);
      } else if (touched.has(n) && n.nodeValue !== original) {
        n.nodeValue = original;
      }
    }
  }

  function applyHeadings(lang) {
    var els = document.querySelectorAll(HEAD_SEL);
    for (var i = 0; i < els.length; i++) {
      var w = document.createTreeWalker(els[i], NodeFilter.SHOW_TEXT, null);
      var n;
      while ((n = w.nextNode())) {
        if (!headOriginals.has(n) && !/[\uAC00-\uD7A3]/.test(n.nodeValue)) continue;
        if (!headOriginals.has(n)) headOriginals.set(n, n.nodeValue);
        var headOriginal = headOriginals.get(n);
        var m = headOriginal.match(/^(\s*)([\s\S]*?)(\s*)$/);
        var core = (m ? m[2] : n.nodeValue).replace(/\s+/g, ' ');
        if (lang === 'en') {
          if (WORDS[core] === undefined) continue;
          var w2 = m ? m[1] + WORDS[core] + m[3] : WORDS[core];
          if (n.nodeValue !== w2) n.nodeValue = w2;
          headTouched.add(n);
        } else if (headTouched.has(n) && n.nodeValue !== headOriginal) {
          n.nodeValue = headOriginal;
        }
      }
    }
  }

  function apply() {
    var lang = currentLang();
    applyText(lang);
    applyHeadings(lang);
  }

  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    (window.requestAnimationFrame || window.setTimeout)(function () {
      pending = false;
      apply();
    }, 0);
  }

  // 언어 토글: 페이지마다 함수명이 달라 html[lang] 변경과 토글 클릭을 모두 감시한다.
  function watch() {
    try {
      new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    } catch (e) {}
    document.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== document) {
        if (t.classList && t.classList.contains('lang-toggle')) { setTimeout(apply, 0); setTimeout(apply, 120); return; }
        t = t.parentElement;
      }
    }, true);
  }

  function start() {
    apply();
    watch();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
  window.addEventListener('load', apply);
  window.MHCommonI18n = { apply: apply };
})();
