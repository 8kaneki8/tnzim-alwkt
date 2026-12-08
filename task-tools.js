/* Hayati Task Tools */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=()=>typeof today==='function'?today():new Date().toISOString().slice(0,10);
const toMin=s=>{const m=String(s||'').trim().match(/^(\d{1,2}):(\d{2})$/);if(!m)return null;const h=Number(m[1]),n=Number(m[2]);return h<=23&&n<=59?h*60+n:null};
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const dur=t=>Math.max(1,Number(t?.durationMinutes)||60);
function conflicts(date,start,length,exclude){const end=start+length;const taskConflict=(db.tasks||[]).some(t=>{if(t.date!==date||!t.time||String(t.id)===String(exclude)||['cancel','missed'].includes(t.status))return false;const s=toMin(t.time);return s!==null&&start<s+dur(t)&&end>s});if(taskConflict)return true;return (db.activities||[]).some(a=>{if(a.date!==date||!a.time)return false;const s=toMin(a.time),e=toMin(a.end);if(s===null)return false;const activityEnd=e!==null&&e>s?e:s+60;return start<activityEnd&&end>s})}
function slots(date,length,exclude){const now=new Date(),min=date===day()?now.getHours()*60+now.getMinutes()+5:360,out=[];for(let n=Math.max(360,Math.ceil(min/15)*15);n+length<=1440;n+=15)if(!conflicts(date,n,length,exclude))out.push(n);return out}
function hourBoard(date,length,exclude){
 const items=[];
 (db.tasks||[]).filter(t=>t.date===date&&t.time&&String(t.id)!==String(exclude)&&!['cancel','missed'].includes(t.status)).forEach(t=>{
  const s=toMin(t.time);if(s===null)return;const e=Math.min(1440,s+dur(t));items.push({start:s,end:e,title:t.title||'مهمة',kind:'مهمة'});
 });
 (db.activities||[]).filter(a=>a.date===date&&a.time).forEach(a=>{
  const s=toMin(a.time);if(s===null)return;const e=toMin(a.end),finish=e!==null&&e>s?e:Math.min(1440,s+60);items.push({start:s,end:finish,title:a.title||'نشاط',kind:'نشاط'});
 });
 return Array.from({length:24},(_,hour)=>{
  const from=hour*60,to=from+60,inside=items.filter(x=>x.start<to&&x.end>from);
  const available=!conflicts(date,from,Math.max(1,length),exclude)&&from+length<=1440;
  return {hour,inside,available};
 });
}
function enhanceTime(root){
 const form=root?.querySelector('form'),input=form?.querySelector('input[name="time"]');if(!input||input.dataset.ht)return;
 input.dataset.ht='1';input.step=900;
 const box=document.createElement('div');box.className='ht-time-box';input.insertAdjacentElement('afterend',box);
 const date=form.querySelector('[name="date"]'),length=form.querySelector('[name="durationMinutes"]');
 function draw(){
  const d=date?.value||day(),mins=Math.max(1,Number(length?.value)||60),s=slots(d,mins,form.dataset.itemId||''),hours=hourBoard(d,mins,form.dataset.itemId||'');
  const quick=[['أقرب فراغ',s[0]],['بعد ساعة',Math.ceil((new Date().getHours()*60+new Date().getMinutes()+60)/15)*15],['الصباح',480],['الظهر',720],['العصر',960],['المساء',1140]];
  box.innerHTML='<b>اختيار سريع للوقت</b><div class="ht-time-options">'+quick.filter(x=>Number.isFinite(x[1])&&x[1]<1440).map(x=>'<button type="button" data-m="'+x[1]+'">'+x[0]+' · '+clock(x[1])+'</button>').join('')+'</div><small>'+(s.length?'الأوقات المقترحة تراعي المواعيد المسجلة.':'لا يوجد فراغ واضح؛ غيّر المدة أو اختر وقتًا يدويًا.')+'</small><div class="ht-hours-title">جدول إشغال الساعات — '+esc(d)+'</div><div class="ht-hour-grid">'+hours.map(x=>{
   const label=clock(x.hour*60),selected=toMin(input.value)===x.hour*60;
   const names=x.inside.length?x.inside.map(y=>'<span class="ht-hour-task"><b>'+esc(y.title)+'</b><small>'+y.kind+' · '+clock(y.start)+'</small></span>').join(''):'<span class="ht-hour-free">لا توجد مهمة</span>';
   return '<div class="ht-hour '+(x.inside.length?'is-busy':'is-free')+(selected?' is-selected':'')+'"><b class="ht-hour-label">'+label+'</b><div class="ht-hour-names">'+names+'</div><button type="button" data-hour="'+x.hour+'" '+(!x.available?'disabled':'')+'>'+(x.available?'اختيار هذه الساعة':x.inside.length?'مشغولة':'غير مناسبة للمدة')+'</button></div>';
  }).join('')+'</div>';
  box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>choose(+b.dataset.m,d,mins));
  box.querySelectorAll('[data-hour]').forEach(b=>b.onclick=()=>choose(+b.dataset.hour*60,d,mins));
 }
 function choose(n,d,mins){if(n+mins>1440||conflicts(d,n,mins,form.dataset.itemId||'')){if(window.toast)toast('الوقت يتعارض مع موعد آخر');return}input.value=clock(n);input.dispatchEvent(new Event('change',{bubbles:true}));draw()}
 date?.addEventListener('change',draw);length?.addEventListener('input',draw);
 input.addEventListener('change',()=>{const n=toMin(input.value);if(n!==null&&conflicts(date?.value||day(),n,Math.max(1,Number(length?.value)||60),form.dataset.itemId||'')&&window.toast)toast('تنبيه: الوقت يتداخل مع موعد آخر');draw()});
 draw();
}
const oldOpen=window.openForm;if(typeof oldOpen==='function')window.openForm=function(type,id){oldOpen.apply(this,arguments);const f=$('#modalRoot form');if(f)f.dataset.itemId=id||'';enhanceTime($('#modalRoot'))};
const oldQuick=window.openQuickAdd;if(typeof oldQuick==='function')window.openQuickAdd=function(){oldQuick.apply(this,arguments);enhanceTime($('#modalRoot'))};
function rows(){return [...($('#taskResults')?.querySelectorAll('.task-row')||[])];}
function update(){const n=document.querySelectorAll('.ht-check:checked').length,e=$('#ht-count');if(e)e.textContent=n?'تم تحديد '+n+' مهمة':'لم يتم تحديد مهام'}
function inject(){if(typeof page==='undefined'||page!=='tasks'||!$('#taskResults'))return;const result=$('#taskResults');if(!$('#ht-bulk')){const box=document.createElement('div');box.id='ht-bulk';box.className='card ht-bulk';box.innerHTML='<div class="ht-bulk-head"><label><input type="checkbox" id="ht-all"> تحديد الظاهر</label><span id="ht-count" class="muted small">لم يتم تحديد مهام</span></div><div class="ht-bulk-actions"><button class="btn secondary" id="ht-selected">حذف المحدد</button><button class="btn secondary" id="ht-done">حذف المكتمل</button><button class="btn ghost" id="ht-old">حذف القديم غير المكتمل</button></div><details><summary>إدارة التكرار</summary><p class="muted small">احذف سلسلة متكررة بالكامل بدل حذف ظهور واحد منها.</p><button class="btn danger" id="ht-series">حذف السلاسل المحددة بالكامل</button></details>';result.parentElement.insertBefore(box,result);$('#ht-all').onchange=e=>{rows().forEach(r=>{const c=r.querySelector('.ht-check');if(c)c.checked=e.target.checked});update()};$('#ht-selected').onclick=deleteSelected;$('#ht-done').onclick=()=>deleteWhere(t=>t.status==='done','حذف المهام المكتملة');$('#ht-old').onclick=()=>deleteWhere(t=>t.date<day()&&!['done','cancel'].includes(t.status),'حذف المهام القديمة غير المكتملة');$('#ht-series').onclick=deleteSeries}
rows().forEach(r=>{if(r.querySelector('.ht-check'))return;const b=r.querySelector('button[onclick*="removeItem"]'),m=b?.getAttribute('onclick')?.match(/removeItem\(['"]tasks['"],['"]([^'"]+)/);if(!m)return;const c=document.createElement('input');c.type='checkbox';c.className='ht-check';c.dataset.id=m[1];c.onchange=update;r.insertBefore(c,r.firstChild)});update()}
function deleteWhere(test,label){const list=(db.tasks||[]).filter(test);if(!list.length){toast('لا توجد مهام مطابقة');return}if(!confirm('سيتم '+label+' ('+list.length+') نهائيًا. هل تريد المتابعة؟'))return;remove(list);save();render();toast('تم الحذف')}
function remove(list,whole){const ids=new Set(list.map(t=>String(t.id))),series=new Set(list.filter(t=>t.recurringId).map(t=>String(t.recurringId)));if(whole)db.recurringTasks=(db.recurringTasks||[]).filter(r=>!series.has(String(r.id)));else list.forEach(t=>{if(t.recurringId){const r=(db.recurringTasks||[]).find(x=>String(x.id)===String(t.recurringId));if(r){r.skipDates=r.skipDates||[];if(!r.skipDates.includes(t.date))r.skipDates.push(t.date)}}});db.tasks=(db.tasks||[]).filter(t=>!ids.has(String(t.id))&&!(whole&&t.recurringId&&series.has(String(t.recurringId))));if(db.timer&&ids.has(String(db.timer.taskId)))db.timer=null}
function deleteSelected(){const ids=[...document.querySelectorAll('.ht-check:checked')].map(x=>x.dataset.id),list=(db.tasks||[]).filter(t=>ids.includes(String(t.id)));if(!list.length){toast('حدد المهام أولًا');return}if(!confirm('سيتم حذف '+list.length+' مهمة نهائيًا. تكرار هذه التواريخ لن يعاد إنشاؤه. هل تريد المتابعة؟'))return;remove(list);save();render();toast('تم حذف المهام المحددة')}
function deleteSeries(){const ids=[...document.querySelectorAll('.ht-check:checked')].map(x=>x.dataset.id),chosen=(db.tasks||[]).filter(t=>ids.includes(String(t.id))&&t.recurringId),series=new Set(chosen.map(t=>String(t.recurringId)));if(!series.size){toast('حدد مهمة متكررة أولًا');return}const list=(db.tasks||[]).filter(t=>series.has(String(t.recurringId)));if(!confirm('سيتم حذف '+series.size+' سلسلة متكررة وجميع ظهوراتها ('+list.length+' مهمة). هل تريد المتابعة؟'))return;remove(list,true);save();render();toast('تم حذف السلاسل المتكررة بالكامل')}
const oldRender=window.render;if(typeof oldRender==='function')window.render=function(){const x=oldRender.apply(this,arguments);setTimeout(inject,0);return x};
const oldFilter=window.filterTasks;if(typeof oldFilter==='function')window.filterTasks=function(){const x=oldFilter.apply(this,arguments);setTimeout(inject,0);return x};
const css=document.createElement('style');css.textContent='.ht-time-box,.ht-bulk{border:1px solid var(--line);border-radius:12px;padding:11px;margin-top:9px;background:var(--surface)}.ht-time-box b{font-size:12px}.ht-time-options{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.ht-hours-title{font-size:12px;font-weight:800;margin:14px 0 8px}.ht-hour-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;max-height:330px;overflow:auto;padding:2px}.ht-hour{min-width:0;border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--surface)}.ht-hour.is-busy{background:var(--pale)}.ht-hour.is-selected{outline:2px solid var(--blue)}.ht-hour-label{font-size:12px;direction:ltr;display:block}.ht-hour-names{display:grid;gap:4px;min-height:28px;margin:6px 0}.ht-hour-task{display:grid;gap:1px;font-size:10px;overflow-wrap:anywhere}.ht-hour-task small,.ht-hour-free{font-size:9px;color:var(--muted)}.ht-hour button{width:100%;font:inherit;font-size:9px;padding:5px 2px;border-radius:7px;border:1px solid var(--line);background:var(--surface);color:var(--text)}.ht-hour button:disabled{opacity:.45;cursor:not-allowed}.ht-time-options button{border:1px solid var(--line);background:var(--surface);color:var(--text);border-radius:9px;padding:7px 9px;font:inherit;font-size:11px;cursor:pointer}.ht-time-box small{font-size:11px;color:var(--muted)}.ht-bulk-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}.ht-bulk-head label{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700}.ht-bulk-actions{display:flex;gap:8px;flex-wrap:wrap}.ht-bulk-actions button{font-size:11px;padding:8px 10px}.ht-check{width:17px;height:17px;accent-color:var(--blue);margin-inline:3px}.ht-bulk details{border-top:1px solid var(--line);padding-top:9px;margin-top:10px;font-size:12px}.ht-bulk summary{cursor:pointer;font-weight:700}.btn.danger{background:#fff1f2;color:#be123c;border:1px solid #fecdd3}body.dark .btn.danger{background:#451a24;color:#fecdd3;border-color:#7f1d1d}@media(max-width:700px){.ht-hour-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:420px){.ht-hour-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.ht-bulk-actions{display:grid;grid-template-columns:1fr 1fr}.ht-bulk-actions button{width:100%}}';document.head.appendChild(css);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(inject,0),{once:true});else setTimeout(inject,0);
})();