// node verify_en.js slugs...  -> verify.jsonl ; compares KO?lang=en render vs static -en page (ko navigator, empty storage)
const WebSocket = require(process.env.WSMOD); const http = require('http'); const fs = require('fs');
const slugs = process.argv.slice(2); const out = fs.createWriteStream(process.env.OUT, { flags: "w" });
const M = `(()=>{const t=document.body.innerText.replace(/\\s+/g,' ').trim();let han=0;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(p&&!p.closest('script,style,noscript')&&/[\\uac00-\\ud7af]/.test(n.nodeValue)&&p.offsetParent!==null)han++}
const sg=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/)[0]:'');const sig={};document.querySelectorAll('*').forEach(e=>{sig[sg(e)]=(sig[sg(e)]||0)+1});
return {sig,lang:document.documentElement.lang,title:document.title,els:document.querySelectorAll('*').length,txt:t,han,hscroll:document.documentElement.scrollWidth>innerWidth+1,
 rt:document.querySelectorAll('.rt-section').length,consent:document.querySelectorAll('#mh-consent').length,skip:document.querySelectorAll('a.skip-link').length,foot:document.querySelectorAll('footer').length,
 canon:(document.querySelector('link[rel=canonical]')||{}).href,hl:[...document.querySelectorAll('link[rel=alternate]')].map(l=>l.hreflang).join(','),
 blob:document.querySelectorAll('[src^="blob:"],[src*="localhost"],[href^="blob:"]').length,
 btn:(document.querySelector('.lang-toggle,#langBtn')||{}).textContent}})()`;
http.get('http://127.0.0.1:'+process.env.PORT+'/json', r => { let d = ''; r.on('data', c => d += c); r.on('end', async () => {
  const t = JSON.parse(d).filter(x => x.type === 'page'); const ws = new WebSocket(t[0].webSocketDebuggerUrl);
  let id = 0; const pend = {}; let loadRes = null, errs = 0;
  ws.on('message', m => { const j = JSON.parse(m); if (j.id && pend[j.id]) { pend[j.id](j); delete pend[j.id] } else if (j.method === 'Page.loadEventFired' && loadRes) { loadRes(); loadRes = null } else if (j.method === 'Runtime.exceptionThrown') errs++ });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend[i] = res; ws.send(JSON.stringify({ id: i, method, params })) });
  await new Promise(r => ws.on('open', r));
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36', acceptLanguage: 'ko-KR,ko' });
  await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); await send('Page.enable'); await send('Runtime.enable');
  const go = async (url) => { errs = 0; const l = new Promise(r => { loadRes = r; setTimeout(() => { if (loadRes) { loadRes(); loadRes = null } }, 12000) });
    await send('Page.navigate', { url }); await l; await new Promise(r => setTimeout(r, 1500));
    const res = await send('Runtime.evaluate', { expression: M, returnByValue: true }); const v = (res.result && res.result.result && res.result.result.value) || { err: 'noval' }; v.errs = errs; return v };
  for (const s of slugs) {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.clear()}catch(e){}" }).then(r => { global.__sid = r.result && r.result.identifier });
    const ref = await go(`http://localhost:8766/${s}.html?lang=en&v=${Date.now()}`);
    const sta = await go(`http://localhost:8766/${s}-en.html?v=${Date.now()}`);
    if (global.__sid) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: global.__sid });
    const norm = x => (x || '').replace(/\d+/g, '#');
    const rec = { slug: s, lang: sta.lang, titleEq: ref.title === sta.title, elsRef: ref.els, elsSta: sta.els, txtEq: ref.txt === sta.txt, txtEqNum: norm(ref.txt) === norm(sta.txt),
      hanRef: ref.han, hanSta: sta.han, errsRef: ref.errs, errsSta: sta.errs, hscroll: sta.hscroll, rt: sta.rt, consent: sta.consent, skip: sta.skip, footRef: ref.foot, footSta: sta.foot,
      canon: sta.canon, hl: sta.hl, blob: sta.blob, btn: sta.btn };
    rec.sigDiff = {}; for (const k of new Set([...Object.keys(ref.sig||{}), ...Object.keys(sta.sig||{})])) { const x = (ref.sig||{})[k]||0, y = (sta.sig||{})[k]||0; if (x !== y) rec.sigDiff[k] = x + '->' + y }
    if (!rec.txtEqNum) { const a = ref.txt, b = sta.txt; let i = 0; while (i < a.length && a[i] === b[i]) i++; rec.diffAt = [a.slice(Math.max(0, i - 30), i + 60), (b || '').slice(Math.max(0, i - 30), i + 60)]; }
    out.write(JSON.stringify(rec) + '\n');
  }
  console.log('done', slugs.length); out.end(); ws.close();
}); });
