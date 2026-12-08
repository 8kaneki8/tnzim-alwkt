/* HAYATI v2 — progressive enhancement layer */
(function(){
'use strict';
/* A previous adhkar focus session must never hide the app shell on startup. */
document.body.classList.remove('adhkar-focus-mode');
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const navItems=[['dashboard','⌂','الرئيسية'],['planner','◷','جدول اليوم'],['tasks','☑','كل المهام'],['calendar','▦','التقويم'],['analytics','▥','التقارير والإنجازات'],['personal','♡','المتابعة الشخصية'],['quran','۞','القرآن والحفظ'],['adhkar','☾','الأذكار'],['settings','⚙','الإعدادات']];
const titles={dashboard:'الرئيسية',planner:'جدول اليوم',tasks:'كل المهام',calendar:'التقويم',analytics:'التقارير والإنجازات',personal:'المتابعة الشخصية',quran:'القرآن والحفظ',adhkar:'الأذكار',settings:'الإعدادات'};
const style=document.createElement('style');
style.id='hayati-v2-style';
style.textContent=':root{--motion-fast:160ms}body{font-family:Cairo,sans-serif}#view{animation:hayatiIn .22s ease both}@keyframes hayatiIn{from{opacity:.35;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}#nav button,.card,.btn,.icon-btn,.task-row{transition:all var(--motion-fast) ease}.favorite-btn{border:1px solid var(--line);background:var(--surface);color:#d69e16;border-radius:10px;width:34px;height:34px;font-size:18px}.favorite-btn.is-favorite{background:#fff7d6;border-color:#f4d36b}body.dark .favorite-btn.is-favorite{background:#453a19;color:#ffdb70}.task-tools{display:grid;grid-template-columns:minmax(180px,1.5fr) repeat(3,minmax(110px,1fr));gap:9px;margin:14px 0}.task-tools input,.task-tools select{min-width:0;padding:10px;border:1px solid var(--line);border-radius:11px;background:var(--surface);color:var(--text);font:inherit;font-size:12px}.report-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px;margin-top:16px}.chart-card{min-width:0;min-height:300px}.chart-card canvas{width:100%!important;max-height:260px}.personal-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}.personal-link{display:flex;align-items:center;gap:12px;text-align:right;width:100%;border:1px solid var(--line);border-radius:14px;padding:15px;background:var(--surface);color:var(--text)}.personal-link:hover{border-color:var(--blue);transform:translateY(-2px)}.quick-shortcuts{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.settings-line{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}@media(max-width:850px){.task-tools,.report-grid{grid-template-columns:1fr 1fr}}@media(max-width:520px){.task-tools,.personal-grid,.report-grid{grid-template-columns:1fr}.chart-card{min-height:260px}}@media(prefers-reduced-motion:reduce){#view{animation:none!important}.personal-link:hover{transform:none!important}}';
document.head.appendChild(style);
function rebuildNav(){const n=$('#nav');if(!n)return;n.innerHTML=navItems.map(x=>'<button type="button" data-page="'+x[0]+'"><span class="ico">'+x[1]+'</span>'+x[2]+'</button>').join('')}
function activeNav(){document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page))}
const priorGo=window.go;
window.go=function(p,fromPop){
 if(!fromPop&&location.hash!=='#'+p){try{history.pushState({page:p},'','#'+p)}catch{}}
 priorGo(p);
 if(titles[p])$('#topTitle').textContent=titles[p];
 activeNav();
};
window.addEventListener('popstate',()=>{const p=(location.hash||'').slice(1);if(titles[p]||['focus','routine','achievements','weekly','daily','habits','goals','worship','quran','review'].includes(p))window.go(p,true)});
rebuildNav();
/* Always open the app on the dashboard; in-app navigation remains hash-aware. */
 document.body.classList.remove('adhkar-focus-mode');
 page='dashboard';
 try{history.replaceState({page:'dashboard'},'','#dashboard')}catch{}
function favorites(){return db.tasks.filter(t=>t.favorite===true&&t.status!=='cancel')}
window.toggleFavoriteTask=function(id){const t=db.tasks.find(x=>x.id===id);if(!t)return;t.favorite=!t.favorite;save();render();toast(t.favorite?'أضيفت إلى المفضلة':'أزيلت من المفضلة')};
function taskRows(list){
 if(!list.length)return empty('لا توجد مهام مطابقة.');
 return '<div class="task-list">'+list.map(t=>'<div class="task-row"><input type="checkbox" class="check hayati-task-select" aria-label="تحديد '+esc(t.title)+'" '+((window.hayatiSelectedTaskIds||[]).includes(String(t.id))?'checked':'')+' onchange="toggleHayatiTaskSelection(\''+String(t.id).replace(/'/g,'')+'\',this.checked)"><div class="task-title '+(t.status==='done'?'done':'')+'">'+esc(t.title)+'<div class="muted small">'+(t.date||today())+(t.time?' · '+esc(t.time):'')+(t.priority?' · '+esc(t.priority):'')+'</div></div><span class="pill">'+esc(t.category||'غير مصنف')+'</span><span class="pill">'+esc(window.taskStatus(t))+'</span><div class="task-result-actions"><button type="button" class="task-result-btn is-done '+(t.status==='done'?'selected':'')+'" aria-label="تحديد مكتملة" title="صح - أنجزت المهمة" onclick="setTaskResult(\''+t.id+'\',\'done\')">✓</button><button type="button" class="task-result-btn is-missed '+(t.status==='missed'?'selected':'')+'" aria-label="تحديد غير مكتملة" title="غلط - لم أنجز المهمة" onclick="setTaskResult(\''+t.id+'\',\'missed\')">✕</button></div><button type="button" class="favorite-btn '+(t.favorite?'is-favorite':'')+'" title="المفضلة" onclick="toggleFavoriteTask(\''+t.id+'\')">'+(t.favorite?'★':'☆')+'</button><button type="button" class="icon-btn" title="تعديل" aria-label="تعديل المهمة" onclick="openForm(\'task\',\''+t.id+'\')">✎</button>'+'<button type="button" class="icon-btn" title="حذف المهمة" aria-label="حذف المهمة" onclick="deleteTaskPrompt(\''+t.id+'\')">×</button></div>').join('')+'</div>';
}
function tasksView(){
 window.hayatiOnlyToday=true;
 window.hayatiTaskLimit=Number.MAX_SAFE_INTEGER;
 const all=db.tasks.filter(t=>t.status!=='cancel'),q=window.hayatiQ||'',st=window.hayatiStatus||'all',cat=window.hayatiCat||'all',pri=window.hayatiPri||'all';
 const cats=[...new Set(all.map(t=>t.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
 const opts=a=>a.map(x=>'<option value="'+esc(x[0])+'" '+((x[0]===st||x[0]===cat||x[0]===pri)?'selected':'')+'>'+esc(x[1])+'</option>').join('');
 const filtered=all.filter(t=>t.date===today()&&(!q||[t.title,t.notes,t.category,t.date].join(' ').toLocaleLowerCase('ar').includes(q.toLocaleLowerCase('ar')))&&(st==='all'||(st==='favorite'?t.favorite===true:t.status===st))&&(cat==='all'||t.category===cat)&&(pri==='all'||t.priority===pri)).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.time||'').localeCompare(b.time||''));const visible=filtered.slice(0,window.hayatiTaskLimit||50);
 return head('ابحث عن أي مهمة وصفّ النتائج حسب الحالة والتصنيف والأولوية.','<button class="btn" onclick="openQuickAdd()">＋ إضافة سريعة</button>')+'<div class="card" style="margin-top:16px"><div class="task-tools"><input id="hayatiQ" type="search" placeholder="ابحث عن مهمة..." value="'+esc(q)+'" oninput="window.hayatiQ=this.value;renderTaskFilterResults()"><select id="hayatiStatus" onchange="window.hayatiStatus=this.value;renderTaskFilterResults()">'+[['all','كل الحالات'],['todo','لم تبدأ'],['doing','قيد التنفيذ'],['done','مكتملة'],['missed','لم تُنجز'],['later','مؤجلة'],['favorite','المفضلة ★']].map(x=>'<option value="'+x[0]+'" '+(x[0]===st?'selected':'')+'>'+x[1]+'</option>').join('')+'</select><select id="hayatiCat" onchange="window.hayatiCat=this.value;renderTaskFilterResults()">'+[['all','كل التصنيفات'],...cats.map(x=>[x,x])].map(x=>'<option value="'+esc(x[0])+'" '+(x[0]===cat?'selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select><select id="hayatiPri" onchange="window.hayatiPri=this.value;renderTaskFilterResults()">'+[['all','كل الأولويات'],['عادية','عادية'],['مهمة','مهمة'],['عاجلة','عاجلة']].map(x=>'<option value="'+x[0]+'" '+(x[0]===pri?'selected':'')+'>'+x[1]+'</option>').join('')+'</select></div><div class="row between" style="gap:10px;flex-wrap:wrap"><span class="muted small" id="hayatiCount">'+filtered.length+' مهمة فريدة</span><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ghost" type="button" onclick="selectVisibleHayatiTasks()">تحديد الظاهر</button><button class="btn ghost" type="button" onclick="clearHayatiTaskSelection()">إلغاء التحديد</button><button class="btn secondary" type="button" id="hayatiBulkDelete" onclick="deleteSelectedHayatiTasks()">حذف المحدد ('+(window.hayatiSelectedTaskIds||[]).length+')</button><button class="btn ghost" onclick="resetHayatiFilters()">مسح الفلاتر</button></div></div><div id="hayatiTaskRows" style="margin-top:10px">'+taskRows(visible)+'</div>'+(filtered.length>visible.length?'<button class="btn secondary" style="margin-top:12px" onclick="loadMoreHayatiTasks()">تحميل المزيد ('+(filtered.length-visible.length)+')</button>':'')+'</div>';
}
window.renderTaskFilterResults=function(){
 const host=$('#hayatiTaskRows');if(!host)return;
 const all=db.tasks.filter(t=>t.status!=='cancel'),q=(window.hayatiQ||'').toLocaleLowerCase('ar'),st=window.hayatiStatus||'all',cat=window.hayatiCat||'all',pri=window.hayatiPri||'all';
 const list=all.filter(t=>t.date===today()&&(!q||[t.title,t.notes,t.category,t.date].join(' ').toLocaleLowerCase('ar').includes(q))&&(st==='all'||(st==='favorite'?t.favorite===true:t.status===st))&&(cat==='all'||t.category===cat)&&(pri==='all'||t.priority===pri));
 const limit=window.hayatiTaskLimit||50;host.innerHTML=(window.hayatiOnlyToday?'<div class="notice" style="margin-bottom:10px">تعرض الآن مهام اليوم فقط.</div>':'')+taskRows(list.slice(0,limit))+(list.length>limit?'<button class="btn secondary" style="margin-top:12px" onclick="loadMoreHayatiTasks()">تحميل المزيد ('+(list.length-limit)+')</button>':'');$('#hayatiCount').textContent=list.length+' مهمة'+(window.hayatiOnlyToday?' اليوم':' فريدة');const del=$('#hayatiBulkDelete');if(del)del.textContent='حذف المحدد ('+(window.hayatiSelectedTaskIds||[]).length+')';
};
window.hayatiSelectedTaskIds=window.hayatiSelectedTaskIds||[];
window.toggleHayatiTaskSelection=function(id,checked){const set=new Set(window.hayatiSelectedTaskIds.map(String));if(checked)set.add(String(id));else set.delete(String(id));window.hayatiSelectedTaskIds=[...set];const del=$('#hayatiBulkDelete');if(del)del.textContent='حذف المحدد ('+set.size+')'};
window.selectVisibleHayatiTasks=function(){const all=db.tasks.filter(t=>t.status!=='cancel'),q=(window.hayatiQ||'').toLocaleLowerCase('ar'),st=window.hayatiStatus||'all',cat=window.hayatiCat||'all',pri=window.hayatiPri||'all',limit=window.hayatiTaskLimit||50;const list=all.filter(t=>(!window.hayatiOnlyToday||t.date===today())&&(!q||[t.title,t.notes,t.category,t.date].join(' ').toLocaleLowerCase('ar').includes(q))&&(st==='all'||(st==='favorite'?t.favorite===true:t.status===st))&&(cat==='all'||t.category===cat)&&(pri==='all'||t.priority===pri)).slice(0,limit);window.hayatiSelectedTaskIds=[...new Set([...window.hayatiSelectedTaskIds,...list.map(t=>String(t.id))])];renderTaskFilterResults()};
window.clearHayatiTaskSelection=function(){window.hayatiSelectedTaskIds=[];renderTaskFilterResults()};
window.deleteSelectedHayatiTasks=function(){const ids=new Set((window.hayatiSelectedTaskIds||[]).map(String));const selected=db.tasks.filter(t=>ids.has(String(t.id)));if(!selected.length){toast('حدد المهام التي تريد حذفها أولاً');return}if(!confirm('سيتم حذف '+selected.length+' مهمة محددة فقط. المهام المتكررة ستُحذف من التواريخ المحددة فقط مع استمرار تكرارها في الأيام الأخرى. هل تريد المتابعة؟'))return;try{const key='lifeos_ar_backup_before_task_delete_v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(db))}catch(e){toast('لم يتم الحذف لأن النسخة الاحتياطية لم تُحفظ.');return}selected.forEach(t=>{if(t.recurringId){const r=(db.recurringTasks||[]).find(x=>String(x.id)===String(t.recurringId));if(r){r.skipDates=Array.isArray(r.skipDates)?r.skipDates:[];if(t.date&&!r.skipDates.includes(t.date))r.skipDates.push(t.date)}}if(db.timer&&String(db.timer.taskId)===String(t.id))db.timer=null});db.tasks=db.tasks.filter(t=>!ids.has(String(t.id)));window.hayatiSelectedTaskIds=[];save();render();toast('تم حذف '+selected.length+' مهمة محددة مع حفظ نسخة احتياطية')};
window.loadMoreHayatiTasks=function(){window.hayatiOnlyToday=true;window.hayatiTaskLimit=Number.MAX_SAFE_INTEGER;renderTaskFilterResults()};window.resetHayatiFilters=function(){window.hayatiQ='';window.hayatiStatus='all';window.hayatiCat='all';window.hayatiPri='all';window.hayatiOnlyToday=true;window.hayatiTaskLimit=Number.MAX_SAFE_INTEGER;render()};
function openQuickAdd(){
 $('#modalRoot').innerHTML='<div class="modal-wrap" onclick="if(event.target===this)closeModal()"><form class="modal" onsubmit="saveQuickTask(event)"><h3>إضافة مهمة سريعة</h3><p class="muted small">أضف المهمة في ثوانٍ، ويمكنك استكمال التفاصيل لاحقًا.</p><div class="field"><label>اسم المهمة</label><input name="title" maxlength="120" required placeholder="ماذا تريد أن تنجز؟"></div><div class="form-grid"><div class="field"><label>التاريخ</label><input name="date" type="date" value="'+today()+'" required></div><div class="field"><label>الوقت اختياري</label><input name="time" type="time"></div><div class="field"><label>التصنيف اختياري</label><input name="category" maxlength="40"></div><div class="field"><label>المدة بالدقائق</label><input name="durationMinutes" type="number" min="1" max="1440" value="60" required></div></div><div class="field" style="margin-top:8px;padding:12px;border:1px solid var(--line);border-radius:12px"><label style="display:flex;align-items:center;gap:9px;cursor:pointer"><input type="checkbox" name="useFocusSessions" onchange="toggleQuickSessions(this.checked)" style="width:18px;height:18px;accent-color:var(--blue)"> تفعيل جلسات التركيز والاستراحات (اختياري)</label><p class="muted small" style="margin:6px 0 0">اتركه غير محدد للمهام المتواصلة مثل الرياضة والمشاوير.</p></div><div id="quickSessionOptions" class="form-grid hidden"><div class="field"><label>مدة جلسة التركيز بالدقائق</label><input name="focusMinutes" type="number" min="1" max="240" value="30"></div><div class="field"><label>مدة الاستراحة بالدقائق</label><input name="breakMinutes" type="number" min="0" max="60" value="5"></div></div><div class="modal-actions"><button class="btn">إضافة المهمة</button><button type="button" class="btn ghost" onclick="closeModal()">إلغاء</button></div></form></div>';
 setTimeout(()=>$('#modalRoot input[name="title"]')?.focus(),20);
}
window.openQuickAdd=openQuickAdd;
window.toggleQuickSessions=function(enabled){const box=$('#quickSessionOptions');if(box)box.classList.toggle('hidden',!enabled)};
window.saveQuickTask=function(e){
 e.preventDefault();const f=new FormData(e.target),title=String(f.get('title')||'').trim(),date=f.get('date')||today(),time=f.get('time')||'',durationMinutes=Math.max(1,Number(f.get('durationMinutes'))||60),useFocusSessions=f.get('useFocusSessions')==='on',focusMinutes=Math.max(1,Number(f.get('focusMinutes'))||30),breakMinutes=Math.max(0,Number(f.get('breakMinutes'))||5),sessionCount=useFocusSessions?Math.max(1,Math.ceil(durationMinutes/focusMinutes)):1;
 if(!title)return;
 if(time&&typeof hasTaskConflict==='function'&&hasTaskConflict(date,time,durationMinutes,useFocusSessions?focusMinutes:durationMinutes,useFocusSessions?breakMinutes:0,null)){toast('هذا الموعد يتعارض مع مهمة أخرى. اختر وقتًا آخر.');return}
 db.tasks.push({id:id(),title,date,time,category:String(f.get('category')||'').trim(),durationMinutes,useFocusSessions,focusMinutes,breakMinutes,sessionCount,status:'todo',priority:'عادية',favorite:false,createdAt:Date.now()});
 save();closeModal();render();toast('تمت إضافة المهمة');
};
function personalView(){
 const tiles=[['habits','↗','العادات اليومية',db.habits.length],['goals','◎','الأهداف',db.goals.length],['worship','☾','المتابعة الدينية',db.worship.length],['quran','۞','القرآن والحفظ',db.quran.length],['review','♡','محاسبة النفس',db.reflections.length],['daily','✎','المراجعة اليومية',db.reviews.length],['weekly','▤','المراجعة الأسبوعية',Object.keys(db.weeklyReviews||{}).length],['routine','◷','روتيني اليومي',(db.recurringTasks||[]).length],['focus','◉','مؤقت التركيز',(db.focusSessions||[]).length]];
 return head('مساحة واحدة لعاداتك وأهدافك ومتابعتك الشخصية.')+'<div class="personal-grid">'+tiles.map(x=>'<button class="personal-link" onclick="go(\''+x[0]+'\')"><span class="stat-icon">'+x[1]+'</span><span style="flex:1"><b>'+x[2]+'</b><span class="muted small" style="display:block">افتح السجل وتابع تقدمك</span></span><span class="pill">'+x[3]+'</span></button>').join('')+'</div><div class="notice" style="margin-top:16px">كل عناصر المتابعة اختيارية. اختر ما يناسبك وراجع تقدمك دون ضغط.</div>';
}
let charts=[];
function chartLib(){
 if(window.Chart)return Promise.resolve();
 if(window.hayatiChartPromise)return window.hayatiChartPromise;
 window.hayatiChartPromise=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
 return window.hayatiChartPromise;
}
function reportView(){
 return head('تقارير ورسوم بيانية من بياناتك الفعلية، دون أرقام تجريبية.')+'<div class="notice" style="margin-top:14px" id="hayatiLocalClock">جارٍ تحديد توقيت جهازك…</div><div class="card" style="margin-top:14px"><div class="row between" style="flex-wrap:wrap"><div><h3 style="margin:0">تفاصيل أي يوم</h3><p class="muted small">اختر تاريخًا لعرض المهام المكتملة وغير المكتملة في ذلك اليوم</p></div><input id="hayatiDayPicker" type="date" class="search" style="width:auto" value="'+today()+'" onchange="renderHayatiSelectedDay()"></div><div class="toolbar" style="margin-top:10px"><button class="btn ghost" onclick="shiftHayatiDay(-1)">اليوم السابق</button><button class="btn ghost" onclick="shiftHayatiDay(1)">اليوم التالي</button><button class="btn secondary" onclick="setHayatiDayToday()">اليوم</button></div><div id="hayatiDayDetails" style="margin-top:12px"></div></div><div class="toolbar" style="margin-top:16px"><label class="muted small">الفترة</label><select id="hayatiPeriod" class="search" style="width:auto" onchange="drawHayatiReports()"><option value="week">آخر 7 أيام</option><option value="month">آخر 30 يومًا</option><option value="all">كل السجل</option></select></div><div id="hayatiSummary" class="grid"></div><div class="report-grid"><div class="card chart-card"><h3>تطور الإنجاز</h3><canvas id="hayatiTrend"></canvas></div><div class="card chart-card"><h3>توزيع المهام حسب التصنيف</h3><canvas id="hayatiCats"></canvas></div><div class="card chart-card"><h3>المهام المكتملة يوميًا</h3><canvas id="hayatiDone"></canvas></div><div class="card chart-card"><h3>الوقت المخطط وجلسات التركيز</h3><canvas id="hayatiMinutes"></canvas></div></div><div class="quick-shortcuts"><button class="btn secondary" onclick="go(\'achievements\')">ملخص الإنجازات</button><button class="btn secondary" onclick="go(\'weekly\')">المراجعة الأسبوعية</button><button class="btn secondary" onclick="go(\'daily\')">المراجعة اليومية</button></div>';
}
function timezoneCity(tz){const known={'Asia/Riyadh':'الرياض، السعودية','Africa/Cairo':'القاهرة، مصر','Asia/Dubai':'دبي، الإمارات','Asia/Kuwait':'الكويت','Asia/Qatar':'الدوحة، قطر','Asia/Amman':'عمّان، الأردن','Europe/London':'لندن، بريطانيا','Europe/Istanbul':'إسطنبول، تركيا'};return known[tz]||tz||'التوقيت المحلي للجهاز'}
function updateHayatiLocalClock(){const el=$('#hayatiLocalClock');if(!el)return;const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';const now=new Date();el.innerHTML='<b>التوقيت المحلي:</b> '+esc(timezoneCity(tz))+' <span dir="ltr" style="display:inline-block;margin-inline:8px;font-weight:800">'+new Intl.DateTimeFormat('ar-SA',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).format(now)+'</span><div class="muted small" style="margin-top:4px">يعتمد الموقع على المنطقة الزمنية المضبوطة في جهازك أو متصفحك، ولا يحتاج إلى مشاركة موقعك الجغرافي.</div>';}
window.renderHayatiSelectedDay=function(){const picker=$('#hayatiDayPicker'),box=$('#hayatiDayDetails');if(!picker||!box)return;const ds=picker.value||today(),tasks=db.tasks.filter(t=>t.date===ds&&t.status!=='cancel'),done=tasks.filter(t=>t.status==='done'),open=tasks.filter(t=>t.status!=='done'),activities=(db.activities||[]).filter(a=>a.date===ds);const rows=list=>list.length?'<div class="task-list">'+list.map(t=>'<div class="task-row"><div class="task-title">'+esc(t.title)+'<div class="muted small">'+(t.time?esc(t.time)+' · ':'')+esc(t.category||'بدون تصنيف')+'</div></div><span class="pill">'+esc(window.taskStatus(t))+'</span></div>').join('')+'</div>':'<p class="muted small">لا توجد عناصر.</p>';box.innerHTML='<div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:12px 0"><div class="card"><div class="muted small">إجمالي المهام</div><b class="stat-num">'+tasks.length+'</b></div><div class="card"><div class="muted small">مكتملة</div><b class="stat-num" style="color:var(--green)">'+done.length+'</b></div><div class="card"><div class="muted small">غير مكتملة</div><b class="stat-num" style="color:var(--amber)">'+open.length+'</b></div></div><h4>المهام المكتملة</h4>'+rows(done)+'<h4 style="margin-top:16px">المهام غير المكتملة</h4>'+rows(open)+(activities.length?'<h4 style="margin-top:16px">الأنشطة والمواعيد</h4>'+activities.map(a=>'<div class="task-row"><b>'+esc(a.title)+'</b><span class="pill">'+esc(a.time||'موعد')+'</span></div>').join(''):'');}
window.shiftHayatiDay=function(n){const p=$('#hayatiDayPicker');if(!p)return;const d=new Date((p.value||today())+'T12:00:00');d.setDate(d.getDate()+n);p.value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');renderHayatiSelectedDay()};window.setHayatiDayToday=function(){const p=$('#hayatiDayPicker');if(p)p.value=today();renderHayatiSelectedDay()};
window.drawHayatiReports=async function(){
 const period=$('#hayatiPeriod')?.value||'week',end=today(),start=period==='week'?dsAdd(end,-6):period==='month'?dsAdd(end,-29):'0000-01-01',rows=db.tasks.filter(t=>t.date>=start&&t.date<=end&&t.status!=='cancel'),done=rows.filter(t=>t.status==='done').length,rate=rows.length?Math.round(done/rows.length*100):0,planned=rows.reduce((n,t)=>n+(Number(t.durationMinutes)||0),0),focus=(db.focusSessions||[]).filter(x=>x.date>=start&&x.date<=end).reduce((n,x)=>n+(Number(x.minutes)||0),0);
 renderHayatiSelectedDay();updateHayatiLocalClock(); $('#hayatiSummary').innerHTML=cardStat('☑','المهام',rows.length,'خلال الفترة')+cardStat('✓','المكتملة',done,'من '+rows.length)+cardStat('◷','نسبة الإنجاز',rate+'%','حسب سجل المهام')+cardStat('⌛','الوقت المخطط',Math.round(planned/60*10)/10+' س','التركيز '+Math.round(focus/60*10)/10+' س');
 try{await chartLib()}catch{const grid=$('.report-grid');if(grid)grid.insertAdjacentHTML('beforebegin','<div class="notice">تعذر تحميل الرسوم البيانية. تحقق من اتصال الإنترنت، وتظل بياناتك محفوظة.</div>');return}
 charts.forEach(c=>c.destroy());charts=[];
 const span=period==='week'?7:period==='month'?30:Math.min(30,Math.max(7,Math.ceil((Date.now()-new Date((rows.map(t=>t.date).sort()[0]||end)+'T12:00:00').getTime())/86400000)+1)),labels=[],rates=[],counts=[],minutes=[],focusByDay=[];
 for(let i=span-1;i>=0;i--){const d=dsAdd(end,-i),a=rows.filter(t=>t.date===d),n=a.filter(t=>t.status==='done').length;labels.push(dateLabel(d));rates.push(a.length?Math.round(n/a.length*100):0);counts.push(n);minutes.push(a.reduce((s,t)=>s+(Number(t.durationMinutes)||0),0));focusByDay.push((db.focusSessions||[]).filter(x=>x.date===d).reduce((s,x)=>s+(Number(x.minutes)||0),0))}
 const cats={};rows.forEach(t=>{const k=t.category||'غير مصنف';cats[k]=(cats[k]||0)+1});
 const common={responsive:true,maintainAspectRatio:false,animation:{duration:650},plugins:{legend:{labels:{font:{family:'Cairo'},textDirection:'rtl'}},tooltip:{titleFont:{family:'Cairo'},bodyFont:{family:'Cairo'}}}};
 const add=(id,cfg)=>{const el=$('#'+id);if(el)charts.push(new Chart(el,cfg))};
 add('hayatiTrend',{type:'line',data:{labels,datasets:[{label:'نسبة الإنجاز %',data:rates,borderColor:'#2563eb',backgroundColor:'rgba(37,99,235,.13)',fill:true,tension:.35}]},options:{...common,scales:{y:{beginAtZero:true,max:100,ticks:{callback:v=>v+'%'}}}}});
 add('hayatiCats',{type:'doughnut',data:{labels:Object.keys(cats).length?Object.keys(cats):['لا توجد بيانات'],datasets:[{data:Object.keys(cats).length?Object.values(cats):[1],backgroundColor:['#2563eb','#0d9488','#f59e0b','#8b5cf6','#ec4899','#64748b','#16a34a','#ea580c']}]},options:{...common,cutout:'62%'}});
 add('hayatiDone',{type:'bar',data:{labels,datasets:[{label:'مهام مكتملة',data:counts,backgroundColor:'#2563eb',borderRadius:7}]},options:{...common,scales:{y:{beginAtZero:true,precision:0}}}});
 add('hayatiMinutes',{type:'bar',data:{labels,datasets:[{label:'الوقت المخطط بالدقائق',data:minutes,backgroundColor:'#93c5fd',borderRadius:6},{label:'جلسات التركيز بالدقائق',data:focusByDay,backgroundColor:'#16a34a',borderRadius:6}]},options:{...common,scales:{y:{beginAtZero:true}}}});
};
const originalRender=window.render;
window.render=function(){
 if(page==='tasks'){$('#view').innerHTML=tasksView();return}
 if(page==='personal'){$('#view').innerHTML=personalView();return}
 if(page==='analytics'){$('#view').innerHTML=reportView();window.drawHayatiReports();return}
 originalRender();
 if(page==='settings'&&$('#hayatiTheme'))$('#hayatiTheme').value=db.settings.theme||'light';
};
const originalSettings=window.settings;
window.settings=function(){
 return originalSettings()+
 '<div class="card" style="margin-top:16px"><h3>اختصارات لوحة المفاتيح</h3><div class="settings-line"><span>إضافة مهمة سريعة</span><kbd>Ctrl + Shift + A</kbd></div><div class="settings-line"><span>الرئيسية</span><kbd>Ctrl + Shift + 1</kbd></div><div class="settings-line"><span>جدول اليوم</span><kbd>Ctrl + Shift + 2</kbd></div><div class="settings-line"><span>كل المهام</span><kbd>Ctrl + Shift + 3</kbd></div><div class="settings-line"><span>التقويم</span><kbd>Ctrl + Shift + 4</kbd></div><div class="settings-line"><span>التقارير</span><kbd>Ctrl + Shift + 5</kbd></div><div class="settings-line"><span>المتابعة الشخصية</span><kbd>Ctrl + Shift + 6</kbd></div></div>'+
 '<div class="card" style="margin-top:16px"><h3>تذكيرات المهام</h3><label><input id="hayatiReminders" type="checkbox" '+(db.settings.remindersEnabled?'checked':'')+'> تنبيه داخل التطبيق قبل موعد المهمة بـ 10 دقائق</label><p class="muted small">تعمل التذكيرات أثناء فتح الموقع. إشعارات المتصفح تتطلب إذنًا منفصلًا.</p><button class="btn secondary" style="margin-top:10px" onclick="saveHayatiReminders()">حفظ التذكيرات</button></div>'+
 '<div class="card" style="margin-top:16px"><h3>المظهر التلقائي</h3><p class="muted small">فاتح أو داكن أو حسب إعداد الجهاز.</p><select id="hayatiTheme" class="search"><option value="light">فاتح</option><option value="dark">داكن</option><option value="auto">تلقائي حسب الجهاز</option></select><button class="btn secondary" style="margin-top:10px" onclick="saveHayatiTheme()">حفظ المظهر</button></div>';
};
window.saveHayatiReminders=function(){db.settings.remindersEnabled=$('#hayatiReminders')?.checked===true;save();toast('تم حفظ إعداد التذكيرات')};
function applyTheme(){const mode=db.settings.theme||'light',dark=mode==='dark'||(mode==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.body.classList.toggle('dark',dark);const select=$('#hayatiTheme');if(select)select.value=mode}
window.saveHayatiTheme=function(){db.settings.theme=$('#hayatiTheme')?.value||'light';applyTheme();save();toast('تم حفظ المظهر')};
const themeButton=$('#themeBtn');if(themeButton)themeButton.onclick=()=>{db.settings.theme=document.body.classList.contains('dark')?'light':'dark';applyTheme();save()};
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(db.settings.theme==='auto')applyTheme()});
document.addEventListener('keydown',e=>{
 const tag=(e.target?.tagName||'').toLowerCase();if(['input','textarea','select'].includes(tag)||e.target?.isContentEditable)return;
 if(!(e.ctrlKey&&e.shiftKey))return;
 if(e.key.toLowerCase()==='a'){e.preventDefault();openQuickAdd();return}
 const map={'1':'dashboard','2':'planner','3':'tasks','4':'calendar','5':'analytics','6':'personal','7':'settings'};
 if(map[e.key]){e.preventDefault();go(map[e.key])}
});
const oldDashboard=window.dashboard;
window.dashboard=function(){
 return oldDashboard()+'<div class="card" style="margin-top:16px"><div class="row between"><div><h3>وصول سريع</h3><p class="muted small">انتقل مباشرة إلى الأقسام المهمة</p></div></div><div class="quick-shortcuts"><button class="btn secondary" onclick="go(\'tasks\')">كل المهام</button><button class="btn secondary" onclick="go(\'calendar\')">التقويم</button><button class="btn secondary" onclick="go(\'analytics\')">التقارير</button><button class="btn secondary" onclick="go(\'personal\')">المتابعة الشخصية</button><button class="btn secondary" onclick="go(\'tasks\');window.hayatiStatus=\'favorite\';render()">المفضلة ★</button></div></div>';
};
$('#quickAdd').onclick=()=>openForm('task');
$('#quickAddFast').onclick=openQuickAdd;
window.save=window.save;
applyTheme();
setInterval(updateHayatiLocalClock,1000);
if(!location.hash){try{history.replaceState({page:page},'','#'+page)}catch{}}
activeNav();
render();
let lastReminder='';
function reminderCheck(){
 if(!db.settings.remindersEnabled)return;
 const d=new Date(),key=today()+':'+d.getHours()+':'+d.getMinutes();if(key===lastReminder)return;lastReminder=key;
 const minute=d.getHours()*60+d.getMinutes();
 db.tasks.filter(t=>t.date===today()&&t.time&&t.status!=='done'&&t.status!=='cancel').forEach(t=>{
  const a=t.time.split(':').map(Number),start=a[0]*60+a[1];
  if(start-minute===10&&t.remindedFor!==today()){t.remindedFor=today();save();toast('تذكير: '+t.title+' بعد 10 دقائق')}
 });
}
setInterval(reminderCheck,30000);
})();
