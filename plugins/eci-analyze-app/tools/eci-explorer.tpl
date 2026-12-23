<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__APP__ · Operations and Security Explorer</title>
<style>
:root{--bg:#f5f6f8;--panel:#fff;--ink:#1b1d21;--muted:#5d6470;--line:#e3e6eb;--soft:#eef1f5;--accent:#e4262c;--link:#1f5fbf;
--crit:#c62828;--high:#e8710a;--med:#c9a400;--low:#2f6fd6;--ok:#2e7d32;--warn:#b98900;--na:#8a93a0;--note:#2f6fd6;--shadow:0 1px 2px rgba(0,0,0,.06),0 4px 16px rgba(0,0,0,.05)}
[data-theme=dark]{--bg:#121417;--panel:#1b1e23;--ink:#e8eaee;--muted:#a0a7b3;--line:#2c3138;--soft:#232830;--link:#7fb0ff;--shadow:0 1px 2px rgba(0,0,0,.4)}
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{font:14px/1.5 "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;background:var(--bg);color:var(--ink)}
a{color:var(--link);text-decoration:none}a:hover{text-decoration:underline}
code,pre{font-family:Consolas,"Cascadia Mono",Menlo,monospace;font-size:12.5px}
code{background:var(--soft);padding:1px 4px;border-radius:4px}
pre{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:10px 12px;overflow:auto;position:relative}
pre code{background:none;padding:0}
.copy{position:absolute;top:6px;right:6px;font-size:11px;padding:2px 8px;border-radius:6px;border:1px solid var(--line);background:var(--panel);color:var(--muted);cursor:pointer}
header{position:sticky;top:0;z-index:20;background:var(--panel);border-bottom:1px solid var(--line);display:flex;align-items:center;gap:14px;padding:8px 16px;white-space:nowrap}
header img{height:26px}.app{font-weight:700;font-size:15px}.sub{color:var(--muted);font-size:12px}
nav.tabs{display:flex;gap:2px;margin-left:8px}
nav.tabs button{border:0;background:none;color:var(--muted);padding:7px 12px;border-radius:8px;cursor:pointer;font:inherit;font-weight:600}
nav.tabs button.on{background:var(--soft);color:var(--ink)}nav.tabs button:hover{color:var(--ink)}
.searchbox{flex:1;max-width:460px;margin-left:auto;position:relative}
.searchbox input{width:100%;padding:8px 12px 8px 34px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:inherit}
.searchbox svg{position:absolute;left:10px;top:9px;opacity:.6}
.searchbox kbd{position:absolute;right:8px;top:7px}
kbd{font-size:11px;border:1px solid var(--line);border-bottom-width:2px;border-radius:5px;padding:0 5px;color:var(--muted);background:var(--panel)}
.btn{border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit}
.btn:hover{background:var(--soft)}
main{padding:18px 22px 60px;max-width:1500px;margin:0 auto}
@media(max-width:1150px){header{flex-wrap:wrap;white-space:normal}nav.tabs{order:3;width:100%;margin-left:0;overflow-x:auto}.searchbox{max-width:none}}
@media(max-width:600px){.sub,.searchbox kbd{display:none}}
li code,p code,td code{overflow-wrap:anywhere}
.view{display:none}.view.on{display:block}
h1{font-size:22px;margin:4px 0 4px}h2{font-size:18px;margin:22px 0 10px}h3{font-size:15px}
.lede{color:var(--muted);margin:0 0 16px}
.grid{display:grid;gap:14px}.g4{grid-template-columns:repeat(4,minmax(0,1fr))}.g2{grid-template-columns:1fr 1fr}.g3{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:1100px){.g4{grid-template-columns:1fr 1fr}.g2,.g3{grid-template-columns:1fr}}
.card{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px;box-shadow:var(--shadow)}
.card h3{margin:0 0 8px;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.big{font-size:32px;font-weight:700;line-height:1.1}.small{font-size:12px;color:var(--muted)}
.bar{display:flex;align-items:center;gap:8px;margin:5px 0;cursor:pointer;border-radius:6px;padding:2px 4px}.bar:hover{background:var(--soft)}
.bar .lbl{width:120px;font-size:13px}.bar .trk{flex:1;height:12px;background:var(--soft);border-radius:6px;overflow:hidden}.bar .fill{height:100%;border-radius:6px}.bar .n{width:44px;text-align:right;font-variant-numeric:tabular-nums}
.chip{display:inline-flex;align-items:center;gap:4px;font-size:12px;padding:1px 8px;border-radius:999px;border:1px solid var(--line);background:var(--soft);margin:2px 4px 2px 0;white-space:nowrap}
.pill{display:inline-block;font-size:11.5px;font-weight:600;padding:1px 8px;border-radius:999px;color:#fff;white-space:nowrap}
.sev-Critical{background:var(--crit)}.sev-High{background:var(--high)}.sev-Medium{background:var(--med);color:#1b1d21}.sev-Low{background:var(--low)}
.st-from{background:var(--na)}.st-site{background:var(--note)}.st-ok{background:var(--ok)}.st-fail{background:var(--crit)}
.w-Now{background:var(--crit)}.w-Next{background:var(--high)}.w-Later{background:var(--low)}
.v-Confirmed{background:var(--ok)}.v-Likely{background:var(--warn)}.v-Needs{background:var(--na)}
.filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}
.filters input[type=search],.filters select{padding:6px 10px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font:inherit}
.tog{border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:999px;padding:3px 11px;cursor:pointer;font:inherit;font-size:12.5px}
.tog.on{background:var(--ink);color:var(--panel);border-color:var(--ink)}
.count{color:var(--muted);font-size:12.5px;margin-left:auto}
.layout{display:grid;grid-template-columns:250px 1fr;gap:18px}.layout>*,.doclayout>*{min-width:0}
@media(max-width:900px){.layout{grid-template-columns:1fr}.rail{position:static!important;max-height:none!important}}
.rail{position:sticky;top:64px;align-self:start;max-height:calc(100vh - 80px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px}
.rail a{display:flex;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:7px;color:var(--ink);font-size:13px}
.rail a:hover{background:var(--soft);text-decoration:none}.rail a.on{background:var(--soft);font-weight:600}
.rail .n{color:var(--muted);font-variant-numeric:tabular-nums}
.progress{height:8px;background:var(--soft);border-radius:4px;overflow:hidden;margin:6px 0 2px}.progress div{height:100%;background:var(--ok)}
.step{background:var(--panel);border:1px solid var(--line);border-radius:12px;margin:0 0 10px;box-shadow:var(--shadow)}
.step>.hd{display:flex;align-items:center;gap:10px;padding:10px 14px;cursor:pointer}
.step>.hd .id{font-weight:700;font-variant-numeric:tabular-nums;min-width:62px}.step>.hd .t{flex:1}
.step>.hd input{width:17px;height:17px;accent-color:var(--ok)}
.step.done>.hd .t{text-decoration:line-through;color:var(--muted)}
.step .bd{display:none;padding:0 16px 14px;border-top:1px solid var(--line)}.step.open .bd{display:block}
.step.risky{border-left:4px solid var(--crit)}
.caret{transition:transform .15s;color:var(--muted)}.open .caret{transform:rotate(90deg)}
.sectitle{margin:18px 0 8px;display:flex;align-items:baseline;gap:10px}.sectitle h2{margin:0}
.secintro{background:var(--panel);border:1px dashed var(--line);border-radius:10px;padding:2px 14px;margin:0 0 10px;font-size:13.5px}
.secintro.collapsed{max-height:90px;overflow:hidden;position:relative}
.secintro.collapsed:after{content:"";position:absolute;left:0;right:0;bottom:0;height:40px;background:linear-gradient(transparent,var(--panel))}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{border-bottom:1px solid var(--line);padding:7px 8px;text-align:left;vertical-align:top}
th{position:sticky;top:0;background:var(--panel);color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.03em;cursor:pointer;user-select:none}
tbody tr{cursor:pointer}tbody tr:hover{background:var(--soft)}
.tblwrap{overflow:auto}
.list{background:var(--panel);border:1px solid var(--line);border-radius:12px;overflow:auto;box-shadow:var(--shadow)}
.drawer{position:fixed;top:0;right:0;height:100%;width:min(760px,96vw);background:var(--panel);border-left:1px solid var(--line);box-shadow:-8px 0 30px rgba(0,0,0,.18);transform:translateX(102%);transition:transform .2s;z-index:40;display:flex;flex-direction:column}
.drawer.on{transform:none}
.drawer .dh{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line)}
.drawer .dh h2{margin:0;font-size:17px;flex:1}
.drawer .db{overflow:auto;padding:4px 18px 30px}
.drawer h4{margin:16px 0 6px;font-size:12px;text-transform:uppercase;color:var(--muted);letter-spacing:.04em}
.shade{position:fixed;inset:0;background:rgba(0,0,0,.25);z-index:35;display:none}.shade.on{display:block}
.kv{display:grid;grid-template-columns:130px 1fr;gap:4px 12px;font-size:13px}.kv div:nth-child(odd){color:var(--muted)}
.ev{font-size:12.5px;margin:4px 0}.ev .note{color:var(--muted)}
.palette{position:fixed;inset:0;z-index:60;display:none;background:rgba(10,12,16,.45);padding-top:9vh}
.palette.on{display:block}
.pbox{width:min(860px,94vw);margin:0 auto;background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden}
.pbox input{width:100%;border:0;border-bottom:1px solid var(--line);padding:16px 18px;font-size:17px;background:var(--panel);color:var(--ink);outline:none}
.pfacets{display:flex;gap:6px;padding:8px 14px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.presults{max-height:62vh;overflow:auto}
.pr{padding:9px 18px;border-bottom:1px solid var(--line);cursor:pointer}.pr.sel,.pr:hover{background:var(--soft)}
.pr .top{display:flex;gap:8px;align-items:center}.pr .ty{font-size:11px;text-transform:uppercase;color:var(--muted);min-width:78px}
.pr .ti{font-weight:600}.pr .sn{color:var(--muted);font-size:12.5px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
mark{background:#ffe066;color:#1b1d21;border-radius:2px;padding:0 1px}
.pfoot{padding:7px 14px;color:var(--muted);font-size:12px;display:flex;gap:14px}
.doclayout{display:grid;grid-template-columns:270px 1fr;gap:18px}
@media(max-width:900px){.doclayout{grid-template-columns:1fr}}
.doc{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:6px 26px 30px;box-shadow:var(--shadow);min-width:0}
.doc table{margin:8px 0}.doc h2{border-top:1px solid var(--line);padding-top:16px}
.toc a{display:block;padding:3px 8px;font-size:12.5px;color:var(--ink);border-radius:6px}.toc a.l3{padding-left:20px;color:var(--muted)}
.toc a:hover{background:var(--soft);text-decoration:none}
.flash{animation:flash 1.6s}@keyframes flash{0%{background:#ffe06688}100%{background:transparent}}
.idref{font-weight:600;border-bottom:1px dotted var(--link)}.idref:hover{text-decoration:none}
.sev.sev-Critical,.sev.sev-High,.sev.sev-Medium,.sev.sev-Low{color:#fff;font-weight:600}
.risk-list li{margin:6px 0}
.donut{display:flex;align-items:center;gap:16px}
.legend div{font-size:12.5px;margin:3px 0;cursor:pointer}.legend span.sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}
.empty{padding:30px;text-align:center;color:var(--muted)}
.foot{margin-top:30px;color:var(--muted);font-size:12px}
@media print{header,.rail,.filters,.drawer,.shade{display:none!important}.view{display:block!important}.step .bd{display:block!important}}
[hidden]{display:none!important}
.gauto{grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}.g2a{grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))}
.grid>*,main,.view{min-width:0}
.pill:not([class*="sev-"]):not([class*="w-"]):not([class*="v-"]):not([class*="st-"]){background:var(--na)}
.step .bd pre,.drawer pre{white-space:pre-wrap;overflow-wrap:anywhere}
.rbtabs{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}
.grouplbl{font-size:11px;text-transform:uppercase;color:var(--muted);letter-spacing:.04em;margin-right:2px}
.note-est{font-size:11.5px;color:var(--muted);font-weight:400;text-transform:none;letter-spacing:0}
</style>
</head>
<body>
<header>
  <img id="logo" src="__LOGO__" alt="ECI">
  <div><div class="app">__APP__</div><div class="sub">Operations &amp; Security Explorer</div></div>
  <nav class="tabs" id="tabs">
    <button data-v="overview" class="on">Overview</button>
    <button data-v="runbook">Runbook</button>
    <button data-v="security">Security</button>
    <button data-v="suggestions">Suggestions</button>
    <button data-v="integrations">Integrations</button>
    <button data-v="docs">Documents</button>
  </nav>
  <div class="searchbox"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <input id="q" placeholder="Search everything…" autocomplete="off" aria-label="Search everything"><kbd>Ctrl K</kbd></div>
  <button class="btn" id="theme" title="Light or dark" aria-label="Switch light or dark">◐</button>
</header>
<main>
  <section class="view on" id="v-overview"></section>
  <section class="view" id="v-runbook"></section>
  <section class="view" id="v-security"></section>
  <section class="view" id="v-suggestions"></section>
  <section class="view" id="v-integrations"></section>
  <section class="view" id="v-docs"></section>
  <div class="foot" id="foot"></div>
</main>
<div class="shade" id="shade"></div>
<aside class="drawer" id="drawer" aria-label="Details"><div class="dh"><h2 id="dtitle"></h2><button class="btn" id="dclose" aria-label="Close">✕</button></div><div class="db" id="dbody"></div></aside>
<div class="palette" id="palette" role="dialog" aria-label="Search"><div class="pbox">
  <input id="pq" placeholder="Search everything: words, an id, &quot;exact phrase&quot;, type:finding, sev:critical" autocomplete="off" aria-label="Search">
  <div class="pfacets" id="pfacets"></div>
  <div class="presults" id="presults"></div>
  <div class="pfoot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span><span id="ptip"></span></div>
</div></div>
<script id="data" type="application/json">__DATA__</script>
<script>
(function(){
'use strict';
const D=JSON.parse(document.getElementById('data').textContent);
__SEARCH__
const H=D.has;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KEY='eci-explorer:'+(D.meta.product||D.meta.app)+':';
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(KEY+k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}};
const SEVS=['Critical','High','Medium','Low'];const SEVC={Critical:'var(--crit)',High:'var(--high)',Medium:'var(--med)',Low:'var(--low)'};
const stCls=s=>/site/i.test(s)?'st-site':/from code/i.test(s)?'st-from':/fail/i.test(s)?'st-fail':'st-ok';
const stCol=s=>/site/i.test(s)?'var(--note)':/from code/i.test(s)?'var(--na)':/fail/i.test(s)?'var(--crit)':'var(--ok)';
const vCls=v=>'v-'+String(v).split(' ')[0];
const C8=(D.meta.commit||'').slice(0,8);
const VIEWS={overview:1,runbook:H.runbook,security:H.security,suggestions:H.sugg,integrations:H.integ,docs:H.docs};
Object.keys(VIEWS).forEach(v=>{if(!VIEWS[v]){const b=$('#tabs [data-v="'+v+'"]');b&&b.remove();const s=$('#v-'+v);s&&s.remove()}});
const byId={};D.steps.forEach(s=>byId[s.id]={type:'step',o:s});D.findings.forEach(f=>byId[f.id]={type:'finding',o:f});D.sugg.forEach(s=>byId[s.id]={type:'sugg',o:s});D.integ.forEach(i=>byId[i.id]={type:'integ',o:i});
const secById={};D.sections.forEach(s=>secById[s.n]=s);
const secTitle=n=>(secById[n]||{}).title||'';
const risky=new Set(D.risky);
const findDoc=re=>D.docs.find(d=>re.test(d.id));
// mentions: which steps, findings and suggestions mention each id
const IDRE=/\b(SG-[A-Z0-9]+-\d{3}|(?:OPS|DEV)-\d{1,4}|INT-\d{2,3}|V\d{2,3})\b/g;
const mentions={};const addM=(id,ref)=>{if(id===ref||!byId[id])return;(mentions[id]=mentions[id]||new Set()).add(ref)};
D.steps.forEach(s=>(s.text.match(IDRE)||[]).forEach(id=>addM(id,s.id)));
D.findings.forEach(f=>((f.detail+' '+f.fix+' '+f.prevent).replace(/<[^>]+>/g,' ').match(IDRE)||[]).forEach(id=>addM(id,f.id)));
D.sugg.forEach(s=>{s.related.forEach(id=>addM(id,s.id));((s.problem+' '+s.suggestion).replace(/<[^>]+>/g,' ').match(IDRE)||[]).forEach(id=>addM(id,s.id))});
let done=new Set(store.get('done',[]));

// ---------- theme
const setTheme=t=>{document.documentElement.dataset.theme=t;$('#logo').src=t==='dark'?'__LOGO_DARK__':'__LOGO__';store.set('theme',t)};
setTheme(store.get('theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
$('#theme').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');

// ---------- tabs and routing (works with no hash: preview panes drop it on first load)
const rendered={};
function show(v){if(!$('#v-'+v))v='overview';$$('.view').forEach(x=>x.classList.toggle('on',x.id==='v-'+v));$$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));if(render[v]&&!rendered[v]){rendered[v]=1;render[v]()}window.scrollTo(0,0)}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)location.hash='view='+b.dataset.v};
function route(){let h=location.hash.slice(1);try{h=decodeURIComponent(h)}catch(e){}const p={};h.split('&').forEach(x=>{const i=x.indexOf('=');if(i>0)p[x.slice(0,i)]=x.slice(i+1)});
  if(p.ref&&byId[p.ref]){if(!rendered.overview)show('overview');openRef(p.ref);return}
  if(p.view){if($('#drawer').classList.contains('on'))closeDrawer();show(p.view);if(p.view==='docs'&&p.doc&&H.docs)openDoc(p.doc,p.a);if(p.view==='runbook'&&p.sec&&H.runbook)goSec(+p.sec);return}
  show('overview')}
window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{const a=e.target.closest('a.idref');if(a){e.preventDefault();openRef(a.dataset.ref)}});

// ---------- charts
function bars(items){return items.map(([l,n,c,max,key])=>`<div class="bar" data-k="${esc(key||l)}" title="${esc(l)}: ${n}"><span class="lbl">${esc(l)}</span><span class="trk"><span class="fill" style="display:block;width:${max?Math.max(2,n/max*100):0}%;background:${c}"></span></span><span class="n">${n}</span></div>`).join('')}
function donut(parts,size=120){const tot=parts.reduce((a,p)=>a+p[1],0)||1;let a=0;const r=size/2-10,C=2*Math.PI*r;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${parts.map(p=>esc(p[0])+' '+p[1]).join(', ')}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="16"/>${parts.map(p=>{const len=p[1]/tot*C;const s=`<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${p[2]}" stroke-width="16" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-a}" transform="rotate(-90 ${size/2} ${size/2})"><title>${esc(p[0])}: ${p[1]}</title></circle>`;a+=len;return s}).join('')}<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-size="20" font-weight="700" fill="var(--ink)">${tot}</text></svg>`}
const scoreCol=v=>v<40?'var(--crit)':v<60?'var(--high)':v<75?'var(--med)':'var(--ok)';
function gauge(v,label){const r=52,C=Math.PI*r;
  return `<svg width="140" height="84" viewBox="0 0 140 84" role="img" aria-label="score ${v} of 100"><path d="M18 76 A52 52 0 0 1 122 76" fill="none" stroke="var(--soft)" stroke-width="14"/><path d="M18 76 A52 52 0 0 1 122 76" fill="none" stroke="${scoreCol(v)}" stroke-width="14" stroke-dasharray="${v/100*C} ${C}"/><text x="70" y="66" text-anchor="middle" font-size="22" font-weight="700" fill="var(--ink)">${v}</text></svg><div class="small">${esc(label)}</div>`}
const idA=id=>`<a class="idref" href="#ref=${esc(id)}" data-ref="${esc(id)}">${esc(id)}</a>`;
const WAVES=(()=>{const o=['Now','Next','Later'];const all=[...new Set(D.sugg.map(s=>s.priority).filter(Boolean))];return [...o.filter(w=>all.includes(w)),...all.filter(w=>!o.includes(w))]})();
const wCol=w=>w==='Now'?'var(--crit)':w==='Next'?'var(--high)':w==='Later'?'var(--low)':'var(--na)';
const stCounts=steps=>{const st={};steps.forEach(s=>st[s.status]=(st[s.status]||0)+1);return st};

const render={};
// ---------- overview
render.overview=()=>{
  const parts=[H.runbook&&'runbooks',H.security&&'security assessment',H.sugg&&'suggestions',H.integ&&'integrations',!H.security&&H.docs&&'documents'].filter(Boolean);
  const what=parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]:parts[0]||'assessment';
  const cards=[];
  if(H.score)cards.push(`<div class="card"><h3>Security score</h3><div class="donut">${gauge(D.score.overall,'of 100'+(D.score.grade?' · grade '+D.score.grade:'')+(D.score.word?' ('+D.score.word+')':''))}</div></div>`);
  if(H.security){const sev=SEVS.map(s=>[s,D.findings.filter(f=>f.severity===s).length,SEVC[s]]);const maxS=Math.max(1,...sev.map(x=>x[1]));cards.push(`<div class="card"><h3>Open findings · ${D.findings.length}</h3>${bars(sev.map(x=>[...x,maxS]))}<div class="small">Click a bar to filter</div></div>`)}
  if(H.runbook){const st=stCounts(D.steps);cards.push(`<div class="card"><h3>Runbook steps · ${D.steps.length}</h3><div class="donut">${donut(Object.entries(st).map(([k,n])=>[k,n,stCol(k)]))}<div class="legend">${Object.entries(st).map(([k,n])=>`<div data-st="${esc(k)}"><span class="sw" style="background:${stCol(k)}"></span>${esc(k)} · ${n}</div>`).join('')}<div class="small" id="ovprog"></div></div></div></div>`)}
  if(H.sugg){const wav={};D.sugg.forEach(s=>wav[s.priority]=(wav[s.priority]||0)+1);const mx=Math.max(1,...WAVES.map(w=>wav[w]||0));cards.push(`<div class="card"><h3>Suggestions · ${D.sugg.length}</h3>${bars(WAVES.map(w=>[w,wav[w]||0,wCol(w),mx]))}<div class="small">⚡ ${D.sugg.filter(s=>s.quick).length} quick wins</div></div>`)}
  if(H.integ){const b={};D.integ.forEach(i=>b[i.band||'Unrated']=(b[i.band||'Unrated']||0)+1);const ks=[...SEVS.filter(s=>b[s]),...Object.keys(b).filter(k=>!SEVS.includes(k))];const mx=Math.max(1,...ks.map(k=>b[k]));cards.push(`<div class="card"><h3>Integrations · ${D.integ.length}</h3>${bars(ks.map(k=>[k,b[k],SEVC[k]||'var(--na)',mx,'integ:'+k]))}<div class="small">By risk band</div></div>`)}
  if(H.docs)cards.push(`<div class="card"><h3>Documents · ${D.docs.length}</h3>${D.docs.slice(0,6).map(d=>`<div class="ev"><a href="#view=docs&doc=${esc(d.id)}">${esc(d.title)}</a></div>`).join('')}${D.docs.length>6?`<div class="small">and ${D.docs.length-6} more</div>`:''}</div>`);
  const row=[];
  if(H.security){const top=D.findings.filter(f=>f.severity==='Critical');const list=top.length?top:D.findings.filter(f=>f.severity==='High');
    row.push(`<div class="card"><h3>${top.length?'Critical findings':'High findings'}</h3>${list.length?`<ol class="risk-list">${list.map(f=>`<li>${idA(f.id)} ${esc(f.title)} ${f.verified?`<span class="pill ${vCls(f.verified)}">${esc(f.verified)}</span>`:''}</li>`).join('')}</ol>`:'<div class="small">None open.</div>'}</div>`)}
  if(D.risky.length||H.score){row.push(`<div class="card">${D.risky.length?`<h3>Riskiest operations ${D.meta.riskySource==='estimated'?'<span class="note-est">(estimated from the runbook text)</span>':''}</h3><ol class="risk-list">${D.risky.map(id=>{const s=byId[id]&&byId[id].o;return s?`<li>${idA(id)} ${esc(s.title)} <span class="small">· ${esc(secTitle(s.section))}</span></li>`:''}).join('')}</ol>`:''}
   ${H.score&&D.score.areas.length?`<h3 style="margin-top:16px">Score by area</h3>${bars(D.score.areas.map(a=>[a.area,a.score,scoreCol(a.score),100,'area:'+a.area]))}`:''}</div>`)}
  $('#v-overview').innerHTML=`<h1>Operations &amp; Security Explorer</h1><p class="lede">The ${esc(what)} of ${esc(D.meta.app)} in one place${C8?`, at commit <code>${esc(C8)}</code>`:''}. Search with <kbd>Ctrl K</kbd> or <kbd>/</kbd>; every id opens its details.</p>
  <div class="grid gauto">${cards.join('')}</div>${row.length?`<div class="grid g2a" style="margin-top:14px">${row.join('')}</div>`:''}`;
  updProg();
  $$('#v-overview .card .bar').forEach(b=>b.onclick=()=>{const k=b.dataset.k;
    if(SEVS.includes(k)&&H.security){secF.sev=new Set([k]);location.hash='view=security';rendered.security&&drawSec()}
    else if(k.indexOf('area:')===0&&H.security){secF.area=k.slice(5);location.hash='view=security';rendered.security&&drawSec()}
    else if(WAVES.includes(k)){sgF.w=new Set([k]);location.hash='view=suggestions';rendered.suggestions&&drawSg()}
    else if(k.indexOf('integ:')===0){location.hash='view=integrations'}});
  $$('#v-overview .legend div[data-st]').forEach(d=>d.onclick=()=>{rbF.st=new Set([d.dataset.st]);location.hash='view=runbook';rendered.runbook&&drawRb()});
};
function updProg(){const n=D.steps.filter(s=>done.has(s.id)).length;const el=$('#ovprog');if(el)el.textContent=`Checklist: ${n} of ${D.steps.length} ticked in this browser`;
  const p=$('#rbprog');if(p){const ss=D.steps.filter(s=>s.rb===rbF.rb);const m=ss.filter(s=>done.has(s.id)).length;p.querySelector('div').style.width=(ss.length?m/ss.length*100:0)+'%';$('#rbprogt').textContent=`${m} / ${ss.length} done`}}

// ---------- runbook
const rbF={st:new Set(),q:'',mine:false,risky:false,rb:D.runbooks[0]||''};
render.runbook=()=>{
  $('#v-runbook').innerHTML=`<h1>Runbook</h1>${D.runbooks.length>1?`<div class="rbtabs">${D.runbooks.map(r=>`<button class="tog" data-rb="${esc(r)}">${esc(r)} runbook</button>`).join('')}</div>`:''}<p class="lede" id="rblede"></p>
  <div class="layout"><div class="rail" id="rbrail"></div><div>
  <div class="filters"><input type="search" id="rbq" placeholder="Filter steps…" aria-label="Filter steps"><span id="rbst"></span>
   ${D.risky.length?'<button class="tog" id="rbrisky">Riskiest only</button>':''}<button class="tog" id="rbopen">Not ticked</button>
   <button class="btn" id="rbexp">Expand all</button><button class="btn" id="rbcol">Collapse all</button><span class="count" id="rbcount"></span></div>
  <div id="rbpre"></div><div id="rblist"></div></div></div>`;
  $$('#v-runbook .rbtabs .tog').forEach(b=>b.onclick=()=>{rbF.rb=b.dataset.rb;rbF.st.clear();drawRbHead();drawRb()});
  $('#rbq').oninput=e=>{rbF.q=e.target.value.toLowerCase();drawRb()};
  if($('#rbrisky'))$('#rbrisky').onclick=()=>{rbF.risky=!rbF.risky;drawRb()};$('#rbopen').onclick=()=>{rbF.mine=!rbF.mine;drawRb()};
  $('#rbexp').onclick=()=>$$('#rblist .step').forEach(s=>s.classList.add('open'));$('#rbcol').onclick=()=>$$('#rblist .step').forEach(s=>s.classList.remove('open'));
  drawRbHead();drawRb();
};
function drawRbHead(){const ss=D.steps.filter(s=>s.rb===rbF.rb),secs=D.sections.filter(s=>s.rb===rbF.rb);const st=stCounts(ss);
  $$('#v-runbook .rbtabs .tog').forEach(b=>b.classList.toggle('on',b.dataset.rb===rbF.rb));
  const unrun=ss.filter(s=>/from code|site/i.test(s.status)).length;
  $('#rblede').innerHTML=`${ss.length} steps in ${secs.length} sections: ${Object.entries(st).map(([k,n])=>`${n} ${esc(k.toLowerCase())}`).join(', ')}.${unrun?` Steps marked "From code" or "Needs site access" were written from the code and documents and not yet run.`:''} Tick steps as you work; ticks stay in this browser only.`;
  $('#rbst').innerHTML=Object.keys(st).map(s=>`<button class="tog" data-st="${esc(s)}">${esc(s)}</button>`).join(' ');
  $$('#rbst .tog').forEach(b=>b.onclick=()=>{const k=b.dataset.st;rbF.st.has(k)?rbF.st.delete(k):rbF.st.add(k);drawRb()});
  const pre=D.preface[rbF.rb];$('#rbpre').innerHTML=pre?`<details class="card" style="margin-bottom:12px"><summary><b>About this runbook</b> <span class="small">(how to read it, status summary)</span></summary>${pre}</details>`:'';decorate($('#rbpre'))}
function stepCard(s){return `<div class="step${done.has(s.id)?' done':''}${risky.has(s.id)?' risky':''}" id="step-${esc(s.id)}" data-id="${esc(s.id)}"><div class="hd"><span class="caret">▶</span><input type="checkbox" ${done.has(s.id)?'checked':''} title="Mark done (this browser only)" aria-label="Mark ${esc(s.id)} done"><span class="id">${esc(s.id)}</span><span class="t">${esc(s.title)}</span>${/^(critical|high)$/.test(s.risk)?`<span class="pill sev-${s.risk==='critical'?'Critical':'High'}">${esc(s.risk)} risk</span>`:''}<span class="pill ${stCls(s.status)}">${esc(s.status)}</span></div><div class="bd">${s.html}</div></div>`}
function drawRb(){
  $$('#rbst .tog').forEach(b=>b.classList.toggle('on',rbF.st.has(b.dataset.st)));if($('#rbrisky'))$('#rbrisky').classList.toggle('on',rbF.risky);$('#rbopen').classList.toggle('on',rbF.mine);
  const q=rbF.q;const all=D.steps.filter(s=>s.rb===rbF.rb);const secs=D.sections.filter(s=>s.rb===rbF.rb);
  const vis=all.filter(s=>(!rbF.st.size||rbF.st.has(s.status))&&(!q||(s.id+' '+s.title+' '+s.text).toLowerCase().includes(q))&&(!rbF.risky||risky.has(s.id))&&(!rbF.mine||!done.has(s.id)));
  const prog=`<div class="card" style="padding:10px 12px;margin-bottom:8px"><div class="small">Checklist</div><div class="progress" id="rbprog"><div></div></div><div class="small" id="rbprogt"></div><button class="btn" id="rbreset" style="margin-top:6px;font-size:12px">Clear ticks</button></div>`;
  $('#rbrail').innerHTML=prog+secs.map(s=>{const n=vis.filter(x=>x.section===s.n).length;return `<a href="#view=runbook&sec=${s.n}" data-sec="${s.n}"><span>${esc(s.title)}</span><span class="n">${n}</span></a>`}).join('');
  $('#rbreset').onclick=()=>{if(confirm('Clear all ticks in this browser?')){done=new Set();store.set('done',[]);drawRb()}};
  $('#rbcount').textContent=`${vis.length} of ${all.length} steps`;
  const filtering=q||rbF.st.size||rbF.risky||rbF.mine;
  $('#rblist').innerHTML=secs.map(sec=>{const ss=vis.filter(x=>x.section===sec.n);if(!ss.length&&filtering)return '';
    return `<div class="sectitle" id="sec-${sec.n}"><h2>${esc(sec.title)}</h2><span class="small">${ss.length} step${ss.length===1?'':'s'}</span></div>${!filtering&&sec.html.trim()?`<div class="secintro${ss.length?' collapsed':''}">${sec.html}</div>`:''}${ss.map(stepCard).join('')}`}).join('')||'<div class="empty">No step matches.</div>';
  decorate($('#rblist'));updProg();
  $$('#rblist .secintro').forEach(el=>el.onclick=()=>el.classList.remove('collapsed'));
  $$('#rblist .step').forEach(el=>{const hd=el.querySelector('.hd');hd.onclick=e=>{if(e.target.tagName==='INPUT')return;el.classList.toggle('open')};
    el.querySelector('input').onchange=e=>{const id=el.dataset.id;e.target.checked?done.add(id):done.delete(id);store.set('done',[...done]);el.classList.toggle('done',e.target.checked);updProg();if(rbF.mine)drawRb()}});
}
function useRb(rb){if(rb&&rbF.rb!==rb){rbF.rb=rb;rbF.st.clear();if(rendered.runbook){drawRbHead();drawRb()}}}
function goSec(n){const s=secById[n];useRb(s&&s.rb);if(!rendered.runbook)show('runbook');const el=$('#sec-'+n);if(el)el.scrollIntoView({behavior:'smooth'});$$('#rbrail a').forEach(a=>a.classList.toggle('on',+a.dataset.sec===n))}
function decorate(root){if(!root)return;$$('pre',root).forEach(p=>{if(p.querySelector('.copy'))return;const b=document.createElement('button');b.className='copy';b.textContent='Copy';b.onclick=e=>{e.stopPropagation();const c=p.querySelector('code');navigator.clipboard.writeText(c?c.innerText:p.innerText).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1200)},()=>{b.textContent='Select and copy'})};p.appendChild(b)});
  $$('table.sortable th, .list th',root).forEach(th=>{if(th.dataset.s)return;th.dataset.s=1;th.onclick=()=>sortTable(th)})}
function sortTable(th){const tb=th.closest('table').tBodies[0];if(!tb)return;const i=[...th.parentNode.children].indexOf(th);const asc=th.dataset.asc!=='1';th.dataset.asc=asc?'1':'0';
  const rank=v=>{const k=SEVS.indexOf(v);return k>=0?String(k):v};
  [...tb.rows].sort((a,b)=>{if(!a.cells[i]||!b.cells[i])return 0;const x=rank(a.cells[i].innerText.trim()),y=rank(b.cells[i].innerText.trim());const nx=parseFloat(x),ny=parseFloat(y);const c=!isNaN(nx)&&!isNaN(ny)?nx-ny:x.localeCompare(y,undefined,{numeric:true});return asc?c:-c}).forEach(r=>tb.appendChild(r))}

// ---------- security
const secF={sev:new Set(),ver:new Set(),area:'',q:''};
render.security=()=>{
  const areas=[...new Set(D.findings.map(f=>f.area).filter(Boolean))].sort();const vers=[...new Set(D.findings.map(f=>f.verified).filter(Boolean))];const main=findDoc(/security-assessment/)||D.docs.find(d=>d.group==='Security');
  $('#v-security').innerHTML=`<h1>Security assessment</h1><p class="lede">${D.findings.length} open findings${H.score?`, score <b>${D.score.overall}</b>${D.score.grade?' (grade '+esc(D.score.grade)+')':''}`:''}. Click a row for the attack, the fix, evidence links to the code, and the runbook steps and suggestions that deal with it.${main?` Full documents are under <a href="#view=docs&doc=${esc(main.id)}">Documents</a>.`:''}</p>
  <div class="filters"><input type="search" id="secq" placeholder="Filter findings…" aria-label="Filter findings">${SEVS.map(s=>`<button class="tog" data-sev="${s}">${s}</button>`).join('')}${vers.map(v=>`<button class="tog" data-ver="${esc(v)}">${esc(v)}</button>`).join('')}
  ${areas.length?`<select id="secarea" aria-label="Area"><option value="">All areas</option>${areas.map(a=>`<option>${esc(a)}</option>`).join('')}</select>`:''}<span class="count" id="seccount"></span></div>
  <div class="list"><table><thead><tr><th>Id</th><th>Severity</th><th>Finding</th><th>Area</th><th>Verified</th><th>Size</th><th>Wave</th><th>Links</th></tr></thead><tbody id="secbody"></tbody></table></div>`;
  $('#secq').oninput=e=>{secF.q=e.target.value.toLowerCase();drawSec()};if($('#secarea'))$('#secarea').onchange=e=>{secF.area=e.target.value;drawSec()};
  $$('#v-security .tog').forEach(b=>b.onclick=()=>{const S=b.dataset.sev?secF.sev:secF.ver,k=b.dataset.sev||b.dataset.ver;S.has(k)?S.delete(k):S.add(k);drawSec()});
  decorate($('#v-security'));drawSec();
};
function drawSec(){
  $$('#v-security .tog').forEach(b=>b.classList.toggle('on',(b.dataset.sev?secF.sev:secF.ver).has(b.dataset.sev||b.dataset.ver)));if($('#secarea'))$('#secarea').value=secF.area;
  const q=secF.q;const vis=D.findings.filter(f=>(!secF.sev.size||secF.sev.has(f.severity))&&(!secF.ver.size||secF.ver.has(f.verified))&&(!secF.area||f.area===secF.area)&&(!q||(f.id+' '+f.title+' '+f.area+' '+f.detail+' '+f.term+' '+f.cwe.join(' ')+' '+f.owasp.join(' ')).toLowerCase().includes(q)));
  $('#seccount').textContent=`${vis.length} of ${D.findings.length}`;
  $('#secbody').innerHTML=vis.map(f=>{const m=mentions[f.id]?mentions[f.id].size:0;return `<tr data-ref="${esc(f.id)}"><td><b>${esc(f.id)}</b></td><td><span class="pill sev-${esc(f.severity)}">${esc(f.severity)}</span></td><td>${esc(f.title)}</td><td>${esc(f.area)}</td><td>${f.verified?`<span class="pill ${vCls(f.verified)}">${esc(f.verified)}</span>`:''}</td><td>${esc(f.size)}</td><td>${esc(f.wave)}</td><td class="small">${m?m+' linked':''}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">No finding matches.</td></tr>';
  $$('#secbody tr[data-ref]').forEach(r=>r.onclick=()=>openRef(r.dataset.ref));
}

// ---------- suggestions
const sgF={w:new Set(),area:'',q:'',quick:false};
render.suggestions=()=>{
  const areas=[...new Set(D.sugg.map(s=>s.area).filter(Boolean))].sort();
  $('#v-suggestions').innerHTML=`<h1>Suggestions</h1><p class="lede">${D.sugg.length} open suggestions with draft Jira tickets (advisory: nothing in the product was changed)${WAVES.length?', ranked '+WAVES.map(esc).join(', '):''}.</p>
  <div class="filters"><input type="search" id="sgq" placeholder="Filter suggestions…" aria-label="Filter suggestions">${WAVES.map(w=>`<button class="tog" data-w="${esc(w)}">${esc(w)}</button>`).join('')}<button class="tog" id="sgquick">⚡ Quick wins</button>
  ${areas.length?`<select id="sgarea" aria-label="Area"><option value="">All areas</option>${areas.map(a=>`<option>${esc(a)}</option>`).join('')}</select>`:''}<span class="count" id="sgcount"></span></div>
  <div class="list"><table><thead><tr><th>Id</th><th>Wave</th><th>Suggestion</th><th>Area</th><th>Impact</th><th>Effort</th><th>Owner</th></tr></thead><tbody id="sgbody"></tbody></table></div>`;
  $('#sgq').oninput=e=>{sgF.q=e.target.value.toLowerCase();drawSg()};if($('#sgarea'))$('#sgarea').onchange=e=>{sgF.area=e.target.value;drawSg()};
  $$('#v-suggestions .tog[data-w]').forEach(b=>b.onclick=()=>{const k=b.dataset.w;sgF.w.has(k)?sgF.w.delete(k):sgF.w.add(k);drawSg()});$('#sgquick').onclick=()=>{sgF.quick=!sgF.quick;drawSg()};
  decorate($('#v-suggestions'));drawSg();
};
function drawSg(){
  $$('#v-suggestions .tog[data-w]').forEach(b=>b.classList.toggle('on',sgF.w.has(b.dataset.w)));$('#sgquick').classList.toggle('on',sgF.quick);if($('#sgarea'))$('#sgarea').value=sgF.area;
  const q=sgF.q;const vis=D.sugg.filter(s=>(!sgF.w.size||sgF.w.has(s.priority))&&(!sgF.area||s.area===sgF.area)&&(!sgF.quick||s.quick)&&(!q||(s.id+' '+s.title+' '+s.problem+' '+s.suggestion).toLowerCase().includes(q)));
  $('#sgcount').textContent=`${vis.length} of ${D.sugg.length}`;
  $('#sgbody').innerHTML=vis.map(s=>`<tr data-ref="${esc(s.id)}"><td><b>${esc(s.id)}</b></td><td>${s.priority?`<span class="pill w-${esc(s.priority)}">${esc(s.priority)}</span>`:''}</td><td>${esc(s.title)}</td><td>${esc(s.area)}</td><td>${esc(s.impact)}</td><td>${esc(s.effort)}</td><td>${esc(s.owner)}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">Nothing matches.</td></tr>';
  $$('#sgbody tr[data-ref]').forEach(r=>r.onclick=()=>openRef(r.dataset.ref));
}

// ---------- integrations
render.integrations=()=>{
  $('#v-integrations').innerHTML=`<h1>Integrations</h1><p class="lede">${D.integ.length} external systems and partner surfaces. Click a row for its details and the runbook steps, findings and suggestions that mention it.</p>
  <div class="filters"><input type="search" id="inq" placeholder="Filter integrations…" aria-label="Filter integrations"><span class="count" id="incount"></span></div>
  <div class="list"><table><thead><tr><th>Id</th><th>Risk</th><th>Name</th><th>Partner</th><th>Direction</th><th>Category</th></tr></thead><tbody id="inbody"></tbody></table></div>`;
  const draw=q=>{const vis=D.integ.filter(i=>!q||(i.id+' '+i.name+' '+i.partner+' '+i.category).toLowerCase().includes(q));$('#incount').textContent=`${vis.length} of ${D.integ.length}`;
    $('#inbody').innerHTML=vis.map(i=>`<tr data-ref="${esc(i.id)}"><td><b>${esc(i.id)}</b></td><td>${i.band?`<span class="pill sev-${esc(i.band)}">${esc(i.band)}</span>`:''}</td><td>${esc(i.name)}</td><td>${esc(i.partner)}</td><td>${esc(i.direction)}</td><td>${esc(i.category)}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">Nothing matches.</td></tr>';$$('#inbody tr[data-ref]').forEach(r=>r.onclick=()=>openRef(r.dataset.ref))};
  $('#inq').oninput=e=>draw(e.target.value.toLowerCase());decorate($('#v-integrations'));draw('');
};

// ---------- documents
render.docs=()=>{
  const groups=[...new Set(D.docs.map(d=>d.group))];
  $('#v-docs').innerHTML=`<h1>Documents</h1>${groups.map(g=>`<div class="filters">${groups.length>1?`<span class="grouplbl">${esc(g)}</span>`:''}${D.docs.filter(d=>d.group===g).map(d=>`<button class="tog" data-doc="${esc(d.id)}">${esc(d.title)}</button>`).join('')}</div>`).join('')}<div class="doclayout"><div class="rail toc" id="doctoc"></div><div class="doc" id="docbody"></div></div>`;
  $$('#v-docs .tog').forEach(b=>b.onclick=()=>{location.hash='view=docs&doc='+b.dataset.doc});
  openDoc(D.docs[0].id);
};
let curDoc='';
function openDoc(id,anchor){if(!rendered.docs){rendered.docs=1;render.docs()}const d=D.docs.find(x=>x.id===id)||D.docs[0];
  if(curDoc!==d.id){curDoc=d.id;$$('#v-docs .tog').forEach(b=>b.classList.toggle('on',b.dataset.doc===d.id));
    $('#docbody').innerHTML=`<div class="small" style="margin-top:12px">${esc(d.file)}</div>`+d.html;$('#doctoc').innerHTML=d.toc.map(t=>`<a class="l${t.n}" href="#view=docs&doc=${esc(d.id)}&a=${esc(t.id)}">${esc(t.t)}</a>`).join('');decorate($('#docbody'))}
  if(anchor){const el=document.getElementById(anchor);if(el){el.scrollIntoView({block:'start'});window.scrollBy(0,-70);el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1700)}}else window.scrollTo(0,0)}

// ---------- drawer
function openDrawer(title,html){$('#dtitle').innerHTML=title;$('#dbody').innerHTML=html;$('#drawer').classList.add('on');$('#shade').classList.add('on');decorate($('#dbody'));$('#dbody').scrollTop=0}
function closeDrawer(){$('#drawer').classList.remove('on');$('#shade').classList.remove('on');if(/ref=/.test(location.hash))history.replaceState(null,'',location.pathname+location.search+'#view='+((($$('#tabs button.on')[0]||{}).dataset||{}).v||'overview'))}
$('#dclose').onclick=closeDrawer;$('#shade').onclick=closeDrawer;
const refLinks=ids=>[...ids].filter(id=>byId[id]).map(id=>{const r=byId[id];return `<div class="ev">${idA(id)} ${esc(r.o.title||r.o.name)}</div>`}).join('')||'<div class="small">None.</div>';
const chips=a=>a.map(x=>`<span class="chip">${esc(x)}</span>`).join('');
function openRef(id){const r=byId[id];if(!r)return;
  if(r.type==='step'){const s=r.o;openDrawer(`${esc(s.id)} · ${esc(s.title)}`,`<p><span class="pill ${stCls(s.status)}">${esc(s.status)}</span> <span class="chip">${D.runbooks.length>1?esc(s.rb)+' · ':''}${esc(secTitle(s.section))}</span> ${risky.has(s.id)?'<span class="pill sev-Critical">Risky operation</span>':''}</p>
    <label class="chip"><input type="checkbox" id="dchk" ${done.has(s.id)?'checked':''}> Done (this browser)</label>${s.html}<h4>Mentioned by</h4>${refLinks(mentions[s.id]||[])}<p><a href="#" id="dgo">Show in the runbook →</a></p>`);
    $('#dchk').onchange=e=>{e.target.checked?done.add(s.id):done.delete(s.id);store.set('done',[...done]);updProg();rendered.runbook&&drawRb()};
    $('#dgo').onclick=e=>{e.preventDefault();closeDrawer();useRb(s.rb);location.hash='view=runbook';setTimeout(()=>{let el=$('#step-'+s.id);if(!el){rbF.q='';rbF.st.clear();rbF.risky=false;rbF.mine=false;const q=$('#rbq');if(q)q.value='';drawRb();el=$('#step-'+s.id)}if(el){el.classList.add('open','flash');el.scrollIntoView({block:'center'})}},60)};return}
  if(r.type==='finding'){const f=r.o;const fb=findDoc(/files-by-finding/);openDrawer(`${esc(f.id)} · ${esc(f.title)}`,`<p><span class="pill sev-${esc(f.severity)}">${esc(f.severity)}</span> ${f.verified?`<span class="pill ${vCls(f.verified)}">${esc(f.verified)}</span>`:''} ${f.area?`<span class="chip">${esc(f.area)}</span>`:''} ${f.size?`<span class="chip">Size ${esc(f.size)}</span>`:''} ${f.wave?`<span class="chip">Wave ${esc(f.wave)}</span>`:''} ${f.cia.map(c=>`<span class="chip">${c==='C'?'Confidentiality':c==='I'?'Integrity':c==='A'?'Availability':esc(c)}</span>`).join('')}</p>
    ${f.detail?`<h4>What is wrong</h4><p>${f.detail}</p>`:''}${f.exploit?`<h4>How it could be abused</h4><p>${f.exploit}</p>`:''}${f.network?`<h4>Reachable from</h4><p>${f.network}</p>`:''}
    ${f.fix?`<h4>Fix now</h4><p>${f.fix}</p>`:''}${f.prevent?`<h4>Prevent it coming back</h4><p>${f.prevent}</p>`:''}
    ${f.evidence.length?`<h4>Evidence in the code${C8?' (commit '+esc(C8)+')':''}</h4>${f.evidence.map(e=>`<div class="ev">${e.url?`<a href="${esc(e.url)}" target="_blank" rel="noopener"><code>${esc(e.path)}:${esc(e.line)}</code></a>`:e.path?`<code>${esc(e.path)}${e.line?':'+esc(e.line):''}</code>`:''} <span class="note">${esc(e.note)}</span></div>`).join('')}`:''}${f.files?`<div class="small">${f.files} files in total${fb?`: see <a href="#view=docs&doc=${esc(fb.id)}">${esc(fb.title)}</a>`:''}.</div>`:''}
    ${f.owasp.length+f.cwe.length+f.compliance.length?`<h4>Standards</h4><div>${chips([...f.owasp,...f.cwe,...f.compliance])}</div>`:''}
    <h4>Runbook steps and suggestions</h4>${refLinks(mentions[f.id]||[])}
    ${H.docs?`<p><a href="#" id="dsearch">Find ${esc(f.id)} in the documents →</a></p>`:''}`);if($('#dsearch'))$('#dsearch').onclick=e=>{e.preventDefault();closeDrawer();openPalette(f.id,'doc')};return}
  if(r.type==='sugg'){const s=r.o;openDrawer(`${esc(s.id)} · ${esc(s.title)}`,`<p>${s.priority?`<span class="pill w-${esc(s.priority)}">${esc(s.priority)}</span> `:''}${chips([s.area,s.impact&&'Impact '+s.impact,s.effort&&'Effort '+s.effort,s.owner,s.confidence&&'Confidence '+s.confidence,s.epic&&'Epic: '+s.epic].filter(Boolean))}</p>
    ${s.problem?`<h4>Problem</h4><p>${s.problem}</p>`:''}${s.suggestion?`<h4>Suggested change</h4><p>${s.suggestion}</p>`:''}${s.benefit?`<h4>Benefit</h4><p>${s.benefit}</p>`:''}${s.evidence.length?`<h4>Evidence</h4>${s.evidence.map(e=>`<div class="ev">${e}</div>`).join('')}`:''}
    ${s.acceptance.length?`<h4>Done when</h4><ul>${s.acceptance.map(a=>`<li>${a}</li>`).join('')}</ul>`:''}${s.depends.length?`<h4>Do first</h4>${refLinks(s.depends)}`:''}<h4>Related</h4>${refLinks(new Set([...s.related,...(mentions[s.id]||[])]))}`);return}
  if(r.type==='integ'){const i=r.o;openDrawer(`${esc(i.id)} · ${esc(i.name)}`,`<div class="kv"><div>Partner</div><div>${esc(i.partner)}</div><div>Category</div><div>${esc(i.category)}</div><div>Direction</div><div>${esc(i.direction)}</div><div>Protocol</div><div>${esc(i.protocol)}</div><div>Component</div><div>${esc(i.component)}</div><div>Risk</div><div>${esc(i.band)} ${i.score?'('+esc(i.score)+')':''}</div><div>If it fails</div><div>${esc(i.impact)}</div></div>
    <h4>Runbook steps, findings and suggestions</h4>${refLinks(mentions[i.id]||[])}<p><a href="#" id="dsearch">Find ${esc(i.id)} everywhere →</a></p>`);$('#dsearch').onclick=e=>{e.preventDefault();closeDrawer();openPalette(i.id)};return}
}

// ---------- global search (norm, parseQ, buildIndex and search come from tools/eci-explorer.js)
const TYPES={step:'Runbook step',section:'Runbook section',finding:'Finding',sugg:'Suggestion',integ:'Integration',doc:'Document'};
const IDX=buildIndex(D);
const go=r=>{if(r.type==='section')location.hash='view=runbook&sec='+r.key;else if(r.type==='doc')location.hash='view=docs&doc='+r.key.doc+(r.key.a?'&a='+r.key.a:'');else openRef(r.key)};
function hl(s,words){s=esc(s);for(const w of words.filter(w=>w.length>1).sort((a,b)=>b.length-a.length)){s=s.replace(new RegExp('('+esc(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi'),'<mark>$1</mark>')}return s}
function snippet(text,words){const lt=text.toLowerCase();let i=-1;for(const w of words){i=lt.indexOf(w);if(i>=0)break}const s=Math.max(0,i-70);return (s?'…':'')+text.slice(s,s+220)+(text.length>s+220?'…':'')}
const TRY=[D.risky[0]&&byId[D.risky[0]]&&byId[D.risky[0]].o.title.split(/\s+/).slice(0,3).join(' '),D.findings[0]&&D.findings[0].id,H.security&&'sev:critical',D.integ[0]&&D.integ[0].partner,D.steps.some(s=>/site/i.test(s.status))&&'status:site',H.sugg&&'wave:now'].filter(Boolean);
$('#ptip').textContent='Tip: "exact phrase"'+(H.security?', sev:critical':'')+(H.runbook?', status:site':'')+(H.sugg?', wave:now':'')+', type:'+(H.security?'finding':H.runbook?'step':'doc');
let pres=[],psel=0,pfacet='';
function openPalette(q,facet){pfacet=facet||'';$('#palette').classList.add('on');$('#pq').value=q||'';$('#pq').focus();runP()}
function closePalette(){$('#palette').classList.remove('on')}
function runP(){const q=$('#pq').value;const P=parseQ(q);const words=[...P.terms,...P.phrases];
  const all=q.trim()?search(IDX,q,''):[];const counts={};all.forEach(r=>counts[r.type]=(counts[r.type]||0)+1);
  pres=pfacet?all.filter(r=>r.type===pfacet):all;psel=0;
  $('#pfacets').innerHTML=`<button class="tog${!pfacet?' on':''}" data-f="">All ${all.length}</button>`+Object.keys(TYPES).filter(t=>counts[t]).map(t=>`<button class="tog${pfacet===t?' on':''}" data-f="${t}">${TYPES[t]} ${counts[t]}</button>`).join('');
  $$('#pfacets .tog').forEach(b=>b.onclick=()=>{pfacet=b.dataset.f;runP();$('#pq').focus()});
  $('#presults').innerHTML=!q.trim()?`<div class="empty">Type to search ${IDX.length.toLocaleString()} ${[...new Set(IDX.map(r=>TYPES[r.type].toLowerCase()+'s'))].join(', ')}.${TRY.length?`<br><br>Try: ${TRY.map(t=>`<a href="#" data-try="${esc(t)}">${esc(t)}</a>`).join(' · ')}`:''}</div>`
    :pres.length?pres.map((r,i)=>`<div class="pr${i===0?' sel':''}" data-i="${i}"><div class="top"><span class="ty">${TYPES[r.type]}</span>${r.type!=='doc'&&r.type!=='section'?`<b>${esc(r.id)}</b>`:''}<span class="ti">${hl(r.title,words)}</span></div><div class="sn"><span class="small">${esc(r.meta||'')}</span> — ${hl(snippet(r.text,words),words)}</div></div>`).join(''):'<div class="empty">No results. Try fewer or different words.</div>';
  $$('#presults .pr').forEach(el=>{el.onclick=()=>pick(+el.dataset.i);el.onmousemove=()=>sel(+el.dataset.i)});
  $$('#presults a[data-try]').forEach(a=>a.onclick=e=>{e.preventDefault();$('#pq').value=a.dataset.try;runP()})}
function sel(i){psel=i;$$('#presults .pr').forEach((el,k)=>el.classList.toggle('sel',k===i));const el=$$('#presults .pr')[i];el&&el.scrollIntoView({block:'nearest'})}
function pick(i){const r=pres[i];if(!r)return;closePalette();go(r)}
$('#pq').oninput=runP;
$('#pq').onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();sel(Math.min(pres.length-1,psel+1))}else if(e.key==='ArrowUp'){e.preventDefault();sel(Math.max(0,psel-1))}else if(e.key==='Enter'){pick(psel)}else if(e.key==='Escape'){closePalette()}};
$('#palette').onclick=e=>{if(e.target.id==='palette')closePalette()};
$('#q').onfocus=e=>{e.target.blur();openPalette('')};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPalette('')}
  else if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();openPalette('')}
  else if(e.key==='Escape'){closePalette();closeDrawer()}});

const dirs=[...new Set(D.meta.sources.map(s=>'analysis/'+s.split('/')[0]))];
$('#foot').innerHTML=`${esc(D.meta.app)}${C8?' · commit '+esc(C8):''} · built ${esc(D.meta.built)} by eci-analyze-app${D.meta.version?' '+esc(D.meta.version):''}${dirs.length?' from '+dirs.map(esc).join(', '):''} · local only: secret labels and locations, never values · checklist ticks are kept in this browser only.`;
route();
})();
</script>
</body>
</html>
