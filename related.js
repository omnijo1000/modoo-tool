/**
 * related.js — 모두의 툴 내부링크 클러스터링
 * 각 도구 페이지 </body> 직전에 <script src="related.js"></script> 추가하면 동작
 */
(function () {
  'use strict';

  // ── 언어 감지 ────────────────────────────────────────────────────
  function getLang() {
    function normalizeLang(v) {
      var l = (v || '').slice(0, 2);
      if (l === 'zh' || l === 'ja') return 'en';
      return l;
    }
    var u = normalizeLang(new URLSearchParams(location.search).get('lang'));
    if (u && { ko: 1, en: 1 }[u]) return u;
    // 페이지 자체 i18n 스크립트가 이미 세팅해 둔 document.documentElement.lang을
    // localStorage보다 우선 신뢰한다 — 페이지마다 저장 키가 'modoo_lang'/'lang'로
    // 갈려 있어 localStorage만 보면 실제 표시 언어와 어긋날 수 있기 때문.
    var docLang = normalizeLang(document.documentElement.lang);
    if (docLang && { ko: 1, en: 1 }[docLang]) return docLang;
    var s = normalizeLang(localStorage.getItem('modoo_lang') || localStorage.getItem('lang'));
    if (s && { ko: 1, en: 1 }[s]) return s;
    var n = normalizeLang(navigator.language || '');
    return n === 'ko' ? 'ko' : 'en';
  }

  // ── 도구 정보 레지스트리 [slug]: { ko, en, icon } ─────────
  var T = {
    /* ── 금융 ── */
    'compound-interest':         { ko: '복리 계산기',         en: 'Compound Interest',           icon: '💰' },
    'savings-calc':              { ko: '적금 계산기',          en: 'Savings Calculator',           icon: '🏦' },
    'investment-return-calculator': { ko: '투자 수익률 계산기', en: 'Investment Return',       icon: '📈' },
    'roi-calculator':            { ko: 'ROI 계산기',           en: 'ROI Calculator',            icon: '📊' },
    'fire-calculator':           { ko: 'FIRE 계산기',          en: 'FIRE Calculator',           icon: '🔥' },
    'inflation-calculator':      { ko: '물가상승률 계산기',    en: 'Inflation Calculator',       icon: '📉' },
    'loan-calculator-en':        { ko: '대출 계산기',          en: 'Loan Calculator',         icon: '💳' },
    'mortgage-calculator':       { ko: '모기지 계산기',        en: 'Mortgage Calculator',     icon: '🏡' },
    'vat-calculator-global':     { ko: '글로벌 VAT 계산기',   en: 'Global VAT Calculator',        icon: '🌍' },
    'currency-converter':        { ko: '환율 계산기',          en: 'Currency Converter',           icon: '💱' },
    /* ── 건강 ── */
    'bmi-calc':                  { ko: 'BMI 계산기',           en: 'BMI Calculator',            icon: '⚖️' },
    'body-fat-calculator':       { ko: '체지방률 계산기',      en: 'Body Fat Calculator',       icon: '💪' },
    'calorie-calculator':        { ko: '칼로리 계산기',        en: 'Calorie Calculator',       icon: '🍎' },
    'macro-calculator':          { ko: '매크로 계산기',        en: 'Macro Calculator',   icon: '🥗' },
    'water-intake':              { ko: '물 섭취량 계산기',     en: 'Water Intake Calculator',     icon: '💧' },
    'pace-calculator':           { ko: '페이스 계산기',        en: 'Pace Calculator',         icon: '🏃' },
    'pregnancy-due-date':        { ko: '임신 출산예정일',      en: 'Pregnancy Due Date',     icon: '🤱' },
    /* ── 일상 ── */
    'age-calculator':            { ko: '나이 계산기',          en: 'Age Calculator',           icon: '🎂' },
    'date-calc':                 { ko: '날짜 계산기',          en: 'Date Calculator',           icon: '📅' },
    'time-calculator':           { ko: '시간 계산기',          en: 'Time Calculator',           icon: '⏰' },
    'business-days-calculator':  { ko: '영업일 계산기',        en: 'Business Days Calculator',         icon: '📅' },
    'countdown-timer':           { ko: '카운트다운 타이머',    en: 'Countdown Timer', icon: '⏳' },
    'sleep-calculator':          { ko: '수면 계산기',          en: 'Sleep Calculator',           icon: '😴' },
    'pomodoro-timer':            { ko: '뽀모도로 타이머',      en: 'Pomodoro Timer',   icon: '🍅' },
    'tip-calculator':            { ko: '팁 계산기',            en: 'Tip Calculator',         icon: '💵' },
    'split-calculator':          { ko: '더치페이 계산기',      en: 'Split Calculator',         icon: '🍽️' },
    'percent-calc':              { ko: '퍼센트 계산기',        en: 'Percent Calculator',     icon: '🔢' },
    'vat-calc':                  { ko: '부가세 계산기',         en: 'VAT Calculator (KR)',        icon: '🧾' },
    'fuel-cost-calculator':      { ko: '연료비 계산기',        en: 'Fuel Cost Calculator',         icon: '⛽' },
    'electricity-cost-calculator': { ko: '전기요금 계산기',   en: 'Electricity Cost Calculator',       icon: '⚡' },
    /* ── 개발자: 포맷터 ── */
    'json-formatter':            { ko: 'JSON 포맷터',          en: 'JSON Formatter',   icon: '{ }' },
    'json-validator':            { ko: 'JSON 검증기',          en: 'JSON Validator',     icon: '✓' },
    'json-viewer':               { ko: 'JSON 뷰어',            en: 'JSON Viewer',       icon: '🌲' },
    'json-minifier':             { ko: 'JSON 압축기',          en: 'JSON Minifier',   icon: '{}' },
    'xml-formatter':             { ko: 'XML 포맷터',           en: 'XML Formatter',    icon: '〈/〉' },
    'yaml-formatter':            { ko: 'YAML 포맷터',          en: 'YAML Formatter',   icon: '⚙️' },
    'sql-formatter':             { ko: 'SQL 포맷터',           en: 'SQL Formatter',    icon: '🗃️' },
    'markdown-preview':          { ko: '마크다운 미리보기',    en: 'Markdown Preview',   icon: '📄' },
    'html-to-markdown':          { ko: 'HTML → Markdown',      en: 'HTML to Markdown',        icon: '⬇' },
    /* ── 개발자: 인코딩·해시 ── */
    'base64-encoder':            { ko: 'Base64 인코더',        en: 'Base64 Encoder',   icon: '🔡' },
    'base64-decoder':            { ko: 'Base64 디코더',        en: 'Base64 Decoder',     icon: '🔓' },
    'url-encoder':               { ko: 'URL 인코더',           en: 'URL Encoder',      icon: '%2B' },
    'url-decoder':               { ko: 'URL 디코더',           en: 'URL Decoder',        icon: '%' },
    'html-decoder':              { ko: 'HTML 엔티티 디코더',   en: 'HTML Entity Decoder', icon: '&amp;' },
    'html-encoder':              { ko: 'HTML 인코더/디코더',  en: 'HTML Encoder/Decoder', icon: '</>' },
    'base64-image':              { ko: 'Base64 이미지 변환',  en: 'Base64 Image Converter',       icon: '🖼️' },
    'hash-generator':            { ko: 'Hash 생성기',          en: 'Hash Generator',       icon: '#' },
    /* ── 개발자: 유틸 ── */
    'cron-generator':            { ko: 'Cron 생성기',          en: 'Cron Generator',         icon: '⏱️' },
    'cron-parser':               { ko: 'Cron 파서',            en: 'Cron Parser',         icon: '📋' },
    'regex-tester':              { ko: '정규식 테스터',        en: 'Regex Tester',     icon: '.*' },
    'timestamp':                 { ko: 'Timestamp 변환기',    en: 'Timestamp Converter', icon: '🕑' },
    'uuid-generator':            { ko: 'UUID 생성기',          en: 'UUID Generator',           icon: '🆔' },
    'uuid-validator':            { ko: 'UUID 검증기',          en: 'UUID Validator',     icon: '✓' },
    'jwt-decoder':               { ko: 'JWT 디코더',           en: 'JWT Decoder',        icon: '🔑' },
    'jwt-generator':             { ko: 'JWT 생성기',           en: 'JWT Generator',            icon: '🔏' },
    /* ── 개발자: 생성기·변환 ── */
    'barcode-generator':         { ko: '바코드 생성기',        en: 'Barcode Generator',     icon: '▌▐' },
    'number-converter':          { ko: '진법 변환기',          en: 'Number Converter',           icon: '🔟' },
    'unit-converter':            { ko: '단위 변환기',          en: 'Unit Converter',           icon: '📏' },
    'timezone-converter':        { ko: '시간대 변환기',        en: 'Time Zone Converter',   icon: '🕐' },
    'random-string':             { ko: '랜덤 문자열 생성기',  en: 'Random String Generator', icon: '🎲' },
    'password-generator':        { ko: '비밀번호 생성기',      en: 'Password Generator',     icon: '🔐' },
    'case-converter':            { ko: '케이스 변환기',        en: 'Case Converter',         icon: 'Aa' },
    'json-to-csv':               { ko: 'JSON → CSV',           en: 'JSON → CSV',           icon: '📊' },
    'csv-to-json':               { ko: 'CSV → JSON',           en: 'CSV → JSON',           icon: '📋' },
    'csv-viewer':                { ko: 'CSV 뷰어',             en: 'CSV Viewer',        icon: '📊' },
    /* ── 개발자: 색상 ── */
    'color-converter':           { ko: '색상 변환기',          en: 'Color Converter',         icon: '🎨' },
    'color-palette':             { ko: '컬러 팔레트',          en: 'Color Palette',       icon: '🖌️' },
    'color-picker':              { ko: '컬러 피커',            en: 'Color Picker',       icon: '🎨' },
    'color-contrast-checker':    { ko: '색상 대비 검사기',     en: 'Color Contrast Checker', icon: '♿' },
    /* ── 개발자: 이미지 ── */
    'image-compressor':          { ko: '이미지 압축기',        en: 'Image Compressor',             icon: '🗜️' },
    'image-resizer':             { ko: '이미지 리사이저',      en: 'Image Resizer',         icon: '↔️' },
    'image-to-webp':             { ko: '이미지 → WebP',        en: 'Image → WebP',            icon: '🔄' },
    'webp-to-png':               { ko: 'WebP → PNG',           en: 'WebP to PNG',             icon: '🖼' },
    'png-to-jpg':                { ko: 'PNG → JPG',            en: 'PNG to JPG',              icon: '📷' },
    /* ── 개발자: PDF ── */
    'pdf-merge':                 { ko: 'PDF 합치기',           en: 'PDF Merge',              icon: '📄' },
    'pdf-split':                 { ko: 'PDF 분리',             en: 'PDF Split',              icon: '✂️' },
    'pdf-compressor':            { ko: 'PDF 압축기',           en: 'PDF Compressor',        icon: '🗜' },
    'pdf-page-counter':          { ko: 'PDF 페이지 수 계산기', en: 'PDF Page Counter', icon: '📑' },
    'pdf-to-image':              { ko: 'PDF → 이미지',         en: 'PDF → Image',             icon: '🖼️' },
    'image-to-pdf':              { ko: '이미지 → PDF',         en: 'Image → PDF',             icon: '📑' },
    /* ── AI 도구 ── */
    'ai-token-counter':          { ko: 'AI 토큰 카운터',       en: 'AI Token Counter', icon: '🤖' },
    'ai-cost-calculator':        { ko: 'AI API 비용 계산기',   en: 'AI API Cost Calculator',   icon: '💰' },
    'chatgpt-token-counter':     { ko: 'ChatGPT 토큰 카운터',  en: 'ChatGPT Token Counter', icon: 'GPT' },
    'utm-builder':               { ko: 'UTM 빌더',             en: 'UTM Builder',          icon: '🔗' },
    'ip-address-lookup':         { ko: 'IP 주소 조회',         en: 'IP Address Lookup',       icon: '🌐' },
    'sitemap-generator':         { ko: '사이트맵 생성기',      en: 'Sitemap Generator', icon: '🗺️' },
    'xml-validator':             { ko: 'XML 검증기',           en: 'XML Validator',      icon: 'XML' },
    'robots-txt-validator':      { ko: 'Robots.txt 검증기',   en: 'Robots.txt Validator', icon: '🔍' },
    'meta-tag-analyzer':         { ko: 'Meta 태그 분석기',    en: 'Meta Tag Analyzer',       icon: '🔎' },
    'open-graph-generator':      { ko: '오픈 그래프 생성기',  en: 'Open Graph Generator',     icon: '📣' },
    'twitter-card-generator':    { ko: '트위터 카드 생성기',  en: 'Twitter Card Generator', icon: '🐦' },
    'schema-markup-generator':   { ko: '스키마 마크업 생성기',en: 'Schema Markup Generator', icon: '🏗️' },
    'schema-validator':          { ko: '스키마 검증기',       en: 'Schema Validator', icon: '✅' },
    'hreflang-generator':        { ko: 'hreflang 생성기',    en: 'hreflang Generator', icon: '🌍' },
    'canonical-tag-checker':     { ko: 'Canonical 태그 검사기',en: 'Canonical Tag Checker', icon: '🔗' },
    /* ── Batch 10 ── */
    'keyword-grouping-tool':     { ko: '키워드 그룹화 툴',      en: 'Keyword Grouping Tool', icon: '🎯' },
    'redirect-checker':          { ko: '리다이렉트 검사기',     en: 'Redirect Checker', icon: '↪️' },
    'http-header-checker':       { ko: 'HTTP 헤더 검사기',      en: 'HTTP Header Checker', icon: '🔐' },
    'user-agent-parser':         { ko: 'User-Agent 파서',       en: 'User-Agent Parser', icon: '🕵️' },
    /* ── Batch 11 ── */
    'dns-lookup':                { ko: 'DNS 조회',              en: 'DNS Lookup',              icon: '🌐' },
    'whois-lookup':              { ko: 'WHOIS 조회',            en: 'WHOIS Lookup',            icon: '🔍' },
    'ssl-checker':               { ko: 'SSL 인증서 검사기',     en: 'SSL Certificate Checker', icon: '🔒' },
    'ssl-decoder':               { ko: 'SSL 인증서 디코더',     en: 'SSL Certificate Decoder', icon: '📋' },
    'csr-generator':             { ko: 'CSR 생성기',            en: 'CSR Generator',   icon: '📜' },
    /* ── Batch 12 ── */
    'htaccess-generator':        { ko: '.htaccess 생성기',      en: '.htaccess Generator', icon: '⚙️' },
    'nginx-config-generator':    { ko: 'Nginx 설정 생성기',     en: 'Nginx Config Generator', icon: '🖥️' },
    'apache-config-generator':   { ko: 'Apache 설정 생성기',    en: 'Apache Config Generator', icon: '🔧' },
    'csp-generator':             { ko: 'CSP 생성기',            en: 'CSP Generator',   icon: '🛡️' },
    'csp-validator':             { ko: 'CSP 검증기',            en: 'CSP Validator',     icon: '✅' },
    /* ── Batch 13 ── */
    'cors-header-checker':       { ko: 'CORS 헤더 검사기',      en: 'CORS Header Checker', icon: '🔀' },
    'mime-type-finder':          { ko: 'MIME 타입 검색기',      en: 'MIME Type Finder',   icon: '🔎' },
    'website-speed-estimator':   { ko: '웹사이트 속도 추정기',  en: 'Website Speed Estimator', icon: '⚡' },
    'sitemap-validator':         { ko: '사이트맵 검증기',       en: 'Sitemap Validator', icon: '🗺️' },
    'favicon-generator':         { ko: '파비콘 생성기',         en: 'Favicon Generator', icon: '🖼️' },
    /* ── 배치 14 ── */
    'json-diff':                 { ko: 'JSON 비교기',            en: 'JSON Diff',        icon: '⟷' },
    'json-flattener':            { ko: 'JSON 평탄화',            en: 'JSON Flattener',        icon: '⊟' },
    'json-to-yaml':              { ko: 'JSON → YAML',            en: 'JSON to YAML',             icon: 'Y' },
    'yaml-to-json':              { ko: 'YAML → JSON',            en: 'YAML to JSON',             icon: '{ }' },
    'xml-to-json':               { ko: 'XML → JSON',             en: 'XML to JSON',              icon: '⇄' },
    'json-path-tester':          { ko: 'JSONPath 테스터',        en: 'JSONPath Tester',      icon: '$.x' },
    'graphql-formatter':         { ko: 'GraphQL 포맷터',         en: 'GraphQL Formatter', icon: '◈' },
    'graphql-query-builder':     { ko: 'GraphQL 쿼리 빌더',     en: 'GraphQL Query Builder', icon: '◇' },
    'sql-minifier':              { ko: 'SQL 압축기',             en: 'SQL Minifier',         icon: 'SQL' },
    'sql-validator':             { ko: 'SQL 검증기',             en: 'SQL Validator',         icon: '✓' },
    'sql-to-json':               { ko: 'SQL → JSON',             en: 'SQL to JSON',              icon: '→{}' },
    'curl-generator':            { ko: 'cURL 생성기',            en: 'cURL Generator',        icon: 'cURL' },
    'curl-parser':               { ko: 'cURL 파서',              en: 'cURL Parser',          icon: '↙' },
    'http-request-builder':      { ko: 'HTTP 요청 빌더',         en: 'HTTP Request Builder', icon: 'HTTP' },
    'api-tester':                { ko: 'API 테스터',             en: 'API Tester',           icon: '🚀' },
    'webhook-tester':            { ko: 'Webhook 테스터',         en: 'Webhook Tester',       icon: '🔔' },
    'webhook-generator':         { ko: 'Webhook 생성기',         en: 'Webhook Generator',     icon: '📤' },
    'regex-generator':           { ko: '정규식 생성기',          en: 'Regex Generator',    icon: '.*' },
    'regex-cheatsheet':          { ko: '정규식 치트시트',        en: 'Regex Cheatsheet',  icon: '📖' },
    'uuid-converter':            { ko: 'UUID 변환기',            en: 'UUID Converter',      icon: '🔄' },
    'ulid-generator':            { ko: 'ULID 생성기',            en: 'ULID Generator',        icon: 'ULID' },
    'nanoid-generator':          { ko: 'NanoID 생성기',          en: 'NanoID Generator',      icon: 'nano' },
    'hash-checker':              { ko: '해시 검사기',            en: 'Hash Checker',    icon: '#✓' },
    'bcrypt-generator':          { ko: 'bcrypt 생성기',          en: 'bcrypt Generator',      icon: '🔐' },
    'bcrypt-validator':          { ko: 'bcrypt 검증기',          en: 'bcrypt Validator',      icon: '🔏' },
    'hmac-generator':            { ko: 'HMAC 생성기',            en: 'HMAC Generator',        icon: 'HMAC' },
    'rsa-key-generator':         { ko: 'RSA 키 생성기',          en: 'RSA Key Generator',       icon: 'RSA' },
    'ssh-key-generator':         { ko: 'SSH 키 생성기',          en: 'SSH Key Generator',       icon: 'SSH' },
    /* ── 배치 15 ── */
    'prompt-cleaner':            { ko: '프롬프트 클리너',       en: 'Prompt Cleaner', icon: '🧹' },
    'prompt-template-generator': { ko: '프롬프트 템플릿 생성기', en: 'Prompt Template Generator', icon: '📋' },
    'prompt-variable-extractor': { ko: '프롬프트 변수 추출기', en: 'Prompt Variable Extractor', icon: '⚙️' },
    'ai-model-comparison':       { ko: 'AI 모델 비교표',        en: 'AI Model Comparison',       icon: '📊' },
    'markdown-chat-exporter':    { ko: 'AI 채팅 내보내기',      en: 'Markdown Chat Exporter', icon: '💬' },
    /* ── 배치 16 ── */
    'text-case-detector':        { ko: '케이스 감지기',          en: 'Case Detector',         icon: 'Aa' },
    'unicode-inspector':         { ko: '유니코드 인스펙터',      en: 'Unicode Inspector', icon: 'U+' },
    'unicode-converter':         { ko: '유니코드 변환기',        en: 'Unicode Converter',        icon: '∪' },
    'emoji-counter':             { ko: '이모지 카운터',          en: 'Emoji Counter',     icon: '😀' },
    'emoji-remover':             { ko: '이모지 제거기',          en: 'Emoji Remover',     icon: '🚫' },
    'text-encryptor':            { ko: '텍스트 암호화',          en: 'Text Encryptor',       icon: '🔐' },
    'ascii-converter':           { ko: 'ASCII 변환기',           en: 'ASCII Converter',          icon: 'ASCII' },
    'ascii-table':               { ko: 'ASCII 코드표',           en: 'ASCII Table',        icon: '128' },
    'palindrome-checker':        { ko: '회문 검사기',            en: 'Palindrome Checker',       icon: '↔' },
    'anagram-checker':           { ko: '애너그램 검사기',        en: 'Anagram Checker', icon: '≈' },
    'text-statistics':           { ko: '텍스트 통계',            en: 'Text Statistics',         icon: '📊' },
    'keyword-extractor':         { ko: '키워드 추출기',          en: 'Keyword Extractor',     icon: '🔑' },
    'stopword-remover':          { ko: '불용어 제거기',          en: 'Stopword Remover', icon: '✂' },
    'text-merger':               { ko: '텍스트 합치기',          en: 'Text Merger',   icon: '⊕' },
    'line-merger':               { ko: '줄 합치기',              en: 'Line Merger',         icon: '↓↓' },
    'random-word-generator':     { ko: '랜덤 단어 생성기',       en: 'Random Word Generator',   icon: '🎲' },
    'robots-txt-generator':      { ko: 'Robots.txt 생성기',   en: 'Robots.txt Generator', icon: '🤖' },
    'meta-tag-generator':        { ko: 'Meta 태그 생성기',    en: 'Meta Tag Generator', icon: '<M>' },
    'prompt-formatter':          { ko: '프롬프트 포맷터',      en: 'Prompt Formatter', icon: '💬' },
    /* ── 텍스트: 분석 ── */
    'word-counter':              { ko: '단어수 세기',          en: 'Word Counter',     icon: '📝' },
    'character-counter':         { ko: '글자수 세기',          en: 'Character Counter',     icon: '✍️' },
    'line-counter':              { ko: '줄 수 세기',           en: 'Line Counter',       icon: '📏' },
    'sentence-counter':          { ko: '문장 수 세기',         en: 'Sentence Counter',     icon: '💬' },
    'read-time-calculator':      { ko: '읽기 시간 계산기',     en: 'Read Time Calculator',       icon: '⏱️' },
    /* ── 텍스트: 편집 ── */
    'find-replace':              { ko: '찾기 & 바꾸기',        en: 'Find & Replace',           icon: '🔍' },
    'text-cleaner':              { ko: '텍스트 클리너',        en: 'Text Cleaner',   icon: '🧹' },
    'remove-empty-lines':        { ko: '빈 줄 제거',           en: 'Remove Empty Lines',             icon: '🧹' },
    'remove-duplicate-lines':    { ko: '중복 줄 제거',         en: 'Remove Duplicate Lines',           icon: '🗑️' },
    'remove-duplicate-words':    { ko: '중복 단어 제거',       en: 'Remove Duplicate Words',         icon: '🔤' },
    'text-diff-checker':         { ko: '텍스트 비교기',        en: 'Text Diff Checker', icon: '⟷' },
    /* ── 텍스트: 변환 ── */
    'text-sorter':               { ko: '텍스트 줄 정렬기',     en: 'Text Line Sorter',   icon: '↕️' },
    'alphabetizer':              { ko: '알파벳 순 정렬',       en: 'Alphabetizer', icon: '🔡' },
    'text-reverser':             { ko: '텍스트 뒤집기',        en: 'Text Reverser',         icon: '↩️' },
    'text-shuffler':             { ko: '텍스트 셔플',          en: 'Text Shuffler',   icon: '🔀' },
    'slug-generator':            { ko: 'URL 슬러그 생성기',   en: 'Slug Generator',    icon: '🔗' },
    'hashtag-generator':         { ko: '해시태그 생성기',      en: 'Hashtag Generator',   icon: '#️⃣' },
    /* ── 한국 전용: 급여 ── */
    'salary':                    { ko: '연봉 실수령액',        en: 'Take-Home Pay (KR)',       icon: '💰' },
    'salary-raise':              { ko: '연봉 인상 계산기',     en: 'Salary Raise Calc (KR)',       icon: '📈' },
    'salary-negotiation':        { ko: '연봉 협상 계산기',     en: 'Salary Negotiation (KR)',         icon: '🤝' },
    'payslip-calc':              { ko: '급여명세서 계산기',    en: 'Payslip Calculator (KR)',         icon: '📋' },
    'overtime-pay':              { ko: '연장근무수당 계산기',  en: 'Overtime Pay (KR)',     icon: '⏰' },
    'minimum-wage':              { ko: '최저임금 계산기',      en: 'Minimum Wage (KR)',         icon: '💵' },
    'weekly-holiday':            { ko: '주휴수당 계산기',      en: 'Weekly Holiday Pay (KR)',         icon: '📅' },
    'annual-leave':              { ko: '연차 계산기',          en: 'Annual Leave Calc (KR)',         icon: '🏖️' },
    'parental-leave':            { ko: '육아휴직 급여',        en: 'Parental Leave Pay (KR)',         icon: '👶' },
    'severance':                 { ko: '퇴직금 계산기',        en: 'Severance Pay (KR)',     icon: '📦' },
    /* ── 한국 전용: 보험·연금 ── */
    'four-insurance':            { ko: '4대보험 계산기',       en: '4 Major Insurance (KR)',         icon: '🏥' },
    'national-pension':          { ko: '국민연금 조기·연기수령 비교',      en: 'National Pension Early/Late Comparison (KR)',         icon: '🏛️' },
    'health-insurance':          { ko: '건강보험 계산기',      en: 'Health Insurance (KR)',         icon: '💊' },
    'retirement-calc':           { ko: '퇴직연금 계산기',      en: 'Retirement Pension (KR)',         icon: '👴' },
    'retirement-pension':        { ko: '개인연금 계산기',      en: 'Personal Pension (KR)',         icon: '💼' },
    'unemployment':              { ko: '실업급여 계산기',      en: 'Unemployment Benefit (KR)',         icon: '📋' },
    /* ── 한국 전용: 세금 ── */
    'income-tax':                { ko: '종합소득세 계산기',    en: 'Income Tax (KR)',       icon: '📑' },
    'freelancer-tax':            { ko: '프리랜서 세금 계산기', en: 'Freelancer Tax (KR)',   icon: '💻' },
    'capital-gains-tax':         { ko: '양도소득세 계산기',    en: 'Capital Gains Tax (KR)',       icon: '🏠' },
    'stock-tax':                 { ko: '주식 양도세 계산기',   en: 'Stock Tax (KR)',       icon: '📉' },
    'severance-tax':             { ko: '퇴직소득세 계산기',    en: 'Severance Tax (KR)',       icon: '📦' },
    'gift-tax':                  { ko: '증여세 계산기',        en: 'Gift Tax (KR)',           icon: '🎁' },
    'inheritance-tax':           { ko: '상속세 계산기',        en: 'Inheritance Tax (KR)',           icon: '⚖️' },
    /* ── 한국 전용: 부동산 ── */
    'loan-calc':                 { ko: '대출이자 계산기',      en: 'Loan Interest (KR)',       icon: '🏦' },
    'ltv-calculator':            { ko: 'LTV 계산기',           en: 'LTV Calculator (KR)',          icon: '📊' },
    'dsr-calc':                  { ko: 'DSR 계산기',           en: 'DSR Calculator (KR)',          icon: '📊' },
    'prepayment-fee':            { ko: '중도상환수수료 계산기', en: 'Prepayment Fee (KR)',   icon: '💳' },
    'realestate-fee':            { ko: '부동산 중개수수료',    en: 'Real Estate Fee (KR)', icon: '🏠' },
    'rent-convert':              { ko: '전월세 전환 계산기',   en: 'Rent Conversion (KR)',         icon: '🏘️' },
    'acquisition-tax':           { ko: '취득세 계산기',        en: 'Acquisition Tax (KR)',           icon: '🏠' },
    'property-tax':              { ko: '재산세 계산기',        en: 'Property Tax (KR)',       icon: '🏛️' },
    'cheongyak-score':           { ko: '청약 가점 계산기',     en: 'Housing Subscription (KR)',     icon: '🏠' },
    'credit-loan-limit':         { ko: '신용대출 한도 계산기', en: 'Credit Loan Limit (KR)',   icon: '💳' },
    /* ── 한국 전용: 날짜·일상 ── */
    'korean-age':                { ko: '한국 나이 계산기',     en: 'Korean Age Calculator',       icon: '🎂' },
    'dday':                      { ko: 'D-Day 계산기',         en: 'D-Day Calculator',          icon: '📅' },
    'working-days-calc':         { ko: '근무일 계산기',        en: 'Working Days Calc (KR)',     icon: '📅' },
    /* ── 배치 17: 이미지 도구 ── */
    'svg-viewer':                { ko: 'SVG 뷰어',             en: 'SVG Viewer',        icon: '🎨' },
    'svg-to-png':                { ko: 'SVG → PNG',            en: 'SVG to PNG',              icon: '🖼' },
    'png-to-svg':                { ko: 'PNG → SVG',            en: 'PNG to SVG',              icon: '🔄' },
    'image-cropper':             { ko: '이미지 크롭',          en: 'Image Cropper',         icon: '✂️' },
    'image-rotator':             { ko: '이미지 회전',          en: 'Image Rotator',             icon: '🔁' },
    'image-watermark':           { ko: '이미지 워터마크',      en: 'Image Watermark', icon: '💧' },
    'exif-viewer':               { ko: 'EXIF 뷰어',            en: 'EXIF Viewer',       icon: '📷' },
    'exif-remover':              { ko: 'EXIF 제거기',          en: 'EXIF Remover',       icon: '🛡️' },
    'ico-converter':             { ko: 'ICO 변환기',           en: 'ICO Converter',      icon: '🔧' },
    'webp-to-jpg':               { ko: 'WebP → JPG',           en: 'WebP to JPG',             icon: '📸' },
    'image-color-extractor':     { ko: '이미지 색상 추출기',   en: 'Image Color Extractor',       icon: '🎨' },
    'blur-image':                { ko: '이미지 블러',          en: 'Blur Image',           icon: '🌫️' },
    'pixelate-image':            { ko: '이미지 픽셀화',        en: 'Pixelate Image',       icon: '⬛' },
    /* ── 배치 18: PDF 도구 ── */
    'pdf-password-remover':      { ko: 'PDF 비밀번호 제거',    en: 'PDF Password Remover',     icon: '🔓' },
    'pdf-password-adder':        { ko: 'PDF 비밀번호 추가',    en: 'PDF Password Adder',     icon: '🔒' },
    'pdf-rotate':                { ko: 'PDF 페이지 회전',      en: 'PDF Page Rotate',         icon: '🔁' },
    'pdf-reorder-pages':         { ko: 'PDF 페이지 순서 변경', en: 'PDF Reorder Pages',     icon: '📑' },
    'pdf-extract-images':        { ko: 'PDF 이미지 추출',      en: 'PDF Extract Images',           icon: '🖼️' },
    'pdf-metadata-viewer':       { ko: 'PDF 메타데이터 뷰어',  en: 'PDF Metadata Viewer', icon: '📋' },
    'pdf-watermark':             { ko: 'PDF 워터마크',         en: 'PDF Watermark',   icon: '💧' },
    'pdf-to-text':               { ko: 'PDF → TXT',            en: 'PDF to Text',               icon: '📄' },
    'typing-speed-test':         { ko: '타이핑 속도 테스트',   en: 'Typing Speed Test',  icon: '⌨' },
    'cps-calculator':            { ko: 'CPS 계산기',           en: 'CPS Calculator',         icon: '🖱' },
    'wpm-calculator':            { ko: 'WPM 계산기',           en: 'WPM Calculator',         icon: '📊' },
    'reading-level-checker':     { ko: '독해 수준 분석기',     en: 'Reading Level Checker',  icon: '📖' },
    'keyword-density-checker':   { ko: '키워드 밀도 분석기',   en: 'Keyword Density Checker',    icon: '🔑' },
    'seo-title-generator':       { ko: 'SEO 제목 생성기',      en: 'SEO Title Generator', icon: '✏' },
    'meta-description-generator':{ ko: '메타 설명 생성기',     en: 'Meta Description Generator', icon: '📝' },
    'yaml-validator':            { ko: 'YAML 검증기',          en: 'YAML Validator',      icon: '✅' },
    'json-to-xml':               { ko: 'JSON → XML',          en: 'JSON to XML',             icon: '📦' },
    'html-minifier':             { ko: 'HTML 압축기',          en: 'HTML Minifier',    icon: '🗜️' },
    'css-minifier':              { ko: 'CSS 압축기',           en: 'CSS Minifier',     icon: '🎨' },
    'javascript-minifier':       { ko: 'JS 압축기',            en: 'JS Minifier',      icon: '⚡' },
    'javascript-beautifier':     { ko: 'JS 포매터',            en: 'JS Beautifier',      icon: '✨' },
    'css-beautifier':            { ko: 'CSS 포매터',           en: 'CSS Beautifier',     icon: '🖌️' },
    'image-prompt-generator':    { ko: '이미지 프롬프트 생성기', en: 'Image Prompt Generator', icon: '🎨' },
    'youtube-script-generator':  { ko: '유튜브 스크립트 생성기', en: 'YouTube Script Generator', icon: '🎬' },
    'prompt-optimizer':          { ko: 'AI 프롬프트 최적화기', en: 'AI Prompt Optimizer', icon: '⚡' },
    'system-prompt-generator':   { ko: 'AI 시스템 프롬프트 생성기', en: 'AI System Prompt Generator', icon: '🤖' },
    'ai-email-generator':        { ko: '이메일 템플릿 생성기', en: 'Email Template Generator', icon: '📧' },
    'ai-resume-generator':       { ko: '이력서 템플릿 생성기', en: 'Resume Template Generator', icon: '📄' },
    'ai-cover-letter-generator': { ko: '자기소개서 템플릿 생성기', en: 'Cover Letter Template Generator', icon: '✍️' },
    'ai-product-description-generator': { ko: '제품 설명 템플릿 생성기', en: 'Product Description Template Generator', icon: '🛍️' },
    'ai-blog-title-generator':   { ko: '블로그 제목 템플릿 생성기', en: 'Blog Title Template Generator', icon: '📝' },
    'ai-youtube-title-generator':{ ko: '유튜브 제목 템플릿 생성기', en: 'YouTube Title Template Generator', icon: '▶️' },
    'ai-thumbnail-title-generator':{ ko: '썸네일 문구 템플릿 생성기', en: 'Thumbnail Title Template Generator', icon: '🖼️' },
    'ai-tweet-generator':        { ko: '트윗 템플릿 생성기', en: 'Tweet Template Generator', icon: '🐦' },
    'ai-linkedin-post-generator':{ ko: '링크드인 포스트 템플릿 생성기', en: 'LinkedIn Post Template Generator', icon: '💼' },
    'json-schema-generator':     { ko: 'JSON 스키마 생성기', en: 'JSON Schema Generator', icon: '📐' },
    'json-schema-validator':     { ko: 'JSON 스키마 검증기', en: 'JSON Schema Validator', icon: '✅' },
    'yaml-diff-checker':         { ko: 'YAML Diff 비교기', en: 'YAML Diff Checker', icon: '⟷' },
    'csv-diff-checker':          { ko: 'CSV Diff 비교기', en: 'CSV Diff Checker', icon: 'CSV' },
    'sql-query-explainer':       { ko: 'SQL 쿼리 설명기', en: 'SQL Query Explainer', icon: 'SQL?' },
    'uuid-extractor':            { ko: 'UUID 추출기', en: 'UUID Extractor', icon: 'UUID↑' },
    'api-response-viewer':       { ko: 'API 응답 뷰어', en: 'API Response Viewer', icon: '🔍' },
    /* ── 배치 24: SEO 도구 ── */
    'keyword-difficulty-estimator': { ko: '키워드 난이도 평가기', en: 'Keyword Difficulty Estimator', icon: '📊' },
    'sitemap-extractor':         { ko: '사이트맵 URL 추출기', en: 'Sitemap Extractor', icon: '🗺️' },
    'serp-snippet-preview':      { ko: 'SERP 스니펫 미리보기', en: 'SERP Snippet Preview', icon: '🔍' },
    'open-graph-preview':        { ko: 'Open Graph 미리보기', en: 'Open Graph Preview', icon: '🌐' },
    'keyword-cannibalization-checker': { ko: '키워드 카니발리제이션 검사기', en: 'Keyword Cannibalization Checker', icon: '🔑' },
    /* ── 배치 24: 텍스트 도구 ── */
    'remove-special-characters': { ko: '특수 문자 제거기', en: 'Remove Special Characters', icon: '✂️' },
    'text-summarizer':           { ko: '텍스트 요약기', en: 'Text Summarizer', icon: '📝' },
    'word-frequency-counter':    { ko: '단어 빈도 분석기', en: 'Word Frequency Counter', icon: '📊' },
    'ngram-analyzer':            { ko: 'N-그램 분석기', en: 'N-Gram Analyzer', icon: 'N-g' },
    'text-similarity-checker':   { ko: '텍스트 유사도 검사기', en: 'Text Similarity Checker', icon: '≈' },
    // 배치 25
    'pdf-ocr':                   { ko: 'PDF OCR 텍스트 추출기', en: 'PDF OCR Text Extractor', icon: '🔍' },
    'css-gradient-generator':    { ko: 'CSS 그라디언트 편집기', en: 'CSS Gradient Editor', icon: '🌈' },
    'tailwind-color-generator':  { ko: 'Tailwind 색상 찾기', en: 'Tailwind Color Finder', icon: '🎨' },
    'color-blindness-simulator': { ko: '색맹 시뮬레이터', en: 'Color Blindness Simulator', icon: '👁️' },
    // finance calculators
    'cagr-calculator':           { ko: 'CAGR 계산기', en: 'CAGR Calculator', icon: '📈' },
    'margin-calculator':         { ko: '마진 계산기', en: 'Margin Calculator', icon: '💰' },
    'profit-calculator':         { ko: '손익 계산기', en: 'Profit Calculator', icon: '📋' },
    'break-even-calculator':     { ko: '손익분기점 계산기', en: 'Break-Even Calculator', icon: '⚖️' },
    'commission-calculator':     { ko: '수수료 계산기', en: 'Commission Calculator', icon: '🤝' },
    'discount-calculator':       { ko: '할인 계산기', en: 'Discount Calculator', icon: '🏷️' },
    // productivity
    'meeting-cost-calculator':   { ko: '회의 비용 계산기', en: 'Meeting Cost Calculator', icon: '💸' },
    'freelancer-rate-calculator':{ ko: '프리랜서 요율 계산기', en: 'Freelancer Rate Calculator', icon: '🧮' },
    'time-zone-meeting-planner': { ko: '시간대 회의 플래너', en: 'Time Zone Meeting Planner', icon: '🌍' },
    // 배치 27 (고아 페이지)
    'avif-to-jpg':               { ko: 'AVIF → JPG 변환기', en: 'AVIF to JPG Converter', icon: '🖼️' },
    'heic-to-jpg':               { ko: 'HEIC → JPG 변환기', en: 'HEIC to JPG Converter', icon: '📷' },
    'image-dimension-checker':   { ko: '이미지 크기 확인기', en: 'Image Dimension Checker', icon: '📐' },
    'image-dpi-checker':         { ko: '이미지 DPI 확인기', en: 'Image DPI Checker', icon: '🔍' },
    'jpg-to-avif':               { ko: 'JPG → AVIF 변환기', en: 'JPG to AVIF Converter', icon: '🖼️' },
    'jpg-to-heic':               { ko: 'JPG → HEIC 변환기', en: 'JPG to HEIC Converter', icon: '🖼️' },
    'transparent-background-maker':{ ko: '투명 배경 만들기', en: 'Transparent Background Maker', icon: '🪄' },
    'svg-cleaner':               { ko: 'SVG 클리너', en: 'SVG Cleaner', icon: '🧹' },
    'pdf-metadata-remover':      { ko: 'PDF 메타데이터 제거기', en: 'PDF Metadata Remover', icon: '🗑️' },
    'pdf-size-analyzer':         { ko: 'PDF 크기 분석기', en: 'PDF Size Analyzer', icon: '📊' },
    'pdf-word-counter':          { ko: 'PDF 단어 수 카운터', en: 'PDF Word Counter', icon: '📄' },
    // 배치 28
    'qr-code-generator':         { ko: 'QR코드 생성기', en: 'QR Code Generator', icon: '📲' },
    'lorem-ipsum-generator':     { ko: '로렘 입숨 생성기', en: 'Lorem Ipsum Generator', icon: '📝' },
    // 배치 29 (고아 페이지 등록)
    'health-insurance-calc':     { ko: '건강보험료 정산 계산기', en: 'Health Insurance Settlement Calculator', icon: '💊' },
    'national-pension-calculator': { ko: '국민연금 계산기', en: 'National Pension Calculator (KR)', icon: '🏛️' },
  };

  // ── 토픽 클러스터 ────────────────────────────────────────────────
  // 같은 배열 안의 도구들이 서로 "관련 도구"가 됨
  var GROUPS = [
    // 금융: 저축·투자
    ['compound-interest','savings-calc','investment-return-calculator','roi-calculator','fire-calculator','inflation-calculator'],
    // 금융: 대출·모기지
    ['loan-calc','loan-calculator-en','mortgage-calculator'],
    // 금융: 세금·환율
    ['vat-calculator-global','currency-converter','inflation-calculator'],
    // 건강
    ['bmi-calc','body-fat-calculator','calorie-calculator','macro-calculator','water-intake','pace-calculator'],
    // 임신
    ['pregnancy-due-date','bmi-calc','calorie-calculator','water-intake'],
    // 일상: 시간·날짜
    ['age-calculator','date-calc','time-calculator','business-days-calculator','countdown-timer','sleep-calculator','pomodoro-timer'],
    // 일상: 비용·유틸
    ['tip-calculator','split-calculator','percent-calc','fuel-cost-calculator','electricity-cost-calculator'],
    // 개발자: 포맷터
    ['json-formatter','json-validator','json-viewer','json-minifier','xml-formatter','yaml-formatter','sql-formatter','markdown-preview'],
    // 개발자: 인코딩·해시
    ['base64-encoder','base64-decoder','html-encoder','base64-image','hash-generator'],
    ['url-encoder','url-decoder','html-encoder','html-decoder','slug-generator'],
    // 개발자: 개발 유틸
    ['cron-generator','cron-parser','regex-tester','timestamp','uuid-generator','uuid-validator','jwt-decoder','jwt-generator'],
    // 개발자: 생성기
    ['qr-code-generator','barcode-generator','random-string','lorem-ipsum-generator','password-generator','uuid-generator'],
    // 개발자: 변환
    ['number-converter','unit-converter','timezone-converter','case-converter','json-to-csv','csv-to-json'],
    // 개발자: 색상
    ['color-converter','color-palette','color-picker','color-contrast-checker'],
    // 개발자: 이미지
    ['image-compressor','image-resizer','image-to-webp','webp-to-png','png-to-jpg','base64-image'],
    // 배치 17: SVG
    ['svg-viewer','svg-to-png','png-to-svg','image-compressor'],
    // 배치 17: 이미지 편집
    ['image-cropper','image-rotator','image-watermark','image-resizer','image-compressor'],
    // 배치 17: EXIF/메타데이터
    ['exif-viewer','exif-remover','image-compressor','image-resizer'],
    // 배치 17: 파비콘/ICO
    ['ico-converter','favicon-generator','svg-to-png','image-compressor'],
    // 배치 17: 포맷 변환
    ['webp-to-jpg','image-to-webp','webp-to-png','png-to-jpg','image-compressor'],
    // 배치 17: 색상 추출
    ['image-color-extractor','color-picker','color-converter','color-palette'],
    // 배치 17: 이미지 효과
    ['blur-image','pixelate-image','image-rotator','image-cropper','image-watermark'],
    // 배치 17: Base64 이미지
    ['base64-image','base64-encoder','base64-decoder'],
    ['markdown-preview','html-to-markdown','html-encoder','html-decoder'],
    ['csv-to-json','json-to-csv','csv-viewer','json-formatter','text-diff-checker'],
    // 개발자: PDF
    ['pdf-merge','pdf-split','pdf-to-image','image-to-pdf','pdf-compressor','pdf-page-counter'],
    // 배치 18: PDF 보안
    ['pdf-password-remover','pdf-password-adder','pdf-merge','pdf-compressor'],
    // 배치 18: PDF 편집
    ['pdf-rotate','pdf-reorder-pages','pdf-merge','pdf-split','pdf-compressor'],
    // 배치 18: PDF 추출/변환
    ['pdf-to-text','pdf-extract-images','pdf-metadata-viewer','pdf-to-image'],
    // 배치 18: PDF 꾸미기
    ['pdf-watermark','pdf-metadata-viewer','pdf-compressor','pdf-merge','pdf-split'],
    // 배치 19: 속도/시간 측정
    ['wpm-calculator','typing-speed-test','cps-calculator','reading-level-checker'],
    // 배치 19: SEO 콘텐츠 도구
    ['seo-title-generator','meta-description-generator','keyword-density-checker','slug-generator'],
    // 배치 19: 슬러그/URL
    ['url-encoder','url-decoder','slug-generator'],
    // 배치 19: 텍스트 분석
    ['reading-level-checker','keyword-density-checker','word-counter','character-counter','text-statistics'],
    // 배치 20: YAML/XML 변환
    ['yaml-validator','yaml-to-json','json-to-yaml','json-to-xml','xml-to-json','xml-validator'],
    // 배치 20: 압축기
    ['html-minifier','css-minifier','javascript-minifier','sql-minifier','json-minifier'],
    // 배치 20: 포매터
    ['javascript-beautifier','css-beautifier','json-viewer','graphql-formatter','sql-validator'],
    // 배치 21: AI 프롬프트 도구
    ['image-prompt-generator','youtube-script-generator','prompt-cleaner','prompt-template-generator'],
    // 배치 22: AI 프롬프트 개선/최적화
    ['prompt-optimizer','system-prompt-generator','prompt-cleaner'],
    // 배치 22: AI 콘텐츠 생성 (텍스트)
    ['ai-email-generator','ai-resume-generator','ai-cover-letter-generator','ai-product-description-generator'],
    // 배치 22: AI 소셜/콘텐츠 제목
    ['ai-blog-title-generator','ai-youtube-title-generator','ai-thumbnail-title-generator','ai-tweet-generator','ai-linkedin-post-generator'],
    // 배치 22: 유튜브 콘텐츠 도구
    ['ai-youtube-title-generator','ai-thumbnail-title-generator','youtube-script-generator','image-prompt-generator'],
    // 배치 23: JSON 스키마
    ['json-schema-generator','json-schema-validator','json-validator','json-diff','json-flattener'],
    // 배치 23: XML 도구
    ['xml-formatter','xml-validator','xml-to-json','json-to-xml'],
    // 배치 23: Diff 도구
    ['yaml-diff-checker','csv-diff-checker','json-diff','text-diff-checker'],
    // 배치 23: SQL 도구
    ['sql-query-explainer','sql-validator','sql-minifier','sql-to-json','sql-formatter'],
    // 배치 23: 정규식 도구
    ['regex-generator','regex-cheatsheet'],
    // 배치 23: 시간/날짜 도구
    ['timestamp','cron-parser'],
    // 배치 23: UUID 도구
    ['uuid-extractor','uuid-converter','uuid-validator','ulid-generator','nanoid-generator'],
    // 배치 23: API 도구
    ['api-response-viewer','api-tester','http-request-builder','curl-generator','curl-parser','webhook-tester'],
    // 배치 24: SEO 도구
    ['keyword-difficulty-estimator','keyword-grouping-tool','keyword-density-checker','keyword-extractor'],
    ['sitemap-extractor','sitemap-generator','sitemap-validator','robots-txt-validator'],
    ['robots-txt-generator','robots-txt-validator','sitemap-extractor','meta-tag-analyzer'],
    ['serp-snippet-preview','open-graph-preview','meta-tag-generator','meta-tag-analyzer'],
    ['serp-snippet-preview','seo-title-generator','meta-description-generator','keyword-difficulty-estimator'],
    ['open-graph-preview','open-graph-generator','twitter-card-generator','meta-tag-analyzer'],
    ['schema-markup-generator','schema-validator'],
    ['schema-markup-generator','schema-validator'],
    ['schema-markup-generator','hreflang-generator'],
    ['keyword-cannibalization-checker','keyword-difficulty-estimator','keyword-grouping-tool','keyword-density-checker'],
    // 배치 24: 텍스트 도구
    ['text-case-detector','case-converter'],
    ['text-case-detector','case-converter'],
    ['text-case-detector','case-converter'],
    ['remove-special-characters','text-cleaner','emoji-remover','stopword-remover'],
    ['remove-duplicate-lines','text-sorter','text-merger'],
    ['text-summarizer','word-frequency-counter','keyword-extractor','reading-level-checker','text-statistics'],
    ['word-frequency-counter','ngram-analyzer','keyword-extractor','text-statistics','stopword-remover'],
    ['ngram-analyzer','word-frequency-counter','keyword-extractor','text-similarity-checker','keyword-density-checker'],
    ['text-similarity-checker','text-diff-checker','ngram-analyzer','word-frequency-counter','text-statistics'],
    // AI 도구
    ['ai-token-counter','ai-cost-calculator','chatgpt-token-counter','prompt-formatter','word-counter','character-counter'],
    ['utm-builder','slug-generator','url-encoder','url-decoder','qr-code-generator'],
    ['robots-txt-generator','meta-tag-generator','utm-builder','slug-generator','html-encoder','url-encoder'],
    ['ip-address-lookup','utm-builder','robots-txt-generator','url-encoder','url-decoder'],
    ['sitemap-generator','robots-txt-generator','robots-txt-validator','xml-validator','sitemap-validator'],
    ['meta-tag-analyzer','meta-tag-generator','open-graph-generator','robots-txt-validator','canonical-tag-checker'],
    ['open-graph-generator','meta-tag-generator','twitter-card-generator','meta-tag-analyzer','utm-builder'],
    ['twitter-card-generator','open-graph-generator','meta-tag-generator','meta-tag-analyzer','utm-builder'],
    ['schema-markup-generator','schema-validator','meta-tag-generator','open-graph-generator','robots-txt-generator'],
    ['schema-validator','schema-markup-generator','meta-tag-analyzer','canonical-tag-checker','meta-tag-generator'],
    ['hreflang-generator','canonical-tag-checker','meta-tag-generator','sitemap-generator','robots-txt-generator'],
    ['canonical-tag-checker','hreflang-generator','meta-tag-analyzer','robots-txt-validator','sitemap-generator'],
    // SEO: 키워드
    ['keyword-grouping-tool','keyword-density-checker','meta-tag-analyzer','utm-builder'],
    // 네트워크: 헤더·리다이렉트
    ['redirect-checker','http-header-checker','cors-header-checker','user-agent-parser','ip-address-lookup'],
    ['http-header-checker','csp-generator','csp-validator','cors-header-checker','redirect-checker'],
    ['user-agent-parser','http-header-checker','redirect-checker','ip-address-lookup','dns-lookup'],
    // 네트워크: DNS·WHOIS·SSL
    ['dns-lookup','whois-lookup','ip-address-lookup','ssl-checker','redirect-checker'],
    ['whois-lookup','dns-lookup','ip-address-lookup','ssl-checker','canonical-tag-checker'],
    ['ssl-checker','ssl-decoder','csr-generator','dns-lookup','http-header-checker'],
    ['ssl-decoder','ssl-checker','csr-generator','http-header-checker','dns-lookup'],
    ['csr-generator','ssl-checker','ssl-decoder','nginx-config-generator','apache-config-generator'],
    // 서버: 설정 생성
    ['htaccess-generator','nginx-config-generator','apache-config-generator','csp-generator','cors-header-checker'],
    ['nginx-config-generator','apache-config-generator','htaccess-generator','csp-generator','ssl-checker'],
    ['apache-config-generator','nginx-config-generator','htaccess-generator','csp-generator','ssl-checker'],
    ['csp-generator','csp-validator','http-header-checker','cors-header-checker','htaccess-generator'],
    ['csp-validator','csp-generator','http-header-checker','cors-header-checker','meta-tag-analyzer'],
    // 유틸리티
    ['mime-type-finder','user-agent-parser','http-header-checker','redirect-checker','ip-address-lookup'],
    ['website-speed-estimator','sitemap-validator','redirect-checker','http-header-checker','robots-txt-validator'],
    ['sitemap-validator','sitemap-generator','robots-txt-validator','xml-validator','website-speed-estimator'],
    ['favicon-generator','meta-tag-generator','open-graph-generator','twitter-card-generator','meta-tag-analyzer'],
    // 배치 14: JWT·보안
    ['jwt-decoder','jwt-generator','hmac-generator'],
    ['hmac-generator','hash-checker','bcrypt-generator','bcrypt-validator','rsa-key-generator'],
    ['hash-checker','hmac-generator','bcrypt-generator'],
    ['bcrypt-generator','bcrypt-validator','hash-checker','hmac-generator','password-generator'],
    ['rsa-key-generator','ssh-key-generator','ssl-checker','csr-generator','hmac-generator'],
    ['ssh-key-generator','rsa-key-generator','csr-generator','ssl-checker','htaccess-generator'],
    // 배치 14: JSON 변환·분석
    ['json-diff','json-flattener','json-path-tester','json-formatter','json-validator'],
    ['json-to-yaml','yaml-to-json','json-formatter','yaml-formatter','xml-to-json'],
    ['xml-to-json','json-to-yaml','yaml-to-json','xml-formatter','json-formatter'],
    ['json-path-tester','json-diff','json-flattener','json-viewer','json-formatter'],
    // 배치 14: GraphQL·SQL
    ['graphql-formatter','graphql-query-builder','json-formatter','json-validator','api-tester'],
    ['sql-minifier','sql-validator','sql-formatter','sql-to-json','json-to-csv'],
    ['sql-to-json','sql-minifier','csv-to-json','json-to-csv','json-formatter'],
    // 배치 14: HTTP·API
    ['curl-generator','curl-parser','http-request-builder','api-tester','webhook-tester'],
    ['webhook-tester','webhook-generator','hmac-generator','api-tester','curl-generator'],
    ['http-request-builder','curl-generator','curl-parser','api-tester','user-agent-parser'],
    // 배치 14: Regex
    ['regex-generator','regex-cheatsheet','regex-tester','json-path-tester','find-replace'],
    ['regex-cheatsheet','regex-generator','regex-tester','find-replace','text-cleaner'],
    // 배치 14: ID 생성
    ['uuid-converter','uuid-generator','ulid-generator','nanoid-generator','random-string'],
    ['ulid-generator','nanoid-generator','uuid-generator','uuid-converter','random-string'],
    // 배치 15: 프롬프트 도구
    ['prompt-cleaner','prompt-template-generator','prompt-variable-extractor','ai-cost-calculator'],
    ['prompt-template-generator','prompt-cleaner','prompt-variable-extractor','ai-model-comparison','chatgpt-token-counter'],
    ['prompt-variable-extractor','prompt-template-generator','prompt-cleaner','ai-cost-calculator'],
    // 배치 15: AI 비교
    ['markdown-chat-exporter','prompt-cleaner','prompt-template-generator','text-cleaner'],
    // 배치 16: 유니코드·인코딩
    ['unicode-inspector','unicode-converter','ascii-converter','ascii-table'],
    ['unicode-inspector','unicode-converter','ascii-converter'],
    ['ascii-converter','ascii-table','unicode-inspector'],
    // 배치 16: 이모지·텍스트 유틸
    ['emoji-counter','emoji-remover','text-case-detector','text-statistics'],
    ['emoji-remover','emoji-counter','text-cleaner','remove-empty-lines','stopword-remover'],
    // 배치 16: 암호화
    ['text-encryptor','bcrypt-generator','hmac-generator'],
    ['text-encryptor','bcrypt-validator','hash-checker'],
    // 배치 16: 케이스·중복
    ['text-case-detector','case-converter','remove-duplicate-lines','text-diff-checker'],
    ['remove-duplicate-lines','text-case-detector','find-replace','text-diff-checker'],
    // 배치 16: 언어·단어 분석
    ['palindrome-checker','anagram-checker','text-statistics','keyword-extractor','stopword-remover'],
    ['anagram-checker','palindrome-checker','text-statistics','keyword-extractor','random-word-generator'],
    ['text-statistics','keyword-extractor','stopword-remover','word-counter','keyword-density-checker'],
    ['keyword-extractor','stopword-remover','text-statistics','keyword-density-checker','word-counter'],
    ['stopword-remover','keyword-extractor','text-statistics','text-cleaner','remove-empty-lines'],
    // 배치 16: 병합
    ['text-merger','line-merger','text-sorter','text-diff-checker','find-replace'],
    ['line-merger','text-merger','remove-empty-lines','remove-duplicate-lines','text-sorter'],
    ['random-word-generator','lorem-ipsum-generator','random-string','hashtag-generator','keyword-extractor'],
    // 텍스트: 분석·카운팅
    ['word-counter','character-counter','line-counter','sentence-counter','read-time-calculator','keyword-density-checker'],
    // 텍스트: 편집·클리닝
    ['find-replace','text-cleaner','remove-empty-lines','remove-duplicate-lines','remove-duplicate-words','text-diff-checker'],
    // 텍스트: 정렬·변환
    ['text-sorter','alphabetizer','text-reverser','text-shuffler','slug-generator','hashtag-generator','case-converter'],
    // 한국: 급여
    ['salary','salary-raise','salary-negotiation','payslip-calc','overtime-pay','minimum-wage','weekly-holiday','annual-leave','parental-leave','severance'],
    // 한국: 보험·연금
    ['four-insurance','national-pension','national-pension-calculator','health-insurance','health-insurance-calc','retirement-calc','retirement-pension','unemployment'],
    // 한국: 세금
    ['income-tax','freelancer-tax','capital-gains-tax','stock-tax','severance-tax','gift-tax','inheritance-tax'],
    // 한국: 부동산
    ['loan-calc','ltv-calculator','dsr-calc','prepayment-fee','realestate-fee','rent-convert','acquisition-tax','property-tax','cheongyak-score','credit-loan-limit'],
    // 한국: 날짜
    ['korean-age','dday','working-days-calc','age-calculator','date-calc'],
    // PDF 도구
    ['pdf-ocr','pdf-page-counter','pdf-compressor'],
    ['pdf-ocr','pdf-to-text'],
    // 색상/그라디언트 도구
    ['css-gradient-generator','tailwind-color-generator'],
    ['tailwind-color-generator','color-blindness-simulator'],
    ['color-blindness-simulator','tailwind-color-generator','image-color-extractor','color-contrast-checker'],
    ['color-blindness-simulator','color-contrast-checker','tailwind-color-generator'],
    // 금융 계산기
    ['cagr-calculator','roi-calculator','investment-return-calculator','compound-interest'],
    ['margin-calculator','profit-calculator','break-even-calculator','commission-calculator','roi-calculator'],
    ['vat-calc','discount-calculator','percent-calc'],
    ['discount-calculator','percent-calc','cagr-calculator'],
    // 생산성 도구
    ['meeting-cost-calculator','freelancer-rate-calculator','time-zone-meeting-planner'],
    ['freelancer-rate-calculator','meeting-cost-calculator','wpm-calculator'],
    ['time-zone-meeting-planner','meeting-cost-calculator','time-calculator','business-days-calculator'],
    // 배치 27 이미지 변환
    ['avif-to-jpg','jpg-to-avif','heic-to-jpg','jpg-to-heic','webp-to-jpg'],
    ['heic-to-jpg','avif-to-jpg','jpg-to-heic','image-dimension-checker'],
    ['image-dimension-checker','image-dpi-checker','exif-viewer','image-color-extractor'],
    ['image-dpi-checker','image-dimension-checker','exif-viewer'],
    ['transparent-background-maker','image-cropper','blur-image','pixelate-image','image-rotator'],
    ['svg-cleaner','svg-viewer','svg-to-png'],
    ['svg-cleaner','svg-to-png','png-to-svg'],
    // 배치 27 PDF
    ['pdf-metadata-remover','pdf-metadata-viewer','pdf-size-analyzer','pdf-word-counter'],
    ['pdf-size-analyzer','pdf-metadata-remover','pdf-word-counter','pdf-compressor','pdf-page-counter'],
    ['pdf-word-counter','pdf-size-analyzer','pdf-to-text','pdf-ocr'],
    // 배치 28
    ['qr-code-generator','lorem-ipsum-generator','uuid-generator','nanoid-generator','password-generator'],
    ['lorem-ipsum-generator','qr-code-generator','random-word-generator','text-merger'],
    ['severance','health-insurance','national-pension'],
    ['health-insurance','national-pension','severance','meeting-cost-calculator'],
    ['national-pension','health-insurance','severance','cagr-calculator'],
  ];

  // ── 관련 도구 맵 빌드 ────────────────────────────────────────────
  // 같은 그룹에서 최대 MAX_RELATED개 선택 (자기 자신 제외, 거리 가까운 순)
  var MAX_RELATED = 5;
  var RELATED = {};

  GROUPS.forEach(function (group) {
    group.forEach(function (slug, idx) {
      if (!RELATED[slug]) RELATED[slug] = [];
      // 같은 그룹 내 가까운 이웃부터: 앞뒤 2, 3, ... 거리 순
      for (var dist = 1; dist < group.length; dist++) {
        [-dist, dist].forEach(function (d) {
          var j = idx + d;
          if (j >= 0 && j < group.length) {
            var other = group[j];
            if (other !== slug && RELATED[slug].indexOf(other) === -1) {
              RELATED[slug].push(other);
            }
          }
        });
      }
    });
  });

  // ── 카테고리 허브 맵 ─────────────────────────────────────────────
  var CATEGORY_MAP = {
    // Finance
    'compound-interest':'finance-calculators','savings-calc':'finance-calculators',
    'inflation-calculator':'finance-calculators','currency-converter':'finance-calculators',
    'loan-calculator-en':'finance-calculators',
    'vat-calculator-global':'finance-calculators','mortgage-calculator':'finance-calculators',
    'roi-calculator':'finance-calculators',
    'investment-return-calculator':'finance-calculators',
    'fire-calculator':'finance-calculators',
    // Health
    'bmi-calc':'health-calculators',
    'body-fat-calculator':'health-calculators','calorie-calculator':'health-calculators',
    'macro-calculator':'health-calculators','water-intake':'health-calculators',
    'pace-calculator':'health-calculators','pregnancy-due-date':'health-calculators',
    // Date & Time
    'age-calculator':'date-time-tools','date-calc':'date-time-tools',
    'time-calculator':'date-time-tools','business-days-calculator':'date-time-tools',
    'countdown-timer':'date-time-tools','pomodoro-timer':'date-time-tools',
    'timestamp':'date-time-tools','timezone-converter':'date-time-tools',
    'dday':'date-time-tools','korean-age':'date-time-tools','working-days-calc':'date-time-tools',
    // Data
    'json-formatter':'data-tools','json-validator':'data-tools','json-viewer':'data-tools',
    'json-minifier':'data-tools',
    'xml-formatter':'data-tools','yaml-formatter':'data-tools',
    'sql-formatter':'data-tools','json-to-csv':'data-tools','csv-to-json':'data-tools',
    // Security
    'base64-encoder':'security-tools','base64-decoder':'security-tools',
    
    'url-encoder':'security-tools','url-decoder':'security-tools',
    'html-encoder':'security-tools','html-decoder':'security-tools',
    'hash-generator':'security-tools','jwt-decoder':'security-tools',
    'jwt-generator':'security-tools','password-generator':'security-tools',
    'random-string':'security-tools',
    // Text
    'character-counter':'text-tools','word-counter':'text-tools','line-counter':'text-tools',
    'sentence-counter':'text-tools','read-time-calculator':'text-tools',
    'find-replace':'text-tools','text-reverser':'text-tools',
    'text-shuffler':'text-tools','text-sorter':'text-tools','alphabetizer':'text-tools',
    'remove-empty-lines':'text-tools','remove-duplicate-lines':'text-tools',
    'text-cleaner':'text-tools','text-diff-checker':'text-tools','case-converter':'text-tools',
    // AI
    'ai-token-counter':'ai-tools','ai-cost-calculator':'ai-tools','chatgpt-token-counter':'ai-tools','prompt-formatter':'ai-tools',
    // Developer
    'cron-generator':'developer-tools','cron-parser':'developer-tools',
    'uuid-validator':'developer-tools','regex-tester':'developer-tools',
    'markdown-preview':'developer-tools','html-to-markdown':'developer-tools',
    // Image
    'csv-viewer':'data-tools',
    'image-compressor':'image-tools','image-resizer':'image-tools','webp-to-png':'image-tools','png-to-jpg':'image-tools',
    'image-to-webp':'image-tools','base64-image':'image-tools',
    'svg-viewer':'image-tools','svg-to-png':'image-tools','png-to-svg':'image-tools',
    'image-cropper':'image-tools','image-rotator':'image-tools','image-watermark':'image-tools',
    'exif-viewer':'image-tools','exif-remover':'image-tools','ico-converter':'image-tools',
    'webp-to-jpg':'image-tools','image-color-extractor':'image-tools',
    'blur-image':'image-tools','pixelate-image':'image-tools',
    'color-picker':'image-tools','color-palette':'image-tools','color-converter':'image-tools',
    'color-contrast-checker':'image-tools',
    // PDF
    'pdf-merge':'pdf-tools','pdf-split':'pdf-tools','pdf-compressor':'pdf-tools','pdf-page-counter':'pdf-tools',
    'pdf-to-image':'pdf-tools','image-to-pdf':'pdf-tools',
    'pdf-password-remover':'pdf-tools','pdf-password-adder':'pdf-tools','pdf-rotate':'pdf-tools','pdf-reorder-pages':'pdf-tools',
    'pdf-extract-images':'pdf-tools','pdf-metadata-viewer':'pdf-tools',
    'pdf-watermark':'pdf-tools','pdf-to-text':'pdf-tools',
    'typing-speed-test':'text-tools','cps-calculator':'text-tools',
    'wpm-calculator':'text-tools','reading-level-checker':'text-tools','keyword-density-checker':'text-tools',
    'seo-title-generator':'generator-tools','meta-description-generator':'generator-tools',
    
    'yaml-validator':'developer-tools','json-to-xml':'developer-tools',
    'html-minifier':'developer-tools','css-minifier':'developer-tools',
    'javascript-minifier':'developer-tools','javascript-beautifier':'developer-tools','css-beautifier':'developer-tools',
    
    'image-prompt-generator':'ai-tools','youtube-script-generator':'generator-tools',
    'prompt-optimizer':'ai-tools','system-prompt-generator':'ai-tools',
    'ai-email-generator':'generator-tools','ai-resume-generator':'generator-tools','ai-cover-letter-generator':'generator-tools',
    'ai-product-description-generator':'generator-tools',
    'ai-blog-title-generator':'generator-tools','ai-youtube-title-generator':'generator-tools',
    'ai-thumbnail-title-generator':'generator-tools','ai-tweet-generator':'generator-tools','ai-linkedin-post-generator':'generator-tools',
    
    // Batch 24: SEO
    'keyword-difficulty-estimator':'developer-tools','sitemap-extractor':'developer-tools',
    
    'serp-snippet-preview':'developer-tools','open-graph-preview':'developer-tools',
    
    'keyword-cannibalization-checker':'developer-tools',
    // Batch 24: Text
    
    'remove-special-characters':'text-tools',
    'text-summarizer':'text-tools',
    'word-frequency-counter':'text-tools','ngram-analyzer':'text-tools',
    'text-similarity-checker':'text-tools',
    'json-schema-generator':'developer-tools','json-schema-validator':'developer-tools',
    'yaml-diff-checker':'developer-tools','csv-diff-checker':'developer-tools',
    'sql-query-explainer':'developer-tools',
    
    
    'uuid-extractor':'developer-tools',
    'api-response-viewer':'developer-tools',
    'utm-builder':'generator-tools',
    'robots-txt-generator':'generator-tools','meta-tag-generator':'generator-tools',
    'ip-address-lookup':'developer-tools',
    'sitemap-generator':'generator-tools','xml-validator':'developer-tools',
    'robots-txt-validator':'developer-tools','meta-tag-analyzer':'developer-tools',
    'open-graph-generator':'generator-tools',
    'twitter-card-generator':'generator-tools','schema-markup-generator':'generator-tools',
    'schema-validator':'developer-tools','hreflang-generator':'generator-tools',
    'canonical-tag-checker':'developer-tools',
    // Batch 10
    'keyword-grouping-tool':'developer-tools',
    'redirect-checker':'developer-tools','http-header-checker':'security-tools','user-agent-parser':'developer-tools',
    // Batch 11
    'dns-lookup':'developer-tools','whois-lookup':'developer-tools',
    'ssl-checker':'security-tools','ssl-decoder':'security-tools','csr-generator':'security-tools',
    // Batch 12
    'htaccess-generator':'generator-tools','nginx-config-generator':'generator-tools',
    'apache-config-generator':'generator-tools','csp-generator':'security-tools','csp-validator':'security-tools',
    // Batch 13
    'cors-header-checker':'security-tools','mime-type-finder':'developer-tools',
    'website-speed-estimator':'developer-tools','sitemap-validator':'developer-tools','favicon-generator':'generator-tools',
    // Generator
    'uuid-generator':'generator-tools',
    'barcode-generator':'generator-tools',
    // Batch 14
    
    'json-diff':'data-tools','json-flattener':'data-tools',
    'json-to-yaml':'developer-tools','yaml-to-json':'developer-tools',
    'xml-to-json':'data-tools','json-path-tester':'data-tools',
    'graphql-formatter':'developer-tools','graphql-query-builder':'developer-tools',
    'sql-minifier':'developer-tools','sql-validator':'developer-tools','sql-to-json':'data-tools',
    'curl-generator':'developer-tools','curl-parser':'developer-tools',
    'http-request-builder':'developer-tools','api-tester':'developer-tools',
    'webhook-tester':'developer-tools','webhook-generator':'developer-tools',
    'regex-generator':'developer-tools','regex-cheatsheet':'developer-tools',
    'uuid-converter':'generator-tools','ulid-generator':'generator-tools','nanoid-generator':'generator-tools',
    'hash-checker':'security-tools','bcrypt-generator':'security-tools','bcrypt-validator':'security-tools',
    'hmac-generator':'security-tools','rsa-key-generator':'security-tools','ssh-key-generator':'security-tools',
    // Batch 15
    
    'prompt-cleaner':'ai-tools','prompt-template-generator':'ai-tools',
    'prompt-variable-extractor':'ai-tools','ai-model-comparison':'ai-tools',
    'markdown-chat-exporter':'ai-tools',
    // Batch 16
    'text-case-detector':'text-tools','unicode-inspector':'text-tools',
    'unicode-converter':'text-tools','emoji-counter':'text-tools','emoji-remover':'text-tools',
    'text-encryptor':'text-tools',
    'ascii-converter':'text-tools','ascii-table':'text-tools',
    'palindrome-checker':'text-tools','anagram-checker':'text-tools','text-statistics':'text-tools',
    'keyword-extractor':'text-tools','stopword-remover':'text-tools','text-merger':'text-tools',
    'line-merger':'text-tools','random-word-generator':'text-tools',
    // 배치 25
    'pdf-ocr':'pdf-tools',
    'css-gradient-generator':'image-tools',
    'tailwind-color-generator':'developer-tools','color-blindness-simulator':'image-tools',
    'cagr-calculator':'finance-calculators',
    'margin-calculator':'finance-calculators','profit-calculator':'finance-calculators','break-even-calculator':'finance-calculators',
    'commission-calculator':'finance-calculators','discount-calculator':'finance-calculators',
    
    'meeting-cost-calculator':'date-time-tools',
    'freelancer-rate-calculator':'finance-calculators',
    'time-zone-meeting-planner':'date-time-tools',
    // 배치 27 (고아 페이지)
    'avif-to-jpg':'image-tools','heic-to-jpg':'image-tools',
    'image-dimension-checker':'image-tools','image-dpi-checker':'image-tools',
    'jpg-to-avif':'image-tools','jpg-to-heic':'image-tools',
    'transparent-background-maker':'image-tools',
    'svg-cleaner':'image-tools',
    'pdf-metadata-remover':'pdf-tools','pdf-size-analyzer':'pdf-tools','pdf-word-counter':'pdf-tools',
    // 배치 28
    'qr-code-generator':'generator-tools','lorem-ipsum-generator':'generator-tools',
    // 배치 29 (고아 페이지 등록)
    
    'health-insurance-calc':'health-calculators',
    'national-pension-calculator':'health-calculators',
    
    
    
    // 구형 KO 금융 툴
    'acquisition-tax':'finance-calculators','annual-leave':'finance-calculators',
    'capital-gains-tax':'finance-calculators','cheongyak-score':'finance-calculators',
    'credit-loan-limit':'finance-calculators','dsr-calc':'finance-calculators',
    'electricity-cost-calculator':'finance-calculators','four-insurance':'finance-calculators',
    'freelancer-tax':'finance-calculators','fuel-cost-calculator':'finance-calculators',
    'gift-tax':'finance-calculators','income-tax':'finance-calculators',
    'inheritance-tax':'finance-calculators','loan-calc':'finance-calculators',
    'ltv-calculator':'finance-calculators','minimum-wage':'finance-calculators',
    'overtime-pay':'finance-calculators','parental-leave':'finance-calculators',
    'payslip-calc':'finance-calculators','percent-calc':'finance-calculators',
    'prepayment-fee':'finance-calculators','property-tax':'finance-calculators',
    'realestate-fee':'finance-calculators','rent-convert':'finance-calculators',
    'retirement-calc':'finance-calculators','retirement-pension':'finance-calculators',
    'salary':'finance-calculators','salary-negotiation':'finance-calculators',
    'salary-raise':'finance-calculators',
    'severance':'finance-calculators','severance-tax':'finance-calculators',
    'split-calculator':'finance-calculators','stock-tax':'finance-calculators',
    'tip-calculator':'finance-calculators','unemployment':'finance-calculators',
    'vat-calc':'finance-calculators',
    'weekly-holiday':'finance-calculators',
    // 구형 KO 건강 툴
    'health-insurance':'health-calculators',
    'national-pension':'health-calculators','sleep-calculator':'health-calculators',
    // 텍스트 툴
    'hashtag-generator':'text-tools','remove-duplicate-words':'text-tools',
    // 개발자 툴
    'number-converter':'developer-tools','slug-generator':'developer-tools','unit-converter':'developer-tools',
    // 금융 (맵 누락분 보완)
    'apr-calculator':'finance-calculators','emi-calculator':'finance-calculators',
    'gst-calculator':'finance-calculators','loan-payoff-calculator':'finance-calculators',
    'salary-per-hour-calculator':'finance-calculators','salary-reverse':'finance-calculators',
    'sip-calculator':'finance-calculators',
  };

  var CAT_INFO = {
    'finance-calculators':  { ko:'금융 계산기',     en:'Finance Calculators',   icon:'💰', count:54 },
    'health-calculators':   { ko:'건강 계산기',     en:'Health Calculators',   icon:'🩺', count:12 },
    'date-time-tools':      { ko:'날짜 & 시간',     en:'Date & Time Tools',   icon:'📅', count:13 },
    'data-tools':           { ko:'데이터 포맷터',   en:'Data Formatter Tools', icon:'📊', count:15 },
    'security-tools':       { ko:'보안 & 인코딩',   en:'Security & Encoding', icon:'🔐', count:24 },
    'text-tools':           { ko:'텍스트 도구',     en:'Text Tools', icon:'✍️', count:43 },
    'ai-tools':             { ko:'AI 도구',         en:'AI Tools',     icon:'🤖', count:12 },
    'developer-tools':      { ko:'개발자 도구',     en:'Developer Tools', icon:'💻', count:57 },
    'image-tools':          { ko:'이미지 도구',     en:'Image Tools',   icon:'🖼️', count:33 },
    'pdf-tools':            { ko:'PDF 도구',        en:'PDF Tools',    icon:'📄', count:18 },
    'generator-tools':      { ko:'생성기 도구',     en:'Generator Tools', icon:'⚡', count:31 },
  };

  // ── 현재 페이지 감지 ────────────────────────────────────────────
  var page = location.pathname.split('/').pop().replace(/\.html$/, '') || '';
  // 정적 영문판(SLUG-en.html)은 SLUG 항목을 그대로 쓴다. loan-calculator-en처럼 자체 키가 있으면 그 키 유지.
  var enStatic = false;
  if (!CATEGORY_MAP[page] && /-en$/.test(page) && CATEGORY_MAP[page.slice(0, -3)]) { page = page.slice(0, -3); enStatic = true; }
  // loan-calculator-en은 자체 키가 CATEGORY_MAP/T에 있는 영문판(loan-calc의 영문 쌍) — 키는 유지하되 영문판으로 취급
  else if (page === 'loan-calculator-en' && CATEGORY_MAP[page]) { enStatic = true; }
  var pageCat = CATEGORY_MAP[page];
  // 정적 영문판에서 관련 도구·카테고리 링크는 영문 페이지로 보낸다(없는 slug 예외는 영문 쌍 파일명).
  var EN_STATIC_FILE = { 'loan-calc': 'loan-calculator-en', 'loan-calculator-en': 'loan-calculator-en' };
  function enStaticFile(s) { return EN_STATIC_FILE[s] || (s + '-en'); }

  // ── 브레드크럼 JSON-LD (언어 전환 시 갱신 가능하도록 in-place 업데이트) ──
  function renderBreadcrumbSchema() {
    if (!pageCat) return;
    var catI = CAT_INFO[pageCat];
    var toolI = T[page];
    if (!catI || !toolI) return;
    var lang = getLang();
    var toolName = toolI[lang] || toolI.en;
    var catName  = catI[lang]  || catI.en;
    var schema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type':'ListItem', position:1, name:'MODOO HUB', item:'https://modoohub.com/' },
        { '@type':'ListItem', position:2, name:catName, item:'https://modoohub.com/category/' + pageCat + (enStatic ? '-en' : '') + '.html' },
        { '@type':'ListItem', position:3, name:toolName, item:'https://modoohub.com/' + (enStatic ? enStaticFile(page) : page) + '.html' }
      ]
    };
    var s = document.querySelector('script[data-rt-bc]');
    if (!s) {
      s = document.createElement('script');
      s.type = 'application/ld+json';
      s.setAttribute('data-rt-bc', '1');
      document.head.appendChild(s);
    }
    s.textContent = JSON.stringify(schema);
  }

  // 헤더 카테고리 chip은 정적 .tool-nav(카테고리 링크 + aria-current)로 대체되어 제거됨.
  // (JS 주입 chip은 크롤러/무JS 환경에서 보이지 않았고 정적 nav와 중복이었다)

  // ── 개인정보처리방침 링크 보장 (페이지에 없으면 자동 추가) ──────────
  function renderPrivacyLink() {
    var PRIV_LABEL = { ko: '개인정보처리방침', en: 'Privacy Policy' };
    var label = PRIV_LABEL[getLang()] || PRIV_LABEL.en;
    var privA = document.querySelector('a.rt-privacy-link');
    if (privA) { privA.textContent = label; return; }
    if (document.querySelector('a[href^="privacy.html"]')) return; // 페이지 자체 링크가 이미 있으면 건너뜀
    privA = document.createElement('a');
    privA.href = 'privacy.html';
    privA.className = 'rt-privacy-link';
    privA.textContent = label;
    privA.style.cssText = 'color:inherit;text-decoration:underline;';
    var existingFooter = document.querySelector('footer');
    if (existingFooter) {
      existingFooter.appendChild(document.createTextNode(' · '));
      existingFooter.appendChild(privA);
    } else {
      var newFooter = document.createElement('footer');
      newFooter.style.cssText = 'text-align:center;font-size:12px;color:var(--text-dim,#444);margin-top:32px;padding:16px 0;';
      newFooter.appendChild(privA);
      document.body.appendChild(newFooter);
    }
  }

  // ── 관련 도구 섹션 (언어 전환 시 innerHTML 교체) ──────────────────
  if (page && RELATED[page] && !document.getElementById('rt-style')) {
    var style = document.createElement('style');
    style.id = 'rt-style';
    style.textContent = [
      '.rt-section{margin:32px 0 24px;padding-top:24px;border-top:1px solid var(--glass-border,var(--border,#222));}',
      '.rt-heading{font-size:12px;color:var(--text-dim,#555);font-family:var(--sans,sans-serif);letter-spacing:.08em;margin-bottom:12px;}',
      '.rt-grid{display:flex;flex-wrap:wrap;gap:8px;}',
      '.rt-card{display:flex;align-items:center;gap:8px;padding:9px 14px;min-height:44px;box-sizing:border-box;background:var(--glass,var(--surface,#141414));border:1px solid var(--glass-border,var(--border,#222));border-radius:8px;text-decoration:none;color:var(--text-muted,#aaa);font-size:12px;font-family:var(--sans,sans-serif);transition:border-color .15s,color .15s;}',
      '.rt-card:hover{border-color:var(--cyan,var(--accent,#60a5fa));color:var(--cyan,var(--accent,#60a5fa));}',
      '.rt-icon{font-size:14px;flex-shrink:0;}',
      '.rt-cat-link{display:inline-flex;align-items:center;gap:6px;margin-top:12px;min-height:44px;font-size:12px;color:var(--text-dim,#555);font-family:var(--sans,sans-serif);text-decoration:none;transition:color .15s;}',
      '.rt-cat-link:hover{color:var(--cyan,var(--accent,#60a5fa));}',
    ].join('');
    document.head.appendChild(style);
  }
  function renderRelatedSection() {
    if (!page || !RELATED[page]) return;
    var relatedSlugs = RELATED[page]
      .filter(function (s) { return T[s]; })
      // loan-calc ↔ loan-calculator-en 은 같은 도구의 한·영 쌍 — 현재 페이지와 같은 도구 카드는 뺀다
      .filter(function (s) {
        if (enStatic) return enStaticFile(s) !== enStaticFile(page);
        return s !== 'loan-calculator-en';
      })
      .slice(0, MAX_RELATED);
    if (!relatedSlugs.length) return;

    var lang = getLang();
    var LABELS = { ko: '관련 도구', en: 'Related Tools' };
    var CAT_LABELS = { ko: '카테고리 전체 보기', en: 'Browse all' };

    var catLinkHtml = '';
    if (pageCat && CAT_INFO[pageCat]) {
      var cI = CAT_INFO[pageCat];
      var cName = cI[lang] || cI.en;
      catLinkHtml = '<a href="category/' + pageCat + (enStatic ? '-en' : '') + '.html" class="rt-cat-link">' +
        cI.icon + ' ' + CAT_LABELS[lang] + ' ' + cName + ' (' + cI.count + ') →</a>';
    }
    var GUIDES_LABELS = { ko: '가이드 전체 보기', en: 'All guides', zh: '全部指南', ja: 'ガイド一覧' };
    catLinkHtml += '<a href="guides/index.html" class="rt-cat-link" style="margin-left:16px;">📚 ' +
      (GUIDES_LABELS[lang] || GUIDES_LABELS.en) + ' →</a>';

    var html = '<div class="rt-heading">' + LABELS[lang] + '</div>' +
      '<div class="rt-grid">' +
      relatedSlugs.map(function (s) {
        var info = T[s];
        var name = info[lang] || info.en;
        return '<a href="' + (enStatic ? enStaticFile(s) : s) + '.html" class="rt-card"><span class="rt-icon">' + info.icon + '</span><span>' + name + '</span></a>';
      }).join('') +
      '</div>' + catLinkHtml;

    var section = document.querySelector('.rt-section');
    if (section) { section.innerHTML = html; return; }

    section = document.createElement('div');
    section.className = 'rt-section';
    section.innerHTML = html;
    var seoEl = document.querySelector('.seo');
    var mainEl = document.querySelector('main');
    if (seoEl) {
      seoEl.parentNode.insertBefore(section, seoEl);
    } else if (mainEl) {
      mainEl.appendChild(section);
    }
  }

  // ── 푸터 현지화 (중앙집중식) ──────────────────────────────────────
  // 언어 토글이 있는 페이지 중 푸터에 i18n 훅이 없는 페이지는 EN 모드에서도
  // 푸터가 한국어로 남는다. <footer> 안의 텍스트 노드만 정확 일치 맵으로
  // 번역한다. 요소 구조(링크)는 절대 건드리지 않으며(삭제·재생성 없음),
  // 원본은 WeakMap에 저장해 ko 복귀 시 복원한다. 문제 1 방식으로 이미
  // EN 처리된 푸터는 번역 대상이 영문이므로 no-op이다.
  var FOOTER_MAP = {
    '개인정보처리방침': 'Privacy Policy',
    '소개': 'About',
    '문의': 'Contact',
    '이용약관': 'Terms',
    '홈으로': 'Home',
    '모든 데이터는 브라우저에서만 처리됩니다 · 서버로 전송되지 않습니다': 'All data is processed in your browser · Never sent to any server',
    '모든 변환은 브라우저에서 처리됩니다': 'All conversions are processed in your browser',
    '모든 처리는 브라우저에서만 이루어집니다 · 서버로 전송되지 않습니다': 'All processing happens in your browser only · Never sent to any server',
    '계산 결과는 참고용입니다 · 실제 대출 조건은 금융기관에 문의하세요': 'Results are for reference only · Consult your bank for actual loan terms',
    '2026년 기준 · 조정대상지역 여부에 따라 다를 수 있습니다': 'Based on 2026 rules · May vary depending on whether the area is a regulated zone',
    '근로기준법 제60조 기준 · 회사 규정에 따라 다를 수 있습니다': 'Based on Article 60 of the Labor Standards Act · May vary by company policy',
    '양도소득세 계산기 · 소득세법 §55·§95·§104 및 조세특례제한법 기준(2026년 적용, 1세대1주택 비과세 12억·장기보유특별공제 표 포함). 출처: 국세청 홈택스·국가법령정보센터. 실제 세액은 취득·양도 시점 개별 사정에 따라 다르므로 세무사 상담 권장 · © 2026 MODOO HUB': 'Capital Gains Tax Calculator · Based on Income Tax Act §§55, 95, 104 and the Restriction of Special Taxation Act (applies 2026; includes the ₩1.2 billion one-household-one-home exemption and the long-term holding special deduction table). Sources: National Tax Service HomeTax · Korea Law Information Center. Actual tax may vary with the circumstances of acquisition and transfer, so consulting a tax accountant is recommended · © 2026 MODOO HUB',
    '모두의 툴 · 무료': 'Modoo Tools · Free',
    '← 도구 목록': '← Tool List',
    '국토교통부 청약 가점제 기준 · 세부 기준은 공고문 확인 필수': 'Based on the Ministry of Land, Infrastructure and Transport housing subscription point system · Check the official announcement for detailed criteria',
    'DSR 40% 기준 참고값 · 실제 대출 한도는 은행 심사 기준에 따라 다름': 'Reference value based on a 40% DSR · Actual loan limits depend on each bank’s underwriting criteria',
    '공휴일은 미포함 · 영업일 계산은 주말만 제외': 'Public holidays are not included · Business-day calculation excludes weekends only',
    '날짜 계산은 기준일(오늘) 포함 여부에 따라 다를 수 있습니다': 'Date calculations may vary depending on whether the reference date (today) is included',
    '세금 계산은 참고용입니다 · 정확한 세무 처리는 세무사와 상담하세요': 'Tax calculations are for reference only · Consult a tax accountant for accurate tax handling',
    '증여세 계산기 · 상속세 및 증여세법 §53·§53의2(증여재산공제)·§56(세율 10~50% 5구간)·§57(세대생략 할증)·§69②(신고세액공제 3%) 기준(2026년 적용). 증여재산공제 배우자 6억·직계존속 5천만(미성년 2천만)·직계비속 5천만·기타친족 1천만. 출처: 국세청 홈택스·국가법령정보센터. 실제 세액은 증여재산 평가액, 10년 내 사전증여 합산, 혼인·출산·창업자금 등 특례 적용 여부 등 개인 상황에 따라 달라지므로 정확한 금액은 국세청 또는 세무 전문가에게 확인하세요 · © 2026 MODOO HUB': 'Gift Tax Calculator · Based on the Inheritance Tax and Gift Tax Act §53, §53-2 (gift property deduction), §56 (tax rates 10–50% in 5 brackets), §57 (generation-skipping surcharge), and §69(2) (3% filing tax credit) (applies 2026). Gift deductions: spouse ₩600 million; lineal ascendants ₩50 million (₩20 million for minors); lineal descendants ₩50 million; other relatives ₩10 million. Sources: National Tax Service HomeTax · Korea Law Information Center. Actual tax varies with the appraised value of the gifted property, prior gifts within 10 years, and special provisions such as marriage, childbirth, or business-startup funds, so confirm the exact amount with the National Tax Service or a tax professional · © 2026 MODOO HUB',
    '건강보험료 계산기 · 2026년 기준 · 참고용 (실제 보험료는 건강보험공단 확인)': 'Health Insurance Premium Calculator · Based on 2026 rates · For reference only (confirm actual premiums with the National Health Insurance Service)',
    '상속세 계산기 · 상속세 및 증여세법 §26(세율 10~50% 5구간)·§18~§24(공제) 기준. 2024.12.10 정부 개편안(최고세율 40%·자녀공제 5억)은 국회 부결되어 현행 유지(자녀공제 5천만·일괄공제 5억·배우자공제 5억~30억). 유산취득세 전환도 미시행. 출처: 국세청·국가법령정보센터(2026년 기준) · 참고용, 정확한 세액은 세무사 상담 필요': 'Inheritance Tax Calculator · Based on the Inheritance Tax and Gift Tax Act §26 (tax rates 10–50% in 5 brackets) and §§18–24 (deductions). The government’s Dec. 10, 2024 reform proposal (top rate 40%, child deduction ₩500 million) was rejected by the National Assembly, so current rules remain (child deduction ₩50 million; lump-sum deduction ₩500 million; spouse deduction ₩500 million–₩3 billion). The switch to an acquisition-based inheritance tax has also not been implemented. Sources: National Tax Service · Korea Law Information Center (2026 basis) · For reference only; consult a tax accountant for the exact tax amount',
    '2026년 기준 · 만나이 통일법(2023.6.28 시행) 적용': 'Based on 2026 standards · Applies the unified age-counting law (effective June 28, 2023)',
    '2026년 국토교통부·금융위원회 발표 기준 · 개인별 대출 가능 여부는 금융기관에서 확인': 'Based on 2026 announcements by the Ministry of Land, Infrastructure and Transport and the Financial Services Commission · Check with your financial institution for individual loan eligibility',
    '© 2026 MODOO HUB · 무료 온라인 도구 모음': '© 2026 MODOO HUB · Free online tools',
    '은행·상품별 수수료율 및 면제 기준이 다를 수 있습니다 · 정확한 금액은 금융기관에 문의': 'Early repayment fees and exemption rules vary by bank and product · Contact your financial institution for the exact amount',
    '종합부동산세 계산기 · 2026년 기준 · 참고용 (정확한 세액은 세무사 확인)': 'Comprehensive Real Estate Tax Calculator · Based on 2026 rules · For reference only (confirm the exact tax with a tax accountant)',
    '2026년 법정 상한 요율 기준 · 실제 수수료는 중개사와 협의하세요': 'Based on the 2026 statutory maximum rates · Actual fees are negotiable with your real estate agent',
    '전월세전환율은 임대인·임차인 협의에 따라 달라질 수 있습니다': 'The jeonse-to-monthly-rent conversion rate may vary by agreement between landlord and tenant',
    '참고용 시뮬레이션 · 실제 수령액은 금융기관 운용 결과에 따라 다름': 'Simulation for reference only · Actual amounts received depend on your financial institution’s investment performance',
    '2026년 4대보험 요율 기준 · 실제 공제액은 회사 및 개인 상황에 따라 다를 수 있음': 'Based on 2026 rates for the four major social insurances · Actual deductions may vary by company and personal circumstances',
    '2026년 기준 · 실제 공제액은 회사 및 개인 상황에 따라 다를 수 있습니다': 'Based on 2026 standards · Actual deductions may vary by company and personal circumstances',
    '퇴직금 계산기 · 근로자퇴직급여 보장법 §8(1년 이상 근무 시 30일분 평균임금×재직연수). 사업장 규모와 무관하게 전면 적용(2013.1.1~). 출처: 고용노동부·국가법령정보센터. 계산 결과는 참고용이며 실제 퇴직금은 회사 규정·평균임금 산정에 따라 다를 수 있음': 'Severance Pay Calculator · Based on Article 8 of the Employee Retirement Benefit Security Act (30 days’ average wage × years of service for 1+ years of employment). Applies to all workplaces regardless of size (since Jan. 1, 2013). Sources: Ministry of Employment and Labor · Korea Law Information Center. Results are for reference only; actual severance pay may vary with company rules and average-wage calculation',
    '주식 양도소득세 계산기 · 참고용 (정확한 세액은 세무사·홈택스 확인)': 'Stock Capital Gains Tax Calculator · For reference only (confirm the exact tax with a tax accountant or HomeTax)',
    '© 2026 MODOO HUB · 2026년 고용보험법 기준': '© 2026 MODOO HUB · Based on the 2026 Employment Insurance Act',
    '부가가치세법 기준 · 실제 세금은 세무사와 상담하세요': 'Based on the Value-Added Tax Act · Consult a tax accountant for actual tax matters',
    '2026년 최저임금 기준 · 실제 지급액은 사업장에 따라 다를 수 있습니다': 'Based on 2026 minimum wage standards · Actual payments may vary by workplace',
    '육아휴직 급여 계산기 · 고용보험법 시행령 §95 및 2025.1.1 시행 육아지원 3법 개편 기준(통상임금 100%, 상한 1~3개월 250만·4~6개월 200만·7~12개월 160만, 하한 70만, 사후지급금 폐지, 6+6 부모육아휴직제). 출처: 고용노동부·고용보험(www.ei.go.kr) · 참고용': 'Parental Leave Benefit Calculator · Based on Article 95 of the Enforcement Decree of the Employment Insurance Act and the three childcare-support laws effective Jan. 1, 2025 (100% of ordinary wage; caps of ₩2.5 million for months 1–3, ₩2 million for months 4–6, ₩1.6 million for months 7–12; floor of ₩700,000; post-payment abolished; 6+6 parental leave system for both parents). Sources: Ministry of Employment and Labor · Employment Insurance (www.ei.go.kr) · For reference only',
  };
  var _footerOrig = new WeakMap();
  function localizeFooter() {
    var footer = document.querySelector('footer');
    if (!footer) return;
    var en = getLang() === 'en';
    var walker = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
    var node, nodes = [];
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function (n) {
      var v = n.nodeValue;
      // 원본은 한글을 포함한 노드에서만 저장한다: EN 상태로 처음 본 노드를
      // 원본으로 삼으면 ko 복귀 시 영문이 복원되는 것을 막기 위함.
      if (!_footerOrig.has(n)) {
        if (!/[\uAC00-\uD7A3]/.test(v)) return;
        _footerOrig.set(n, v);
      }
      var orig = _footerOrig.get(n);
      if (!en) { if (n.nodeValue !== orig) n.nodeValue = orig; return; }
      var m = orig.match(/^(\s*)([\s\S]*?)(\s*)$/);
      var core = (m ? m[2] : orig).replace(/\s+/g, ' ');
      var hadSep = /·\s*$/.test(core);
      var key = core.replace(/\s*·$/, '');
      var tr = FOOTER_MAP[key];
      if (tr === undefined) return;
      n.nodeValue = (m ? m[1] : '') + tr + (hadSep ? ' ·' : '') + (m ? m[3] : '');
    });
  }

  // 탭 제목(<title>): 본문 i18n은 되는데 document.title을 안 바꾸는 페이지는
  // EN 모드에서도 탭에 한글이 남는다. T 레지스트리의 영문 도구명을 쓴다.
  // 제목을 직접 바꾸는 페이지는 이미 영문 제목이라 아래 가드에 걸리지 않는다.
  var _titleOrig = null;
  var _titleChanged = false;
  function localizeTitle() {
    var toolI = T[page];
    if (!toolI || !toolI.en || /[\uAC00-\uD7A3]/.test(toolI.en)) return;
    if (_titleOrig === null && /[\uAC00-\uD7A3]/.test(document.title)) _titleOrig = document.title;
    if (getLang() !== 'en') {
      if (_titleChanged && _titleOrig !== null) { document.title = _titleOrig; _titleChanged = false; }
      return;
    }
    if (!/[\uAC00-\uD7A3]/.test(document.title)) return;
    var enTitle = toolI.en + ' | MODOO HUB';
    if (document.title !== enTitle) { document.title = enTitle; _titleChanged = true; }
  }

  // ── FAQPage JSON-LD (EN 모드에서 보이는 영문 FAQ와 맞추기) ─────────
  // 정적 FAQPage JSON-LD는 한국어로 박혀 있어 EN 모드에서도 그대로 노출된다.
  // 페이지의 영문 seoHtml에는 이미 번역된 FAQ가 있으므로, EN 모드일 때만
  // 보이는 FAQ(<details class="faq-item">)에서 Q&A를 읽어 JSON-LD를 갈아끼우고,
  // KO 모드로 돌아오면 원문 그대로 복원한다. 정적 파일은 건드리지 않는다.
  // 이미 영문인 JSON-LD, 영문 FAQ가 없는 페이지, 파싱 실패 시에는 손대지 않는다.
  // (관련 패턴: 위 renderBreadcrumbSchema()의 in-place JSON-LD 갱신 방식과 동일)
  function _faqClean(text, prefixRe) {
    return (text || '').replace(/\s+/g, ' ').replace(prefixRe, '').trim();
  }
  function _deriveFaqItems() {
    var scoped = document.querySelectorAll('.seo details.faq-item, #seoDiv details.faq-item, #seoArea details.faq-item, [data-i18n="seoHtml"] details.faq-item');
    var list = scoped.length ? scoped : document.querySelectorAll('details.faq-item');
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      var sum = d.querySelector('summary');
      if (!sum) continue;
      var name = _faqClean(sum.textContent, /^\s*Q[\.\:：]\s*/);
      var clone = d.cloneNode(true);
      var s2 = clone.querySelector('summary');
      if (s2) s2.remove();
      var answer = _faqClean(clone.textContent, /^\s*A[\.\:：]\s*/);
      if (!name || !answer) continue;
      out.push({ '@type': 'Question', name: name, acceptedAnswer: { '@type': 'Answer', text: answer } });
    }
    return out;
  }
  function localizeFaqSchema() {
    try {
      var en = getLang() === 'en';
      var scripts = document.querySelectorAll('script[type="application/ld+json"]');
      for (var i = 0; i < scripts.length; i++) {
        var s = scripts[i];
        if (!en) {
          if (s.__rtFaqOrig !== undefined) { s.textContent = s.__rtFaqOrig; delete s.__rtFaqOrig; }
          continue;
        }
        var data;
        try { data = JSON.parse(s.textContent); } catch (e) { continue; }
        var nodes = [];
        (function walk(o) {
          if (!o || typeof o !== 'object') return;
          if (o['@type'] === 'FAQPage' && Array.isArray(o.mainEntity)) nodes.push(o);
          if (Array.isArray(o['@graph'])) o['@graph'].forEach(walk);
        })(data);
        if (!nodes.length) continue;
        // 정적 FAQ가 이미 영문이면 손대지 않는다 (pdf-compressor 등 95개 페이지)
        var staticHasKo = nodes.some(function (n) { return /[\uAC00-\uD7A3]/.test(JSON.stringify(n.mainEntity || [])); });
        if (!staticHasKo) continue;
        var items = _deriveFaqItems();
        if (!items.length) continue; // 영문 FAQ 원문이 없는 페이지 (8개)는 한국어 JSON-LD 유지
        // 유도된 질문이 전부 한국어면 EN 모드가 실제로 적용되지 않은 페이지이므로 건너뛴다
        var hasEn = items.some(function (it) { return !/[\uAC00-\uD7A3]/.test(it.name); });
        if (!hasEn) continue;
        if (s.__rtFaqOrig === undefined) s.__rtFaqOrig = s.textContent;
        // 내용(mainEntity)만 영문으로 바꾸고 inLanguage:"ko"가 남으면 거짓 표기가 된다.
        // KO 모드 복귀 시에는 __rtFaqOrig 원문 복원으로 ko 표기도 같이 돌아온다.
        nodes.forEach(function (n) { n.mainEntity = items; n.inLanguage = 'en'; });
        s.textContent = JSON.stringify(data);
      }
    } catch (e) { /* JSON-LD 교체 실패가 관련 링크 렌더링을 망가뜨리지 않는다 */ }
  }

  function renderAll() {
    renderBreadcrumbSchema();
    localizeFaqSchema();
    renderPrivacyLink();
    renderRelatedSection();
    localizeFooter();
    localizeTitle();
  }

  renderBreadcrumbSchema();
  localizeFooter();
  localizeTitle();
  document.addEventListener('DOMContentLoaded', renderAll);

  // 페이지 자체 언어 토글은 새로고침 없이 document.documentElement.lang만 바꾸므로,
  // 그 변화를 감지해서 이 스크립트가 주입한 요소(칩·관련 도구·브레드크럼)도 같이 갱신한다.
  new MutationObserver(renderAll)
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
