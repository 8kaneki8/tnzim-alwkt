/* Hayati Quran daily wird — linked to a real daily task */
(function(){
'use strict';
if(window.__hayatiQuranWirdLoaded)return;window.__hayatiQuranWirdLoaded=true;
const $=s=>document.querySelector(s);
const plan=()=>db.quranWirdPlan||null;
const surahs=()=>window.HAYATI_QURAN_SURAHS||[];
const starts=()=>window.HAYATI_QURAN_PAGE_STARTS||[];
const sid=()=> 'quran-wird-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6);
const safe=s=>typeof esc==='function'?esc(String(s??'')):String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let extraLinkMemo=null;
function furthestPage(p){return (p.history||[]).reduce((m,h)=>Math.max(m,Number(h.endPage)||0),0)}
function extraState(p){
 const done=(p.history||[]).some(h=>h.date===today()&&h.kind!=='extra');
 const covered=!done&&wirdBalance(p).ahead>0;
 return {done,covered};
}
function expectedExtraRange(p){
 if(!p||p.active===false)return null;
 const ppd=Math.max(1,Number(p.pagesPerDay)||1),current=Number(p.currentPage)||1;
 const {done,covered}=extraState(p);
 /* الأساسي غير المكتمل: الإضافي يبدأ بعد نطاق الأساسي، لا من صفحته الأولى.
    الأساسي مكتمل/مغطى: الإضافي يبدأ من الصفحة الحالية. وفي الحالتين لا نعيد
    نطاقًا سُجّل من قبل (أبعد صفحة مسجلة + 1). */
 const baseStart=(done||covered)?current:current+ppd;
 const start=Math.max(baseStart,furthestPage(p)+1>baseStart?furthestPage(p)+1:baseStart);
 if(start>604)return null;
 return pageRange(start,ppd);
}
function extraIdempotencyKey(p,date,start,end){return 'extra:'+(p.id||'')+':'+date+':'+start+'-'+end}
function recordedExtra(p,start,end){
 return (p.history||[]).find(h=>h.kind==='extra'&&Number(h.startPage)===Number(start)&&Number(h.endPage)===Number(end))||null;
}
function saveExtraSession(session){
 try{sessionStorage.setItem('hayati-extra-wird-session:'+session.token,JSON.stringify(session));localStorage.setItem('hayati-extra-wird-session:'+session.token,JSON.stringify(session))}catch(e){}
}
window.hayatiSaveExtraWirdSession=function(token){
 if(extraLinkMemo&&extraLinkMemo.session.token===String(token))saveExtraSession(extraLinkMemo.session);
};
function extraReaderLink(r,p){
 const memoKey=[p.id||'',today(),r.start,r.end].join('|');
 if(extraLinkMemo&&extraLinkMemo.key===memoKey)return extraLinkMemo.href;
 const token=(crypto.randomUUID?crypto.randomUUID():sid()+sid()).replace(/[^a-zA-Z0-9-]/g,'');
 const session={token,planId:p.id||'',date:today(),startPage:r.start,endPage:r.end,from:r.from,to:r.to,createdAt:Date.now()};
 const q=new URLSearchParams({mode:"extra",token,surah:String(r.from.surah),ayah:String(r.from.ayah),startSurah:String(r.from.surah),startAyah:String(r.from.ayah),endSurah:String(r.to.surah),endAyah:String(r.to.ayah),startPage:String(r.start),endPage:String(r.end),planId:String(session.planId),date:session.date});
 const href='https://8kaneki8.github.io/tjwid/wird.html?'+q.toString();
 extraLinkMemo={key:memoKey,href,session};
 saveExtraSession(session);
 return href;
}
function extraWirdButton(p){
 const extraRange=expectedExtraRange(p);
 if(!extraRange)return '<span class="pill">أتممت صفحات المصحف كلها، تقبل الله منك</span>';
 const href=extraReaderLink(extraRange,p),token=extraLinkMemo.session.token;
 return '<a class="btn secondary" href="'+href+'" target="_blank" rel="noopener noreferrer" onclick="hayatiSaveExtraWirdSession(\''+token+'\')">＋ ورد إضافي · ابدأ القراءة ↗</a><button class="btn" type="button" onclick="hayatiConfirmExtraWird(this,'+extraRange.start+','+extraRange.end+')">✓ إنهاء الورد الإضافي</button><span class="muted small">الزيادة الحالية: الصفحات '+extraRange.start+' – '+extraRange.end+' · من '+safe(extraRange.fromText)+' إلى '+safe(extraRange.toText)+'</span>';
}
function readerLink(r,t,p){
 const token=(crypto.randomUUID?crypto.randomUUID():sid()+sid()).replace(/[^a-zA-Z0-9-]/g,'');
 const task=t||ensureTask(),date=task?.quranWirdDate||today();
 const session={token,planId:p?.id||'',taskId:task?.id||'',date,startPage:r.start,endPage:r.end,from:r.from,to:r.to};
 try{sessionStorage.setItem('hayati-wird-session:'+token,JSON.stringify(session));localStorage.setItem('hayati-wird-session:'+token,JSON.stringify(session))}catch(e){}
 const resume=t?.quranWirdProgress;
 const q=new URLSearchParams({surah:String(r.from.surah),ayah:String(r.from.ayah),startSurah:String(r.from.surah),startAyah:String(r.from.ayah),endSurah:String(r.to.surah),endAyah:String(r.to.ayah),startPage:String(r.start),endPage:String(r.end),planId:String(session.planId),taskId:String(session.taskId),date,token,openAtStart:"1",...(resume?{resumeSurah:String(resume.surah),resumeAyah:String(resume.ayah),...(resume.page?{resumePage:String(resume.page)}:{})}:{})});
 return 'https://8kaneki8.github.io/tjwid/wird.html?'+q.toString()
}
function meta(id){return surahs().find(s=>s.id===Number(id))}
function verseBefore(v){if(v.ayah>1)return {surah:v.surah,ayah:v.ayah-1};const prev=meta(v.surah-1);return prev?{surah:prev.id,ayah:prev.total_verses}:{surah:1,ayah:1}}
function verseLabel(v){const s=meta(v.surah);return (s?s.name:'السورة '+v.surah)+'، الآية '+v.ayah}
function range(p){
 const a=starts();if(!a.length||p<1||p>604)return null;
 const from=a[p-1],next=p<604?a[p]:{surah:114,ayah:7},to=p<604?verseBefore(next):{surah:114,ayah:6};
 return {from,to,fromText:verseLabel(from),toText:verseLabel(to)}
}
function pageRange(start,count){const end=Math.min(604,start+count-1),a=range(start),b=range(end);return {start,end,from:a.from,to:b.to,fromText:a.fromText,toText:b.toText}}
function dateDiff(a,b){const x=new Date(a+'T12:00:00'),y=new Date(b+'T12:00:00');return Math.max(0,Math.round((y-x)/86400000))}
function wirdBalance(p){const start=p.createdDate||((p.createdAt?new Date(p.createdAt):new Date()).getFullYear()+'-'+String((p.createdAt?new Date(p.createdAt):new Date()).getMonth()+1).padStart(2,'0')+'-'+String((p.createdAt?new Date(p.createdAt):new Date()).getDate()).padStart(2,'0'));const elapsed=dateDiff(start,today())+1,units=(p.history||[]).length,delta=units-elapsed;return {ahead:Math.max(0,delta),late:Math.max(0,-delta),units,elapsed}}
function ensureTask(){
 const p=plan();if(!p||p.active===false||p.currentPage>604)return null;
 p.history=p.history||[];
 const todayDate=today(),done=p.history.some(h=>h.date===todayDate&&h.kind!=='extra');
 if(!done&&wirdBalance(p).ahead>0){p.todayTaskId=null;return null;}
 let t=db.tasks.find(x=>x.quranWirdPlanId===p.id&&x.quranWirdDate===todayDate);
 if(!t&&!done){
  const r=pageRange(Number(p.currentPage)||1,Number(p.pagesPerDay)||1);
  t={id:sid(),title:p.taskTitle||'الورد القرآني اليومي',date:todayDate,time:'',durationMinutes:20,useFocusSessions:false,focusMinutes:20,breakMinutes:0,sessionCount:1,category:'القرآن',priority:'مهمة',status:'todo',notes:'الورد اليومي: من صفحة '+r.start+' إلى صفحة '+r.end+' — '+r.fromText+' إلى '+r.toText,quranWirdPlanId:p.id,quranWirdDate:todayDate,quranWirdStartPage:r.start,quranWirdEndPage:r.end};
  db.tasks.push(t);save();
 }
 if(t)p.todayTaskId=t.id;
 return t||null;
}
function renderPanel(){
 const p=plan();
 if(!p)return '<section class="card" style="margin:16px 0;border-color:#bfdbfe"><div class="row between"><div><h3 style="margin:0">الورد القرآني اليومي</h3><p class="muted small">حدد مقدارًا يوميًا، وسنحسب لك بداية الورد ونهايته حسب صفحات مصحف المدينة (604 صفحات).</p></div><span class="stat-icon">۞</span></div><div class="notice" style="margin:12px 0">مثال: صفحتان يوميًا. سيحدد الموقع لك السورة والآية التي تبدأ منها وتنتهي عندها، ويربط الورد بمهمة يومية في جدول المهام.</div><div class="toolbar"><button class="btn" onclick="hayatiOpenWirdSetup()">إعداد الورد اليومي</button><a class="btn secondary" href="https://8kaneki8.github.io/tjwid/" target="_blank" rel="noopener noreferrer">فتح المصحف والتلاوة</a></div></section>';
 if(p.active===false)return '<section class="card" style="margin:16px 0"><h3>الورد القرآني متوقف</h3><button class="btn" onclick="hayatiOpenWirdSetup()">إعادة تفعيل / تعديل الورد</button></section>';
 if(Number(p.currentPage)>604)return '<section class="card" style="margin:16px 0"><h3>ما شاء الله، أتممت صفحات المصحف في خطتك الحالية</h3><p class="muted small">يمكنك بدء خطة جديدة من صفحة تختارها.</p><button class="btn" onclick="hayatiOpenWirdSetup()">إعداد خطة جديدة</button></section>';
 const t=ensureTask(),history=(p.history||[]).slice(-7).reverse(),done=(p.history||[]).some(h=>h.date===today()&&h.kind!=='extra'),balance=wirdBalance(p),covered=!done&&balance.ahead>0,displayStart=covered?Math.min(604,Math.max(Number(p.currentPage)||1,furthestPage(p)+1)):(Number(p.currentPage)||1),r=pageRange(displayStart,Number(p.pagesPerDay)||1);
 return '<section class="card" style="margin:16px 0;border-color:#bfdbfe"><div class="row between"><div><h3 style="margin:0">الورد القرآني اليومي</h3><p class="muted small">مقدار الورد: '+Number(p.pagesPerDay)+' '+(Number(p.pagesPerDay)===1?'صفحة':'صفحات')+' يوميًا · صفحة البداية في الخطة: '+p.startPage+'</p></div><span class="stat-icon">۞</span></div>'+
 '<div style="background:var(--pale);border-radius:14px;padding:16px;margin:14px 0"><div class="muted small">ورد اليوم · الصفحات '+r.start+' – '+r.end+'</div><div style="font-size:16px;font-weight:800;margin:8px 0">من '+safe(r.fromText)+' إلى '+safe(r.toText)+'</div><div class="muted small">الجزء المطلوب: '+(r.end-r.start+1)+' '+(r.end-r.start+1===1?'صفحة':'صفحات')+'</div></div>'+
 '<div class="row between" style="gap:8px;flex-wrap:wrap"><span class="pill">'+(done?'تم إنجاز ورد اليوم':covered?'ورد اليوم مغطى من رصيدك':t?'مهمة اليوم جاهزة':'بانتظار الورد')+'</span><span class="muted small">التقدم: صفحة '+p.currentPage+' من 604'+(furthestPage(p)>=Number(p.currentPage)?' · وصلت قراءتك المسجلة إلى صفحة '+furthestPage(p):'')+'</span></div>'+
 '<div class="progress" style="margin:10px 0 14px"><span style="width:'+Math.min(100,Math.round((Number(p.currentPage)-1)/604*100))+'%"></span></div>'+ '<div class="notice" style="margin:10px 0 14px">'+(balance.ahead?'أنت متقدم عن جدولك بـ '+balance.ahead+' '+(balance.ahead===1?'يوم':'أيام')+'.':balance.late?'أنت متأخر عن جدولك بـ '+balance.late+' '+(balance.late===1?'يوم':'أيام')+'.':'أنت على موعدك في الورد، بارك الله فيك.')+'<div class="muted small" style="margin-top:4px">الرصيد يُحسب تلقائيًا: كل ورد إضافي يضيف يومًا، وكل يوم يمر يستهلك يومًا من الرصيد.</div></div>'+
 '<div class="toolbar">'+(done?'<button class="btn secondary" disabled>✓ تم الورد اليوم</button>':covered?'<button class="btn secondary" disabled>✓ مغطى من رصيد التقدم</button>':'<span class="pill">افتح صفحة الورد الخاصة في تجويد لإكماله</span>')+extraWirdButton(p)+(t&&!done&&!covered?'<a class="btn secondary" href="'+readerLink(r,t,p)+'" target="_blank" rel="opener">فتح صفحة الورد الخاصة في تجويد ↗</a>':done?'<span class="pill">الورد التالي جاهز: الصفحات '+r.start+' – '+r.end+'</span>':'')+'<button class="btn secondary" onclick="go(\'tasks\')">عرض المهمة في جدول المهام</button><button class="btn ghost" onclick="hayatiOpenWirdSetup()">تعديل الخطة</button></div>'+
 '<p class="muted small" style="margin-top:10px">اسم المهمة المرتبطة: '+safe(p.taskTitle||'الورد القرآني اليومي')+' — تظهر تلقائيًا ضمن مهام اليوم، وإتمامها من هنا يحدّث تقدم الورد.</p>'+
 (history.length?'<hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><h4>آخر الإنجازات</h4>'+history.map(h=>'<div class="task-row"><div class="task-title">'+safe(h.date)+'<div class="muted small">صفحات '+h.startPage+' – '+h.endPage+'</div></div><span class="pill">'+(h.kind==='extra'?'ورد إضافي مكتمل':'مكتمل')+'</span></div>').join(''):'')+
 '</section>';
}
window.hayatiOpenWirdSetup=function(){
 const p=plan()||{pagesPerDay:2,startPage:1,currentPage:1,taskTitle:'الورد القرآني اليومي'};
 const opts=Array.from({length:604},(_,i)=>'<option value="'+(i+1)+'" '+(Number(p.startPage)===i+1?'selected':'')+'>صفحة '+(i+1)+'</option>').join('');
 $('#modalRoot').innerHTML='<div class="modal-wrap" onclick="if(event.target===this)closeModal()"><form class="modal" onsubmit="hayatiSaveWirdSetup(event)"><h3>إعداد الورد القرآني اليومي</h3><div class="field"><label>عدد الصفحات يوميًا</label><input name="pagesPerDay" type="number" min="1" max="20" step="1" value="'+(p.pagesPerDay||2)+'" required></div><div class="field"><label>صفحة البداية في الخطة</label><select name="startPage">'+opts+'</select></div><div class="field"><label>اسم المهمة التي سيرتبط بها الورد</label><input name="taskTitle" maxlength="70" value="'+safe(p.taskTitle||'الورد القرآني اليومي')+'" required></div><div class="notice">سيُنشئ الموقع مهمة بهذا الاسم كل يوم داخل جدول المهام، ويكتب داخلها نطاق الصفحات والسورة والآيات. عند إتمامها يتقدم الورد تلقائيًا لليوم التالي.</div><div class="modal-actions"><button class="btn">حفظ الخطة</button><button type="button" class="btn ghost" onclick="closeModal()">إلغاء</button></div></form></div>';
};
window.hayatiSaveWirdSetup=function(e){
 e.preventDefault();const f=new FormData(e.target),pages=Math.max(1,Math.min(20,Math.floor(Number(f.get('pagesPerDay'))||2))),start=Math.max(1,Math.min(604,Math.floor(Number(f.get('startPage'))||1))),title=String(f.get('taskTitle')||'الورد القرآني اليومي').trim()||'الورد القرآني اليومي';
 let p=plan();
 const resetPlan=!p||Number(p.startPage)!==start||Number(p.currentPage)>604;
 if(p&&resetPlan&&!confirm('إعادة بدء الخطة ستعيد صفحة البداية وتمسح سجل تقدم هذه الخطة فقط. هل تريد المتابعة؟'))return;
 if(resetPlan){const now=new Date();p={id:sid(),startPage:start,currentPage:start,history:[],createdAt:Date.now(),createdDate:today(),active:true};db.quranWirdPlan=p}
 p.pagesPerDay=pages;p.taskTitle=title;p.active=true;
 const t=db.tasks.find(x=>x.quranWirdPlanId===p.id&&x.quranWirdDate===today());
 if(t){t.title=title;const r=pageRange(Number(p.currentPage)||start,pages);t.quranWirdStartPage=r.start;t.quranWirdEndPage=r.end;t.notes='الورد اليومي: من صفحة '+r.start+' إلى صفحة '+r.end+' — '+r.fromText+' إلى '+r.toText}
 save();closeModal();render();toast('تم حفظ الورد وربطه بمهمة يومية');
};

/* ---- الورد الإضافي: إنهاء idempotent بنطاق صريح ---- */
let extraCompleting=false;
function completeExtraWird(start,end,source){
 const p=plan();
 if(!p||p.active===false)return {ok:false,message:'لا توجد خطة ورد نشطة في حياتي.'};
 p.history=p.history||[];
 start=Number(start);end=Number(end);
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end>604||end<start)
  return {ok:false,message:'نطاق صفحات الورد الإضافي غير صالح.'};
 const already=recordedExtra(p,start,end);
 if(already)return {ok:true,alreadyRecorded:true,message:'تم تسجيل هذا الورد الإضافي من قبل (الصفحات '+start+' – '+end+').'};
 const expected=expectedExtraRange(p);
 if(!expected)return {ok:false,message:'أتممت صفحات المصحف كلها في هذه الخطة.'};
 if(expected.start!==start||expected.end!==end)
  return {ok:false,message:'تغيّر نطاق الورد الإضافي الحالي إلى الصفحات '+expected.start+' – '+expected.end+'. حدّث الصفحة ثم أكّد النطاق المعروض.'};
 if(extraCompleting)return {ok:false,message:'جارٍ تسجيل الورد الإضافي الآن.'};
 extraCompleting=true;
 try{
  const {done,covered}=extraState(p),date=today();
  p.history.push({date,kind:'extra',startPage:start,endPage:end,taskId:null,completedAt:Date.now(),source:source||'manual',idempotencyKey:extraIdempotencyKey(p,date,start,end)});
  /* لا نتجاوز الأساسي غير المكتمل: يبقى currentPage عند بدايته حتى يُتمّ،
     وعند إتمامه يقفز فوق الإضافي المسجل (انظر hayatiCompleteWird). */
  if(done||covered)p.currentPage=Math.max(Number(p.currentPage)||1,end+1);
  p.lastCompletedAt=Date.now();
  extraLinkMemo=null;
  save();render();
  return {ok:true,alreadyRecorded:false,message:'تقبل الله، تم تسجيل الورد الإضافي (الصفحات '+start+' – '+end+').'};
 }finally{extraCompleting=false}
}
window.hayatiCompleteExtraWird=function(start,end){
 const p=plan();if(!p)return false;
 const range=(start===undefined||end===undefined)?expectedExtraRange(p):{start:Number(start),end:Number(end)};
 if(!range){toast('أتممت صفحات المصحف كلها، تقبل الله منك');return false}
 const result=completeExtraWird(range.start,range.end,'manual');
 toast(result.message);
 return result.ok;
};
window.hayatiConfirmExtraWird=function(btn,start,end){
 const r=pageRange(Number(start),Number(end)-Number(start)+1);
 const label=r?'من '+r.fromText+' إلى '+r.toText:'';
 if(!confirm('هل أتممت قراءة الورد الإضافي كاملًا؟\nالصفحات '+start+' إلى '+end+(label?'\n'+label:'')+'\nسيُسجَّل مرة واحدة فقط، ولن يتأثر وردك الأساسي.'))return false;
 if(btn)btn.disabled=true;
 const ok=window.hayatiCompleteExtraWird(start,end);
 if(btn&&document.contains(btn))btn.disabled=false;
 return ok;
};
/* ---- استقبال إكمال الورد الإضافي من تجويد ----
   العقد: TAJWEED_EXTRA_WIRD_COMPLETE عبر postMessage من
   https://8kaneki8.github.io أو localStorage بالمفتاح
   hayati-extra-wird-completion-request، وفيه token/startPage/endPage/
   startSurah/startAyah/endSurah/endAyah. الرد HAYATI_EXTRA_WIRD_ACK
   عبر postMessage + localStorage بالمفتاح tajweed-extra-wird-ack:<token>. */
function extraAck(token,ok,message,extra,source){
 const ack={type:'HAYATI_WIRD_ACK',kind:'extra',token:String(token||''),ok:!!ok,message,...(extra||{})};
 try{localStorage.setItem('tajweed-extra-wird-ack:'+ack.token,JSON.stringify(ack))}catch(e){}
 try{if(source)source.postMessage(ack,'https://8kaneki8.github.io')}catch(e){}
 return ack;
}
function handleExtraWirdComplete(d,source,viaStorage){
 const token=String(d?.token||'').slice(0,128);
 const fail=msg=>extraAck(token,false,msg,null,source);
 if(!/^[A-Za-z0-9-]{8,128}$/.test(token))return fail('رمز جلسة الورد الإضافي غير صالح. افتح الورد الإضافي مرة أخرى من حياتي.');
 const startPage=Number(d.startPage),endPage=Number(d.endPage);
 const startSurah=Number(d.startSurah),startAyah=Number(d.startAyah),endSurah=Number(d.endSurah),endAyah=Number(d.endAyah);
 const fields=[startPage,endPage,startSurah,startAyah,endSurah,endAyah];
 if(fields.some(n=>!Number.isInteger(n))||startPage<1||endPage>604||endPage<startPage)
  return fail('بيانات نطاق الورد الإضافي ناقصة أو غير صالحة، فلم يُسجَّل شيء.');
 const expected=pageRange(startPage,endPage-startPage+1);
 const startMeta=meta(startSurah),endMeta=meta(endSurah);
 if(!expected||!startMeta||!endMeta||startAyah<1||startAyah>startMeta.total_verses||endAyah<1||endAyah>endMeta.total_verses||
    expected.from.surah!==startSurah||expected.from.ayah!==startAyah||expected.to.surah!==endSurah||expected.to.ayah!==endAyah)
  return fail('السورة والآية لا تطابقان صفحات الورد الإضافي، فلم يُسجَّل شيء.');
 const p=plan();
 if(!p||p.active===false)return fail('لا توجد خطة ورد نشطة في حياتي.');
 p.history=p.history||[];
 /* تكرار التسليم بعد التسجيل: نجاح حقيقي دون تسجيل ثانٍ، حتى لو حُذفت الجلسة. */
 if(recordedExtra(p,startPage,endPage))
  return extraAck(token,true,'تم تسجيل هذا الورد الإضافي في حياتي من قبل.',{startPage,endPage,alreadyRecorded:true},source);
 let session=null;
 try{session=JSON.parse(sessionStorage.getItem('hayati-extra-wird-session:'+token)||localStorage.getItem('hayati-extra-wird-session:'+token)||'null')}catch(e){}
 if(!session){
  /* عبر storage قد تصل الرسالة لتبويب آخر لا يملك الجلسة؛ لا نكتب ACK فشل
     يطغى على التبويب الصحيح، ونترك الطلب كما هو. */
  if(viaStorage)return null;
  return fail('تعذر التحقق من جلسة الورد الإضافي. افتح الورد الإضافي مرة أخرى من حياتي ثم حاول مجددًا.');
 }
 if(session.token!==token||session.planId!==String(p.id||'')||Number(session.startPage)!==startPage||Number(session.endPage)!==endPage||
    Number(session.from?.surah)!==startSurah||Number(session.from?.ayah)!==startAyah||Number(session.to?.surah)!==endSurah||Number(session.to?.ayah)!==endAyah||
    (d.planId!==undefined&&String(d.planId)!==String(session.planId))||(d.date!==undefined&&String(d.date)!==String(session.date)))
  return fail('بيانات الورد الإضافي لا تطابق الجلسة التي فتحتها من حياتي، فلم يُسجَّل شيء.');
 const result=completeExtraWird(startPage,endPage,'tajweed');
 if(!result.ok)return fail(result.message);
 try{sessionStorage.removeItem('hayati-extra-wird-session:'+token);localStorage.removeItem('hayati-extra-wird-session:'+token)}catch(e){}
 return extraAck(token,true,result.message,{startPage,endPage,alreadyRecorded:!!result.alreadyRecorded},source);
}
function processPendingExtraWirdRequest(){
 let raw=null;
 try{raw=localStorage.getItem('hayati-extra-wird-completion-request')}catch(e){}
 if(!raw)return;
 let data=null;
 try{data=JSON.parse(raw)}catch(e){return}
 if(!data||data.type!=='TAJWEED_EXTRA_WIRD_COMPLETE')return;
 const ack=handleExtraWirdComplete(data,null,true);
 if(ack){try{localStorage.removeItem('hayati-extra-wird-completion-request')}catch(e){}}
}
window.addEventListener('message',function(event){
 if(event.origin!=='https://8kaneki8.github.io'||!event.data)return;
 if(event.data.type==='TAJWEED_EXTRA_WIRD_COMPLETE'){handleExtraWirdComplete(event.data,event.source,false);return}
 if(!['TAJWEED_WIRD_COMPLETE','TAJWEED_WIRD_PROGRESS'].includes(event.data.type))return;
 const d=event.data,token=String(d.token||'');let session=null;
 try{session=JSON.parse(sessionStorage.getItem('hayati-wird-session:'+token)||localStorage.getItem('hayati-wird-session:'+token)||'null')}catch(e){}
 if(!session||session.token!==token||session.planId!==String(d.planId||'')||session.taskId!==String(d.taskId||'')||session.date!==String(d.date||'')||session.startPage!==Number(d.startPage)||session.endPage!==Number(d.endPage)||session.from.surah!==Number(d.startSurah)||session.from.ayah!==Number(d.startAyah)||session.to.surah!==Number(d.endSurah)||session.to.ayah!==Number(d.endAyah)){
  const failure={type:'HAYATI_WIRD_ACK',token,ok:false,message:'تعذر التحقق من جلسة الورد. افتح الورد مرة أخرى من حياتي ثم حاول مجددًا.'};
  event.source?.postMessage(failure,event.origin);
  try{localStorage.setItem('tajweed-wird-ack:'+token,JSON.stringify(failure))}catch(e){}
  return;
 }
 const p=plan(),t=db.tasks.find(x=>String(x.id)===String(session.taskId));
 const expected=pageRange(session.startPage,session.endPage-session.startPage+1);
 if(!p||p.id!==session.planId||!t||t.quranWirdPlanId!==p.id||t.quranWirdDate!==session.date||Number(t.quranWirdStartPage)!==session.startPage||Number(t.quranWirdEndPage)!==session.endPage||!expected||expected.from.surah!==session.from.surah||expected.from.ayah!==session.from.ayah||expected.to.surah!==session.to.surah||expected.to.ayah!==session.to.ayah){
  const failure={type:'HAYATI_WIRD_ACK',token,ok:false,message:'تعذر مطابقة الورد مع المهمة الحالية في حياتي.'};
  event.source?.postMessage(failure,event.origin);
  try{localStorage.setItem('tajweed-wird-ack:'+token,JSON.stringify(failure))}catch(e){}
  return;
 }
 if(d.type==='TAJWEED_WIRD_PROGRESS'){
  const currentSurah=Number(d.currentSurah),currentAyah=Number(d.currentAyah),currentMeta=meta(currentSurah);
  const validPosition=currentMeta&&Number.isInteger(currentAyah)&&currentAyah>=1&&currentAyah<=currentMeta.total_verses;
  const order=v=>surahs().slice(0,Number(v.surah)-1).reduce((sum,item)=>sum+Number(item.total_verses||0),0)+Number(v.ayah);
  const currentPage=Number(d.currentPage);const withinPage=Number.isInteger(currentPage)&&currentPage>=session.startPage&&currentPage<=session.endPage;const within=validPosition&&withinPage&&order({surah:currentSurah,ayah:currentAyah})>=order(session.from)&&order({surah:currentSurah,ayah:currentAyah})<=order(session.to);
  if(!within){event.source?.postMessage({type:'HAYATI_WIRD_PROGRESS_ACK',token,ok:false,message:'موضع التقدم خارج نطاق الورد.'},event.origin);return;}
  const previous=t.quranWirdProgress,nextOrder=order({surah:currentSurah,ayah:currentAyah}),previousOrder=previous?order(previous):0;
  if(nextOrder>=previousOrder){
   t.quranWirdProgress={surah:currentSurah,ayah:currentAyah,page:currentPage,updatedAt:Number(d.updatedAt)||Date.now(),sessionToken:token};
   t.quranWirdLastActivityAt=Date.now();save();
  }
  event.source?.postMessage({type:'HAYATI_WIRD_PROGRESS_ACK',token,ok:true},event.origin);return;
 }
 window.hayatiCompleteWird(t.id);
 const saved=(p.history||[]).some(h=>String(h.taskId)===String(t.id)&&h.date===session.date&&h.kind!=='extra');
 event.source?.postMessage({type:'HAYATI_WIRD_ACK',token,ok:saved,message:saved?'تم تسجيل الورد في حياتي بنجاح.':'لم ينجح حفظ الورد في حياتي. حاول مرة أخرى.'},event.origin);
 try{localStorage.setItem('tajweed-wird-ack:'+token,JSON.stringify({type:'HAYATI_WIRD_ACK',token,ok:saved,message:saved?'تم تسجيل الورد في حياتي بنجاح.':'لم ينجح حفظ الورد في حياتي. حاول مرة أخرى.'}))}catch(e){}
 if(saved){try{sessionStorage.removeItem('hayati-wird-session:'+token);localStorage.removeItem('hayati-wird-session:'+token);localStorage.removeItem('hayati-wird-completion-request')}catch(e){}}
});
window.addEventListener('storage',function(event){
 if(!event.newValue)return;
 if(event.key==='hayati-extra-wird-completion-request'){
  try{
   const data=JSON.parse(event.newValue);
   if(data&&data.type==='TAJWEED_EXTRA_WIRD_COMPLETE'){
    const ack=handleExtraWirdComplete(data,null,true);
    if(ack){try{localStorage.removeItem('hayati-extra-wird-completion-request')}catch(e){}}
   }
  }catch(e){}
  return;
 }
 if(event.key!=='hayati-wird-completion-request')return;
 try{const data=JSON.parse(event.newValue);window.dispatchEvent(new MessageEvent('message',{data,origin:'https://8kaneki8.github.io'}))}catch(e){}
});
processPendingExtraWirdRequest();
try{const pendingDaily=localStorage.getItem('hayati-wird-completion-request');if(pendingDaily){const data=JSON.parse(pendingDaily);if(data&&data.type==='TAJWEED_WIRD_COMPLETE')window.dispatchEvent(new MessageEvent('message',{data,origin:'https://8kaneki8.github.io'}))}}catch(e){}
window.hayatiCompleteWird=function(taskId){
 const p=plan();if(!p||p.active===false||Number(p.currentPage)>604)return;
 p.history=p.history||[];
 const t=taskId?db.tasks.find(x=>String(x.id)===String(taskId)):ensureTask();
 const date=t?.quranWirdDate||today();
 if(p.history.some(h=>h.date===date&&h.kind!=='extra')){toast('تم تسجيل ورد هذا اليوم بالفعل');return}
 const r=t&&t.quranWirdStartPage?pageRange(Number(t.quranWirdStartPage),Math.max(1,Number(t.quranWirdEndPage)-Number(t.quranWirdStartPage)+1)):pageRange(Number(p.currentPage)||1,Number(p.pagesPerDay)||1);
 if(t){t.status='done';t.completedAt=Date.now()}
 p.history.push({date,kind:'daily',startPage:r.start,endPage:r.end,taskId:t?.id||null,completedAt:Date.now()});
 p.currentPage=Math.max(Number(p.currentPage)||1,r.end+1,furthestPage(p)+1);p.lastCompletedAt=Date.now();extraLinkMemo=null;save();render();toast('تقبل الله، تم تسجيل إنجاز الورد');
};
function undoWird(task){
 const p=plan();if(!p||!confirm('إلغاء تسجيل إتمام الورد؟ سيعود نفس مقدار الصفحات ليكون هو الورد الحالي.'))return;
 const i=(p.history||[]).findIndex(h=>h.taskId===task.id);if(i<0)return;
 const h=p.history[i];p.history.splice(i,1);p.currentPage=Math.max(Number(p.startPage)||1,...p.history.map(x=>Number(x.endPage)||0).map(n=>n+1));task.status='todo';delete task.completedAt;save();render();toast('تم التراجع عن إتمام الورد');
}
const baseSetTaskResult=window.setTaskResult;if(typeof baseSetTaskResult==='function')window.setTaskResult=function(id,result){const t=db.tasks.find(x=>String(x.id)===String(id));if(t&&t.quranWirdPlanId&&plan()?.id===t.quranWirdPlanId){if(t.status==='done'&&result!=='done')return undoWird(t);if(result==='done'){toast('لإتمام الورد، افتحه في تجويد واضغط «إنهاء الورد».');return}}return baseSetTaskResult(id,result)};const baseToggle=window.toggleTask;
if(typeof baseToggle==='function')window.toggleTask=function(id){
 const t=db.tasks.find(x=>String(x.id)===String(id));
 if(t&&t.quranWirdPlanId&&plan()?.id===t.quranWirdPlanId){
  if(t.status==='done')return undoWird(t);
  toast('لإتمام الورد، افتحه في تجويد واضغط «إنهاء الورد».');
  return;
 }
 return baseToggle(id);
};
// Quran wird completion is intentionally never inferred from a timer; the reader's explicit confirmation is required.
const baseQuran=window.quran;
if(typeof baseQuran==='function')window.quran=function(){const panel=renderPanel();return panel+baseQuran()};
})();
