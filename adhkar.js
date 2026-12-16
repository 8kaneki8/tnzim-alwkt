/* Hayati Adhkar: daily morning/evening remembrance, local persistence and task bridge. */
(function(){
'use strict';
const escA=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base=[
['الاستعاذة والبسملة','أعوذ بالله السميع العليم من الشيطان الرجيم، بسم الله الرحمن الرحيم',1,'تمهيد القراءة'],
['سورة الفاتحة','الحمد لله رب العالمين ۞ الرحمن الرحيم ۞ مالك يوم الدين ۞ إياك نعبد وإياك نستعين ۞ اهدنا الصراط المستقيم ۞ صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين',1,'القرآن الكريم'],
['أوائل سورة البقرة','الم ۞ ذلك الكتاب لا ريب فيه هدى للمتقين ۞ الذين يؤمنون بالغيب ويقيمون الصلاة ومما رزقناهم ينفقون ۞ والذين يؤمنون بما أنزل إليك وما أنزل من قبلك وبالآخرة هم يوقنون ۞ أولئك على هدى من ربهم وأولئك هم المفلحون',1,'البقرة: 1–5'],
['آية الكرسي','الله لا إله إلا هو الحي القيوم لا تأخذه سنة ولا نوم له ما في السماوات وما في الأرض من ذا الذي يشفع عنده إلا بإذنه يعلم ما بين أيديهم وما خلفهم ولا يحيطون بشيء من علمه إلا بما شاء وسع كرسيه السماوات والأرض ولا يؤوده حفظهما وهو العلي العظيم',1,'البقرة: 255'],
['خواتيم سورة البقرة','لله ما في السماوات وما في الأرض وإن تبدوا ما في أنفسكم أو تخفوه يحاسبكم به الله فيغفر لمن يشاء ويعذب من يشاء والله على كل شيء قدير ۞ آمن الرسول بما أنزل إليه من ربه والمؤمنون كل آمن بالله وملائكته وكتبه ورسله لا نفرق بين أحد من رسله وقالوا سمعنا وأطعنا غفرانك ربنا وإليك المصير ۞ لا يكلف الله نفسًا إلا وسعها لها ما كسبت وعليها ما اكتسبت ربنا لا تؤاخذنا إن نسينا أو أخطأنا ربنا ولا تحمل علينا إصرًا كما حملته على الذين من قبلنا ربنا ولا تحملنا ما لا طاقة لنا به واعف عنا واغفر لنا وارحمنا أنت مولانا فانصرنا على القوم الكافرين',1,'البقرة: 284–286'],
['سورة الإخلاص','بسم الله الرحمن الرحيم ۞ قل هو الله أحد ۞ الله الصمد ۞ لم يلد ولم يولد ۞ ولم يكن له كفوًا أحد',3,''],
['سورة الفلق','بسم الله الرحمن الرحيم ۞ قل أعوذ برب الفلق ۞ من شر ما خلق ۞ ومن شر غاسق إذا وقب ۞ ومن شر النفاثات في العقد ۞ ومن شر حاسد إذا حسد',3,''],
['سورة الناس','بسم الله الرحمن الرحيم ۞ قل أعوذ برب الناس ۞ ملك الناس ۞ إله الناس ۞ من شر الوسواس الخناس ۞ الذي يوسوس في صدور الناس ۞ من الجنة والناس',3,''],
['أصبحنا وأصبح الملك لله','أصبحنا وأصبح الملك لله والحمد لله لا شريك له لا إله إلا هو وإليه النشور',3,''],
['فطرة الإسلام','أصبحنا على فطرة الإسلام وعلى كلمة الإخلاص وعلى دين نبينا محمد صلى الله عليه وسلم وعلى ملة أبينا إبراهيم حنيفًا مسلمًا وما كان من المشركين',3,''],
['نعمة الله وعافيته','اللهم إني أصبحت منك في نعمة وعافية وستر فأتمم نعمتك عليّ وعافيتك وسترك في الدنيا والآخرة',3,''],
['شكر النعمة','اللهم ما أصبح بي من نعمة أو بأحد من خلقك فمنك وحدك لا شريك لك فلك الحمد ولك الشكر',3,''],
['بسم الله الذي لا يضر','بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم',3,'حديث صحيح: من قاله ثلاث مرات صباحًا لم تفجأه فجأة بلاء حتى يمسي، ومن قاله مساءً لم تفجأه فجأة بلاء حتى يصبح. الراوي: عثمان بن عفان رضي الله عنه؛ أبو داود 5088، والترمذي 3388، وابن ماجه 3869.'],
['الحمد','يا ربي لك الحمد كما ينبغي لجلال وجهك وعظيم سلطانك',3,''],
['الرضا بالله','رضيت بالله ربًا وبالإسلام دينًا وبسيدنا محمد صلى الله عليه وسلم رسولًا ونبيًا',3,''],
['التسبيح العظيم','سبحان الله وبحمده عدد خلقه ورضا نفسه وزنة عرشه ومداد كلماته',3,''],
['الاستعاذة من الشرك','اللهم إنا نعوذ بك من أن نشرك بك شيئًا نعلمه ونستغفرك لما لا نعلمه',3,''],
['الاستعاذة بكلمات الله','أعوذ بكلمات الله التامات من شر ما خلق',3,''],
['دعاء الهم والحزن','اللهم إني أعوذ بك من الهم والحزن وأعوذ بك من العجز والكسل وأعوذ بك من الجبن والبخل وأعوذ بك من غلبة الدين وقهر الرجال',3,''],
['الاستعاذة من الكفر والفقر','اللهم إني أعوذ بك من الكفر والفقر وأعوذ بك من عذاب القبر لا إله إلا أنت',3,''],
['سؤال العافية','اللهم عافني في بدني اللهم عافني في سمعي اللهم عافني في بصري لا إله إلا أنت',3,''],
['سيد الاستغفار','اللهم أنت ربي لا إله إلا أنت خلقتني وأنا عبدك وأنا على عهدك ووعدك ما استطعت أعوذ بك من شر ما صنعت أبوء لك بنعمتك عليّ وأبوء بذنبي فاغفر لي فإنه لا يغفر الذنوب إلا أنت',1,''],
['الاستغفار','أستغفر الله الذي لا إله إلا هو الحي القيوم وأتوب إليه',3,''],
['الصلاة على النبي ﷺ','اللهم صل على سيدنا محمد عبدك ونبيك ورسولك النبي الأمي وعلى آله وصحبه وسلم تسليمًا عدد ما أحاط به علمك وخط به قلمك وأحصاه كتابك وارض اللهم عن ساداتنا أبي بكر وعمر وعثمان وعلي وعن الصحابة أجمعين وعن التابعين وتابعيهم بإحسان إلى يوم الدين',1,''],
['ختام الذكر','سبحانك اللهم وبحمدك أشهد أن لا إله إلا أنت أستغفرك وأتوب إليك',3,''],
['ختام القرآن','سبحان ربك رب العزة عما يصفون وسلام على المرسلين والحمد لله رب العالمين',1,'']
];
const eveningText=s=>s.replace(/أصبحنا/g,'أمسينا').replace(/أصبحنا/g,'أمسينا').replace(/أصبحت/g,'أمسيت').replace(/أصبح/g,'أمسى').replace(/النشور/g,'المصير');
const stableIds={'الاستعاذة والبسملة':'a0','سورة الفاتحة':'a1','أوائل سورة البقرة':'a2','آية الكرسي':'a3','خواتيم سورة البقرة':'a4','سورة الإخلاص':'a5','سورة الفلق':'a6','سورة الناس':'a7','أصبحنا وأصبح الملك لله':'a8','فطرة الإسلام':'a9','نعمة الله وعافيته':'a10','شكر النعمة':'a11','بسم الله الذي لا يضر':'a12','الحمد':'a13','الرضا بالله':'a14','التسبيح العظيم':'a15','الاستعاذة من الشرك':'a16','الاستعاذة بكلمات الله':'a17','دعاء الهم والحزن':'a18','الاستعاذة من الكفر والفقر':'a19','سؤال العافية':'a20','سيد الاستغفار':'a21','الاستغفار':'a22','الصلاة على النبي ﷺ':'a24','ختام الذكر':'a25','ختام القرآن':'a26'};\nfunction items(mode){
 const order=['الاستعاذة والبسملة','سورة الفاتحة','أوائل سورة البقرة','آية الكرسي','خواتيم سورة البقرة','سورة الإخلاص','سورة الفلق','سورة الناس','بسم الله الذي لا يضر','أصبحنا وأصبح الملك لله','فطرة الإسلام','نعمة الله وعافيته','شكر النعمة','الحمد','الرضا بالله','التسبيح العظيم','الاستعاذة من الشرك','الاستعاذة بكلمات الله','دعاء الهم والحزن','الاستعاذة من الكفر والفقر','سؤال العافية','سيد الاستغفار','الاستغفار','ختام الذكر','الصلاة على النبي ﷺ','ختام القرآن'];
 const rank=new Map(order.map((title,index)=>[title,index]));
 return base.map((x,i)=>({id:stableIds[x[0]]||('a'+i),title:x[0],text:mode==='evening'?eveningText(x[1]):x[1],target:x[2],note:x[3],benefit:x[4]||'',_order:i}))
 .sort((a,b)=>(rank.get(a.title)??order.length+(a.title==='بسم الله الذي لا يضر'?0:1))-(rank.get(b.title)??order.length+(b.title==='بسم الله الذي لا يضر'?0:1))||a._order-b._order)
 .map(({_order,...item})=>item);
}
const verifiedDetails={
 'بسم الله الذي لا يضر':{benefit:'من قال هذا الذكر ثلاث مرات صباحًا لم تصبه فجأة بلاء حتى يمسي، ومن قاله مساءً لم تصبه فجأة بلاء حتى يصبح.',hadith:'«ما من عبد يقول في صباح كل يوم ومساء كل ليلة: بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم، ثلاث مرات، فيضره شيء».',narrator:'عثمان بن عفان رضي الله عنه',source:'سنن أبي داود (5088)، جامع الترمذي (3388)، سنن ابن ماجه (3869).',grade:'صححه الألباني في صحيح أبي داود، وحسنه/صححه عدد من أهل العلم.',url:'https://dorar.net/hadith/sharh/61182'}
};
function detailHtml(it){
 const d=verifiedDetails[it.title];
 const esc=escA;
 if(d)return '<details class="adhkar-detail"><summary>فضل الذكر والحديث</summary><div class="adhkar-detail-body"><b>الفضل</b><p>'+esc(d.benefit)+'</p><b>الحديث</b><blockquote>'+esc(d.hadith)+'</blockquote><p>الراوي: '+esc(d.narrator)+'</p><p>المصدر: '+esc(d.source)+'</p><p>درجة الحديث: '+esc(d.grade)+'</p><a href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">عرض التخريج والتحقق</a></div></details>';
 return '<details class="adhkar-detail"><summary>فضل الذكر والحديث</summary><div class="adhkar-detail-body"><p>لم يُدرج فضل خاص أو حديث لهذا الذكر قبل استكمال التحقق من مصدره ودرجته. لا يعني ذلك الحكم بضعف الذكر أو عدم مشروعيته.</p><p>عدد التكرار المعروض: '+Number(it.target)+'.</p></div></details>';
}
function key(){return 'adhkarProgress';}
function state(mode){db[key()]=db[key()]||{};const date=today();db[key()][date]=db[key()][date]||{morning:{counts:{}},evening:{counts:{}}};return db[key()][date][mode];}
function ensureTasks(){db.recurringTasks=db.recurringTasks||[];['morning','evening'].forEach((m,i)=>{const rid='hayati-adhkar-'+m;if(!db.recurringTasks.some(r=>String(r.id)===rid)){db.recurringTasks.push({id:rid,title:i?'أذكار المساء':'أذكار الصباح',startDate:today(),daysOfWeek:[0,1,2,3,4,5,6],time:'',category:'ديني وعبادات',priority:'',durationMinutes:10,active:true,skipDates:[]});}});if(typeof ensureRecurringTasks==='function')ensureRecurringTasks();}
function syncTask(mode,done){const rid='hayati-adhkar-'+mode;const t=db.tasks.find(x=>String(x.recurringId)===rid&&x.date===today());if(t){t.status=done?'done':'todo';t.adhkarAuto=true;}save();}
function doneCount(mode){const a=items(mode),s=state(mode);return a.filter(x=>(s.counts[x.id]||0)>=x.target).length;}
function completed(mode){return doneCount(mode)===items(mode).length;}
function css(){if(document.getElementById('adhkar-style'))return;const st=document.createElement('style');st.id='adhkar-style';st.textContent=`
body.adhkar-focus-mode{overflow-x:hidden;background:var(--bg)}
body.adhkar-focus-mode .sidebar,body.adhkar-focus-mode .topbar,body.adhkar-focus-mode #modalRoot,body.adhkar-focus-mode #hayatiSmartBar{display:none!important}
body.adhkar-focus-mode .app{display:block!important;min-height:100svh}
body.adhkar-focus-mode .main{width:100%!important;max-width:none!important;margin:0!important;min-height:100svh}
body.adhkar-focus-mode .content{width:100%;max-width:none;margin:0;padding:0!important;min-height:100svh}
body.adhkar-focus-mode #view{min-height:100svh}
.adhkar-home{display:grid;gap:22px}.adhkar-home-intro{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:clamp(20px,4vw,34px);border:1px solid var(--line);border-radius:24px;background:linear-gradient(125deg,var(--surface),var(--pale));}.adhkar-eyebrow{font-size:12px;color:var(--blue);font-weight:800;letter-spacing:.04em}.adhkar-home-intro h2{font-size:clamp(21px,3vw,30px);margin:8px 0}.adhkar-home-intro p,.adhkar-home-copy p{color:var(--muted);line-height:1.8;margin:0}.adhkar-home-clock{min-width:145px;display:grid;justify-items:center;gap:6px;padding:15px;border-radius:18px;background:var(--surface);color:var(--muted);font-size:12px}.adhkar-home-clock strong{font-size:23px;color:var(--text);font-variant-numeric:tabular-nums}.adhkar-home-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.adhkar-home-card{display:flex;gap:18px;align-items:flex-start;padding:clamp(18px,3vw,28px);border:1px solid var(--line);border-radius:22px;background:var(--surface);box-shadow:0 10px 35px #173b5b0a}.adhkar-home-symbol{width:54px;height:54px;flex:0 0 54px;display:grid;place-items:center;border-radius:17px;background:var(--pale);font-size:26px;color:var(--blue)}.adhkar-home-copy{flex:1;min-width:0}.adhkar-home-copy h2{font-size:21px;margin:2px 0 5px}.adhkar-home-meta{display:flex;justify-content:space-between;margin:20px 0 8px;font-size:12px;color:var(--muted)}.adhkar-home-meta b{color:var(--blue)}.adhkar-home-card .adhkar-progress{height:8px}.adhkar-start-btn{margin-top:20px;min-width:145px;display:inline-flex;align-items:center;justify-content:center;gap:15px}.adhkar-home-foot{padding:14px 17px;border-radius:14px;background:var(--pale);color:var(--muted);font-size:13px;text-align:center}.adhkar-focus-mode .adhkar-home{display:none}@media(max-width:700px){.adhkar-home-intro{align-items:flex-start;flex-direction:column}.adhkar-home-grid{grid-template-columns:1fr}.adhkar-home-card{gap:13px}.adhkar-home-clock{width:100%;grid-template-columns:auto 1fr auto;justify-items:start;align-items:center}}.adhkar-wrap{min-height:100svh;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px;padding:18px clamp(12px,4vw,48px) 28px}
.adhkar-focus-exit{width:min(900px,100%);display:flex;justify-content:flex-start}
.adhkar-focus-exit button,.adhkar-option-btn{border:1px solid var(--line);background:var(--surface);color:var(--text);padding:9px 14px;border-radius:13px;font:inherit;cursor:pointer}
.adhkar-stage{width:min(900px,100%);display:grid;gap:14px}
.adhkar-topline{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--muted);font-size:13px}
.adhkar-progress{height:7px;background:var(--line);border-radius:30px;overflow:hidden}
.adhkar-progress span{display:block;height:100%;background:linear-gradient(90deg,#16a36d,#73d2a5);transition:width .25s}
.adhkar-card{min-height:min(64svh,620px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:clamp(20px,5vw,54px);border:1px solid var(--line);border-radius:28px;background:var(--surface);text-align:center;box-shadow:0 18px 60px #173b5b12;animation:adhkarEnter .3s ease}
.adhkar-card h2{font-size:clamp(17px,2.3vw,23px);margin:10px 0;color:var(--muted)}
.adhkar-text{font-family:serif;font-size:clamp(27px,4.2vw,43px);line-height:2.05;max-width:790px;margin:15px auto 12px;color:var(--text)}
.adhkar-detail{width:min(760px,100%);margin:12px auto 0;text-align:right;border:1px solid var(--line);border-radius:14px;background:var(--pale);color:var(--text);font-size:13px;line-height:1.9}.adhkar-detail summary{cursor:pointer;padding:10px 14px;font-weight:800}.adhkar-detail-body{padding:0 14px 12px}.adhkar-detail-body p{margin:5px 0}.adhkar-detail-body blockquote{margin:6px 0;padding:9px 12px;border-right:3px solid var(--blue);background:var(--surface);border-radius:8px}.adhkar-detail-body a{color:var(--blue);text-decoration:underline}.adhkar-benefit{width:min(760px,100%);margin:4px auto 14px;padding:12px 16px;border-radius:15px;background:var(--pale);color:var(--text);font-size:13px;line-height:1.9;text-align:right}
.adhkar-counter{font-size:14px;color:var(--muted);margin:10px 0}
.adhkar-tap{width:clamp(108px,17vw,142px);height:clamp(108px,17vw,142px);border-radius:50%;border:9px solid #dceee7;background:linear-gradient(145deg,#16865e,#0b6849);color:#fff;font-size:35px;font-weight:800;box-shadow:0 10px 30px #16865e35;cursor:pointer;transition:transform .12s}
.adhkar-tap:active{transform:scale(.94)}
.adhkar-hint{font-size:12px;color:var(--muted);margin-top:7px}
.adhkar-tools{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:9px}
.adhkar-tools button{font:inherit}
.adhkar-timer{display:flex;align-items:center;justify-content:center;gap:9px;flex-wrap:wrap;padding:9px 14px;border:1px solid var(--line);border-radius:15px;background:var(--surface);color:var(--muted);font-size:13px}
.adhkar-timer strong{font-variant-numeric:tabular-nums;color:var(--text);font-size:16px;min-width:48px}
.adhkar-timer button{border:0;background:var(--pale);color:var(--blue);border-radius:9px;padding:5px 10px;cursor:pointer}
.adhkar-complete{padding:22px;text-align:center;border-radius:18px;background:#e9f8ef;color:#176344}
.dark .adhkar-benefit{background:#172b40;color:#e8f4ff}
@keyframes adhkarEnter{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:600px){.adhkar-wrap{justify-content:flex-start;padding-top:12px}.adhkar-card{min-height:62svh;border-radius:22px;padding:18px 14px}.adhkar-text{line-height:1.9}.adhkar-tools{gap:7px}.adhkar-option-btn{padding:8px 11px}}
@media(prefers-reduced-motion:reduce){.adhkar-card{animation:none}.adhkar-progress span{transition:none}}
`;document.head.appendChild(st);}
window.adhkarMode='morning';window.adhkarIndex=0;
window.adhkarPage=function(){
css();ensureTasks();
if(document.body.classList.contains('adhkar-focus-mode')){
 const arr=items(window.adhkarMode),s=state(window.adhkarMode),idx=Math.max(0,Math.min(arr.length-1,window.adhkarIndex)),it=arr[idx];
 const done=doneCount(window.adhkarMode),all=completed(window.adhkarMode),count=s.counts[it.id]||0,total=arr.reduce((n,x)=>n+x.target,0),finished=arr.reduce((n,x)=>n+Math.min(s.counts[x.id]||0,x.target),0),pct=Math.round(finished/total*100);
 const label=window.adhkarMode==='evening'?'أذكار المساء':'أذكار الصباح';
 if(all)return '<main class="adhkar-wrap"><div class="adhkar-focus-exit"><button onclick="exitAdhkarFocus()">← العودة إلى الأذكار</button></div><section class="adhkar-card"><div class="adhkar-complete"><div style="font-size:42px">✓</div><h2>أتممت '+label+'</h2><p>تقبّل الله منك، وجعل ذكرك طمأنينة لقلبك.</p></div><div class="adhkar-tools"><button class="adhkar-option-btn" onclick="exitAdhkarFocus()">العودة إلى صفحة الأذكار</button></div></section></main>';
 return '<main class="adhkar-wrap"><div class="adhkar-focus-exit"><button onclick="exitAdhkarFocus()">← إنهاء الورد والخروج</button></div><section class="adhkar-stage"><div class="adhkar-topline"><span>'+label+'</span><span>الذكر '+(idx+1)+' من '+arr.length+' · '+done+' مكتمل</span></div><div class="adhkar-progress"><span style="width:'+pct+'%"></span></div><article class="adhkar-card"><h2>'+it.title+'</h2><div class="adhkar-text">'+it.text+'</div>'+(it.note?'<div class="adhkar-benefit">'+escA(it.note)+'</div>':'')+detailHtml(it)+'<div class="adhkar-counter">العدد: <strong>'+count+'</strong> / '+it.target+'</div><button class="adhkar-tap" aria-label="تسبيح" onclick="adhkarTap()">'+count+'</button><div class="adhkar-hint">اضغط على المسبحة أو مفتاح Enter للتسبيح</div></article><div class="adhkar-timer"><span>وقت الورد</span><strong id="adhkarElapsed">'+String(Math.floor((window.adhkarElapsed||0)/60)).padStart(2,'0')+':'+String((window.adhkarElapsed||0)%60).padStart(2,'0')+'</strong><button id="adhkarTimerToggle" onclick="adhkarTimerToggle()">'+(window.adhkarTimerRunning?'إيقاف مؤقت':'ابدأ')+'</button><button onclick="adhkarTimerReset()">إعادة</button></div><div class="adhkar-tools"><button class="adhkar-option-btn" onclick="adhkarUndo()">تراجع</button><button class="adhkar-option-btn" onclick="adhkarReset()">إعادة العداد</button><button class="adhkar-option-btn" onclick="adhkarMove(-1)" '+(idx===0?'disabled':'')+'>السابق</button><button class="adhkar-option-btn" onclick="adhkarMove(1)" '+(idx===arr.length-1?'disabled':'')+'>التالي</button></div></section></main>';
}

const modes=['morning','evening'];
const cards=modes.map(mode=>{
 const arr=items(mode),s=state(mode),done=doneCount(mode),pct=Math.round(done/arr.length*100);
 const isMorning=mode==='morning',label=isMorning?'أذكار الصباح':'أذكار المساء',symbol=isMorning?'☀':'☾';
 return '<section class="adhkar-home-card '+mode+'"><div class="adhkar-home-symbol">'+symbol+'</div><div class="adhkar-home-copy"><h2>'+label+'</h2><p>ورد يومي بهدوء وطمأنينة</p><div class="adhkar-home-meta"><span>'+done+' من '+arr.length+' ذكر مكتمل</span><b>'+pct+'%</b></div><div class="adhkar-progress"><span style="width:'+pct+'%"></span></div><button class="btn adhkar-start-btn" onclick="adhkarStart(\''+mode+'\')">ابدأ الورد <span>←</span></button></div></section>';
}).join('');
const elapsed=window.adhkarElapsed||0;
return '<div class="adhkar-home">'+head('خصص دقائق من يومك للمحافظة على أذكار الصباح والمساء')+'<div class="adhkar-home-intro"><div><span class="adhkar-eyebrow">وردك اليومي</span><h2>ابدأ يومك بذكر الله، واختمه بطمأنينة</h2><p>اختر الورد الذي تريد أداءه. ستنتقل إلى مساحة هادئة مخصصة للذكر دون مشتتات.</p></div><div class="adhkar-home-clock">◷ <span>وقت وردك اليوم</span><strong>'+String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0')+'</strong></div></div><div class="adhkar-home-grid">'+cards+'</div><div class="adhkar-home-foot">يُحفظ تقدمك تلقائيًا على هذا الجهاز، ويمكنك إكمال الورد في أي وقت.</div></div>';
};
window.adhkarStart=function(mode){window.adhkarMode=mode==='evening'?'evening':'morning';const arr=items(window.adhkarMode),s=state(window.adhkarMode);window.adhkarIndex=Math.max(0,arr.findIndex(x=>(s.counts[x.id]||0)<x.target));document.body.classList.add('adhkar-focus-mode');render();};
window.exitAdhkarFocus=function(){document.body.classList.remove('adhkar-focus-mode');if(window.adhkarTimerHandle)clearInterval(window.adhkarTimerHandle);window.adhkarTimerHandle=null;window.adhkarTimerRunning=false;go('adhkar');};
window.setAdhkarMode=function(m){window.adhkarMode=m;window.adhkarIndex=0;render();};
window.adhkarSelect=function(i){window.adhkarIndex=Math.max(0,Math.min(items(window.adhkarMode).length-1,i));render();};
window.adhkarMove=function(d){window.adhkarIndex=Math.max(0,Math.min(items(window.adhkarMode).length-1,window.adhkarIndex+d));render();};
window.adhkarTap=function(){const mode=window.adhkarMode,arr=items(mode),it=arr[window.adhkarIndex],s=state(mode),n=s.counts[it.id]||0;if(n>=it.target)return;s.counts[it.id]=n+1;if(s.counts[it.id]>=it.target){save();render();if(typeof toast==='function')toast('اكتمل الذكر، أحسنت');const finishedIndex=window.adhkarIndex;setTimeout(()=>{if(window.adhkarIndex===finishedIndex&&window.adhkarMode===mode&&window.adhkarIndex<arr.length-1){window.adhkarIndex++;render();}},650);return;}save();render();};
window.adhkarElapsed=window.adhkarElapsed||0;window.adhkarTimerRunning=window.adhkarTimerRunning||false;window.adhkarTimerHandle=window.adhkarTimerHandle||null;
window.adhkarTimerPaint=function(){const el=document.getElementById('adhkarElapsed');if(el){const m=String(Math.floor(window.adhkarElapsed/60)).padStart(2,'0'),s=String(window.adhkarElapsed%60).padStart(2,'0');el.textContent=m+':'+s;}const b=document.getElementById('adhkarTimerToggle');if(b)b.textContent=window.adhkarTimerRunning?'إيقاف مؤقت':'ابدأ';};
window.adhkarTimerToggle=function(){window.adhkarTimerRunning=!window.adhkarTimerRunning;if(window.adhkarTimerHandle)clearInterval(window.adhkarTimerHandle);window.adhkarTimerHandle=null;if(window.adhkarTimerRunning)window.adhkarTimerHandle=setInterval(()=>{window.adhkarElapsed++;window.adhkarTimerPaint();},1000);window.adhkarTimerPaint();};
window.adhkarTimerReset=function(){window.adhkarElapsed=0;window.adhkarTimerPaint();};
if(!window.__adhkarEnterBound){window.__adhkarEnterBound=true;document.addEventListener('keydown',e=>{if(e.key!=='Enter'||!document.body.classList.contains('adhkar-focus-mode'))return;const t=e.target;if(t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable))return;e.preventDefault();window.adhkarTap();});}
window.adhkarUndo=function(){const it=items(window.adhkarMode)[window.adhkarIndex],s=state(window.adhkarMode);s.counts[it.id]=Math.max(0,(s.counts[it.id]||0)-1);save();render();};
window.adhkarReset=function(){const it=items(window.adhkarMode)[window.adhkarIndex];if(!confirm('إعادة عداد هذا الذكر إلى الصفر؟'))return;state(window.adhkarMode).counts[it.id]=0;save();render();};
/* Keep the Adhkar entry visible even if the optional navigation enhancer is unavailable. */
const adhkarNav=document.getElementById('nav');
if(adhkarNav&&!adhkarNav.querySelector('[data-page="adhkar"]')){const adhkarButton=document.createElement('button');adhkarButton.type='button';adhkarButton.dataset.page='adhkar';adhkarButton.innerHTML='<span class="ico">☾</span>الأذكار';adhkarNav.appendChild(adhkarButton);}
if(typeof navItems!=='undefined'&&!navItems.some(x=>x[0]==='adhkar'))navItems.splice(navItems.length-1,0,['adhkar','☾','الأذكار']);
if(typeof titles!=='undefined')titles.adhkar='الأذكار';if(typeof rebuildNav==='function')rebuildNav();
})();
