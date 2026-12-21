/* Hayati Smart Planner & Time Audit — additive, local-first extension */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const todayKey=()=>typeof today==='function'?today():(()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())})();
const dateAdd=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const parseTime=s=>{const m=String(s||'').trim().match(/^(\d{1,2}):(\d{2})$/);if(!m)return null;const h=+m[1],n=+m[2];return h<=23&&n<=59?h*60+n:null};
const clock=n=>pad(Math.floor(n/60))+':'+pad(n%60);
const dateLabel=s=>{try{return new Intl.DateTimeFormat('ar-SA',{weekday:'long',day:'numeric',month:'long'}).format(new Date(s+'T12:00:00'))}catch{return s}};
const uid=()=> 'hp-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
let selectedDate=todayKey(),proposal=[],tick=null;
function ensure(){
 db.settings=db.settings||{};
 if(!db.settings.smartPlannerStart)db.settings.smartPlannerStart='06:00';
 if(!db.settings.smartPlannerEnd)db.settings.smartPlannerEnd='24:00';
 if(db.settings.smartPlannerBuffer===undefined)db.settings.smartPlannerBuffer=10;
 db.timeEntries=Array.isArray(db.timeEntries)?db.timeEntries:[];
 if(db.activeTimeEntry===undefined)db.activeTimeEntry=null;
}
function saveData(){if(typeof save==='function')save()}
function taskDuration(t){
 const work=Math.max(1,Number(t.durationMinutes)||60);
 if(t.useFocusSessions===true){
  const focus=Math.max(1,Number(t.focusMinutes)||30);
  const breaks=Math.max(0,Math.ceil(work/focus)-1);
  return Math.min(1440,work+breaks*Math.max(0,Number(t.breakMinutes??5)));
 }
 return Math.min(1440,work);
}
function blocksFor(date){
 const out=[];
 (db.tasks||[]).filter(t=>t.date===date&&t.time&&!['cancel','missed'].includes(t.status)).forEach(t=>{
  const start=parseTime(t.time);if(start===null)return;
  out.push({id:'task:'+t.id,taskId:t.id,title:t.title||'مهمة',start,end:Math.min(1440,start+taskDuration(t)),kind:'task',fixed:true});
 });
 (db.activities||[]).filter(a=>a.date===date&&a.time).forEach(a=>{
  const start=parseTime(a.time);if(start===null)return;
  const rawEnd=parseTime(a.end),duration=Math.max(1,Number(a.durationMinutes)||60);
  const end=rawEnd!==null&&rawEnd>start?rawEnd:Math.min(1440,start+duration);
  out.push({id:'activity:'+a.id,title:a.title||'نشاط',start,end,kind:'activity',fixed:true});
 });
 return out.filter(x=>x.end>x.start).sort((a,b)=>a.start-b.start||a.end-b.end);
}
function dayGaps(date){
 const parsedStart=parseTime(db.settings.smartPlannerStart);const start=parsedStart===null?360:parsedStart;
 const endRaw=String(db.settings.smartPlannerEnd||'24:00');
 const end=endRaw==='24:00'?1440:parseTime(endRaw);
 if(end===null||end<=start)return [];
 const buffer=Math.max(0,Math.min(60,Number(db.settings.smartPlannerBuffer)||0));
 const busy=blocksFor(date),gaps=[];let cursor=start;
 busy.forEach(b=>{
  if(b.end<=start||b.start>=end)return;
  const s=Math.max(start,b.start),e=Math.min(end,b.end);
  if(s>cursor)gaps.push({start:cursor,end:Math.max(cursor,s-buffer)});
  cursor=Math.max(cursor,e+buffer);
 });
 if(cursor<end)gaps.push({start:cursor,end});
 return gaps.filter(g=>g.end>g.start);
}
function priorityScore(t){
 const p=String(t.priority||'').toLowerCase();
 return (/عاجل|عالية|high|مهم جدًا/.test(p)?0:/متوسطة|medium/.test(p)?1:/منخفضة|low/.test(p)?3:2);
}
function suggest(date){
 ensure();
 const tasks=(db.tasks||[]).filter(t=>t.date===date&&!t.time&&!['done','cancel','missed'].includes(t.status));
 tasks.sort((a,b)=>priorityScore(a)-priorityScore(b)||String(a.dueDate||a.deadlineDate||'9999-12-31').localeCompare(String(b.dueDate||b.deadlineDate||'9999-12-31'))||String(a.title).localeCompare(String(b.title),'ar'));
 let gaps=dayGaps(date).map(g=>({...g})),out=[],notFit=[];
 tasks.forEach(t=>{
  const need=taskDuration(t),idx=gaps.findIndex(g=>g.end-g.start>=need);
  if(idx<0){notFit.push({task:t,need});return}
  const slot=gaps[idx],start=slot.start,end=start+need;
  out.push({task:t,start,end,need,reason:priorityScore(t)===0?'أولوية مرتفعة؛ وُضعت في أول فترة مناسبة.':priorityScore(t)===1?'أولوية متوسطة مع مراعاة المدة المتاحة.':'اقتراح حسب أقرب وقت متاح ومدة المهمة.'});
  slot.start=end+Math.max(0,Number(db.settings.smartPlannerBuffer)||0);
 });
 return {out,notFit,gaps:dayGaps(date),busy:blocksFor(date)};
}
function applyProposal(){
 if(!proposal.length){notify('لا يوجد توزيع مقترح لتطبيقه.');return}
 let changed=0;
 proposal.forEach(x=>{
  const t=(db.tasks||[]).find(y=>String(y.id)===String(x.taskId));
  if(t&&!t.time&&t.date===selectedDate&& !['done','cancel','missed'].includes(t.status)){t.time=clock(x.start);changed++}
 });
 saveData();proposal=[];render();notify('تم تطبيق '+changed+' اقتراحًا. لم تتغير حالات المهام أو بياناتها الأخرى.');
}
function notify(s){if(typeof toast==='function')toast(s);else console.info(s)}
function fmtDuration(ms){const n=Math.max(0,Math.floor(ms/60000)),h=Math.floor(n/60),m=n%60;return h?h+' س '+m+' د':m+' دقيقة'}
function timelineHtml(date){
 const b=blocksFor(date),g=dayGaps(date),start=parseTime(db.settings.smartPlannerStart)||360,end=db.settings.smartPlannerEnd==='24:00'?1440:(parseTime(db.settings.smartPlannerEnd)||1440);
 const rows=[];
 b.forEach(x=>rows.push({start:x.start,end:x.end,title:x.title,kind:x.kind,meta:clock(x.start)+' – '+clock(x.end)}));
 g.forEach(x=>rows.push({start:x.start,end:x.end,title:'وقت متاح',kind:'free',meta:clock(x.start)+' – '+clock(x.end)+' · '+fmtDuration((x.end-x.start)*60000)}));
 rows.sort((a,b)=>a.start-b.start);
 const now=new Date(),nowMin=now.getHours()*60+now.getMinutes(),nowText=date===todayKey()&&nowMin>=start&&nowMin<=end?'<div class="hp-now-line"><b>الآن · '+clock(nowMin)+'</b></div>':'';
 return '<div class="hp-timeline">'+nowText+(rows.map(x=>'<div class="hp-time-row '+(x.kind==='free'?'is-free':'is-busy')+'"><div class="hp-time-label">'+x.meta+'</div><div class="hp-time-mark"></div><div class="hp-time-content"><b>'+esc(x.title)+'</b><small>'+(x.kind==='free'?'يمكن استغلال هذه الفترة':x.kind==='task'?'مهمة مجدولة':'التزام / نشاط')+'</small></div></div>').join('')||'<div class="hp-empty">لا توجد عناصر مجدولة في هذا النطاق. أضف المهام أو الالتزامات لعرض الفترات المتاحة.</div>')+'</div>';
}
function plannerPage(){
 ensure();
 const date=selectedDate;
 const result=suggest(date);
 const unscheduled=(db.tasks||[]).filter(t=>t.date===date&&!t.time&&!['done','cancel','missed'].includes(t.status));
 const proposed=proposal.filter(x=>x.date===date);
 const preview=proposed.length?'<section class="card hp-panel"><div class="hp-heading"><h3>التوزيع المقترح</h3><span class="hp-tag">لم يُطبّق بعد</span></div>'+proposed.map(x=>'<div class="hp-suggestion"><div><b>'+esc(x.title)+'</b><small>'+clock(x.start)+' – '+clock(x.end)+' · '+x.need+' دقيقة</small><p>'+esc(x.reason)+'</p></div></div>').join('')+'<div class="hp-actions"><button class="btn" onclick="hayatiApplySmartPlan()">تطبيق التوزيع المقترح</button><button class="btn secondary" onclick="hayatiResetSmartPlan()">إعادة ضبط التوزيع</button></div></section>':'';
 const missed=result.notFit.length?'<section class="card hp-panel"><h3>مهام لم تتسع لها الفترات المتاحة</h3>'+result.notFit.map(x=>'<div class="hp-suggestion"><b>'+esc(x.task.title)+'</b><small>تحتاج '+x.need+' دقيقة</small><p>لم يتم العثور على فترة متصلة تكفي مدة المهمة ضمن ساعات التخطيط المحددة. لم يتم حذفها أو تغيير موعدها.</p></div>').join('')+'</section>':'';
 return '<div class="hp-page"><div class="hp-page-head"><div><span class="hp-eyebrow">SMART DAILY PLANNER</span><h1>المخطط الذكي لليوم</h1><p>اكتشف الفترات المتاحة ووزّع مهامك دون تغيير أي موعد قبل موافقتك.</p></div><div class="hp-date"><label for="hpPlanDate">اليوم</label><input id="hpPlanDate" type="date" value="'+date+'" onchange="hayatiSelectPlanDate(this.value)"></div></div>'+
 '<div class="hp-stats"><div class="card"><small>المهام غير المجدولة</small><b>'+unscheduled.length+'</b></div><div class="card"><small>الفترات المتاحة</small><b>'+result.gaps.length+'</b></div><div class="card"><small>الوقت المتاح</small><b>'+fmtDuration(result.gaps.reduce((n,g)=>n+(g.end-g.start)*60000,0))+'</b></div></div>'+
 '<section class="card hp-panel"><div class="hp-heading"><div><h3>إعدادات نطاق اليوم</h3><p>حدّد وقت بداية التخطيط ونهايته، مع ترك فاصل بين الالتزامات.</p></div></div><div class="hp-settings"><label>بداية اليوم<input type="time" value="'+esc(db.settings.smartPlannerStart)+'" onchange="hayatiSetPlannerSetting(\'smartPlannerStart\',this.value)"></label><label>نهاية اليوم<input type="time" value="'+(db.settings.smartPlannerEnd==='24:00'?'23:59':esc(db.settings.smartPlannerEnd))+'" onchange="hayatiSetPlannerSetting(\'smartPlannerEnd\',this.value)"><small>اختر 23:59 لتمثيل نهاية اليوم.</small></label><label>فاصل الانتقال<select onchange="hayatiSetPlannerSetting(\'smartPlannerBuffer\',this.value)">'+[0,5,10,15,20,30].map(n=>'<option value="'+n+'" '+(Number(db.settings.smartPlannerBuffer)===n?'selected':'')+'>'+n+' دقيقة</option>').join('')+'</select></label></div><div class="hp-actions"><button class="btn" onclick="hayatiSuggestSmartPlan()">اقترح جدول اليوم</button><button class="btn secondary" onclick="go(\'timeaudit\')">أين ذهب وقتي؟</button></div></section>'+
 '<section class="card hp-panel"><div class="hp-heading"><div><h3>الخط الزمني</h3><p>'+dateLabel(date)+' · يشمل المهام والأنشطة المسجلة والفترات الفارغة.</p></div></div>'+timelineHtml(date)+'</section>'+preview+missed+
 '<section class="card hp-panel"><div class="hp-heading"><h3>المهام التي تنتظر التوزيع</h3><span class="hp-tag">'+unscheduled.length+' مهمة</span></div>'+(unscheduled.length?unscheduled.map(t=>'<div class="hp-suggestion"><div><b>'+esc(t.title)+'</b><small>'+(Number(t.durationMinutes)||60)+' دقيقة · '+esc(t.priority||'أولوية عادية')+'</small></div><button class="btn secondary" onclick="openForm(\'task\',\''+t.id+'\')">تعديل</button></div>').join(''):'<p class="muted">لا توجد مهام غير مجدولة في هذا اليوم.</p>')+'</section></div>';
}
function selectDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return;selectedDate=s;proposal=[];render()}
function setSetting(k,v){ensure();if(k==='smartPlannerStart'||k==='smartPlannerEnd'){if(!parseTime(v))return}if(k==='smartPlannerBuffer')v=Math.max(0,Math.min(60,Number(v)||0));db.settings[k]=v;saveData();render()}
function suggestForSelected(){
 const r=suggest(selectedDate);
 proposal=r.out.map(x=>({taskId:x.task.id,title:x.task.title,date:selectedDate,start:x.start,end:x.end,need:x.need,reason:x.reason}));
 render();
 if(!proposal.length)notify(r.notFit.length?'لم نجد توزيعًا مناسبًا للمهام ضمن الوقت المتاح.':'لا توجد مهام غير مجدولة تحتاج إلى توزيع.');
}
function timeAuditPage(){
 ensure();
 const date=selectedDate,entries=db.timeEntries.filter(x=>x.date===date).sort((a,b)=>Number(a.startAt)-Number(b.startAt));
 const sessions=(db.focusSessions||[]).filter(x=>x.date===date);
 const focusMinutes=sessions.reduce((n,x)=>n+Math.max(0,Number(x.minutes)||0),0);
 const manualMinutes=entries.reduce((n,x)=>n+Math.max(0,Number(x.durationMs)||0)/60000,0);
 const byCat={};entries.forEach(x=>byCat[x.category||'غير مصنف']=(byCat[x.category||'غير مصنف']||0)+Math.max(0,Number(x.durationMs)||0)/60000);
 sessions.forEach(x=>{const t=(db.tasks||[]).find(y=>String(y.id)===String(x.taskId));const c=t?.category||'تركيز';byCat[c]=(byCat[c]||0)+Math.max(0,Number(x.minutes)||0)});
 const planned=(db.tasks||[]).filter(t=>t.date===date&&t.status!=='cancel').reduce((n,t)=>n+Math.max(0,Number(t.durationMinutes)||0),0);
 const recordedRanges=entries.filter(x=>Number(x.startAt)>0&&Number(x.endAt)>Number(x.startAt)).map(x=>[Number(x.startAt),Number(x.endAt)]).sort((a,b)=>a[0]-b[0]);let untrackedMs=0;const dayStart=new Date(date+'T06:00:00').getTime(),dayEnd=new Date(date+'T23:59:59').getTime();let cursor=dayStart;recordedRanges.forEach(r=>{const s=Math.max(dayStart,r[0]),e=Math.min(dayEnd,r[1]);if(s>cursor)untrackedMs+=s-cursor;cursor=Math.max(cursor,e)});if(cursor<dayEnd)untrackedMs+=dayEnd-cursor;
 const active=db.activeTimeEntry;
 const activeCard=active?'<div class="hp-active"><div><span class="hp-tag">'+(active.status==='paused'?'متوقف مؤقتًا':'تسجيل جارٍ')+'</span><h3>'+esc(active.title)+'</h3><p>'+(active.category?esc(active.category)+' · ':'')+(active.taskId?'مرتبط بمهمة':'نشاط مستقل')+'</p><b id="hpRunningClock">'+fmtDuration(elapsed(active))+'</b></div><div class="hp-actions">'+(active.status==='paused'?'<button class="btn" onclick="hayatiResumeTime()">استكمال</button>':'<button class="btn secondary" onclick="hayatiPauseTime()">إيقاف مؤقت</button>')+'<button class="btn" onclick="hayatiStopTime()">إنهاء وتسجيل</button></div></div>':'';
 const taskOptions=(db.tasks||[]).filter(t=>t.date===date&&!['done','cancel','missed'].includes(t.status)).map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>').join('');
 return '<div class="hp-page"><div class="hp-page-head"><div><span class="hp-eyebrow">TIME AUDIT</span><h1>أين ذهب وقتي؟</h1><p>سجّل وقت الأنشطة والمهام، وقارن بين المخطط والوقت المسجل فعليًا.</p></div><div class="hp-date"><label for="hpAuditDate">اليوم</label><input id="hpAuditDate" type="date" value="'+date+'" onchange="hayatiSelectPlanDate(this.value)"></div></div>'+
 '<div class="hp-stats"><div class="card"><small>وقت التركيز المكتمل</small><b>'+fmtDuration(focusMinutes*60000)+'</b></div><div class="card"><small>الوقت المسجل يدويًا</small><b>'+fmtDuration(manualMinutes*60000)+'</b></div><div class="card"><small>الوقت المخطط للمهام</small><b>'+fmtDuration(planned*60000)+'</b></div><div class="card"><small>فترات بلا تسجيل يدوي</small><b>'+fmtDuration(untrackedMs)+'</b><small>ليست بالضرورة وقتًا ضائعًا</small></div></div>'+activeCard+
 '<section class="card hp-panel"><h3>بدء تسجيل نشاط</h3><form class="hp-track-form" onsubmit="hayatiStartTime(event)"><label>اسم النشاط<input name="title" maxlength="100" placeholder="مثال: مذاكرة الرياضيات" required></label><label>التصنيف<select name="category"><option>تعلم</option><option>عمل</option><option>عبادات</option><option>راحة</option><option>غير مصنف</option></select></label><label>ربط بمهمة (اختياري)<select name="taskId"><option value="">نشاط مستقل</option>'+taskOptions+'</select></label><button class="btn">ابدأ التسجيل</button></form><p class="muted small">يستمر التسجيل بعد تحديث الصفحة، ويمكن إيقافه مؤقتًا أو إنهاؤه لاحقًا. لا يُحسب الوقت غير المسجل على أنه وقت ضائع.</p></section>'+
 '<section class="card hp-panel"><h3>إضافة وقت سابق يدويًا</h3><form class="hp-track-form" onsubmit="hayatiAddManualTime(event)"><label>اسم النشاط<input name="title" maxlength="100" required></label><label>التصنيف<select name="category"><option>تعلم</option><option>عمل</option><option>عبادات</option><option>راحة</option><option>غير مصنف</option></select></label><label>المدة بالدقائق<input name="minutes" type="number" min="1" max="1440" value="30" required></label><button class="btn secondary">حفظ النشاط</button></form></section>'+
 '<section class="card hp-panel"><h3>توزيع الوقت المسجل</h3>'+(Object.keys(byCat).length?Object.entries(byCat).map(([k,v])=>'<div class="hp-suggestion"><b>'+esc(k)+'</b><strong>'+fmtDuration(v*60000)+'</strong></div>').join(''):'<p class="muted">لا توجد سجلات كافية لهذا اليوم.</p>')+'</section>'+
 '<section class="card hp-panel"><h3>سجل الأنشطة اليدوي</h3>'+(entries.length?entries.map(x=>'<div class="hp-suggestion"><div><b>'+esc(x.title)+'</b><small>'+esc(x.category||'غير مصنف')+' · '+new Date(x.startAt).toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'})+' – '+(x.endAt?new Date(x.endAt).toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'}):'')+'</small></div><strong>'+fmtDuration(x.durationMs)+'</strong><button class="icon-btn" onclick="hayatiDeleteTimeEntry(\''+x.id+'\')">×</button></div>').join(''):'<p class="muted">لم تسجل أنشطة يدوية بعد.</p>')+'</section></div>';
}
function elapsed(x){return Math.max(0,Number(x.elapsedMs)||0)+(x.status==='running'&&x.segmentStartedAt?Date.now()-Number(x.segmentStartedAt):0)}
function tickAudit(){
 const el=$('#hpRunningClock'),a=db.activeTimeEntry;
 if(el&&a)el.textContent=fmtDuration(elapsed(a));
}
window.hayatiSelectPlanDate=selectDate;
window.hayatiSetPlannerSetting=setSetting;
window.hayatiSuggestSmartPlan=suggestForSelected;
window.hayatiApplySmartPlan=applyProposal;
window.hayatiResetSmartPlan=function(){proposal=[];render()};
window.hayatiStartTime=function(e){
 e.preventDefault();ensure();
 if(db.activeTimeEntry){notify('يوجد تسجيل وقت مفتوح. أنهِه أو أوقفه مؤقتًا أولًا.');return}
 const f=new FormData(e.target),title=String(f.get('title')||'').trim();if(!title)return;
 const taskId=String(f.get('taskId')||'')||null,task=taskId?(db.tasks||[]).find(t=>String(t.id)===taskId):null;
 if(task&&['done','cancel','missed'].includes(task.status)){notify('لا يمكن بدء تسجيل وقت لمهمة مكتملة أو ملغاة أو فائتة.');return}
 const now=Date.now(),d=new Date(now);
 db.activeTimeEntry={id:uid(),title:task?.title||title,category:String(f.get('category')||task?.category||'غير مصنف'),taskId:task?.id||null,date:todayKey(),status:'running',startedAt:now,segmentStartedAt:now,elapsedMs:0};
 saveData();render();
};
window.hayatiPauseTime=function(){const a=db.activeTimeEntry;if(!a||a.status!=='running')return;a.elapsedMs=elapsed(a);a.status='paused';a.segmentStartedAt=null;saveData();render()};
window.hayatiResumeTime=function(){const a=db.activeTimeEntry;if(!a||a.status!=='paused')return;a.status='running';a.segmentStartedAt=Date.now();saveData();render()};
window.hayatiStopTime=function(){
 const a=db.activeTimeEntry;if(!a)return;
 const end=Date.now(),duration=elapsed(a);
 if(duration<1000){notify('مدة التسجيل قصيرة جدًا ولم تُحفظ.');return}
 db.timeEntries=db.timeEntries||[];
 db.timeEntries.push({id:a.id,date:a.date,title:a.title,category:a.category,taskId:a.taskId,startAt:a.startedAt,endAt:end,durationMs:duration,source:'manual'});
 db.activeTimeEntry=null;saveData();render();notify('تم حفظ '+fmtDuration(duration)+' في سجل الوقت.');
};
window.hayatiAddManualTime=function(e){
 e.preventDefault();ensure();const f=new FormData(e.target),title=String(f.get('title')||'').trim(),minutes=Math.max(1,Math.min(1440,Number(f.get('minutes'))||0));if(!title||!minutes)return;
 const now=Date.now();db.timeEntries.push({id:uid(),date:selectedDate,title,category:String(f.get('category')||'غير مصنف'),taskId:null,startAt:now-minutes*60000,endAt:now,durationMs:minutes*60000,source:'manual'});
 saveData();render();notify('تمت إضافة النشاط إلى سجل الوقت.');
};
window.hayatiDeleteTimeEntry=function(id){const i=db.timeEntries.findIndex(x=>String(x.id)===String(id));if(i<0)return;if(!confirm('حذف سجل الوقت هذا؟'))return;db.timeEntries.splice(i,1);saveData();render()};
window.hayatiSmartPlannerTest={suggest,dayGaps,blocksFor,taskDuration,parseTime};
function styles(){
 if($('#hayati-smart-planner-style'))return;
 const st=document.createElement('style');st.id='hayati-smart-planner-style';
 st.textContent='.hp-page{display:grid;gap:16px}.hp-page-head{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;flex-wrap:wrap}.hp-page-head h1{font-size:clamp(23px,3vw,30px);margin:5px 0}.hp-page-head p,.hp-panel p{color:var(--muted);line-height:1.8;margin:4px 0}.hp-eyebrow{font-size:10px;letter-spacing:.1em;color:var(--blue);font-weight:800}.hp-date{display:grid;gap:5px;min-width:170px}.hp-date input,.hp-settings input,.hp-settings select,.hp-track-form input,.hp-track-form select{padding:10px;border:1px solid var(--line);border-radius:11px;background:var(--surface);color:var(--text);font:inherit;min-width:0}.hp-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.hp-stats .card{display:grid;gap:5px;padding:15px}.hp-stats small,.hp-suggestion small{color:var(--muted)}.hp-stats b{font-size:22px}.hp-panel{padding:18px}.hp-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.hp-heading h3,.hp-panel h3{margin:0 0 6px}.hp-tag{font-size:11px;border-radius:20px;padding:5px 9px;background:var(--pale);color:var(--blue)}.hp-settings{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}.hp-settings label,.hp-track-form label{display:grid;gap:6px;font-size:12px;color:var(--muted)}.hp-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.hp-timeline{display:grid;gap:0;margin-top:14px}.hp-time-row{display:grid;grid-template-columns:115px 14px minmax(0,1fr);gap:10px;align-items:stretch;min-height:62px}.hp-time-label{font-size:12px;color:var(--muted);padding:10px 0}.hp-time-mark{position:relative;border-right:2px solid var(--line)}.hp-time-mark:before{content:\"\";position:absolute;right:-6px;top:15px;width:10px;height:10px;border-radius:50%;background:var(--blue)}.is-free .hp-time-mark:before{background:#16a34a}.hp-time-content{padding:8px 12px;margin:3px 0;border-radius:12px;background:var(--surface);border:1px solid var(--line);display:grid;gap:3px}.is-free .hp-time-content{background:color-mix(in srgb,#16a34a 7%,var(--surface));border-color:color-mix(in srgb,#16a34a 25%,var(--line))}.hp-time-content small{color:var(--muted)}.hp-now-line{padding:8px;color:var(--blue);font-size:12px}.hp-suggestion{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.hp-suggestion:last-child{border-bottom:0}.hp-suggestion>div{min-width:0;display:grid;gap:4px}.hp-suggestion p{font-size:12px;margin:0}.hp-empty{padding:18px;color:var(--muted);text-align:center}.hp-active{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:18px;border:1px solid #93c5fd;border-radius:16px;background:var(--pale)}.hp-active h3{margin:8px 0}.hp-active>b,.hp-active b{font-size:23px;font-variant-numeric:tabular-nums}.hp-track-form{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:end;margin-top:12px}.hp-track-form button{min-height:44px}@media(max-width:700px){.hp-stats{grid-template-columns:1fr 1fr}.hp-settings,.hp-track-form{grid-template-columns:1fr}.hp-time-row{grid-template-columns:92px 12px minmax(0,1fr);gap:7px}.hp-panel{padding:14px}.hp-suggestion{align-items:flex-start;flex-wrap:wrap}}';
 document.head.appendChild(st);
}
function installNav(){
 const nav=$('#nav');if(!nav)return;
 [['smartplanner','◷','المخطط الذكي'],['timeaudit','◴','أين ذهب وقتي؟']].forEach(x=>{
  if(nav.querySelector('[data-page="'+x[0]+'"]'))return;
  const b=document.createElement('button');b.type='button';b.dataset.page=x[0];b.innerHTML='<span class="ico">'+x[1]+'</span>'+x[2];
  const anchor=nav.querySelector('[data-page="planner"]');if(anchor&&anchor.nextSibling)anchor.parentNode.insertBefore(b,anchor.nextSibling);else nav.appendChild(b);
 });
}
const baseRender=window.render;
window.render=function(){
 if(page==='smartplanner'){$('#view').innerHTML=plannerPage();return}
 if(page==='timeaudit'){$('#view').innerHTML=timeAuditPage();tickAudit();return}
 baseRender();
};
const baseGo=window.go;
window.go=function(p){
 baseGo(p);
 if(p==='smartplanner'||p==='timeaudit'){
  if(p==='smartplanner')$('#topTitle').textContent='المخطط الذكي';
  else $('#topTitle').textContent='أين ذهب وقتي؟';
  installNav();
 }
};
function init(){
 ensure();styles();installNav();
 if(!tick)tick=setInterval(tickAudit,1000);
 if(db.activeTimeEntry&&db.activeTimeEntry.status==='running'&&!db.activeTimeEntry.segmentStartedAt){db.activeTimeEntry.segmentStartedAt=Date.now();saveData()}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();