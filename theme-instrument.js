/* MODOO HUB — Instrument theme shared behavior (Hybrid A+)
   Rationale: design-mockups/DESIGN_DIRECTION.md
   - Info-badge tooltips: click/tap toggle (not hover-only) so touch devices get a real open/close
     affordance instead of relying on :focus persistence. Desktop keeps :hover via CSS as a shortcut.
*/
(function(){
  /* Recent tools: record tool-page visits in localStorage only (never sent
     anywhere). Home renders the list; capped at 8, most recent first. */
  function recordRecentTool(){
    try{
      if(!document.querySelector('.tool-nav')) return; /* tool pages only */
      var file = location.pathname.split('/').pop();
      if(!file || file === 'index.html') return;
      var h1 = document.querySelector('h1');
      var title = h1 ? h1.textContent.replace(/\s+/g,' ').trim() : document.title;
      var KEY = 'mh-recent-tools';
      var list = [];
      try{ list = JSON.parse(localStorage.getItem(KEY) || '[]'); }catch(e){ list = []; }
      if(!Array.isArray(list)) list = [];
      list = list.filter(function(it){ return it && it.file !== file; });
      list.unshift({file:file, title:title, ts:Date.now()});
      localStorage.setItem(KEY, JSON.stringify(list.slice(0,8)));
    }catch(e){}
  }

  function closeAllTooltips(except){
    document.querySelectorAll('.info.open').forEach(function(el){
      if(el===except) return;
      el.classList.remove('open');
      var btn=el.querySelector('.info-badge');
      if(btn) btn.setAttribute('aria-expanded','false');
    });
  }

  function initTooltips(){
    document.querySelectorAll('.info-badge').forEach(function(btn){
      btn.setAttribute('aria-expanded','false');
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        var wrap=btn.closest('.info');
        var willOpen=!wrap.classList.contains('open');
        closeAllTooltips(willOpen?wrap:null);
        wrap.classList.toggle('open', willOpen);
        btn.setAttribute('aria-expanded', willOpen?'true':'false');
      });
    });
    document.addEventListener('click', function(){ closeAllTooltips(); });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape') closeAllTooltips(); });
  }

  window.countTo=function(el,target,decimals){
    var start=parseFloat(el.dataset.raw||'0');
    var dur=400, t0=performance.now(), tgt=(+target)||0, done=false;
    el.dataset.raw=tgt;
    function finish(){ if(!done){ done=true; el.textContent=tgt.toFixed(decimals); } }
    function step(t){
      var p=Math.min(1,(t-t0)/dur);
      el.textContent=(start+(tgt-start)*(1-Math.pow(1-p,3))).toFixed(decimals);
      if(p<1){ requestAnimationFrame(step); } else { finish(); }
    }
    requestAnimationFrame(step);
    setTimeout(finish, dur+120);  /* rAF가 안 돌면(백그라운드 탭 등) 최종값 강제 표시 */
  };

  function injectThemeColor(){
    if(document.querySelector('meta[name="theme-color"]')) return;
    var m=document.createElement('meta');
    m.name='theme-color';
    m.content='#080B14'; /* matches --bg */
    document.head.appendChild(m);
  }

  function applyInputMode(){
    document.querySelectorAll('input[type=number]:not([inputmode])').forEach(function(el){
      var step=(el.getAttribute('step')||'').toLowerCase();
      var decimal = step==='any' || step.indexOf('.')!==-1;
      el.setAttribute('inputmode', decimal ? 'decimal' : 'numeric');
    });
  }


  var EYEBROW_MAP = {
    ko: {
      'AI · Generator':'AI · 생성기','AI · Instrument':'AI · 도구','AI · Markdown':'AI · 마크다운','AI · Reference':'AI · 참고',
      'Color · Instrument':'색상 · 도구','DATE & TIME':'날짜 · 시간','Data · Instrument':'데이터 · 도구',
      'Date & Time · Instrument':'날짜·시간 · 도구','Date · Instrument':'날짜 · 도구','Design · Instrument':'디자인 · 도구',
      'Dev · Instrument':'개발 · 도구','Developer · Instrument':'개발자 · 도구','Family · Instrument':'가족 · 도구',
      'Finance · Instrument':'금융 · 계산기','Fitness · Instrument':'피트니스 · 계산기','Focus · Instrument':'집중 · 도구',
      'Generator · Instrument':'생성 · 도구','Health · Instrument':'건강 · 계산기','Image · Instrument':'이미지 · 도구',
      'Marketing · Instrument':'마케팅 · 도구','Mutual Fund · India':'뮤추얼펀드 · 인도','PDF · Instrument':'PDF · 도구',
      'PDF · Utility':'PDF · 도구','Percent · Instrument':'퍼센트 · 계산기','Productivity · Instrument':'생산성 · 도구',
      'REACTION':'반응 속도','Real Estate · Instrument':'부동산 · 계산기','SECURITY':'보안','SEO · Instrument':'SEO · 도구',
      'Security · Instrument':'보안 · 도구','Tax · Instrument':'세금 · 계산기','Text · Instrument':'텍스트 · 도구',
      'Time · Instrument':'시간 · 도구','Travel · Instrument':'여행 · 도구','Utility · Instrument':'유틸리티 · 도구',
      'Work · Instrument':'근로 · 도구','부동산 · Instrument':'부동산 · 계산기'
    },
    zh: {
      'AI · Generator':'AI · 生成器','AI · Instrument':'AI · 工具','AI · Markdown':'AI · Markdown','AI · Reference':'AI · 参考',
      'Color · Instrument':'颜色 · 工具','DATE & TIME':'日期 · 时间','Data · Instrument':'数据 · 工具',
      'Date & Time · Instrument':'日期时间 · 工具','Date · Instrument':'日期 · 工具','Design · Instrument':'设计 · 工具',
      'Dev · Instrument':'开发 · 工具','Developer · Instrument':'开发者 · 工具','Family · Instrument':'家庭 · 工具',
      'Finance · Instrument':'金融 · 计算器','Fitness · Instrument':'健身 · 计算器','Focus · Instrument':'专注 · 工具',
      'Generator · Instrument':'生成 · 工具','Health · Instrument':'健康 · 计算器','Image · Instrument':'图像 · 工具',
      'Marketing · Instrument':'营销 · 工具','Mutual Fund · India':'共同基金 · 印度','PDF · Instrument':'PDF · 工具',
      'PDF · Utility':'PDF · 工具','Percent · Instrument':'百分比 · 计算器','Productivity · Instrument':'效率 · 工具',
      'REACTION':'反应速度','Real Estate · Instrument':'房产 · 计算器','SECURITY':'安全','SEO · Instrument':'SEO · 工具',
      'Security · Instrument':'安全 · 工具','Tax · Instrument':'税务 · 计算器','Text · Instrument':'文本 · 工具',
      'Time · Instrument':'时间 · 工具','Travel · Instrument':'旅行 · 工具','Utility · Instrument':'实用 · 工具',
      'Work · Instrument':'劳动 · 工具','부동산 · Instrument':'房产 · 计算器'
    },
    ja: {
      'AI · Generator':'AI · ジェネレーター','AI · Instrument':'AI · ツール','AI · Markdown':'AI · Markdown','AI · Reference':'AI · リファレンス',
      'Color · Instrument':'カラー · ツール','DATE & TIME':'日付 · 時刻','Data · Instrument':'データ · ツール',
      'Date & Time · Instrument':'日付時刻 · ツール','Date · Instrument':'日付 · ツール','Design · Instrument':'デザイン · ツール',
      'Dev · Instrument':'開発 · ツール','Developer · Instrument':'開発者 · ツール','Family · Instrument':'家族 · ツール',
      'Finance · Instrument':'金融 · 計算機','Fitness · Instrument':'フィットネス · 計算機','Focus · Instrument':'集中 · ツール',
      'Generator · Instrument':'生成 · ツール','Health · Instrument':'健康 · 計算機','Image · Instrument':'画像 · ツール',
      'Marketing · Instrument':'マーケティング · ツール','Mutual Fund · India':'投資信託 · インド','PDF · Instrument':'PDF · ツール',
      'PDF · Utility':'PDF · ツール','Percent · Instrument':'パーセント · 計算機','Productivity · Instrument':'生産性 · ツール',
      'REACTION':'反応速度','Real Estate · Instrument':'不動産 · 計算機','SECURITY':'セキュリティ','SEO · Instrument':'SEO · ツール',
      'Security · Instrument':'セキュリティ · ツール','Tax · Instrument':'税金 · 計算機','Text · Instrument':'テキスト · ツール',
      'Time · Instrument':'時間 · ツール','Travel · Instrument':'旅行 · ツール','Utility · Instrument':'ユーティリティ · ツール',
      'Work · Instrument':'労働 · ツール','부동산 · Instrument':'不動産 · 計算機'
    }
  };
  function localizeEyebrow(){
    var eb = document.querySelector('.eyebrow');
    if(!eb || eb.hasAttribute('data-i18n')) return;   /* 페이지 자체 i18n이 담당하면 건드리지 않음 */
    var orig = eb.getAttribute('data-eyebrow-src');
    if(orig === null){ orig = eb.textContent.trim(); eb.setAttribute('data-eyebrow-src', orig); }
    var lang = (document.documentElement.lang || 'ko').slice(0,2);
    if(lang === 'en'){ eb.textContent = orig; return; }
    var map = EYEBROW_MAP[lang];
    eb.textContent = (map && map[orig]) ? map[orig] : orig;
  }

  /* visually-hidden role labels on I/O fields that have no page-i18n string.
     data-vh="in|out|color|range|opts" — localized here so screen-reader users
     on the en/zh/ja views hear the field role in their language. */
  var VH_LABELS = {
    ko:{in:'입력', out:'출력', color:'색상 선택', range:'값 조절', opts:'옵션'},
    en:{in:'Input', out:'Output', color:'Pick a color', range:'Adjust value', opts:'Options'},
    zh:{in:'输入', out:'输出', color:'选择颜色', range:'调整数值', opts:'选项'},
    ja:{in:'入力', out:'出力', color:'色を選択', range:'値を調整', opts:'オプション'}
  };
  function localizeVhLabels(){
    var els = document.querySelectorAll('[data-vh]');
    if(!els.length) return;
    var lang = (document.documentElement.lang || 'ko').slice(0,2);
    var map = VH_LABELS[lang] || VH_LABELS.ko;
    els.forEach(function(el){
      var v = map[el.getAttribute('data-vh')];
      if(v){
        if(el.hasAttribute('aria-label')) el.setAttribute('aria-label', v);
        else el.textContent = v;
      }
    });
  }

  function localizeSkipLink(){
    var a = document.querySelector('.skip-link');
    if(!a) return;
    var labels = {ko:'본문 바로가기', en:'Skip to content', zh:'跳至主要内容', ja:'メインコンテンツへスキップ'};
    var lang = (document.documentElement.lang || 'ko').slice(0,2);
    a.textContent = labels[lang] || labels.ko;
  }

  function injectSkipLink(){
    var main = document.querySelector('main');
    if(!main) return;
    if(!main.id) main.id = 'main';
    if(!main.hasAttribute('tabindex')) main.setAttribute('tabindex','-1'); /* skip-link target actually receives focus */
    if(document.querySelector('.skip-link')) return;
    var labels = {ko:'본문 바로가기', en:'Skip to content', zh:'跳至主要内容', ja:'メインコンテンツへスキップ'};
    var lang = (document.documentElement.lang || 'ko').slice(0,2);
    var a = document.createElement('a');
    a.className = 'skip-link';
    a.href = '#' + main.id;
    a.textContent = labels[lang] || labels.ko;
    document.body.insertBefore(a, document.body.firstChild);
  }

  /* ---- non-blocking notice: replacement for alert() on user actions ----
     alert() throws a modal that freezes the page (and blocks automation/AT). */
  window.toast = function(msg){
    var el = document.querySelector('.mh-toast');
    if(!el){ el = document.createElement('div'); el.className = 'mh-toast'; el.setAttribute('role','status'); document.body.appendChild(el); }
    el.textContent = String(msg);
    el.classList.add('show');
    clearTimeout(window.__toastT);
    window.__toastT = setTimeout(function(){ el.classList.remove('show'); }, 3400);
  };

  /* ---- swallow benign clipboard promise rejections (copy buttons lack .catch) ---- */
  window.addEventListener('unhandledrejection', function(e){
    var m = String((e.reason && (e.reason.message || e.reason)) || '');
    if(/clipboard|writeText|not focused|not allowed by the user agent|Document is not focused/i.test(m)){
      e.preventDefault();
    }
  });

  /* scoped query: root itself (when it matches) plus descendants.
     Dynamic-rescan passes the added subtree so timer/live-counter pages do
     not pay a full-document PANEL_SEL scan on every DOM addition. */
  function qsa(root, sel){
    var out = [];
    if(root && root.nodeType === 1 && root.matches && root.matches(sel)) out.push(root);
    if(root && root.querySelectorAll) out = out.concat(Array.prototype.slice.call(root.querySelectorAll(sel)));
    return out;
  }

  /* ---- result-summary live region ----
     One polite/atomic status node (visually hidden). We DO NOT put aria-live on
     .readout itself — that would re-read every sub-row on every keystroke. Instead
     a MutationObserver on the main result panel writes a short debounced summary
     (primary label + headline number) into the shared region. No focus is moved. */
  function initResultAnnouncer(){
    if(document.getElementById('a11yStatus')) return; /* page has its own bespoke announcer */
    var PANEL_SEL = '.readout, .result-box, .result-area, .result, .total-card, .savings-result, .output-box, .output-block, .output-area, .output-panel, .output-section, .results, .salary-result, .sql-result, .tester-result, .compare-result, .diff-result, .test-result, .bulk-results, .match-results, .preview-box, .preview-area, .preview-panel, .result-grid, .results-card, .results-section, .result-wrap, .result-block, .stats-bar, .stat-bar, .stats-row, .stat-row, .stats, .stat-chips, .kg-stats, .stats-mini, .stats3, .stats4, .title-list, .tweet-list, .list-box, .emoji-list, .sentence-list, .hashtag-box, .slug-output, .opt-result-text, .out-area, .md-preview, .tree-panel, .status-bar, .status, .cal-grid, .preview-wrap, .file-list, .slip-area, .diff-box, .code-box, .analysis-panel, .info-grid, .post-preview, #resultArea, #resultCard, #resultPanel, #resultsArea, #resultBox, #results, #result, #output, #outBox, #resultList, #previewBox, #resultsContainer, #resultsSection, #resultGrid, #resultText, #resultMsg, #matchResult, #verifyResult, #hashResults, #decodeResult, #statusText, #msgEl, #matchBadge, #modelRows, #tableBody, #tblBody, #previewWrap, #previewDiv, #scoreDiv, #metaBox, #fileList, #listEl, #statsEl, #statsRow, #statsBox, #statGrid, #statBar, #keywordBox, #freqBox, #fleschBox, #hashOutput, #slugOutput, #outEl, #outArea, #resultWrap, #resultsBox, #diffBox, #regexBox, #previewEl, #palette, div[id$="Out"], div[id$="List"]:not(#cdList):not(#seoFaqList):not(#faqList):not(#tipList):not(#suggList):not(#savedList), div[id$="Grid"]:not(#typeGrid):not(#presetGrid):not(#refGrid):not(#cheatGrid):not(#patGrid):not(#posGrid):not(#optsGrid), [data-a11y-live]';
    var panels = document.querySelectorAll(PANEL_SEL);
    /* read-only output textareas (converters/generators): value writes fire no
       mutation or input event, so intercept the instance value setter below */
    var OUTTA_SEL = 'textarea.output-ta, textarea[readonly], #outputTa, #outputText, textarea#output, textarea[id$="Out"]';
    var outTas = document.querySelectorAll(OUTTA_SEL);
    /* no early return: result panels rendered later (template strings) are
       picked up by the shared DOM rescan below via __mhRescanAnnouncer */
    var region = null, last = '', announceT, debounceT, outTaT, lastAt = 0; /* separate timers: throttle vs panel debounce vs textarea debounce must not clear each other */
    panels = Array.prototype.slice.call(panels);
    function ensureRegion(){
      if(region) return region;
      region = document.getElementById('mh-a11y-result');
      if(!region){
        region = document.createElement('p');
        region.id = 'mh-a11y-result';
        region.className = 'vh';
        region.setAttribute('role','status');
        region.setAttribute('aria-live','polite');
        region.setAttribute('aria-atomic','true');
        document.body.appendChild(region);
      }
      return region;
    }
    function visible(el){
      if(el.offsetParent !== null) return true;
      return /\bshow\b|\bactive\b/.test(el.className);
    }
    function clean(s){ return (s||'').replace(/\s+/g,' ').trim(); }
    function labelText(el){
      if(!el) return '';
      var c = el.cloneNode(true);
      c.querySelectorAll('.info, .tooltip, .info-badge, script, style').forEach(function(n){ n.remove(); });
      var t = clean(c.textContent);
      if(/^(readout|result|계산\s*결과|—|-)?$/i.test(t)) return ''; /* placeholder / generic */
      return t;
    }
    function summarize(panel){
      var num = panel.querySelector('.bmi-num, .tax-num, .result-main-value, .result-main, .big-num, .result-value, .readout-value, .result-val, .total-val, .result-num, .cal-val, .r-val, .item-total, .cmp-net');
      /* prefer the label nearest the number, else the first meaningful one */
      var L = '';
      if(num){
        var p2 = num.parentElement;
        var near = p2 ? p2.querySelector('.result-main-label, .readout-label, .result-label, .total-label, .result-unit, .cal-label, .stat-lbl, .stat-label') : null;
        if(!near){
          var box = num.closest('.bmi-display, .tax-display, .result-box, .result-main, .readout, .cal-card, .stat') || panel;
          near = box.previousElementSibling && box.previousElementSibling.querySelector
            ? box.previousElementSibling.querySelector('.readout-label, .result-label') : null;
        }
        L = labelText(near);
      }
      if(!L){
        var labels = panel.querySelectorAll('.readout-label, .result-label, .result-key, .total-label, .cal-label, .stat-lbl, .stat-label');
        for(var i=0;i<labels.length;i++){ L = labelText(labels[i]); if(L) break; }
      }
      var N = num ? clean(num.textContent) : '';
      if(N === '-' || N === '--' || N === '—') N = '';
      if(L && N) return L + ': ' + N;
      if(N || L) return N || L;
      /* no headline number/label (output boxes, result lists): announce a
         short excerpt so the change is not silent */
      var txt = labelText(panel);
      if(!txt || txt.length < 2) return '';
      return txt.length > 120 ? txt.slice(0, 120) + '…' : txt;
    }
    function announce(s){
      if(!s || s === last) return;
      /* throttle: panels that update every second (timers, live counters)
         must not queue a screen-reader announcement per tick */
      var wait = 3000 - (Date.now() - lastAt);
      if(wait > 0){
        clearTimeout(announceT);
        announceT = setTimeout(function(){ announce(s); }, wait);
        return;
      }
      last = s; lastAt = Date.now();
      ensureRegion().textContent = s;
    }
    var obs = null;
    /* drop panels removed from the DOM: without this the array (and the
       observer's reference to each detached subtree) grows for the life of
       pages that re-render their result area. MutationObserver has no
       unobserve, so release = disconnect + re-observe the survivors.
       Cleared __mhObserved lets a re-inserted panel be picked up again
       by the DOM rescan. */
    function prunePanels(){
      var kept = [], dropped = false;
      panels.forEach(function(p){
        if(p.isConnected) kept.push(p);
        else { p.__mhObserved = false; dropped = true; }
      });
      if(!dropped) return;
      panels = kept;
      if(obs){
        obs.disconnect();
        panels.forEach(function(p){
          obs.observe(p, {childList:true, subtree:true, characterData:true});
        });
      }
    }
    try{
      var pendingPanels = [];
      obs = new MutationObserver(function(recs){
        prunePanels();
        /* collect every changed panel in the batch (and across batches
           inside the debounce window), not just recs[0]'s */
        recs.forEach(function(r){
          var panel = r.target ? closestPanel(r.target) : null;
          if(panel && pendingPanels.indexOf(panel) === -1) pendingPanels.push(panel);
        });
        clearTimeout(debounceT);
        debounceT = setTimeout(function(){
          prunePanels();
          var ps = pendingPanels.filter(function(p){ return p.isConnected; });
          pendingPanels = [];
          if(!ps.length){
            /* changed node matched no tracked panel: fall back to the
               first visible panel only (previous behavior) */
            for(var i=0;i<panels.length;i++){ if(visible(panels[i])){ ps = [panels[i]]; break; } }
          }
          var msgs = [];
          ps.forEach(function(p){
            if(!visible(p)) return;
            var s = summarize(p);
            if(s && msgs.indexOf(s) === -1) msgs.push(s);
          });
          if(msgs.length) announce(msgs.join(' / '));
        }, 650);
      });
      function closestPanel(node){
        for(var i=0;i<panels.length;i++){
          if(panels[i].isConnected && panels[i].contains(node)) return panels[i];
        }
        return null;
      }
      panels.forEach(function(p){
        if(p.__mhObserved) return;
        p.__mhObserved = true;
        obs.observe(p, {childList:true, subtree:true, characterData:true});
      });
    }catch(e){}
    window.__mhRescanAnnouncer = function(root){
      prunePanels();
      qsa(root || document, PANEL_SEL).forEach(function(p){
        if(p.__mhObserved) return;
        p.__mhObserved = true;
        panels.push(p);
        if(obs) obs.observe(p, {childList:true, subtree:true, characterData:true});
      });
      hookOutTas(qsa(root || document, OUTTA_SEL));
    };
    /* output textarea writes: announce that output changed (with length),
       never the full content. Debounced on the same timer as panels. */
    function hookOutTas(list){
    try{
      var desc = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
      if(desc && desc.set){
        list.forEach(function(ta){
          if(ta.__mhAnnounce) return;
          ta.__mhAnnounce = true;
          var prev = ta.value;
          Object.defineProperty(ta, 'value', {
            configurable: true,
            get: function(){ return desc.get.call(ta); },
            set: function(v){
              desc.set.call(ta, v);
              if(v === prev) return;
              prev = v;
              clearTimeout(outTaT);
              outTaT = setTimeout(function(){
                var lang = (document.documentElement.lang || 'ko').slice(0,2);
                var msg = lang === 'en'
                  ? 'Output updated (' + String(v).length + ' characters)'
                  : '출력 업데이트됨 (' + String(v).length + '자)';
                announce(msg);
              }, 650);
            }
          });
        });
      }
    }catch(e){}
    }
    hookOutTas(outTas);
  }

  /* ---- .rbtn option groups: group name + pressed state ----
     .rbtn rows are single-select option groups (selected = .on) but carried
     no group role/name and no aria-pressed, so assistive tech heard a row of
     unnamed buttons with no selection. Name each group from the nearest
     preceding field label when one exists, sync aria-pressed with .on via a
     class observer (page scripts toggle .on in their own handlers). */
  function rbtnGroupLabel(row){
    var node = row;
    for(var depth=0; depth<3 && node; depth++){
      var sib = node.previousElementSibling;
      while(sib){
        if(sib.matches && sib.matches('.field-label, .fk, label, .label, legend')){
          var txt = sib.textContent.replace(/\s+/g,' ').trim();
          if(txt) return txt;
        }
        var inner = sib.querySelector && sib.querySelector('.field-label, .fk, label');
        if(inner){
          var t2 = inner.textContent.replace(/\s+/g,' ').trim();
          if(t2) return t2;
        }
        sib = sib.previousElementSibling;
      }
      node = node.parentElement;
    }
    return '';
  }
  function initRbtnA11y(){
    var lang = (document.documentElement.lang || 'ko').slice(0,2);
    var fallback = lang === 'en' ? 'Options' : '옵션 선택';
    document.querySelectorAll('.rbtn-row').forEach(function(row){
      if(!row.hasAttribute('role')) row.setAttribute('role','group');
      if(!row.hasAttribute('aria-label') || row.__mhAutoLabel){
        row.setAttribute('aria-label', rbtnGroupLabel(row) || fallback);
        row.__mhAutoLabel = true;
      }
      row.querySelectorAll('.rbtn').forEach(function(btn){
        btn.setAttribute('aria-pressed', btn.classList.contains('on') ? 'true' : 'false');
      });
    });
    initToggleA11y();
  }

  /* ---- toggle aria-pressed beyond .rbtn ----
     Verified toggle classes (page scripts flip .on/.active as the selected
     state; checked per class in ux-round2): type-card, c-btn, opt-btn,
     mode-btn, year-btn, filter-chip, sep-chip, algo-chip, select-chip,
     agent-chip, bg-chip, flag-btn. Bare .chip is only a toggle when a
     sibling .chip carries .active (AI title generators, utm-builder);
     elsewhere chips are display/preset inserts, so they are skipped.
     One-shot actions (title-item copy, tbtn, preset-btn, chip-btn) are
     deliberately excluded. reason-btn marks selection with an inline
     outline instead of a class, so its style attribute is observed. */
  var TOGGLE_SEL = '.type-card, .c-btn, .opt-btn, .mode-btn, .year-btn, .filter-chip, .sep-chip, .algo-chip, .select-chip, .agent-chip, .bg-chip, .flag-btn';
  function togglePressed(el){
    return (el.classList.contains('on') || el.classList.contains('active')) ? 'true' : 'false';
  }
  function syncToggle(el){
    var v = togglePressed(el);
    if(el.getAttribute('aria-pressed') !== v) el.setAttribute('aria-pressed', v);
  }
  function initToggleA11y(root){
    root = root || document;
    qsa(root, TOGGLE_SEL).forEach(function(el){
      syncToggle(el);
      observeToggle(el);
    });
    qsa(root, '.chip').forEach(function(el){
      var parent = el.parentElement;
      if(!parent) return;
      var sibActive = Array.prototype.some.call(parent.children, function(c){
        return c.classList && c.classList.contains('chip') && c.classList.contains('active');
      });
      if(!sibActive) return;
      syncToggle(el);
      observeToggle(el);
    });
    qsa(root, '.reason-btn').forEach(function(el){
      syncReasonBtn(el);
      observeToggle(el);
    });
    qsa(root, '.rbtn').forEach(function(el){
      /* .rbtn outside a .rbtn-row (mortgage-calculator, gst-calculator,
         prompt-optimizer type picker) never got an initial aria-pressed.
         Sync at init when the group actually carries a selected .on;
         preset-style .rbtn with no .on anywhere (character-counter) are
         one-shot actions and stay without aria-pressed. */
      if(!el.closest('.rbtn-row')){
        var parent = el.parentElement;
        var groupHasOn = parent && Array.prototype.some.call(parent.children, function(c){
          return c.classList && c.classList.contains('rbtn') && c.classList.contains('on');
        });
        if(groupHasOn){
          var v = el.classList.contains('on') ? 'true' : 'false';
          if(el.getAttribute('aria-pressed') !== v) el.setAttribute('aria-pressed', v);
        }
      }
      observeToggle(el);
    });
  }
  function syncReasonBtn(el){
    var v = /solid/.test(el.style.outline || '') ? 'true' : 'false';
    if(el.getAttribute('aria-pressed') !== v) el.setAttribute('aria-pressed', v);
  }
  function observeToggle(el){
    if(el.__mhToggleObs) return;
    el.__mhToggleObs = true;
    try{
      if(!window.__mhToggleObs){
        window.__mhToggleObs = new MutationObserver(function(recs){
          recs.forEach(function(r){
            var el2 = r.target;
            if(!el2.classList) return;
            if(el2.classList.contains('reason-btn')) syncReasonBtn(el2);
            else if(el2.classList.contains('rbtn')){
              /* A group with no initial .on got no aria-pressed at init
                 (indistinguishable from one-shot presets). Once a member
                 gains .on it is a toggle group: fill every sibling so
                 unselected members read false instead of missing. Groups
                 already carrying aria-pressed stay filled even if .on is
                 later removed from all members. One-shot presets never
                 gain .on, so they stay untouched. */
              var parent = el2.parentElement;
              var sibs = parent ? Array.prototype.filter.call(parent.children, function(c){
                return c.classList && c.classList.contains('rbtn');
              }) : [el2];
              var isToggleGroup = sibs.some(function(c){
                return c.classList.contains('on') || c.hasAttribute('aria-pressed');
              });
              if(isToggleGroup){
                sibs.forEach(function(c){
                  var v = c.classList.contains('on') ? 'true' : 'false';
                  if(c.getAttribute('aria-pressed') !== v) c.setAttribute('aria-pressed', v);
                });
              }
            }
            else syncToggle(el2);
          });
        });
      }
      window.__mhToggleObs.observe(el, {attributes:true, attributeFilter:['class','style']});
    }catch(e){}
  }

  /* ---- tables: horizontal scroll wrapper ----
     Wide reference/result tables overflowed the viewport on mobile when the
     page had no .tbl-scroll/.tbl-wrap ancestor. Wrap those at runtime and
     make the wrapper keyboard-focusable so it can be scrolled without touch. */
  function initTableScroll(){
    var lang = (document.documentElement.lang || 'ko').slice(0,2);
    var label = lang === 'en' ? 'Table (scrollable)' : '표 (가로 스크롤 가능)';
    document.querySelectorAll('table').forEach(function(tbl){
      if(tbl.closest('.tbl-scroll, .tbl-wrap')) return;
      var p = tbl.parentElement, scrollable = false;
      while(p && p !== document.body){
        var ox = window.getComputedStyle(p).overflowX;
        if(ox === 'auto' || ox === 'scroll'){ scrollable = true; break; }
        p = p.parentElement;
      }
      if(scrollable) return;
      var wrap = document.createElement('div');
      wrap.className = 'tbl-scroll';
      wrap.setAttribute('tabindex','0');
      wrap.setAttribute('role','region');
      wrap.setAttribute('aria-label', label);
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });
  }

  /* ---- static tool nav labels (KO static, EN via data-en) ---- */
  function localizeToolNav(){
    var nav = document.querySelector('.tool-nav');
    if(!nav) return;
    var lang = (document.documentElement.lang || 'ko').slice(0,2);
    nav.setAttribute('aria-label', lang === 'en' ? 'Tool categories' : '도구 카테고리');
    nav.querySelectorAll('a[data-en]').forEach(function(a){
      if(!a.__mhKo) a.__mhKo = a.textContent;
      a.textContent = lang === 'en' ? a.getAttribute('data-en') : a.__mhKo;
    });
  }

  /* ---- tool-nav right fade: only while more links are hidden ----
     The fixed mask faded the last link's right ~28px even after scrolling
     to the end. Toggle .can-scroll-right from actual scroll position so
     the fade disappears at the end (and never appears when nav fits). */
  function initToolNavFade(){
    var nav = document.querySelector('.tool-nav');
    if(!nav || nav.__mhFade) return;
    nav.__mhFade = true;
    function update(){
      var can = nav.scrollWidth - nav.clientWidth - nav.scrollLeft > 2;
      nav.classList.toggle('can-scroll-right', can);
    }
    /* center the current category tab: with scrollLeft=0, categories past
       the third sit off-screen on phones and the position cue is invisible.
       Horizontal only (direct scrollLeft write), so page scroll is untouched. */
    function centerCurrent(){
      var cur = nav.querySelector('a[aria-current="page"]');
      if(!cur) return;
      var delta = cur.getBoundingClientRect().left - nav.getBoundingClientRect().left
                - (nav.clientWidth - cur.offsetWidth) / 2;
      nav.scrollLeft = Math.max(0, nav.scrollLeft + delta);
    }
    nav.addEventListener('scroll', update, {passive:true});
    window.addEventListener('resize', update);
    /* a language switch rewrites the link labels (different widths): re-center afterwards */
    nav.__mhCenter = function(){ centerCurrent(); update(); };
    centerCurrent();
    update();
    if(window.requestAnimationFrame) requestAnimationFrame(function(){ centerCurrent(); update(); });
    /* late webfont load changes link widths (scrollWidth), so the
       load-time verdict can go stale: re-judge when fonts settle */
    try{
      if(document.fonts){
        if(document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(update);
        if(document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', update);
      }
    }catch(e){}
  }

  /* ---- keyboard access for click-only controls ----
     ~300 option chips / drop zones / copy spans across tool pages are
     div/span[onclick] with no tabindex or role, so keyboard and switch
     users cannot reach or activate them at all (the .rbtn:focus-visible
     style already assumed they were focusable). Upgrade them in place:
     focusable, button role, Enter/Space activates via the same click
     path the mouse uses. Elements that already carry a role/tabindex,
     or that wrap a real interactive descendant (other than the hidden
     file input a drop zone forwards to), are left untouched. */
  function initKeyboardClickables(root){
    var els = qsa(root || document, 'div[onclick], span[onclick], li[onclick], td[onclick]');
    els.forEach(function(el){
      if(el.hasAttribute('tabindex') || el.hasAttribute('role')) return;
      var inner = el.querySelectorAll('a[href], button, select, textarea, input:not([type="file"]):not([type="hidden"]), [tabindex]');
      if(inner.length) return;
      el.setAttribute('tabindex','0');
      el.setAttribute('role','button');
      el.addEventListener('keydown', function(e){
        if(e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'){
          e.preventDefault();
          el.click();
        }
      });
    });
  }

  /* ---- result copy button (whitelisted calculators) ----
     Some top calculators show a result readout with no way to copy it. A
     shared button is appended inside the result container on an explicit
     page -> selector whitelist only (never guessed), so pages without a
     result, or pages that already ship their own copy control, are untouched.
     The button inherits visibility from its container: hidden containers stay
     hidden until the page shows the result. */
  var COPY_RESULT_TARGET = {
    'salary.html': '#result', 'salary-en.html': '#result',
    'loan-calc.html': '#result', 'loan-calculator-en.html': '#resultArea',
    'age-calculator.html': '#resultArea', 'age-calculator-en.html': '#resultArea',
    'bmi-calc.html': '.readout', 'bmi-calc-en.html': '.readout',
    'cheongyak-score.html': '#result', 'cheongyak-score-en.html': '#result',
    'compound-interest.html': '#resultArea', 'compound-interest-en.html': '#resultArea',
    'severance.html': '#result', 'severance-en.html': '#result',
    'acquisition-tax.html': '#result', 'acquisition-tax-en.html': '#result',
    'unit-converter.html': '.result-box', 'unit-converter-en.html': '.result-box',
    'dday.html': '#ddayResult', 'dday-en.html': '#ddayResult',
    'currency-converter.html': '.result-box', 'currency-converter-en.html': '.result-box'
  };
  function resultCopyStrings(){
    var lang = (document.documentElement.lang || 'ko').slice(0,2);
    if(lang === 'en') return {btn:'Copy result', done:'Copied \u2713', fail:'Copy failed'};
    return {btn:'\uACB0\uACFC \uBCF5\uC0AC', done:'\uBCF5\uC0AC\uB428 \u2713', fail:'\uBCF5\uC0AC \uC2E4\uD328'};
  }
  function copyViaExecCommand(text){
    try{
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly','');
      ta.style.position='fixed'; ta.style.top='-1000px'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    }catch(e){ return false; }
  }
  function collectResultText(host){
    try{
      var clone = host.cloneNode(true);
      var row = clone.querySelector('.mh-copy-row');
      if(row && row.parentNode) row.parentNode.removeChild(row);
      /* drop non-result chrome: tooltips, gauge tick labels, screen-reader-only text, scripts */
      var junk = clone.querySelectorAll('.tooltip, .info-badge, .info, .gauge, .vh, script, style, [aria-hidden="true"]');
      for(var j=0;j<junk.length;j++) if(junk[j].parentNode) junk[j].parentNode.removeChild(junk[j]);
      clone.removeAttribute('id');
      var withId = clone.querySelectorAll('[id]');
      for(var i=0;i<withId.length;i++) withId[i].removeAttribute('id');
      clone.style.position='absolute'; clone.style.left='-9999px'; clone.style.top='0';
      clone.style.width=(host.offsetWidth || 320)+'px'; clone.style.display='block';
      document.body.appendChild(clone);
      var raw = clone.innerText || clone.textContent || '';
      document.body.removeChild(clone);
      var lines = raw.split('\n').map(function(l){ return l.replace(/\s+/g,' ').trim(); }).filter(Boolean);
      var body = lines.join('\n');
      if(!body) return '';
      var h1 = document.querySelector('h1');
      var title = h1 ? h1.innerText.replace(/\s+/g,' ').trim() : '';
      return title ? (title + '\n' + body) : body;
    }catch(e){ return ''; }
  }
  function initResultCopy(){
    try{
      var file = (location.pathname.split('/').pop() || '');
      var sel = COPY_RESULT_TARGET[file];
      if(!sel) return;
      var host = document.querySelector(sel);
      if(!host || host.querySelector('.mh-copy-row')) return;
      var row = document.createElement('div');
      row.className = 'mh-copy-row';
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'mh-copy-result';
      btn.textContent = resultCopyStrings().btn;
      var status = document.createElement('span');
      status.id = 'mhCopyStatus'; status.className = 'mh-copy-status';
      status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
      btn.setAttribute('aria-describedby','mhCopyStatus');
      row.appendChild(btn); row.appendChild(status);
      host.appendChild(row);
      var resetT = null;
      function syncLabel(){ if(!btn.dataset.mhDone) btn.textContent = resultCopyStrings().btn; }
      window.__mhCopyResultSync = syncLabel;
      btn.addEventListener('click', function(){
        var s = resultCopyStrings();
        var text = collectResultText(host);
        if(!text){ status.textContent = s.fail; return; }
        function ok(){
          btn.textContent = s.done; btn.dataset.mhDone = '1'; status.textContent = '';
          if(resetT) clearTimeout(resetT);
          resetT = setTimeout(function(){ delete btn.dataset.mhDone; btn.textContent = resultCopyStrings().btn; resetT = null; }, 1800);
        }
        function fail(){
          status.textContent = s.fail;
          setTimeout(function(){ if(status.textContent === s.fail) status.textContent = ''; }, 2200);
        }
        try{
          if(navigator.clipboard && navigator.clipboard.writeText){
            navigator.clipboard.writeText(text).then(ok, function(){ if(copyViaExecCommand(text)) ok(); else fail(); });
          }else{ if(copyViaExecCommand(text)) ok(); else fail(); }
        }catch(e){ if(copyViaExecCommand(text)) ok(); else fail(); }
      });
    }catch(e){}
  }

  /* ---- bring a newly calculated result into view (whitelisted calculators) ----
     Only on pages with an explicit Calculate button (.calc-btn) whose result
     container starts hidden / below the fold: after the click, if the result
     is visible and still off-screen, scroll it into view. Respects reduced
     motion and leaves results that are already on-screen untouched. */
  function initResultScroll(){
    try{
      var file = (location.pathname.split('/').pop() || '');
      var sel = COPY_RESULT_TARGET[file];
      if(!sel) return;
      var host = document.querySelector(sel);
      if(!host) return;
      var buttons = document.querySelectorAll('button.calc-btn');
      if(!buttons.length) return;
      function maybeScroll(){
        if(host.offsetParent === null) return;
        var r = host.getBoundingClientRect();
        if(r.width === 0) return;
        if(r.top >= 0 && r.top < innerHeight * 0.5) return;
        var reduce = false;
        try{ reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){}
        host.style.scrollMarginTop = '12px';
        try{ host.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'}); }catch(e){ host.scrollIntoView(); }
      }
      for(var i=0;i<buttons.length;i++){
        buttons[i].addEventListener('click', function(){ setTimeout(maybeScroll, 140); });
      }
    }catch(e){}
  }

  injectThemeColor(); /* before first paint where possible */

  document.addEventListener('DOMContentLoaded', function(){
    recordRecentTool();
    initResultCopy();
    initResultScroll();
    initTooltips();
    injectSkipLink();
    initKeyboardClickables();
    applyInputMode();
    localizeEyebrow();
    localizeVhLabels();
    localizeToolNav();
    initToolNavFade();
    initResultAnnouncer();
    initRbtnA11y();
    initTableScroll();
    try{ new MutationObserver(function(){ localizeEyebrow(); localizeVhLabels(); localizeSkipLink(); localizeToolNav(); if(window.__mhCopyResultSync) window.__mhCopyResultSync(); (function(){ var n = document.querySelector('.tool-nav'); if(n && n.__mhCenter) requestAnimationFrame(n.__mhCenter); })(); initRbtnA11y(); }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']}); }catch(e){}
    /* dynamically rendered controls (template-string innerHTML) arrive after
       the one-shot init above: rescan on DOM additions, debounced. Only
       childList is observed, so our own tabindex/role/aria writes cannot
       retrigger it; each rescan is idempotent via per-element markers. */
    try{
      var rescanT, pendingRoots = [];
      new MutationObserver(function(recs){
        recs.forEach(function(r){
          r.addedNodes.forEach(function(n){ if(n.nodeType === 1) pendingRoots.push(n); });
        });
        if(!pendingRoots.length) return;
        clearTimeout(rescanT);
        rescanT = setTimeout(function(){
          /* scan only the added subtrees (dedupe nested roots), not the
             whole document: pages that rewrite DOM every second (timers,
             live counters) previously paid a full PANEL_SEL scan per tick */
          if(pendingRoots.length > 100) pendingRoots = [document.body]; /* pathological churn: one full scan beats O(n^2) dedupe */
          var roots = pendingRoots.filter(function(n, i){
            return n.isConnected && !pendingRoots.some(function(m, j){
              return j !== i && m !== n && m.contains && m.contains(n);
            });
          });
          pendingRoots = [];
          roots.forEach(function(root){
            initKeyboardClickables(root);
            initToggleA11y(root);
            if(window.__mhRescanAnnouncer) window.__mhRescanAnnouncer(root);
          });
        }, 300);
      }).observe(document.body, {childList:true, subtree:true});
    }catch(e){}
  });
})();
