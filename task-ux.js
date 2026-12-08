/* Hayati task integrity + next-task card */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=()=>typeof today==='function'?today():(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})();
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function statusScore(t){return ({done:100,doing:80,missed:60,later:40,todo:20,cancel:30})[t.status]||10}
function completeness(t){return statusScore(t)+(t.completedAt?30:0)+(t.notes?5:0)+(t.favorite?3:0)+((t.focusSessions||[]).length?10:0)+(t.actualStart?5:0)+(t.actualEnd?5:0)}
function sameTemplateOccurrence(t,r){return t.title===r.title&&(t.time||'')===(r.time||'')&&(t.category||'')===(r.category||'')&&(t.priority||'')===(r.priority||'')&&(t.notes||'')===(r.notes||'')}
window.hayatiNormalizeRecurringTasks=function(){
 if(typeof db==='undefined'||!Array.isArray(db.tasks))return {merged:0,pruned:0};
 db.recurringTasks=Array.isArray(db.recurringTasks)?db.recurringTasks:[];
 const groups=new Map();let keysAdded=0;
 db.tasks.forEach(t=>{if(!t.recurringId||!t.date)return;const stableKey=String(t.recurringId)+'@'+String(t.date);if(t.occurrenceKey!==stableKey){t.occurrenceKey=stableKey;keysAdded++}const k=stableKey;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t)});
 const cutoff=addDays(day(),30);
 const duplicates=[...groups.values()].filter(list=>list.length>1);
 const pruneCandidates=db.tasks.filter(t=>{
  if(!t.recurringId||!t.date||t.date<=cutoff||t.status!=='todo'||t.completedAt||t.favorite)return false;
  const r=db.recurringTasks.find(x=>String(x.id)===String(t.recurringId));
  return !!r&&sameTemplateOccurrence(t,r);
 });
 if(!duplicates.length&&!pruneCandidates.length){if(keysAdded&&typeof save==='function')save();return {merged:0,pruned:0,keysAdded}}
 // Keep a recoverable snapshot before touching any historical task record.
 const backupKey='lifeos_ar_backup_before_recurring_cleanup_v1';
 try{
  if(!localStorage.getItem(backupKey))localStorage.setItem(backupKey,JSON.stringify(db));
 }catch(e){
  if(typeof toast==='function')toast('لم يتم تنظيف المهام لأن النسخة الاحتياطية لم تُحفظ. حرّر مساحة في المتصفح ثم أعد المحاولة.');
  return {merged:0,pruned:0,backupFailed:true};
 }
 let merged=0;
 for(const list of duplicates){
  list.sort((a,b)=>completeness(b)-completeness(a));
  const keep=list[0];
  for(const dup of list.slice(1)){
   ['completedAt','actualStart','actualEnd','notes','favorite','focusSessions','sessionHistory','remindedFor','smartDueAlerted','smartLeadAlerted'].forEach(k=>{if((keep[k]===undefined||keep[k]===null||keep[k]==='')&&dup[k]!==undefined)keep[k]=dup[k]});
   if(statusScore(dup)>statusScore(keep))keep.status=dup.status;
   if(db.timer&&String(db.timer.taskId)===String(dup.id))db.timer.taskId=keep.id;
   (db.focusSessions||[]).forEach(x=>{if(String(x.taskId)===String(dup.id))x.taskId=keep.id});
   db.tasks=db.tasks.filter(x=>x!==dup);merged++;
  }
 }
 const before=db.tasks.length;
 db.tasks=db.tasks.filter(t=>{
  if(!t.recurringId||!t.date||t.date<=cutoff||t.status!=='todo'||t.completedAt||t.favorite)return true;
  const r=db.recurringTasks.find(x=>String(x.id)===String(t.recurringId));
  return !r||!sameTemplateOccurrence(t,r);
 });
 const pruned=before-db.tasks.length;
 if(merged||pruned){if(typeof save==='function')save();if(typeof toast==='function')toast('تم تنظيم المهام المتكررة: إزالة '+merged+' تكرارًا ومعالجة '+pruned+' موعدًا مستقبليًا زائدًا. توجد نسخة احتياطية محفوظة.')}
 return {merged,pruned,keysAdded,backupSaved:true};
};
function startAt(t){
 if(!t?.date)return null;
 const parts=String(t.date).split('-').map(Number);if(parts.length!==3||parts.some(x=>!x))return null;
 let h=0,m=0;if(t.time&&/^\d{1,2}:\d{2}$/.test(String(t.time))){[h,m]=t.time.split(':').map(Number);if(h>23||m>59)return null}
 return new Date(parts[0],parts[1]-1,parts[2],h,m,0,0).getTime();
}
function nextTask(){
 const active=db.tasks.filter(t=>!['done','cancel','missed'].includes(t.status)&&t.date&&t.date>=day());
 const doing=active.filter(t=>t.status==='doing').sort((a,b)=>(startAt(a)||0)-(startAt(b)||0))[0];if(doing)return doing;
 const now=Date.now();
 const upcoming=active.filter(t=>startAt(t)!==null&&startAt(t)>now).sort((a,b)=>startAt(a)-startAt(b))[0];if(upcoming)return upcoming;
 return active.filter(t=>t.date===day()).sort((a,b)=>(startAt(a)||0)-(startAt(b)||0))[0]||null;
}
function countdown(ms){
 if(ms<=0)return 'حان الموعد الآن';
 const n=Math.floor(ms/1000),d=Math.floor(n/86400),h=Math.floor(n%86400/3600),m=Math.floor(n%3600/60),s=n%60;
 return d?d+' يوم '+h+' ساعة':h? h+' ساعة '+m+' دقيقة':m?m+' دقيقة '+s+' ثانية':s+' ثانية';
}
function cardHtml(t){
 if(!t)return '<div class="next-task-empty"><span class="next-task-icon">✓</span><div><b>لا توجد مهام قادمة</b><small>أضف مهمة جديدة لتنظيم وقتك.</small></div><button class="btn secondary" onclick="openForm(\'task\')">＋ إضافة مهمة</button></div>';
 const at=startAt(t),now=Date.now(),late=at!==null&&at<now&&t.status!=='doing',delta=at===null?null:at-now;
 const label=t.status==='doing'?'قيد التنفيذ':late?'متأخرة':'المهمة القادمة';
 const remaining=delta===null?'موعد غير محدد':countdown(delta);
 return '<div class="next-task-card"><div class="next-task-icon">'+(t.status==='doing'?'▶':'◷')+'</div><div class="next-task-main"><div class="next-task-label">'+label+'</div><div class="next-task-title">'+esc(t.title)+'</div><div class="next-task-meta">'+esc(t.date)+' · '+esc(t.time||'بدون وقت')+' · '+esc(t.durationMinutes||60)+' دقيقة · '+esc(t.category||'غير مصنف')+' · '+esc(t.priority||'عادية')+'</div><div class="next-task-countdown" data-next-at="'+(at||'')+'">'+remaining+'</div></div><button class="btn '+(t.status==='doing'?'secondary':'')+'" onclick="window.hayatiStartNextTask(\''+String(t.id).replace(/'/g,'')+'\')">'+(t.status==='doing'?'فتح المهمة':'▶ ابدأ')+'</button></div>';
}
function injectCard(){
 const v=$('#view');if(!v||!['dashboard','planner','tasks'].includes(typeof page==='undefined'?'':page))return;
 let host=$('#hayatiNextTask');if(!host){host=document.createElement('section');host.id='hayatiNextTask';v.prepend(host)}
 host.innerHTML=cardHtml(nextTask());
}
window.hayatiStartNextTask=function(id){
 const exact=db.tasks.find(x=>x.id===id),matches=db.tasks.filter(x=>String(x.id)===String(id)),t=exact||(matches.length===1?matches[0]:null);
 if(!t)return false;
 if(typeof window.hayatiCanStartTask==='function'&&!window.hayatiCanStartTask(t.id))return false;
 if(typeof window.hayatiStartTask==='function')return window.hayatiStartTask(t.id);
 if(typeof window.startTaskTimer==='function')return window.startTaskTimer(t.id);
 if(typeof window.startRoutineTimer==='function'){
  const started=window.startRoutineTimer(t.id);
  if(started&&db.timer&&String(db.timer.taskId)===String(t.id)&&typeof window.startTimer==='function')window.startTimer();
  return !!started;
 }
 return false;
};
function tick(){const el=$('#hayatiNextTask .next-task-countdown');if(!el)return;const at=Number(el.dataset.nextAt);if(!at)return;el.textContent=countdown(at-Date.now())}
const style=document.createElement('style');
style.textContent='#hayatiNextTask{margin:0 0 16px}.next-task-card,.next-task-empty{display:flex;align-items:center;gap:14px;padding:17px 19px;border:1px solid #93c5fd;border-radius:18px;background:linear-gradient(110deg,#eff6ff,#fff);box-shadow:0 8px 24px rgba(37,99,235,.08)}.next-task-icon{width:46px;height:46px;flex:0 0 46px;display:grid;place-items:center;border-radius:15px;background:#dbeafe;color:#1d4ed8;font-size:21px}.next-task-main{min-width:0;flex:1}.next-task-label{font-size:11px;font-weight:800;color:#2563eb}.next-task-title{font-size:16px;font-weight:800;margin:2px 0}.next-task-meta,.next-task-empty small{display:block;color:#64748b;font-size:11px}.next-task-countdown{font-size:12px;font-weight:800;color:#1d4ed8;margin-top:5px;font-variant-numeric:tabular-nums}.next-task-empty b{display:block}.next-task-empty>div{flex:1}body.dark .next-task-card,body.dark .next-task-empty{background:linear-gradient(110deg,#172b4c,#111c30);border-color:#315b9d}body.dark .next-task-icon{background:#1e3a8a;color:#bfdbfe}body.dark .next-task-label,body.dark .next-task-countdown{color:#93c5fd}@media(max-width:600px){.next-task-card,.next-task-empty{flex-wrap:wrap;padding:13px}.next-task-card .btn,.next-task-empty .btn{width:100%}}';
document.head.appendChild(style);
// The smart command bar in enhancements-v3.js is the single source for the next-task summary.
// Keep recurring-task normalization here, but do not inject a second duplicate next-task card.
const oldRender=window.render;
if(typeof oldRender==='function')window.render=function(){if(typeof window.hayatiNormalizeRecurringTasks==='function')window.hayatiNormalizeRecurringTasks();return oldRender.apply(this,arguments)};
if(typeof window.hayatiNormalizeRecurringTasks==='function')window.hayatiNormalizeRecurringTasks();

})();
