// usage: WSMOD=... node gen_en.js slug1 slug2 ...   (needs http.server 8766 on modoo-tool root, chrome on 9444)
// Renders SLUG.html?lang=en, strips script-injected nodes, writes /tmp-ish JSON to gen_out/SLUG.json
const WebSocket = require(process.env.WSMOD); const http = require('http'); const fs = require('fs');
fs.mkdirSync('gen_out', { recursive: true });
const slugs = process.argv.slice(2);
const EXTRACT = `(()=>{
  const x=new XMLHttpRequest();x.open('GET',location.pathname,false);x.send();
  const src=new DOMParser().parseFromString(x.responseText,'text/html');
  const root=document.documentElement.cloneNode(true);
  const rm=s=>root.querySelectorAll(s).forEach(e=>e.remove());
  rm('#mh-consent');rm('a.skip-link');rm('style#rt-style');rm('style#mh-layout-fix');rm('.rt-section');rm('script[data-rt-bc]');
  // 로드 시 스크립트가 DOM에 넣은 런타임 전용 URL(blob:, localhost)은 정적 스냅샷에서 걷어낸다.
  root.querySelectorAll('*').forEach(e=>{['src','srcset','poster','href'].forEach(a=>{const v=e.getAttribute(a)||'';if(/^(blob:|filesystem:)|^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(v)){if(a==='href')e.removeAttribute(a);else e.remove();}})});
  if(!src.querySelector('meta[name="theme-color"]')){const m=root.querySelector('meta[name="theme-color"]');if(m)m.remove()}
  const faq=[...document.querySelectorAll('.faq-item, details.faq-item')].map(d=>{const s=d.querySelector('summary'),p=d.querySelector('p, .a, div');return s&&p?{q:s.textContent.trim().replace(/^Q\\.\\s*/,''),a:p.textContent.trim()}:null}).filter(Boolean);
  return {html:root.outerHTML,title:document.title,lang:document.documentElement.lang,faq,
    h1:(document.querySelector('h1')||{}).textContent,srcLen:x.responseText.length,
    counts:{all:document.querySelectorAll('*').length,rt:document.querySelectorAll('.rt-section,#mh-consent,a.skip-link,style#rt-style,style#mh-layout-fix,script[data-rt-bc]').length}}
})()`;
http.get('http://127.0.0.1:9444/json', r => { let d = ''; r.on('data', c => d += c); r.on('end', async () => {
  const t = JSON.parse(d).filter(x => x.type === 'page'); const ws = new WebSocket(t[0].webSocketDebuggerUrl);
  let id = 0; const pend = {}; let loadRes = null;
  ws.on('message', m => { const j = JSON.parse(m); if (j.id && pend[j.id]) { pend[j.id](j); delete pend[j.id] } else if (j.method === 'Page.loadEventFired' && loadRes) { loadRes(); loadRes = null } });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; pend[i] = res; ws.send(JSON.stringify({ id: i, method, params })) });
  await new Promise(r => ws.on('open', r));
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'try{localStorage.clear();sessionStorage.clear()}catch(e){}'});await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); await send('Page.enable'); await send('Runtime.enable');
  for (const s of slugs) {
    const loaded = new Promise(r => { loadRes = r; setTimeout(() => { if (loadRes) { loadRes(); loadRes = null } }, 12000) });
    await send('Page.navigate', { url: `http://localhost:8766/${s}.html?lang=en&g=${Date.now()}` });
    await loaded; await new Promise(r => setTimeout(r, 1500));
    const res = await send('Runtime.evaluate', { expression: EXTRACT, returnByValue: true });
    const v = res.result && res.result.result && res.result.result.value;
    if (!v) { console.log('FAIL', s, JSON.stringify(res).slice(0, 200)); continue }
    fs.writeFileSync(`gen_out/${s}.json`, JSON.stringify(v));
    console.log('ok', s, v.lang, v.title.slice(0, 50), 'faq', v.faq.length, 'els', v.counts.all);
  }
  ws.close();
}); });
