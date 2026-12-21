/* Hayati visual system: unified theme, restrained motion and accessible transitions. */
(function(){
'use strict';
if(document.getElementById('hayati-visual-system'))return;
const style=document.createElement('style');
style.id='hayati-visual-system';
style.textContent=`
:root{
 --primary:#2563eb;--secondary:#1d4ed8;--accent:#0ea5e9;--background:#f4f7fc;
 --surface:#fff;--elevated:#fff;--surface-2:#eff6ff;--text-primary:#172554;
 --text-secondary:#64748b;--border:#e2e8f0;--success:#16a34a;--warning:#d97706;
 --error:#dc2626;--focus:#60a5fa;--disabled:#94a3b8;
 --blue:var(--primary);--blue2:var(--secondary);--pale:#eff6ff;--bg:var(--background);
 --text:var(--text-primary);--muted:var(--text-secondary);--line:var(--border);
 --green:var(--success);--red:var(--error);--amber:var(--warning);
 --shadow:0 10px 32px rgba(15,45,100,.065);
 --radius:18px;--motion-fast:160ms;--motion-mid:260ms;--motion-slow:420ms;
 --focus-ring:0 0 0 3px color-mix(in srgb,var(--focus) 30%,transparent)
}
body{background:var(--bg);color:var(--text);transition:background-color .25s ease,color .25s ease}
body.dark{
 color-scheme:dark;--background:#0b1220;--surface:#111c30;--elevated:#16263f;
 --surface-2:#172b4c;--text-primary:#e5efff;--text-secondary:#9aabc4;
 --border:#263750;--success:#22c55e;--warning:#f59e0b;--error:#f87171;
 --focus:#93c5fd;--disabled:#5b6b82;--pale:#172b4c;--shadow:0 12px 34px rgba(0,0,0,.22)
}
.sidebar,.topbar,.card,.modal,.field input,.field textarea,.field select,.search,.icon-btn,.btn,.nav button{
 transition:background-color var(--motion-mid) ease,border-color var(--motion-mid) ease,
 color var(--motion-mid) ease,box-shadow var(--motion-mid) ease,transform var(--motion-fast) ease
}
.card{box-shadow:var(--shadow);border-color:var(--line);border-radius:var(--radius)}
.card:hover{border-color:color-mix(in srgb,var(--blue) 24%,var(--line));box-shadow:0 14px 38px rgba(30,64,175,.09)}
body.dark .card:hover{box-shadow:0 14px 38px rgba(0,0,0,.24)}
.btn{box-shadow:0 2px 5px rgba(37,99,235,.08)}
.btn:hover:not(:disabled){transform:translateY(-2px)}
.btn:active:not(:disabled),.icon-btn:active{transform:translateY(0) scale(.98)}
.btn:disabled,.icon-btn:disabled,button:disabled{opacity:.55;cursor:not-allowed;color:var(--disabled)}
.btn.secondary:hover:not(:disabled){background:color-mix(in srgb,var(--primary) 14%,var(--surface))}
.btn.ghost:hover:not(:disabled){border-color:var(--primary);color:var(--primary)}
.icon-btn:hover:not(:disabled){border-color:var(--primary);color:var(--primary);transform:translateY(-1px)}
.icon-btn:active:not(:disabled){transform:scale(.96)}
a{color:var(--primary)}a:hover{color:var(--secondary)}
.modal{background:var(--elevated)}
input:disabled,select:disabled,textarea:disabled{background:var(--surface-2);color:var(--disabled);cursor:not-allowed}
.pill{transition:background-color var(--motion-fast) ease,color var(--motion-fast) ease}
.nav button{position:relative;overflow:hidden}
.nav button.active:before{content:"";position:absolute;right:0;top:22%;height:56%;width:3px;border-radius:5px;background:var(--blue)}
.field input:focus,.field textarea:focus,.field select:focus,.search:focus{box-shadow:var(--focus-ring);border-color:var(--focus)}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
#view{transform-origin:top center}
.hayati-reveal{opacity:0;transform:translateY(12px) scale(.992);transition:opacity .42s ease,transform .42s cubic-bezier(.2,.7,.2,1)}
.hayati-reveal.hayati-visible{opacity:1;transform:translateY(0) scale(1)}
.ap-chart,.chart-card{overflow:hidden}
.ap-chart .ap-canvas{isolation:isolate}
.ap-chart canvas,.chart-card canvas{display:block;max-width:100%;animation:hayatiChartEnter .65s cubic-bezier(.2,.7,.2,1) both;transform-origin:center bottom}
.ap-empty{border-radius:12px}
.ap-stat .stat-num{font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.ap-chart h3{font-weight:800}
.ap-compare-item{background:var(--surface);transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}
.ap-compare-item:hover{transform:translateY(-2px);border-color:var(--blue);box-shadow:var(--shadow)}
.toast{backdrop-filter:blur(12px)}
.modal-wrap{backdrop-filter:blur(4px)}
@keyframes hayatiChartEnter{from{opacity:.15;transform:translateY(9px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
@media(max-width:720px){
 .card:hover,.ap-compare-item:hover{transform:none}
 .toolbar .btn{flex:1 1 auto}
 .task-row{flex-wrap:wrap}
 .timer-circle{width:min(210px,72vw);height:min(210px,72vw);font-size:36px}
 .table{display:block;overflow-x:auto}
 .ap-chart .ap-canvas{min-height:210px}
}
@media(prefers-reduced-motion:reduce){
 *,*:before,*:after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
 .hayati-reveal{opacity:1;transform:none}
}
`;
document.head.appendChild(style);
const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let observer=null,mutation=null;
function reveal(root){
 if(reduced||!root)return;
 const nodes=[];
 if(root.nodeType===1&&root.matches('.card,.welcome,.ap-chart,.ap-compare,.ap-day,.section-head'))nodes.push(root);
 if(root.querySelectorAll)nodes.push(...root.querySelectorAll('.card,.welcome,.ap-chart,.ap-compare,.ap-day,.section-head'));
 nodes.forEach((el,i)=>{
  if(el.dataset.hayatiMotion==='1')return;
  el.dataset.hayatiMotion='1';el.classList.add('hayati-reveal');
  if(observer)observer.observe(el);else requestAnimationFrame(()=>el.classList.add('hayati-visible'));
 });
}
function init(){
 if(reduced)return;
 if('IntersectionObserver'in window){
  observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('hayati-visible');observer.unobserve(entry.target)}
  }),{threshold:.06,rootMargin:'0px 0px -24px 0px'});
 }
 reveal(document.body);
 if('MutationObserver'in window){
  mutation=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)reveal(node)})));
  mutation.observe(document.body,{childList:true,subtree:true});
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.hayatiRefreshMotion=function(){reveal(document.getElementById('view')||document.body)};
})();