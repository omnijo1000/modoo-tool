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

  // ── 도구 정보 레지스트리 [slug]: { ko, en, zh, ja, icon } ─────────
  var T = {
    /* ── 금융 ── */
    'compound-interest':         { ko: '복리 계산기',         en: 'Compound Interest',         zh: '复利计算器',         ja: '複利計算機',           icon: '💰' },
    'savings-calc':              { ko: '적금 계산기',          en: 'Savings Calculator',         zh: '储蓄计算器',         ja: '積立計算機',           icon: '🏦' },
    'investment-return-calculator': { ko: '투자 수익률 계산기', en: 'Investment Return',         zh: '投资收益计算器',      ja: '投資収益計算機',       icon: '📈' },
    'roi-calculator':            { ko: 'ROI 계산기',           en: 'ROI Calculator',             zh: 'ROI计算器',          ja: 'ROI計算機',            icon: '📊' },
    'fire-calculator':           { ko: 'FIRE 계산기',          en: 'FIRE Calculator',            zh: 'FIRE计算器',         ja: 'FIRE計算機',           icon: '🔥' },
    'inflation-calculator':      { ko: '물가상승률 계산기',    en: 'Inflation Calculator',       zh: '通胀计算器',         ja: 'インフレ計算機',       icon: '📉' },
    'loan-calculator-en':        { ko: '대출 계산기',          en: 'Loan Calculator',            zh: '贷款计算器',         ja: 'ローン計算機',         icon: '💳' },
    'mortgage-calculator':       { ko: '모기지 계산기',        en: 'Mortgage Calculator',        zh: '房贷计算器',         ja: '住宅ローン計算機',     icon: '🏡' },
    'vat-calculator-global':     { ko: '글로벌 VAT 계산기',   en: 'Global VAT Calculator',      zh: '全球VAT计算器',       ja: '世界VAT計算機',        icon: '🌍' },
    'currency-converter':        { ko: '환율 계산기',          en: 'Currency Converter',         zh: '汇率换算',           ja: '為替計算機',           icon: '💱' },
    /* ── 건강 ── */
    'bmi-calc':                  { ko: 'BMI 계산기',           en: 'BMI Calculator',             zh: 'BMI计算器',          ja: 'BMI計算機',            icon: '⚖️' },
    'body-fat-calculator':       { ko: '체지방률 계산기',      en: 'Body Fat Calculator',        zh: '体脂率计算器',        ja: '体脂肪率計算機',       icon: '💪' },
    'calorie-calculator':        { ko: '칼로리 계산기',        en: 'Calorie Calculator',         zh: '卡路里计算器',        ja: 'カロリー計算機',       icon: '🍎' },
    'macro-calculator':          { ko: '매크로 계산기',        en: 'Macro Calculator',           zh: '宏量营养素计算器',    ja: 'マクロ栄養素計算機',   icon: '🥗' },
    'water-intake':              { ko: '물 섭취량 계산기',     en: 'Water Intake Calculator',    zh: '饮水量计算器',        ja: '水分摂取量計算機',     icon: '💧' },
    'pace-calculator':           { ko: '페이스 계산기',        en: 'Pace Calculator',            zh: '配速计算器',          ja: 'ペース計算機',         icon: '🏃' },
    'pregnancy-due-date':        { ko: '임신 출산예정일',      en: 'Pregnancy Due Date',         zh: '孕期预产期计算器',    ja: '出産予定日計算機',     icon: '🤱' },
    /* ── 일상 ── */
    'age-calculator':            { ko: '나이 계산기',          en: 'Age Calculator',             zh: '年龄计算器',          ja: '年齢計算機',           icon: '🎂' },
    'date-calc':                 { ko: '날짜 계산기',          en: 'Date Calculator',            zh: '日期计算器',          ja: '日付計算機',           icon: '📅' },
    'time-calculator':           { ko: '시간 계산기',          en: 'Time Calculator',            zh: '时间计算器',          ja: '時間計算機',           icon: '⏰' },
    'business-days-calculator':  { ko: '영업일 계산기',        en: 'Business Days Calculator',   zh: '工作日计算器',        ja: '営業日計算機',         icon: '📅' },
    'countdown-timer':           { ko: '카운트다운 타이머',    en: 'Countdown Timer',            zh: '倒计时器',            ja: 'カウントダウンタイマー', icon: '⏳' },
    'sleep-calculator':          { ko: '수면 계산기',          en: 'Sleep Calculator',           zh: '睡眠计算器',          ja: '睡眠計算機',           icon: '😴' },
    'pomodoro-timer':            { ko: '뽀모도로 타이머',      en: 'Pomodoro Timer',             zh: '番茄工作法计时器',    ja: 'ポモドーロタイマー',   icon: '🍅' },
    'tip-calculator':            { ko: '팁 계산기',            en: 'Tip Calculator',             zh: '小费计算器',          ja: 'チップ計算機',         icon: '💵' },
    'split-calculator':          { ko: '더치페이 계산기',      en: 'Split Calculator',           zh: 'AA制计算器',          ja: '割り勘計算機',         icon: '🍽️' },
    'percent-calc':              { ko: '퍼센트 계산기',        en: 'Percent Calculator',         zh: '百分比计算器',        ja: 'パーセント計算機',     icon: '🔢' },
    'vat-calc':                  { ko: '부가세 계산기',         en: 'VAT Calculator (KR)',         zh: '韩国增值税计算器',    ja: '韓国VAT計算機',        icon: '🧾' },
    'fuel-cost-calculator':      { ko: '연료비 계산기',        en: 'Fuel Cost Calculator',       zh: '油费计算器',          ja: '燃料費計算機',         icon: '⛽' },
    'electricity-cost-calculator': { ko: '전기요금 계산기',   en: 'Electricity Cost Calculator', zh: '电费计算器',         ja: '電気料金計算機',       icon: '⚡' },
    /* ── 개발자: 포맷터 ── */
    'json-formatter':            { ko: 'JSON 포맷터',          en: 'JSON Formatter',             zh: 'JSON格式化',          ja: 'JSONフォーマッター',   icon: '{ }' },
    'json-validator':            { ko: 'JSON 검증기',          en: 'JSON Validator',             zh: 'JSON验证器',          ja: 'JSONバリデーター',     icon: '✓' },
    'json-viewer':               { ko: 'JSON 뷰어',            en: 'JSON Viewer',                zh: 'JSON查看器',          ja: 'JSONビューアー',       icon: '🌲' },
    'json-minifier':             { ko: 'JSON 압축기',          en: 'JSON Minifier',              zh: 'JSON压缩器',          ja: 'JSONミニファイアー',   icon: '{}' },
    'xml-formatter':             { ko: 'XML 포맷터',           en: 'XML Formatter',              zh: 'XML格式化',           ja: 'XMLフォーマッター',    icon: '〈/〉' },
    'yaml-formatter':            { ko: 'YAML 포맷터',          en: 'YAML Formatter',             zh: 'YAML格式化',          ja: 'YAMLフォーマッター',   icon: '⚙️' },
    'sql-formatter':             { ko: 'SQL 포맷터',           en: 'SQL Formatter',              zh: 'SQL格式化',           ja: 'SQLフォーマッター',    icon: '🗃️' },
    'markdown-preview':          { ko: '마크다운 미리보기',    en: 'Markdown Preview',           zh: 'Markdown预览',        ja: 'Markdownプレビュー',   icon: '📄' },
    'html-to-markdown':          { ko: 'HTML → Markdown',      en: 'HTML to Markdown',           zh: 'HTML转Markdown',      ja: 'HTML→Markdown',        icon: '⬇' },
    /* ── 개발자: 인코딩·해시 ── */
    'base64-encoder':            { ko: 'Base64 인코더',        en: 'Base64 Encoder',             zh: 'Base64编码器',        ja: 'Base64エンコーダー',   icon: '🔡' },
    'base64-decoder':            { ko: 'Base64 디코더',        en: 'Base64 Decoder',             zh: 'Base64解码器',        ja: 'Base64デコーダー',     icon: '🔓' },
    'url-encoder':               { ko: 'URL 인코더',           en: 'URL Encoder',                zh: 'URL编码器',           ja: 'URLエンコーダー',      icon: '%2B' },
    'url-decoder':               { ko: 'URL 디코더',           en: 'URL Decoder',                zh: 'URL解码器',           ja: 'URLデコーダー',        icon: '%' },
    'html-decoder':              { ko: 'HTML 엔티티 디코더',   en: 'HTML Entity Decoder',        zh: 'HTML实体解码器',      ja: 'HTMLエンティティデコーダー', icon: '&amp;' },
    'html-encoder':              { ko: 'HTML 인코더/디코더',  en: 'HTML Encoder/Decoder',       zh: 'HTML编码/解码',       ja: 'HTMLエンコーダー/デコーダー', icon: '</>' },
    'base64-image':              { ko: 'Base64 이미지 변환',  en: 'Base64 Image Converter',     zh: 'Base64图片转换',      ja: 'Base64画像変換',       icon: '🖼️' },
    'hash-generator':            { ko: 'Hash 생성기',          en: 'Hash Generator',             zh: 'Hash生成器',          ja: 'ハッシュ生成器',       icon: '#' },
    /* ── 개발자: 유틸 ── */
    'cron-generator':            { ko: 'Cron 생성기',          en: 'Cron Generator',             zh: 'Cron表达式生成器',    ja: 'Cron式生成器',         icon: '⏱️' },
    'cron-parser':               { ko: 'Cron 파서',            en: 'Cron Parser',                zh: 'Cron解析器',          ja: 'Cronパーサー',         icon: '📋' },
    'regex-tester':              { ko: '정규식 테스터',        en: 'Regex Tester',               zh: '正则表达式测试',      ja: '正規表現テスター',     icon: '.*' },
    'timestamp':                 { ko: 'Timestamp 변환기',    en: 'Timestamp Converter',        zh: '时间戳转换',          ja: 'タイムスタンプ変換器', icon: '🕑' },
    'uuid-generator':            { ko: 'UUID 생성기',          en: 'UUID Generator',             zh: 'UUID生成器',          ja: 'UUID生成器',           icon: '🆔' },
    'uuid-validator':            { ko: 'UUID 검증기',          en: 'UUID Validator',             zh: 'UUID验证器',          ja: 'UUIDバリデーター',     icon: '✓' },
    'jwt-decoder':               { ko: 'JWT 디코더',           en: 'JWT Decoder',                zh: 'JWT解析器',           ja: 'JWTデコーダー',        icon: '🔑' },
    'jwt-generator':             { ko: 'JWT 생성기',           en: 'JWT Generator',              zh: 'JWT生成器',           ja: 'JWT生成器',            icon: '🔏' },
    /* ── 개발자: 생성기·변환 ── */
    'barcode-generator':         { ko: '바코드 생성기',        en: 'Barcode Generator',          zh: '条码生成器',          ja: 'バーコード生成器',     icon: '▌▐' },
    'number-converter':          { ko: '진법 변환기',          en: 'Number Converter',           zh: '进制转换器',          ja: '進数変換器',           icon: '🔟' },
    'unit-converter':            { ko: '단위 변환기',          en: 'Unit Converter',             zh: '单位换算',            ja: '単位変換器',           icon: '📏' },
    'timezone-converter':        { ko: '시간대 변환기',        en: 'Time Zone Converter',        zh: '时区转换器',          ja: 'タイムゾーン変換器',   icon: '🕐' },
    'random-string':             { ko: '랜덤 문자열 생성기',  en: 'Random String Generator',    zh: '随机字符串生成器',    ja: 'ランダム文字列生成器', icon: '🎲' },
    'password-generator':        { ko: '비밀번호 생성기',      en: 'Password Generator',         zh: '密码生成器',          ja: 'パスワード生成器',     icon: '🔐' },
    'case-converter':            { ko: '케이스 변환기',        en: 'Case Converter',             zh: '大小写转换',          ja: 'ケース変換器',         icon: 'Aa' },
    'json-to-csv':               { ko: 'JSON → CSV',           en: 'JSON → CSV',                 zh: 'JSON → CSV',         ja: 'JSON → CSV',           icon: '📊' },
    'csv-to-json':               { ko: 'CSV → JSON',           en: 'CSV → JSON',                 zh: 'CSV → JSON',         ja: 'CSV → JSON',           icon: '📋' },
    'csv-viewer':                { ko: 'CSV 뷰어',             en: 'CSV Viewer',                 zh: 'CSV查看器',           ja: 'CSVビューアー',        icon: '📊' },
    /* ── 개발자: 색상 ── */
    'color-converter':           { ko: '색상 변환기',          en: 'Color Converter',            zh: '颜色转换器',          ja: 'カラー変換器',         icon: '🎨' },
    'color-palette':             { ko: '컬러 팔레트',          en: 'Color Palette',              zh: '调色板',              ja: 'カラーパレット',       icon: '🖌️' },
    'color-picker':              { ko: '컬러 피커',            en: 'Color Picker',               zh: '颜色选择器',          ja: 'カラーピッカー',       icon: '🎨' },
    'color-contrast-checker':    { ko: '색상 대비 검사기',     en: 'Color Contrast Checker',     zh: '色彩对比检查器',      ja: 'カラーコントラストチェッカー', icon: '♿' },
    /* ── 개발자: 이미지 ── */
    'image-compressor':          { ko: '이미지 압축기',        en: 'Image Compressor',           zh: '图片压缩',            ja: '画像圧縮',             icon: '🗜️' },
    'image-resizer':             { ko: '이미지 리사이저',      en: 'Image Resizer',              zh: '图片调整大小',        ja: '画像リサイズ',         icon: '↔️' },
    'image-to-webp':             { ko: '이미지 → WebP',        en: 'Image → WebP',               zh: '图片→WebP',           ja: '画像→WebP',            icon: '🔄' },
    'webp-to-png':               { ko: 'WebP → PNG',           en: 'WebP to PNG',                zh: 'WebP转PNG',           ja: 'WebP→PNG',             icon: '🖼' },
    'png-to-jpg':                { ko: 'PNG → JPG',            en: 'PNG to JPG',                 zh: 'PNG转JPG',            ja: 'PNG→JPG',              icon: '📷' },
    /* ── 개발자: PDF ── */
    'pdf-merge':                 { ko: 'PDF 합치기',           en: 'PDF Merge',                  zh: 'PDF合并',             ja: 'PDF結合',              icon: '📄' },
    'pdf-split':                 { ko: 'PDF 분리',             en: 'PDF Split',                  zh: 'PDF分割',             ja: 'PDF分割',              icon: '✂️' },
    'pdf-compressor':            { ko: 'PDF 압축기',           en: 'PDF Compressor',             zh: 'PDF压缩器',           ja: 'PDF圧縮ツール',        icon: '🗜' },
    'pdf-page-counter':          { ko: 'PDF 페이지 수 계산기', en: 'PDF Page Counter',           zh: 'PDF页数计算器',        ja: 'PDFページ数カウンター', icon: '📑' },
    'pdf-to-image':              { ko: 'PDF → 이미지',         en: 'PDF → Image',                zh: 'PDF→图片',            ja: 'PDF→画像',             icon: '🖼️' },
    'image-to-pdf':              { ko: '이미지 → PDF',         en: 'Image → PDF',                zh: '图片→PDF',            ja: '画像→PDF',             icon: '📑' },
    /* ── AI 도구 ── */
    'ai-token-counter':          { ko: 'AI 토큰 카운터',       en: 'AI Token Counter',           zh: 'AI Token计数器',      ja: 'AIトークンカウンター', icon: '🤖' },
    'ai-cost-calculator':        { ko: 'AI API 비용 계산기',   en: 'AI API Cost Calculator',     zh: 'AI API费用计算器',    ja: 'AI APIコスト計算機',   icon: '💰' },
    'chatgpt-token-counter':     { ko: 'ChatGPT 토큰 카운터',  en: 'ChatGPT Token Counter',      zh: 'ChatGPT Token计数器', ja: 'ChatGPTトークンカウンター', icon: 'GPT' },
    'utm-builder':               { ko: 'UTM 빌더',             en: 'UTM Builder',                zh: 'UTM生成器',           ja: 'UTMビルダー',          icon: '🔗' },
    'ip-address-lookup':         { ko: 'IP 주소 조회',         en: 'IP Address Lookup',          zh: 'IP地址查询',          ja: 'IPアドレス照会',       icon: '🌐' },
    'sitemap-generator':         { ko: '사이트맵 생성기',      en: 'Sitemap Generator',          zh: '站点地图生成器',      ja: 'サイトマップジェネレーター', icon: '🗺️' },
    'xml-validator':             { ko: 'XML 검증기',           en: 'XML Validator',              zh: 'XML验证器',           ja: 'XMLバリデーター',      icon: 'XML' },
    'robots-txt-validator':      { ko: 'Robots.txt 검증기',   en: 'Robots.txt Validator',       zh: 'Robots.txt验证器',   ja: 'Robots.txtバリデーター', icon: '🔍' },
    'meta-tag-analyzer':         { ko: 'Meta 태그 분석기',    en: 'Meta Tag Analyzer',          zh: 'Meta标签分析器',      ja: 'Metaタグ分析器',       icon: '🔎' },
    'open-graph-generator':      { ko: '오픈 그래프 생성기',  en: 'Open Graph Generator',       zh: 'Open Graph生成器',   ja: 'OGジェネレーター',     icon: '📣' },
    'twitter-card-generator':    { ko: '트위터 카드 생성기',  en: 'Twitter Card Generator',     zh: 'Twitter卡片生成器',  ja: 'Twitterカードジェネレーター', icon: '🐦' },
    'schema-markup-generator':   { ko: '스키마 마크업 생성기',en: 'Schema Markup Generator',    zh: 'Schema标记生成器',   ja: 'スキーママークアップジェネレーター', icon: '🏗️' },
    'schema-validator':          { ko: '스키마 검증기',       en: 'Schema Validator',           zh: 'Schema验证器',       ja: 'スキーマバリデーター', icon: '✅' },
    'hreflang-generator':        { ko: 'hreflang 생성기',    en: 'hreflang Generator',         zh: 'hreflang生成器',     ja: 'hreflangジェネレーター', icon: '🌍' },
    'canonical-tag-checker':     { ko: 'Canonical 태그 검사기',en: 'Canonical Tag Checker',    zh: 'Canonical标签检查器',ja: 'Canonicalタグチェッカー', icon: '🔗' },
    /* ── Batch 10 ── */
    'keyword-grouping-tool':     { ko: '키워드 그룹화 툴',      en: 'Keyword Grouping Tool',     zh: '关键词分组工具',     ja: 'キーワードグルーピング', icon: '🎯' },
    'redirect-checker':          { ko: '리다이렉트 검사기',     en: 'Redirect Checker',          zh: '重定向检查器',       ja: 'リダイレクトチェッカー', icon: '↪️' },
    'http-header-checker':       { ko: 'HTTP 헤더 검사기',      en: 'HTTP Header Checker',       zh: 'HTTP头检查器',       ja: 'HTTPヘッダーチェッカー', icon: '🔐' },
    'user-agent-parser':         { ko: 'User-Agent 파서',       en: 'User-Agent Parser',         zh: 'User-Agent解析器',   ja: 'User-Agentパーサー', icon: '🕵️' },
    /* ── Batch 11 ── */
    'dns-lookup':                { ko: 'DNS 조회',              en: 'DNS Lookup',                zh: 'DNS查询',            ja: 'DNS照会',              icon: '🌐' },
    'whois-lookup':              { ko: 'WHOIS 조회',            en: 'WHOIS Lookup',              zh: 'WHOIS查询',          ja: 'WHOIS照会',            icon: '🔍' },
    'ssl-checker':               { ko: 'SSL 인증서 검사기',     en: 'SSL Certificate Checker',   zh: 'SSL证书检查器',      ja: 'SSL証明書チェッカー', icon: '🔒' },
    'ssl-decoder':               { ko: 'SSL 인증서 디코더',     en: 'SSL Certificate Decoder',   zh: 'SSL证书解码器',      ja: 'SSL証明書デコーダー', icon: '📋' },
    'csr-generator':             { ko: 'CSR 생성기',            en: 'CSR Generator',             zh: 'CSR生成器',          ja: 'CSRジェネレーター',   icon: '📜' },
    /* ── Batch 12 ── */
    'htaccess-generator':        { ko: '.htaccess 생성기',      en: '.htaccess Generator',       zh: '.htaccess生成器',    ja: '.htaccessジェネレーター', icon: '⚙️' },
    'nginx-config-generator':    { ko: 'Nginx 설정 생성기',     en: 'Nginx Config Generator',    zh: 'Nginx配置生成器',    ja: 'Nginx設定ジェネレーター', icon: '🖥️' },
    'apache-config-generator':   { ko: 'Apache 설정 생성기',    en: 'Apache Config Generator',   zh: 'Apache配置生成器',   ja: 'Apache設定ジェネレーター', icon: '🔧' },
    'csp-generator':             { ko: 'CSP 생성기',            en: 'CSP Generator',             zh: 'CSP生成器',          ja: 'CSPジェネレーター',   icon: '🛡️' },
    'csp-validator':             { ko: 'CSP 검증기',            en: 'CSP Validator',             zh: 'CSP验证器',          ja: 'CSPバリデーター',     icon: '✅' },
    /* ── Batch 13 ── */
    'cors-header-checker':       { ko: 'CORS 헤더 검사기',      en: 'CORS Header Checker',       zh: 'CORS头检查器',       ja: 'CORSヘッダーチェッカー', icon: '🔀' },
    'mime-type-finder':          { ko: 'MIME 타입 검색기',      en: 'MIME Type Finder',          zh: 'MIME类型查找器',     ja: 'MIMEタイプ検索器',   icon: '🔎' },
    'website-speed-estimator':   { ko: '웹사이트 속도 추정기',  en: 'Website Speed Estimator',   zh: '网站速度估算器',     ja: 'ウェブサイト速度推定器', icon: '⚡' },
    'sitemap-validator':         { ko: '사이트맵 검증기',       en: 'Sitemap Validator',         zh: 'Sitemap验证器',      ja: 'サイトマップバリデーター', icon: '🗺️' },
    'favicon-generator':         { ko: '파비콘 생성기',         en: 'Favicon Generator',         zh: 'Favicon生成器',      ja: 'ファビコンジェネレーター', icon: '🖼️' },
    /* ── 배치 14 ── */
    'json-diff':                 { ko: 'JSON 비교기',            en: 'JSON Diff',                  zh: 'JSON比较器',          ja: 'JSON比較ツール',        icon: '⟷' },
    'json-flattener':            { ko: 'JSON 평탄화',            en: 'JSON Flattener',             zh: 'JSON扁平化',          ja: 'JSONフラット化',        icon: '⊟' },
    'json-to-yaml':              { ko: 'JSON → YAML',            en: 'JSON to YAML',               zh: 'JSON转YAML',          ja: 'JSON→YAML',             icon: 'Y' },
    'yaml-to-json':              { ko: 'YAML → JSON',            en: 'YAML to JSON',               zh: 'YAML转JSON',          ja: 'YAML→JSON',             icon: '{ }' },
    'xml-to-json':               { ko: 'XML → JSON',             en: 'XML to JSON',                zh: 'XML转JSON',           ja: 'XML→JSON',              icon: '⇄' },
    'json-path-tester':          { ko: 'JSONPath 테스터',        en: 'JSONPath Tester',            zh: 'JSONPath测试器',      ja: 'JSONPathテスター',      icon: '$.x' },
    'graphql-formatter':         { ko: 'GraphQL 포맷터',         en: 'GraphQL Formatter',          zh: 'GraphQL格式化',       ja: 'GraphQLフォーマッター', icon: '◈' },
    'graphql-query-builder':     { ko: 'GraphQL 쿼리 빌더',     en: 'GraphQL Query Builder',      zh: 'GraphQL查询构建器',   ja: 'GraphQLクエリビルダー', icon: '◇' },
    'sql-minifier':              { ko: 'SQL 압축기',             en: 'SQL Minifier',               zh: 'SQL压缩器',           ja: 'SQL圧縮ツール',         icon: 'SQL' },
    'sql-validator':             { ko: 'SQL 검증기',             en: 'SQL Validator',              zh: 'SQL验证器',           ja: 'SQL検証ツール',         icon: '✓' },
    'sql-to-json':               { ko: 'SQL → JSON',             en: 'SQL to JSON',                zh: 'SQL转JSON',           ja: 'SQL→JSON',              icon: '→{}' },
    'curl-generator':            { ko: 'cURL 생성기',            en: 'cURL Generator',             zh: 'cURL生成器',          ja: 'cURL生成ツール',        icon: 'cURL' },
    'curl-parser':               { ko: 'cURL 파서',              en: 'cURL Parser',                zh: 'cURL解析器',          ja: 'cURLパーサー',          icon: '↙' },
    'http-request-builder':      { ko: 'HTTP 요청 빌더',         en: 'HTTP Request Builder',       zh: 'HTTP请求构建器',      ja: 'HTTPリクエストビルダー', icon: 'HTTP' },
    'api-tester':                { ko: 'API 테스터',             en: 'API Tester',                 zh: 'API测试器',           ja: 'APIテスター',           icon: '🚀' },
    'webhook-tester':            { ko: 'Webhook 테스터',         en: 'Webhook Tester',             zh: 'Webhook测试器',       ja: 'Webhookテスター',       icon: '🔔' },
    'webhook-generator':         { ko: 'Webhook 생성기',         en: 'Webhook Generator',          zh: 'Webhook生成器',       ja: 'Webhook生成ツール',     icon: '📤' },
    'regex-generator':           { ko: '정규식 생성기',          en: 'Regex Generator',            zh: '正则表达式生성器',    ja: '正規表現生成ツール',    icon: '.*' },
    'regex-cheatsheet':          { ko: '정규식 치트시트',        en: 'Regex Cheatsheet',           zh: '正则表达式速查表',    ja: '正規表現チートシート',  icon: '📖' },
    'uuid-converter':            { ko: 'UUID 변환기',            en: 'UUID Converter',             zh: 'UUID转换器',          ja: 'UUIDコンバーター',      icon: '🔄' },
    'ulid-generator':            { ko: 'ULID 생성기',            en: 'ULID Generator',             zh: 'ULID生成器',          ja: 'ULID生성ツール',        icon: 'ULID' },
    'nanoid-generator':          { ko: 'NanoID 생성기',          en: 'NanoID Generator',           zh: 'NanoID生成器',        ja: 'NanoID生成ツール',      icon: 'nano' },
    'hash-checker':              { ko: '해시 검사기',            en: 'Hash Checker',               zh: '哈希检查器',          ja: 'ハッシュチェッカー',    icon: '#✓' },
    'bcrypt-generator':          { ko: 'bcrypt 생성기',          en: 'bcrypt Generator',           zh: 'bcrypt生成器',        ja: 'bcrypt生成ツール',      icon: '🔐' },
    'bcrypt-validator':          { ko: 'bcrypt 검증기',          en: 'bcrypt Validator',           zh: 'bcrypt验证器',        ja: 'bcrypt検証ツール',      icon: '🔏' },
    'hmac-generator':            { ko: 'HMAC 생성기',            en: 'HMAC Generator',             zh: 'HMAC生成器',          ja: 'HMAC生成ツール',        icon: 'HMAC' },
    'rsa-key-generator':         { ko: 'RSA 키 생성기',          en: 'RSA Key Generator',          zh: 'RSA密钥生成器',       ja: 'RSA鍵生成ツール',       icon: 'RSA' },
    'ssh-key-generator':         { ko: 'SSH 키 생성기',          en: 'SSH Key Generator',          zh: 'SSH密钥生成器',       ja: 'SSH鍵生成ツール',       icon: 'SSH' },
    /* ── 배치 15 ── */
    'prompt-cleaner':            { ko: '프롬프트 클리너',       en: 'Prompt Cleaner',             zh: '提示词清理器',        ja: 'プロンプトクリーナー', icon: '🧹' },
    'prompt-template-generator': { ko: '프롬프트 템플릿 생성기', en: 'Prompt Template Generator', zh: '提示词模板生成器',    ja: 'プロンプトテンプレート生成', icon: '📋' },
    'prompt-variable-extractor': { ko: '프롬프트 변수 추출기', en: 'Prompt Variable Extractor',  zh: '提示词变量提取器',    ja: 'プロンプト変数抽出ツール', icon: '⚙️' },
    'ai-model-comparison':       { ko: 'AI 모델 비교표',        en: 'AI Model Comparison',        zh: 'AI模型对比',          ja: 'AIモデル比較表',       icon: '📊' },
    'markdown-chat-exporter':    { ko: 'AI 채팅 내보내기',      en: 'Markdown Chat Exporter',     zh: 'AI聊天导出',          ja: 'AIチャットエクスポート', icon: '💬' },
    /* ── 배치 16 ── */
    'text-case-detector':        { ko: '케이스 감지기',          en: 'Case Detector',              zh: '大小写检测器',        ja: 'ケース検出器',         icon: 'Aa' },
    'unicode-inspector':         { ko: '유니코드 인스펙터',      en: 'Unicode Inspector',          zh: 'Unicode检查器',       ja: 'Unicodeインスペクター', icon: 'U+' },
    'unicode-converter':         { ko: '유니코드 변환기',        en: 'Unicode Converter',          zh: 'Unicode转换器',       ja: 'Unicode変換器',        icon: '∪' },
    'emoji-counter':             { ko: '이모지 카운터',          en: 'Emoji Counter',              zh: '表情符号计数器',      ja: '絵文字カウンター',     icon: '😀' },
    'emoji-remover':             { ko: '이모지 제거기',          en: 'Emoji Remover',              zh: '表情符号去除器',      ja: '絵文字リムーバー',     icon: '🚫' },
    'text-encryptor':            { ko: '텍스트 암호화',          en: 'Text Encryptor',             zh: '文本加密器',          ja: 'テキスト暗号化',       icon: '🔐' },
    'ascii-converter':           { ko: 'ASCII 변환기',           en: 'ASCII Converter',            zh: 'ASCII转换器',         ja: 'ASCII変換器',          icon: 'ASCII' },
    'ascii-table':               { ko: 'ASCII 코드표',           en: 'ASCII Table',                zh: 'ASCII码表',           ja: 'ASCIIコード表',        icon: '128' },
    'palindrome-checker':        { ko: '회문 검사기',            en: 'Palindrome Checker',         zh: '回文检测器',          ja: '回文チェッカー',       icon: '↔' },
    'anagram-checker':           { ko: '애너그램 검사기',        en: 'Anagram Checker',            zh: '变位词检测器',        ja: 'アナグラムチェッカー', icon: '≈' },
    'text-statistics':           { ko: '텍스트 통계',            en: 'Text Statistics',            zh: '文本统计',            ja: 'テキスト統計',         icon: '📊' },
    'keyword-extractor':         { ko: '키워드 추출기',          en: 'Keyword Extractor',          zh: '关键词提取器',        ja: 'キーワード抽出器',     icon: '🔑' },
    'stopword-remover':          { ko: '불용어 제거기',          en: 'Stopword Remover',           zh: '停用词去除器',        ja: 'ストップワードリムーバー', icon: '✂' },
    'text-merger':               { ko: '텍스트 합치기',          en: 'Text Merger',                zh: '文本合并器',          ja: 'テキストマージャー',   icon: '⊕' },
    'line-merger':               { ko: '줄 합치기',              en: 'Line Merger',                zh: '行合并器',            ja: '行マージャー',         icon: '↓↓' },
    'random-word-generator':     { ko: '랜덤 단어 생성기',       en: 'Random Word Generator',      zh: '随机单词生成器',      ja: 'ランダム単語生成器',   icon: '🎲' },
    'robots-txt-generator':      { ko: 'Robots.txt 생성기',   en: 'Robots.txt Generator',       zh: 'Robots.txt生成器',    ja: 'Robots.txtジェネレーター', icon: '🤖' },
    'meta-tag-generator':        { ko: 'Meta 태그 생성기',    en: 'Meta Tag Generator',         zh: 'Meta标签生成器',      ja: 'メタタグジェネレーター', icon: '<M>' },
    'prompt-formatter':          { ko: '프롬프트 포맷터',      en: 'Prompt Formatter',           zh: '提示词格式化',        ja: 'プロンプトフォーマッター', icon: '💬' },
    /* ── 텍스트: 분석 ── */
    'word-counter':              { ko: '단어수 세기',          en: 'Word Counter',               zh: '单词计数器',          ja: '単語数カウンター',     icon: '📝' },
    'character-counter':         { ko: '글자수 세기',          en: 'Character Counter',          zh: '字符计数器',          ja: '文字数カウンター',     icon: '✍️' },
    'line-counter':              { ko: '줄 수 세기',           en: 'Line Counter',               zh: '行数统计',            ja: '行数カウンター',       icon: '📏' },
    'sentence-counter':          { ko: '문장 수 세기',         en: 'Sentence Counter',           zh: '句子计数器',          ja: '文章数カウンター',     icon: '💬' },
    'read-time-calculator':      { ko: '읽기 시간 계산기',     en: 'Read Time Calculator',       zh: '阅读时间计算器',      ja: '読書時間計算機',       icon: '⏱️' },
    /* ── 텍스트: 편집 ── */
    'find-replace':              { ko: '찾기 & 바꾸기',        en: 'Find & Replace',             zh: '查找替换',            ja: '検索と置換',           icon: '🔍' },
    'text-cleaner':              { ko: '텍스트 클리너',        en: 'Text Cleaner',               zh: '文本清理器',          ja: 'テキストクリーナー',   icon: '🧹' },
    'remove-empty-lines':        { ko: '빈 줄 제거',           en: 'Remove Empty Lines',         zh: '删除空行',            ja: '空行削除',             icon: '🧹' },
    'remove-duplicate-lines':    { ko: '중복 줄 제거',         en: 'Remove Duplicate Lines',     zh: '删除重复行',          ja: '重複行削除',           icon: '🗑️' },
    'remove-duplicate-words':    { ko: '중복 단어 제거',       en: 'Remove Duplicate Words',     zh: '删除重复单词',        ja: '重複単語削除',         icon: '🔤' },
    'text-diff-checker':         { ko: '텍스트 비교기',        en: 'Text Diff Checker',          zh: '文本差异检查器',      ja: 'テキスト差分チェッカー', icon: '⟷' },
    /* ── 텍스트: 변환 ── */
    'text-sorter':               { ko: '텍스트 줄 정렬기',     en: 'Text Line Sorter',           zh: '文本行排序器',        ja: 'テキスト行ソーター',   icon: '↕️' },
    'alphabetizer':              { ko: '알파벳 순 정렬',       en: 'Alphabetizer',               zh: '字母排序',            ja: 'アルファベット順整列', icon: '🔡' },
    'text-reverser':             { ko: '텍스트 뒤집기',        en: 'Text Reverser',              zh: '文字反转',            ja: 'テキスト反転',         icon: '↩️' },
    'text-shuffler':             { ko: '텍스트 셔플',          en: 'Text Shuffler',              zh: '文本随机排列',        ja: 'テキストシャッフル',   icon: '🔀' },
    'slug-generator':            { ko: 'URL 슬러그 생성기',   en: 'Slug Generator',             zh: 'URL Slug生成器',      ja: 'URLスラッグ生成器',    icon: '🔗' },
    'hashtag-generator':         { ko: '해시태그 생성기',      en: 'Hashtag Generator',          zh: '标签生成器',          ja: 'ハッシュタグ生成器',   icon: '#️⃣' },
    /* ── 한국 전용: 급여 ── */
    'salary':                    { ko: '연봉 실수령액',        en: 'Take-Home Pay (KR)',         zh: '韩国税后工资',        ja: '韓国税引手取り',       icon: '💰' },
    'salary-raise':              { ko: '연봉 인상 계산기',     en: 'Salary Raise Calc (KR)',     zh: '韩国工资涨幅',        ja: '韓国昇給計算機',       icon: '📈' },
    'salary-negotiation':        { ko: '연봉 협상 계산기',     en: 'Salary Negotiation (KR)',    zh: '韩国薪资谈判',        ja: '韓国年俸交渉',         icon: '🤝' },
    'payslip-calc':              { ko: '급여명세서 계산기',    en: 'Payslip Calculator (KR)',    zh: '韩国工资单',          ja: '韓国給与明細',         icon: '📋' },
    'overtime-pay':              { ko: '연장근무수당 계산기',  en: 'Overtime Pay (KR)',          zh: '韩国加班费',          ja: '韓国残業代計算機',     icon: '⏰' },
    'minimum-wage':              { ko: '최저임금 계산기',      en: 'Minimum Wage (KR)',          zh: '韩国最低工资',        ja: '韓国最低賃金',         icon: '💵' },
    'weekly-holiday':            { ko: '주휴수당 계산기',      en: 'Weekly Holiday Pay (KR)',    zh: '韩国周休津贴',        ja: '韓国週休手当',         icon: '📅' },
    'annual-leave':              { ko: '연차 계산기',          en: 'Annual Leave Calc (KR)',     zh: '韩国年假计算',        ja: '韓国有給休暇',         icon: '🏖️' },
    'parental-leave':            { ko: '육아휴직 급여',        en: 'Parental Leave Pay (KR)',    zh: '韩国育儿假',          ja: '韓国育児休業',         icon: '👶' },
    'severance':                 { ko: '퇴직금 계산기',        en: 'Severance Pay (KR)',         zh: '韩国退职金',          ja: '韓国退職金計算機',     icon: '📦' },
    /* ── 한국 전용: 보험·연금 ── */
    'four-insurance':            { ko: '4대보험 계산기',       en: '4 Major Insurance (KR)',     zh: '韩国四大保险',        ja: '韓国四大保険',         icon: '🏥' },
    'national-pension':          { ko: '국민연금 조기·연기수령 비교',      en: 'National Pension Early/Late Comparison (KR)',      zh: '韩国国民年金提前/延后领取比较',        ja: '韓国国民年金繰上げ・繰下げ比較',         icon: '🏛️' },
    'health-insurance':          { ko: '건강보험 계산기',      en: 'Health Insurance (KR)',      zh: '韩国健康保险',        ja: '韓国健康保険',         icon: '💊' },
    'retirement-calc':           { ko: '퇴직연금 계산기',      en: 'Retirement Pension (KR)',    zh: '韩国退休年金',        ja: '韓国退職年金',         icon: '👴' },
    'retirement-pension':        { ko: '개인연금 계산기',      en: 'Personal Pension (KR)',      zh: '韩国个人年金',        ja: '韓国個人年金',         icon: '💼' },
    'unemployment':              { ko: '실업급여 계산기',      en: 'Unemployment Benefit (KR)', zh: '韩国失业补贴',        ja: '韓国失業給付',         icon: '📋' },
    /* ── 한국 전용: 세금 ── */
    'income-tax':                { ko: '종합소득세 계산기',    en: 'Income Tax (KR)',            zh: '韩国综合所得税',      ja: '韓国総合所得税',       icon: '📑' },
    'freelancer-tax':            { ko: '프리랜서 세금 계산기', en: 'Freelancer Tax (KR)',        zh: '韩国自由职业税',      ja: '韓国フリーランス税',   icon: '💻' },
    'capital-gains-tax':         { ko: '양도소득세 계산기',    en: 'Capital Gains Tax (KR)',     zh: '韩国转让所得税',      ja: '韓国譲渡所得税',       icon: '🏠' },
    'stock-tax':                 { ko: '주식 양도세 계산기',   en: 'Stock Tax (KR)',             zh: '韩国股票转让税',      ja: '韓国株式譲渡税',       icon: '📉' },
    'severance-tax':             { ko: '퇴직소득세 계산기',    en: 'Severance Tax (KR)',         zh: '韩国退职所得税',      ja: '韓国退職所得税',       icon: '📦' },
    'gift-tax':                  { ko: '증여세 계산기',        en: 'Gift Tax (KR)',              zh: '韩国赠与税',          ja: '韓国贈与税',           icon: '🎁' },
    'inheritance-tax':           { ko: '상속세 계산기',        en: 'Inheritance Tax (KR)',       zh: '韩国遗产税',          ja: '韓国相続税',           icon: '⚖️' },
    /* ── 한국 전용: 부동산 ── */
    'loan-calc':                 { ko: '대출이자 계산기',      en: 'Loan Interest (KR)',         zh: '韩国贷款利息',        ja: '韓国ローン利息',       icon: '🏦' },
    'ltv-calculator':            { ko: 'LTV 계산기',           en: 'LTV Calculator (KR)',        zh: '韩国LTV计算',         ja: '韓国LTV計算',          icon: '📊' },
    'dsr-calc':                  { ko: 'DSR 계산기',           en: 'DSR Calculator (KR)',        zh: '韩国DSR计算',         ja: '韓国DSR計算',          icon: '📊' },
    'prepayment-fee':            { ko: '중도상환수수료 계산기', en: 'Prepayment Fee (KR)',        zh: '韩国提前还款费',      ja: '韓国繰上返済手数料',   icon: '💳' },
    'realestate-fee':            { ko: '부동산 중개수수료',    en: 'Real Estate Fee (KR)',       zh: '韩国房产中介费',      ja: '韓国不動産仲介手数料', icon: '🏠' },
    'rent-convert':              { ko: '전월세 전환 계산기',   en: 'Rent Conversion (KR)',       zh: '韩国租金换算',        ja: '韓国家賃換算',         icon: '🏘️' },
    'acquisition-tax':           { ko: '취득세 계산기',        en: 'Acquisition Tax (KR)',       zh: '韩国取得税',          ja: '韓国取得税',           icon: '🏠' },
    'property-tax':              { ko: '재산세 계산기',        en: 'Property Tax (KR)',          zh: '韩国财产税',          ja: '韓国固定資産税',       icon: '🏛️' },
    'cheongyak-score':           { ko: '청약 가점 계산기',     en: 'Housing Subscription (KR)', zh: '韩国购房申请积分',    ja: '韓国住宅申込加点',     icon: '🏠' },
    'credit-loan-limit':         { ko: '신용대출 한도 계산기', en: 'Credit Loan Limit (KR)',     zh: '韩国信用贷款上限',    ja: '韓国信用ローン上限',   icon: '💳' },
    /* ── 한국 전용: 날짜·일상 ── */
    'korean-age':                { ko: '한국 나이 계산기',     en: 'Korean Age Calculator',      zh: '韩国年龄计算',        ja: '韓国年齢計算機',       icon: '🎂' },
    'dday':                      { ko: 'D-Day 계산기',         en: 'D-Day Calculator',           zh: 'D-Day計算器',         ja: 'D-Day計算機',          icon: '📅' },
    'working-days-calc':         { ko: '근무일 계산기',        en: 'Working Days Calc (KR)',      zh: '韩国工作日计算',      ja: '韓国勤務日計算機',     icon: '📅' },
    /* ── 배치 17: 이미지 도구 ── */
    'svg-viewer':                { ko: 'SVG 뷰어',             en: 'SVG Viewer',                 zh: 'SVG查看器',           ja: 'SVGビューアー',        icon: '🎨' },
    'svg-to-png':                { ko: 'SVG → PNG',            en: 'SVG to PNG',                 zh: 'SVG转PNG',            ja: 'SVG→PNG',              icon: '🖼' },
    'png-to-svg':                { ko: 'PNG → SVG',            en: 'PNG to SVG',                 zh: 'PNG转SVG',            ja: 'PNG→SVG',              icon: '🔄' },
    'image-cropper':             { ko: '이미지 크롭',          en: 'Image Cropper',              zh: '图片裁剪',            ja: '画像クロップ',         icon: '✂️' },
    'image-rotator':             { ko: '이미지 회전',          en: 'Image Rotator',              zh: '图片旋转',            ja: '画像回転',             icon: '🔁' },
    'image-watermark':           { ko: '이미지 워터마크',      en: 'Image Watermark',            zh: '图片水印',            ja: '画像ウォーターマーク', icon: '💧' },
    'exif-viewer':               { ko: 'EXIF 뷰어',            en: 'EXIF Viewer',                zh: 'EXIF查看器',          ja: 'EXIFビューアー',       icon: '📷' },
    'exif-remover':              { ko: 'EXIF 제거기',          en: 'EXIF Remover',               zh: 'EXIF删除器',          ja: 'EXIF削除ツール',       icon: '🛡️' },
    'ico-converter':             { ko: 'ICO 변환기',           en: 'ICO Converter',              zh: 'ICO转换器',           ja: 'ICOコンバーター',      icon: '🔧' },
    'webp-to-jpg':               { ko: 'WebP → JPG',           en: 'WebP to JPG',                zh: 'WebP转JPG',           ja: 'WebP→JPG',             icon: '📸' },
    'image-color-extractor':     { ko: '이미지 색상 추출기',   en: 'Image Color Extractor',      zh: '图片取色器',          ja: '画像カラー抽出',       icon: '🎨' },
    'blur-image':                { ko: '이미지 블러',          en: 'Blur Image',                 zh: '图片模糊',            ja: '画像ぼかし',           icon: '🌫️' },
    'pixelate-image':            { ko: '이미지 픽셀화',        en: 'Pixelate Image',             zh: '图片像素化',          ja: '画像ピクセル化',       icon: '⬛' },
    /* ── 배치 18: PDF 도구 ── */
    'pdf-password-remover':      { ko: 'PDF 비밀번호 제거',    en: 'PDF Password Remover',       zh: 'PDF密码删除',         ja: 'PDFパスワード削除',     icon: '🔓' },
    'pdf-password-adder':        { ko: 'PDF 비밀번호 추가',    en: 'PDF Password Adder',         zh: 'PDF密码添加',         ja: 'PDFパスワード追加',     icon: '🔒' },
    'pdf-rotate':                { ko: 'PDF 페이지 회전',      en: 'PDF Page Rotate',            zh: 'PDF页面旋转',         ja: 'PDFページ回転',         icon: '🔁' },
    'pdf-reorder-pages':         { ko: 'PDF 페이지 순서 변경', en: 'PDF Reorder Pages',          zh: 'PDF页面重排',         ja: 'PDFページ並び替え',     icon: '📑' },
    'pdf-extract-images':        { ko: 'PDF 이미지 추출',      en: 'PDF Extract Images',         zh: 'PDF图片提取',         ja: 'PDF画像抽出',           icon: '🖼️' },
    'pdf-metadata-viewer':       { ko: 'PDF 메타데이터 뷰어',  en: 'PDF Metadata Viewer',        zh: 'PDF元数据查看器',     ja: 'PDFメタデータビューアー', icon: '📋' },
    'pdf-watermark':             { ko: 'PDF 워터마크',         en: 'PDF Watermark',              zh: 'PDF水印',             ja: 'PDFウォーターマーク',   icon: '💧' },
    'pdf-to-text':               { ko: 'PDF → TXT',            en: 'PDF to Text',                zh: 'PDF转TXT',            ja: 'PDF→TXT',               icon: '📄' },
    'typing-speed-test':         { ko: '타이핑 속도 테스트',   en: 'Typing Speed Test',          zh: '打字速度测试',         ja: 'タイピング速度テスト',  icon: '⌨' },
    'cps-calculator':            { ko: 'CPS 계산기',           en: 'CPS Calculator',             zh: 'CPS计算器',           ja: 'CPS計算ツール',         icon: '🖱' },
    'wpm-calculator':            { ko: 'WPM 계산기',           en: 'WPM Calculator',             zh: 'WPM计算器',           ja: 'WPM計算ツール',         icon: '📊' },
    'reading-level-checker':     { ko: '독해 수준 분석기',     en: 'Reading Level Checker',      zh: '阅读水平检测器',       ja: '読解レベルチェッカー',  icon: '📖' },
    'keyword-density-checker':   { ko: '키워드 밀도 분석기',   en: 'Keyword Density Checker',    zh: '关键词密度分析器',     ja: 'キーワード密度分析',    icon: '🔑' },
    'seo-title-generator':       { ko: 'SEO 제목 생성기',      en: 'SEO Title Generator',        zh: 'SEO标题生成器',        ja: 'SEOタイトルジェネレーター', icon: '✏' },
    'meta-description-generator':{ ko: '메타 설명 생성기',     en: 'Meta Description Generator', zh: '元描述生成器',         ja: 'メタ説明ジェネレーター', icon: '📝' },
    'yaml-validator':            { ko: 'YAML 검증기',          en: 'YAML Validator',             zh: 'YAML验证器',           ja: 'YAMLバリデーター',      icon: '✅' },
    'json-to-xml':               { ko: 'JSON → XML',          en: 'JSON to XML',                zh: 'JSON转XML',            ja: 'JSON→XML',             icon: '📦' },
    'html-minifier':             { ko: 'HTML 압축기',          en: 'HTML Minifier',              zh: 'HTML压缩器',           ja: 'HTMLミニファイアー',    icon: '🗜️' },
    'css-minifier':              { ko: 'CSS 압축기',           en: 'CSS Minifier',               zh: 'CSS压缩器',            ja: 'CSSミニファイアー',     icon: '🎨' },
    'javascript-minifier':       { ko: 'JS 압축기',            en: 'JS Minifier',                zh: 'JS压缩器',             ja: 'JSミニファイアー',      icon: '⚡' },
    'javascript-beautifier':     { ko: 'JS 포매터',            en: 'JS Beautifier',              zh: 'JS格式化器',           ja: 'JSフォーマッター',      icon: '✨' },
    'css-beautifier':            { ko: 'CSS 포매터',           en: 'CSS Beautifier',             zh: 'CSS格式化器',          ja: 'CSSフォーマッター',     icon: '🖌️' },
    'image-prompt-generator':    { ko: '이미지 프롬프트 생성기', en: 'Image Prompt Generator',   zh: '图像提示词生成器',     ja: '画像プロンプトジェネレーター', icon: '🎨' },
    'youtube-script-generator':  { ko: '유튜브 스크립트 생성기', en: 'YouTube Script Generator', zh: 'YouTube脚本生成器',    ja: 'YouTubeスクリプトジェネレーター', icon: '🎬' },
    'prompt-optimizer':          { ko: 'AI 프롬프트 최적화기', en: 'AI Prompt Optimizer', zh: 'AI提示词优化器', ja: 'AIプロンプト最適化器', icon: '⚡' },
    'system-prompt-generator':   { ko: 'AI 시스템 프롬프트 생성기', en: 'AI System Prompt Generator', zh: 'AI系统提示词生成器', ja: 'AIシステムプロンプトジェネレーター', icon: '🤖' },
    'ai-email-generator':        { ko: '이메일 템플릿 생성기', en: 'Email Template Generator', zh: '邮件模板生成器', ja: 'メールテンプレート生成器', icon: '📧' },
    'ai-resume-generator':       { ko: '이력서 템플릿 생성기', en: 'Resume Template Generator', zh: '简历模板生成器', ja: '履歴書テンプレート生成器', icon: '📄' },
    'ai-cover-letter-generator': { ko: '자기소개서 템플릿 생성기', en: 'Cover Letter Template Generator', zh: '求职信模板生成器', ja: 'カバーレターテンプレート生成器', icon: '✍️' },
    'ai-product-description-generator': { ko: '제품 설명 템플릿 생성기', en: 'Product Description Template Generator', zh: '产品描述模板生成器', ja: '商品説明テンプレート生成器', icon: '🛍️' },
    'ai-blog-title-generator':   { ko: '블로그 제목 템플릿 생성기', en: 'Blog Title Template Generator', zh: '博客标题模板生成器', ja: 'ブログタイトルテンプレート生成器', icon: '📝' },
    'ai-youtube-title-generator':{ ko: '유튜브 제목 템플릿 생성기', en: 'YouTube Title Template Generator', zh: 'YouTube标题模板生成器', ja: 'YouTubeタイトルテンプレート生成器', icon: '▶️' },
    'ai-thumbnail-title-generator':{ ko: '썸네일 문구 템플릿 생성기', en: 'Thumbnail Title Template Generator', zh: '缩略图文字模板生成器', ja: 'サムネイルテキストテンプレート生成器', icon: '🖼️' },
    'ai-tweet-generator':        { ko: '트윗 템플릿 생성기', en: 'Tweet Template Generator', zh: '推文模板生成器', ja: 'ツイートテンプレート生成器', icon: '🐦' },
    'ai-linkedin-post-generator':{ ko: '링크드인 포스트 템플릿 생성기', en: 'LinkedIn Post Template Generator', zh: '领英帖子模板生成器', ja: 'LinkedInポストテンプレート生成器', icon: '💼' },
    'json-schema-generator':     { ko: 'JSON 스키마 생성기', en: 'JSON Schema Generator', zh: 'JSON Schema生成器', ja: 'JSON Schemaジェネレーター', icon: '📐' },
    'json-schema-validator':     { ko: 'JSON 스키마 검증기', en: 'JSON Schema Validator', zh: 'JSON Schema验证器', ja: 'JSON Schemaバリデーター', icon: '✅' },
    'yaml-diff-checker':         { ko: 'YAML Diff 비교기', en: 'YAML Diff Checker', zh: 'YAML Diff比较器', ja: 'YAML Diff比較器', icon: '⟷' },
    'csv-diff-checker':          { ko: 'CSV Diff 비교기', en: 'CSV Diff Checker', zh: 'CSV Diff比较器', ja: 'CSV Diff比較器', icon: 'CSV' },
    'sql-query-explainer':       { ko: 'SQL 쿼리 설명기', en: 'SQL Query Explainer', zh: 'SQL查询解释器', ja: 'SQLクエリ解説器', icon: 'SQL?' },
    'uuid-extractor':            { ko: 'UUID 추출기', en: 'UUID Extractor', zh: 'UUID提取器', ja: 'UUID抽出器', icon: 'UUID↑' },
    'api-response-viewer':       { ko: 'API 응답 뷰어', en: 'API Response Viewer', zh: 'API响应查看器', ja: 'APIレスポンスビューア', icon: '🔍' },
    /* ── 배치 24: SEO 도구 ── */
    'keyword-difficulty-estimator': { ko: '키워드 난이도 평가기', en: 'Keyword Difficulty Estimator', zh: '关键词难度评估器', ja: 'キーワード難易度評価ツール', icon: '📊' },
    'sitemap-extractor':         { ko: '사이트맵 URL 추출기', en: 'Sitemap Extractor', zh: '站点地图提取器', ja: 'サイトマップ抽出器', icon: '🗺️' },
    'serp-snippet-preview':      { ko: 'SERP 스니펫 미리보기', en: 'SERP Snippet Preview', zh: 'SERP摘要预览', ja: 'SERPスニペットプレビュー', icon: '🔍' },
    'open-graph-preview':        { ko: 'Open Graph 미리보기', en: 'Open Graph Preview', zh: 'OG标签预览', ja: 'OGプレビュー', icon: '🌐' },
    'keyword-cannibalization-checker': { ko: '키워드 카니발리제이션 검사기', en: 'Keyword Cannibalization Checker', zh: '关键词蚕食检查器', ja: 'キーワードカニバリゼーションチェッカー', icon: '🔑' },
    /* ── 배치 24: 텍스트 도구 ── */
    'remove-special-characters': { ko: '특수 문자 제거기', en: 'Remove Special Characters', zh: '删除特殊字符', ja: '特殊文字除去器', icon: '✂️' },
    'text-summarizer':           { ko: '텍스트 요약기', en: 'Text Summarizer', zh: '文本摘要器', ja: 'テキスト要約器', icon: '📝' },
    'word-frequency-counter':    { ko: '단어 빈도 분석기', en: 'Word Frequency Counter', zh: '词频分析器', ja: '単語頻度分析器', icon: '📊' },
    'ngram-analyzer':            { ko: 'N-그램 분석기', en: 'N-Gram Analyzer', zh: 'N-gram分析器', ja: 'N-gramアナライザー', icon: 'N-g' },
    'text-similarity-checker':   { ko: '텍스트 유사도 검사기', en: 'Text Similarity Checker', zh: '文本相似度检查器', ja: 'テキスト類似度チェッカー', icon: '≈' },
    // 배치 25
    'pdf-ocr':                   { ko: 'PDF OCR 텍스트 추출기', en: 'PDF OCR Text Extractor', zh: 'PDF OCR文字提取器', ja: 'PDF OCRテキスト抽出器', icon: '🔍' },
    'css-gradient-generator':    { ko: 'CSS 그라디언트 편집기', en: 'CSS Gradient Editor', zh: 'CSS渐变编辑器', ja: 'CSSグラデーションエディター', icon: '🌈' },
    'tailwind-color-generator':  { ko: 'Tailwind 색상 찾기', en: 'Tailwind Color Finder', zh: 'Tailwind颜色匹配', ja: 'Tailwindカラーファインダー', icon: '🎨' },
    'color-blindness-simulator': { ko: '색맹 시뮬레이터', en: 'Color Blindness Simulator', zh: '色盲模拟器', ja: '色覚異常シミュレーター', icon: '👁️' },
    // finance calculators
    'cagr-calculator':           { ko: 'CAGR 계산기', en: 'CAGR Calculator', zh: 'CAGR计算器', ja: 'CAGR計算機', icon: '📈' },
    'margin-calculator':         { ko: '마진 계산기', en: 'Margin Calculator', zh: '毛利率计算器', ja: '粗利率計算機', icon: '💰' },
    'profit-calculator':         { ko: '손익 계산기', en: 'Profit Calculator', zh: '损益计算器', ja: '損益計算機', icon: '📋' },
    'break-even-calculator':     { ko: '손익분기점 계산기', en: 'Break-Even Calculator', zh: '盈亏平衡计算器', ja: '損益分岐点計算機', icon: '⚖️' },
    'commission-calculator':     { ko: '수수료 계산기', en: 'Commission Calculator', zh: '佣金计算器', ja: '手数料計算機', icon: '🤝' },
    'discount-calculator':       { ko: '할인 계산기', en: 'Discount Calculator', zh: '折扣计算器', ja: '割引計算機', icon: '🏷️' },
    // productivity
    'meeting-cost-calculator':   { ko: '회의 비용 계산기', en: 'Meeting Cost Calculator', zh: '会议成本计算器', ja: '会議コスト計算機', icon: '💸' },
    'freelancer-rate-calculator':{ ko: '프리랜서 요율 계산기', en: 'Freelancer Rate Calculator', zh: '自由职业报价计算器', ja: 'フリーランス料金計算機', icon: '🧮' },
    'time-zone-meeting-planner': { ko: '시간대 회의 플래너', en: 'Time Zone Meeting Planner', zh: '时区会议规划器', ja: 'タイムゾーン会議プランナー', icon: '🌍' },
    // 배치 27 (고아 페이지)
    'avif-to-jpg':               { ko: 'AVIF → JPG 변환기', en: 'AVIF to JPG Converter', zh: 'AVIF转JPG', ja: 'AVIF→JPG変換器', icon: '🖼️' },
    'heic-to-jpg':               { ko: 'HEIC → JPG 변환기', en: 'HEIC to JPG Converter', zh: 'HEIC转JPG', ja: 'HEIC→JPG変換器', icon: '📷' },
    'image-dimension-checker':   { ko: '이미지 크기 확인기', en: 'Image Dimension Checker', zh: '图片尺寸查看器', ja: '画像サイズ確認器', icon: '📐' },
    'image-dpi-checker':         { ko: '이미지 DPI 확인기', en: 'Image DPI Checker', zh: '图片DPI查看器', ja: '画像DPI確認器', icon: '🔍' },
    'jpg-to-avif':               { ko: 'JPG → AVIF 변환기', en: 'JPG to AVIF Converter', zh: 'JPG转AVIF', ja: 'JPG→AVIF変換器', icon: '🖼️' },
    'jpg-to-heic':               { ko: 'JPG → HEIC 변환기', en: 'JPG to HEIC Converter', zh: 'JPG转HEIC', ja: 'JPG→HEIC変換器', icon: '🖼️' },
    'transparent-background-maker':{ ko: '투명 배경 만들기', en: 'Transparent Background Maker', zh: '透明背景制作器', ja: '透過背景メーカー', icon: '🪄' },
    'svg-cleaner':               { ko: 'SVG 클리너', en: 'SVG Cleaner', zh: 'SVG清理器', ja: 'SVGクリーナー', icon: '🧹' },
    'pdf-metadata-remover':      { ko: 'PDF 메타데이터 제거기', en: 'PDF Metadata Remover', zh: 'PDF元数据删除器', ja: 'PDFメタデータ削除器', icon: '🗑️' },
    'pdf-size-analyzer':         { ko: 'PDF 크기 분석기', en: 'PDF Size Analyzer', zh: 'PDF大小分析器', ja: 'PDFサイズ分析器', icon: '📊' },
    'pdf-word-counter':          { ko: 'PDF 단어 수 카운터', en: 'PDF Word Counter', zh: 'PDF字数统计器', ja: 'PDF単語数カウンター', icon: '📄' },
    // 배치 28
    'qr-code-generator':         { ko: 'QR코드 생성기', en: 'QR Code Generator', zh: 'QR码生成器', ja: 'QRコード生成器', icon: '📲' },
    'lorem-ipsum-generator':     { ko: '로렘 입숨 생성기', en: 'Lorem Ipsum Generator', zh: 'Lorem Ipsum生成器', ja: 'Lorem Ipsum生成器', icon: '📝' },
    // 배치 29 (고아 페이지 등록)
    'health-insurance-calc':     { ko: '건강보험료 정산 계산기', en: 'Health Insurance Settlement Calculator', zh: '健康保险费结算计算器', ja: '健康保険料精算計算機', icon: '💊' },
    'national-pension-calculator': { ko: '국민연금 계산기', en: 'National Pension Calculator (KR)', zh: '韩国国民年金计算器', ja: '韓国国民年金計算機', icon: '🏛️' },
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
  };

  var CAT_INFO = {
    'finance-calculators':  { ko:'금융 계산기',     en:'Finance Calculators',      zh:'金融计算器',   ja:'金融計算機',   icon:'💰', count:54 },
    'health-calculators':   { ko:'건강 계산기',     en:'Health Calculators',       zh:'健康计算器',   ja:'健康計算機',   icon:'🩺', count:12 },
    'date-time-tools':      { ko:'날짜 & 시간',     en:'Date & Time Tools',        zh:'日期时间工具', ja:'日時ツール',   icon:'📅', count:13 },
    'data-tools':           { ko:'데이터 포맷터',   en:'Data Formatter Tools',     zh:'数据工具',     ja:'データフォーマッター', icon:'📊', count:15 },
    'security-tools':       { ko:'보안 & 인코딩',   en:'Security & Encoding',      zh:'安全工具',     ja:'セキュリティ & エンコード', icon:'🔐', count:24 },
    'text-tools':           { ko:'텍스트 도구',     en:'Text Tools',               zh:'文本工具',     ja:'テキストツール', icon:'✍️', count:43 },
    'ai-tools':             { ko:'AI 도구',         en:'AI Tools',                 zh:'AI工具',       ja:'AIツール',     icon:'🤖', count:12 },
    'developer-tools':      { ko:'개발자 도구',     en:'Developer Tools',          zh:'开发工具',     ja:'開発者ツール', icon:'💻', count:57 },
    'image-tools':          { ko:'이미지 도구',     en:'Image Tools',              zh:'图片工具',     ja:'画像ツール',   icon:'🖼️', count:33 },
    'pdf-tools':            { ko:'PDF 도구',        en:'PDF Tools',                zh:'PDF工具',      ja:'PDFツール',    icon:'📄', count:18 },
    'generator-tools':      { ko:'생성기 도구',     en:'Generator Tools',          zh:'生成器',       ja:'ジェネレーターツール', icon:'⚡', count:31 },
  };

  // ── 현재 페이지 감지 ────────────────────────────────────────────
  var page = location.pathname.split('/').pop().replace(/\.html$/, '') || '';
  var pageCat = CATEGORY_MAP[page];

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
        { '@type':'ListItem', position:2, name:catName, item:'https://modoohub.com/category/' + pageCat + '.html' },
        { '@type':'ListItem', position:3, name:toolName, item:'https://modoohub.com/' + page + '.html' }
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

  // ── 헤더 카테고리 chip (내부 링크 강화) ──────────────────────────
  if (pageCat && !document.getElementById('rt-hdr-style')) {
    var hs = document.createElement('style');
    hs.id = 'rt-hdr-style';
    hs.textContent = '.rt-hdr-cat{margin-left:8px;font-size:11px;color:var(--text-dim,#444);font-family:"DM Mono",monospace;text-decoration:none;padding:3px 8px;border:1px solid var(--glass-border,var(--border,#252525));border-radius:4px;transition:color .15s,border-color .15s;white-space:nowrap;}.rt-hdr-cat:hover{color:var(--cyan,var(--accent,#fbbf24));border-color:var(--cyan,var(--accent,#fbbf24));}.header-actions .rt-hdr-cat{margin-left:0;}header>.rt-hdr-cat{margin-left:auto;}@media(max-width:560px){.rt-hdr-cat{display:none;}}';
    document.head.appendChild(hs);
  }
  function renderHeaderChip() {
    if (!pageCat) return;
    var hdr = document.querySelector('header');
    var cI = CAT_INFO[pageCat];
    if (!hdr || !cI) return;
    var lg = getLang();
    var nm = cI[lg] || cI.en;
    var a = hdr.querySelector('.rt-hdr-cat');
    if (!a) {
      a = document.createElement('a');
      a.href = 'category/' + pageCat + '.html';
      a.className = 'rt-hdr-cat';
      // 우측 액션 그룹(가이드·EN) 안에 넣어 헤더가 한 줄로 유지되게 한다
      var host = hdr.querySelector('.header-actions') || hdr;
      var toggle = host.querySelector('.lang-toggle');
      if (toggle) host.insertBefore(a, toggle); else host.appendChild(a);
    }
    a.textContent = cI.icon + ' ' + nm;
  }

  // ── 개인정보처리방침 링크 보장 (페이지에 없으면 자동 추가) ──────────
  function renderPrivacyLink() {
    var PRIV_LABEL = { ko: '개인정보처리방침', en: 'Privacy Policy', zh: '隐私政策', ja: 'プライバシーポリシー' };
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
      '.rt-heading{font-size:11px;color:var(--text-dim,#555);font-family:"DM Mono",monospace;letter-spacing:.08em;margin-bottom:12px;}',
      '.rt-grid{display:flex;flex-wrap:wrap;gap:8px;}',
      '.rt-card{display:flex;align-items:center;gap:8px;padding:9px 14px;background:var(--glass,var(--surface,#141414));border:1px solid var(--glass-border,var(--border,#222));border-radius:8px;text-decoration:none;color:var(--text-muted,#aaa);font-size:12px;font-family:"DM Mono",monospace;transition:border-color .15s,color .15s;backdrop-filter:blur(10px);}',
      '.rt-card:hover{border-color:var(--cyan,var(--accent,#60a5fa));color:var(--cyan,var(--accent,#60a5fa));}',
      '.rt-icon{font-size:14px;flex-shrink:0;}',
      '.rt-cat-link{display:inline-flex;align-items:center;gap:6px;margin-top:12px;font-size:11px;color:var(--text-dim,#555);font-family:"DM Mono",monospace;text-decoration:none;transition:color .15s;}',
      '.rt-cat-link:hover{color:var(--cyan,var(--accent,#60a5fa));}',
    ].join('');
    document.head.appendChild(style);
  }
  function renderRelatedSection() {
    if (!page || !RELATED[page]) return;
    var relatedSlugs = RELATED[page]
      .filter(function (s) { return T[s]; })
      .slice(0, MAX_RELATED);
    if (!relatedSlugs.length) return;

    var lang = getLang();
    var LABELS = { ko: '관련 도구', en: 'Related Tools', zh: '相关工具', ja: '関連ツール' };
    var CAT_LABELS = { ko: '카테고리 전체 보기', en: 'Browse all', zh: '查看全部', ja: 'カテゴリをすべて見る' };

    var catLinkHtml = '';
    if (pageCat && CAT_INFO[pageCat]) {
      var cI = CAT_INFO[pageCat];
      var cName = cI[lang] || cI.en;
      catLinkHtml = '<a href="category/' + pageCat + '.html" class="rt-cat-link">' +
        cI.icon + ' ' + CAT_LABELS[lang] + ' ' + cName + ' (' + cI.count + ') →</a>';
    }

    var html = '<div class="rt-heading">' + LABELS[lang] + '</div>' +
      '<div class="rt-grid">' +
      relatedSlugs.map(function (s) {
        var info = T[s];
        var name = info[lang] || info.en;
        return '<a href="' + s + '.html" class="rt-card"><span class="rt-icon">' + info.icon + '</span><span>' + name + '</span></a>';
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
    renderHeaderChip();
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
