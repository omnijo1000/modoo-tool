import json, re, os, sys, html as htmllib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import desc_en_1, desc_en_2, desc_en_3
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); BASE = 'https://modoohub.com'
GEN = os.path.join(HERE, 'gen_out')
DESC = {**desc_en_1.D1, **desc_en_2.D2, **desc_en_3.D3}
HAN = re.compile('[가-힯]')
FLAGS = []
# JS가 시작할 때 행을 append 하는 컨테이너는 원본 상태로 되돌린다(재실행 시 중복 방지)
RESET = {'text-merger': ['blocksList'], 'color-picker': ['presets'], 'dsr-calc': ['loanList'],
         'split-calculator': ['itemRows', 'customRows'], 'time-calculator': ['sumRows']}

RESET_OUTER = {'acquisition-tax': ['result'], 'unemployment': ['resultArea']}
RESET['currency-converter'] = ['rRate', 'rMain']
# 로드 직후 스크립트가 값을 채우거나 미리보기를 그리는 컨테이너(스냅샷 잔재 방지)
RESET['svg-viewer'] = ['previewInner']
RESET['ulid-generator'] = ['tsLabel']
RESET['date-calc'] = ['resultValue', 'resultSub']
SNAPSHOT_DATE_MAX = {'korean-age', 'pregnancy-due-date'}
RUNTIME_URL = r'(?:blob:|filesystem:|https?://(?:localhost|127\.0\.0\.1)(?::\d+)?(?:/|$))'
# 스냅샷에 한국어로 남는 꼬리말·숨김이 필요한 블록을 영문판에서 정리한다.
HAN = re.compile('[가-힯]')
EN_FOOTER = {'capital-gains-tax': (
    '양도소득세 계산기 · 소득세법 §55·§95·§104 및 조세특례제한법 기준(2026~2028년 양도분, 2027~2028년분은 국회 통과·공포 전 개정안 기준). 출처: 국세청 홈택스·국가법령정보센터. 실제 세액은 취득·양도 시점 개별 사정에 따라 다르므로 세무사 상담 권장',
    'Capital Gains Tax Calculator · Income Tax Act §§55·95·104 and Restriction of Special Taxation Act (disposals in 2026–2028; 2027–2028 figures based on bills pending passage and promulgation). Sources: National Tax Service Hometax · Korea Law Information Center. Actual tax varies by individual acquisition and sale circumstances — consult a tax professional')}

def outer_span(h, eid):
    m = re.search(r'<(\w+)\b[^>]*\bid="%s"[^>]*>' % re.escape(eid), h)
    if not m: return None
    tag = m.group(1); i = m.end(); depth = 1
    for mm in re.finditer(r'<(/?)%s\b[^>]*>' % tag, h[i:]):
        depth += -1 if mm.group(1) else 1
        if depth == 0: return (m.start(), i + mm.end())
    return None

def inner_span(h, eid):
    m = re.search(r'<(\w+)\b[^>]*\bid="%s"[^>]*>' % re.escape(eid), h)
    if not m: return None
    tag = m.group(1); i = m.end(); depth = 1
    for mm in re.finditer(r'<(/?)%s\b[^>]*>' % tag, h[i:]):
        depth += -1 if mm.group(1) else 1
        if depth == 0: return (i, i + mm.start())
    return None

OVR = {'salary-per-hour-calculator': 'Hourly Pay Calculator'}

def flag(s, msg): FLAGS.append((s, msg))
def attr(s): return s.replace('&', '&amp;').replace('"', '&quot;')

def guide_en(g):
    p = f'{ROOT}/guides/{g}-en.html'
    if not os.path.exists(p): return None
    h = open(p, encoding='utf-8').read()
    m = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S)
    return re.sub(r'<[^>]+>', '', m.group(1)).strip() if m else None

def build(slug, force=False):
    v = json.load(open(f'{GEN}/{slug}.json')); h = v['html']; title = v['title']
    ko_url = f'{BASE}/{slug}.html'; en_url = f'{BASE}/{slug}-en.html'
    # 1) description
    m = re.search(r'<meta name="description" content="([^"]*)"', h)
    cur = htmllib.unescape(m.group(1)) if m else ''
    desc = DESC.get(slug) if HAN.search(cur) else cur
    if HAN.search(desc or 'x') or not desc: flag(slug, 'no EN desc'); return None
    h = re.sub(r'(<meta name="description" content=")[^"]*(")', lambda mm: mm.group(1) + attr(desc) + mm.group(2), h, 1)
    for nm in ('og:description', 'twitter:description'):
        h = re.sub(r'(<meta (?:name|property)="%s" content=")[^"]*(")' % re.escape(nm), lambda mm: mm.group(1) + attr(desc) + mm.group(2), h, 1)
    for nm in ('og:title', 'twitter:title'):
        mm = re.search(r'<meta (?:name|property)="%s" content="([^"]*)"' % re.escape(nm), h)
        if mm and HAN.search(mm.group(1)):
            h = re.sub(r'(<meta (?:name|property)="%s" content=")[^"]*(")' % re.escape(nm), lambda m2: m2.group(1) + attr(title) + m2.group(2), h, 1)
    h = re.sub(r'(<meta property="og:locale" content=")[^"]*(")', r'\1en_US\2', h)
    # 2) canonical / og:url / hreflang
    hi = h.find('</head>')
    h = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?', '', h[:hi]) + h[hi:]  # head 안에서만(본문 JS 예시 문자열 보호)
    assert h.count(f'<link rel="canonical" href="{ko_url}">') == 1, slug
    h = h.replace(f'<link rel="canonical" href="{ko_url}">',
                  f'<link rel="canonical" href="{en_url}">\n<link rel="alternate" hreflang="ko" href="{ko_url}">\n<link rel="alternate" hreflang="en" href="{en_url}">\n<link rel="alternate" hreflang="x-default" href="{ko_url}">')
    h = h.replace(f'<meta property="og:url" content="{ko_url}">', f'<meta property="og:url" content="{en_url}">')
    # 3) JSON-LD
    def ld(mm):
        raw = mm.group(1)
        try: j = json.loads(raw)
        except Exception: flag(slug, 'ld parse fail'); return mm.group(0)
        out = []
        for o in (j if isinstance(j, list) else [j]):
            t = o.get('@type')
            if t == 'FAQPage':
                if HAN.search(json.dumps(o, ensure_ascii=False)) or o.get('inLanguage') == 'ko':
                    txt = ''.join(x['q'] + x['a'] for x in v['faq'])
                    if not v['faq'] or len(HAN.findall(txt)) > 0.1 * max(1, len(txt)): flag(slug, 'FAQ not EN')
                    o = {"@context": "https://schema.org", "@type": "FAQPage", "inLanguage": "en", "mainEntity": [
                        {"@type": "Question", "name": x['q'], "acceptedAnswer": {"@type": "Answer", "text": x['a']}} for x in v['faq']]}
            elif t == 'WebApplication':
                if HAN.search(o.get('name', '')): o['name'] = title
                if HAN.search(o.get('description', '')): o['description'] = desc
                if o.get('url') == ko_url: o['url'] = en_url
                if HAN.search(json.dumps(o, ensure_ascii=False)): flag(slug, 'WebApp has Hangul: ' + ','.join(k for k, x in o.items() if HAN.search(json.dumps(x, ensure_ascii=False))))
            elif t == 'HowTo' and slug == 'bmi-calc':
                o = {"@context": "https://schema.org", "@type": "HowTo", "name": "How to calculate your BMI",
                     "description": "Enter your height and weight to calculate body mass index (BMI) and obesity level.",
                     "step": [{"@type": "HowToStep", "position": 1, "name": "Open the BMI calculator", "text": "Go to the MODOO HUB BMI calculator."},
                              {"@type": "HowToStep", "position": 2, "name": "Enter height and weight", "text": "Enter your height (cm) and weight (kg)."},
                              {"@type": "HowToStep", "position": 3, "name": "Check your BMI", "text": "Review the calculated BMI and the underweight, normal, overweight or obese result."},
                              {"@type": "HowToStep", "position": 4, "name": "Set a health goal", "text": "Compare with the normal BMI range of 18.5 to 22.9 under the Korean Society for the Study of Obesity standard and work out a target weight (the WHO normal range of 18.5 to 24.9 is for reference)."}]}
            elif t == 'HowTo' and slug == 'salary':
                o = {"@context": "https://schema.org", "@type": "HowTo", "name": "How to calculate take-home pay from your annual salary",
                     "description": "Enter your pre-tax annual salary to calculate take-home pay after the four social insurances and income tax.",
                     "step": [{"@type": "HowToStep", "position": 1, "name": "Open the take-home pay calculator", "text": "Go to the MODOO HUB take-home pay calculator."},
                              {"@type": "HowToStep", "position": 2, "name": "Enter your pre-tax annual salary", "text": "Enter your pre-tax annual salary in units of 10,000 KRW in the salary field."},
                              {"@type": "HowToStep", "position": 3, "name": "Set dependents and non-taxable amount", "text": "Enter the number of dependents (including yourself) and non-taxable allowances such as meal pay."},
                              {"@type": "HowToStep", "position": 4, "name": "Check the result", "text": "Review monthly take-home pay, social insurance deductions and income tax by item and use them for your pay planning."}]}
            else:
                if HAN.search(json.dumps(o, ensure_ascii=False)): flag(slug, f'LD {t} has Hangul')
            out.append(o)
        return '<script type="application/ld+json">' + json.dumps(out if isinstance(j, list) else out[0], ensure_ascii=False, separators=(',', ':')) + '</script>'
    h = re.sub(r'<script type="application/ld\+json">(.*?)</script>', ld, h, flags=re.S)
    # 4) force EN at runtime
    h = h.replace('<head>', "<head>\n<script>try{localStorage.setItem('modoo_lang','en');var _u=new URL(location.href);if(_u.searchParams.get('lang')&&_u.searchParams.get('lang')!=='en'){_u.searchParams.set('lang','en');history.replaceState(null,'',_u.toString());}}catch(e){}</script>", 1)
    # 5) lang button -> Korean page
    nav = f"try{{localStorage.setItem('modoo_lang','ko')}}catch(e){{}}location.href='{slug}.html?lang=ko'"
    n = [0]
    def btn(mm):
        n[0] += 1
        t = re.sub(r'\sonclick="[^"]*"', '', mm.group(0))
        return t.replace('<button', f'<button onclick="{nav}"', 1)
    h = re.sub(r'<button[^>]*(?:id="(?:langBtn|loanLangBtn)"|class="lang-toggle")[^>]*>', btn, h, 1)
    if n[0] == 0: flag(slug, 'no langBtn')
    # 6) Korean-text anchors -> EN
    FOOT = {'홈': 'Home', '소개': 'About', '문의': 'Contact', '개인정보처리방침': 'Privacy Policy', '이용약관': 'Terms'}
    def tool_title(t):
        p = f'{GEN}/{t}.json'
        if not os.path.exists(p): return None
        tt = json.load(open(p))['title']
        return re.split(r' [-|—–] ', tt)[0].strip()
    def gl(mm):
        attrs, inner = mm.group(1), mm.group(2)
        if len(HAN.findall(inner)) < 0.3 * max(1, len(re.sub(r'<[^>]+>', '', inner).strip())): return mm.group(0)
        plain = re.sub(r'<[^>]+>', '', inner).strip()
        hm = re.search(r'href="([^"]*)"', attrs); href = hm.group(1) if hm else ''
        gm = re.search(r'guides/([^"#?/]+)\.html', href)
        if gm:
            g = gm.group(1)
            if g.endswith('-en'):
                t = guide_en(g[:-3])
                return f'<a {attrs}>📖 {htmllib.escape(t)} →</a>' if t else mm.group(0)
            t = guide_en(g)
            if not t: flag(slug, 'no EN guide: ' + g); return mm.group(0)
            return '<a ' + attrs.replace(f'guides/{g}.html', f'guides/{g}-en.html') + f'>📖 {htmllib.escape(t)} →</a>'
        if plain in FOOT: return f'<a {attrs}>{FOOT[plain]}</a>'
        tm = re.fullmatch(r'(?:\./|/)?([a-z0-9-]+)\.html', href)
        if tm and tm.group(1) in OVR: return f'<a {attrs}>{OVR[tm.group(1)]}</a>'
        if tm and not HAN.search(href):
            t = tool_title(tm.group(1))
            if t:
                return '<a ' + attrs.replace(f'{tm.group(1)}.html', f'{tm.group(1)}-en.html') + f'>{htmllib.escape(t)}</a>'
        flag(slug, 'KO anchor unresolved: ' + plain[:30] + ' -> ' + href); return mm.group(0)
    body_i = h.find('</head>')
    def skip_blocks(txt):
        parts = re.split(r'(<script\b.*?</script>|<style\b.*?</style>)', txt, flags=re.S)
        return ''.join(x if i % 2 else re.sub(r'<a ([^>]*)>(.*?)</a>', gl, x, flags=re.S) for i, x in enumerate(parts))
    h = h[:body_i] + skip_blocks(h[body_i:])
    for eid in RESET.get(slug, []):
        a = inner_span(h, eid); src = open(f'{ROOT}/{slug}.html', encoding='utf-8').read(); b = inner_span(src, eid)
        if not a or not b: flag(slug, 'reset container not found: ' + eid); continue
        h = h[:a[0]] + src[b[0]:b[1]] + h[a[1]:]
    for eid in RESET_OUTER.get(slug, []):
        a = outer_span(h, eid); src = open(f'{ROOT}/{slug}.html', encoding='utf-8').read(); b = outer_span(src, eid)
        if not a or not b: flag(slug, 'reset outer not found: ' + eid); continue
        h = h[:a[0]] + src[b[0]:b[1]] + h[a[1]:]
    # 생성 후처리: 정적 HTML에 박힌 런타임 전용 URL(blob:/localhost)은 걷어낸다.
    h = re.sub(r'<img\b[^>]*\bsrc="' + RUNTIME_URL + r'[^"]*"[^>]*>', '', h)
    h = re.sub(r'\s(?:src|href|srcset|poster)="' + RUNTIME_URL + r'[^"]*"', '', h)
    if slug in SNAPSHOT_DATE_MAX:
        h = re.sub(r'(<input\b[^>]*type="date"[^>]*?) max="20\d\d-\d\d-\d\d"', r'\1 max=""', h)
    # 영문판과 함께 있는 숨김용 한국어 guide-links 블록은 영문판에서 뺀다.
    h = re.sub(r'<div class="guide-links"[^>]*>.*?</div>\s*(?=<div class="guide-links-en")', '', h, count=1, flags=re.S)
    if slug in EN_FOOTER:
        ko, en = EN_FOOTER[slug]
        h = h.replace(ko, en)
    # 영문판에 한국어 meta keywords가 남으면 뺀다(검색엔진은 무시, 정적 한글 잔재 제거).
    h = re.sub(r'<meta name="keywords" content="[^"]*[가-힯][^"]*">\n?', '', h)
    return '<!DOCTYPE html>\n' + h

if __name__ == '__main__':
    slugs = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(GEN) if f[:-5] != 'loan-calc')  # loan-calc는 기존 loan-calculator-en과 쌍
    ok = 0
    for s in slugs:
        out = build(s)
        if out is None: continue
        open(f'{ROOT}/{s}-en.html', 'w', encoding='utf-8').write(out); ok += 1
    print('written', ok, 'of', len(slugs))
    import collections
    for s, m in FLAGS: print('FLAG', s, m)
