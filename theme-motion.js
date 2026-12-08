/* Hayati visual system: unified theme, restrained motion and accessible transitions. */
(function(){
'use strict';
if(document.getElementById('hayati-visual-system'))return;
const style=document.createElement('style');
style.id='hayati-visual-system';
style.textContent=`
:root{
 --blue:#2563eb;--blue2:#1d4ed8;--pale:#eff6ff;--bg:#f4f7fc;--surface:#fff;
 --text:#172554;--muted:#64748b;--line:#e2e8f0;--shadow:0 10px 32px rgba(15,45,100,.065);
 --radius:18px;--motion-fast:160ms;--motion-mid:260ms;--motion-slow:420ms;
 --focus-ring:0 0 0 3px rgba(59,130,246,.22)
}
body{background:var(--bg);color:var(--text);transition:background-color .25s ease,color .25s ease}
body.dark{
 color-scheme:dark;--bg:#0b1220;--surface:#111c30;--text:#e5efff;--muted:#9aabc4;
 --line:#263750;--pale:#172b4c;--shadow:0 12px 34px rgba(0,0,0,.22)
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
.btn:disabled{opacity:.55;cursor:not-allowed}
.nav button{position:relative;overflow:hidden}
.nav button.active:before{content:"";position:absolute;right:0;top:22%;height:56%;width:3px;border-radius:5px;background:var(--blue)}
.field input:focus,.field textarea:focus,.field select:focus,.search:focus{box-shadow:var(--focus-ring);border-color:#60a5fa}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #60a5fa;outline-offset:3px}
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