/* Hayati Adhkar: daily morning/evening remembrance, local persistence and task bridge. */
(function(){
'use strict';
const escA=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base=[
['آية الكرسي','الله لا إله إلا هو الحي القيوم لا تأخذه سنة ولا نوم له ما في السماوات وما في الأرض من ذا الذي يشفع عنده إلا بإذنه يعلم ما بين أيديهم وما خلفهم ولا يحيطون بشيء من علمه إلا بما شاء وسع كرسيه السماوات والأرض ولا يؤوده حفظهما وهو العلي العظيم',1,'البقرة: 255'],
['سورة الإخلاص','بسم الله الرحمن الرحيم ۞ قل هو الله أحد ۞ الله الصمد ۞ لم يلد ولم يولد ۞ ولم يكن له كفوًا أحد',3,''],
['سورة الفلق','بسم الله الرحمن الرحيم ۞ قل أعوذ برب الفلق ۞ من شر ما خلق ۞ ومن شر غاسق إذا وقب ۞ ومن شر النفاثات في العقد ۞ ومن شر حاسد إذا حسد',3,''],
['سورة الناس','بسم الله الرحمن الرحيم ۞ قل أعوذ برب الناس ۞ ملك الناس ۞ إله الناس ۞ من شر الوسواس الخناس ۞ الذي يوسوس في صدور الناس ۞ من الجنة والناس',3,''],
['أصبحنا وأصبح الملك لله','أصبحنا وأصبح الملك لله رب العالمين، اللهم إني أسألك خير هذا اليوم: فتحه ونصره ونوره وبركته وهداه، وأعوذ بك من شر ما فيه وشر ما بعده',1,''],
['فطرة الإسلام','أصبحنا على فطرة الإسلام، وعلى كلمة الإخلاص، وعلى دين نبينا محمد صلى الله عليه وسلم، وعلى ملة أبينا إبراهيم حنيفًا مسلمًا، وما أنا من المشركين',1,'',['morning']],
['شكر النعمة','اللهم ما أصبح بي من نعمة أو بأحد من خلقك فمنك وحدك لا شريك لك، فلك الحمد ولك الشكر',1,''],
['بسم الله الذي لا يضر','بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم',3,''],
['الرضا بالله','رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد صلى الله عليه وسلم نبيًا',3,''],
['سيد الاستغفار','اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت',1,''],
['التسبيح','سبحان الله وبحمده',100,''],
['التسبيح العظيم','سبحان الله وبحمده عدد خلقه ورضا نفسه وزنة عرشه ومداد كلماته',3,'',['morning']],
['سؤال العافية','اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري، لا إله إلا أنت',3,''],
['الاستعاذة من الكفر والفقر','اللهم إني أعوذ بك من الكفر والفقر، وأعوذ بك من عذاب القبر، لا إله إلا أنت',3,''],
['الاستعاذة بكلمات الله','أعوذ بكلمات الله التامات من شر ما خلق',3,'',['evening']]
];

const eveningText=s=>s.replace(/أصبحنا/g,'أمسينا').replace(/أصبحنا/g,'أمسينا').replace(/أصبحت/g,'أمسيت').replace(/أصبح/g,'أمسى').replace(/النشور/g,'المصير');
const stableIds={'آية الكرسي':'a3','سورة الإخلاص':'a5','سورة الفلق':'a6','سورة الناس':'a7','أصبحنا وأصبح الملك لله':'a8','فطرة الإسلام':'a9','شكر النعمة':'a11','بسم الله الذي لا يضر':'a12','الرضا بالله':'a14','سيد الاستغفار':'a21','التسبيح':'a22','التسبيح العظيم':'a15','سؤال العافية':'a20','الاستعاذة من الكفر والفقر':'a19','الاستعاذة بكلمات الله':'a17'}
function items(mode){
 const order=['آية الكرسي','سورة الإخلاص','سورة الفلق','سورة الناس','أصبحنا وأصبح الملك لله','فطرة الإسلام','شكر النعمة','بسم الله الذي لا يضر','الرضا بالله','سيد الاستغفار','التسبيح','التسبيح العظيم','سؤال العافية','الاستعاذة من الكفر والفقر','الاستعاذة بكلمات الله'];
 return base.filter(x=>!x[4]||x[4].includes(mode)).map((x,i)=>({id:stableIds[x[0]]||('adhkar-'+x[0]),title:x[0],text:mode==='evening'?eveningText(x[1]):x[1],target:x[2],note:x[3],_order:i})).sort((a,b)=>order.indexOf(a.title)-order.indexOf(b.title));
}
const verifiedDetails={
 'آية الكرسي':{benefit:'ورد قراءتها صباحًا ومساءً في آثار وأحاديث صححها بعض أهل العلم؛ أُثبت هنا أصل القراءة دون الجزم بفضل زائد مختلف فيه.',hadith:'حديث أبي أمامة في فضل قراءتها دبر كل صلاة، وأثر قراءتها عند الصباح والمساء.',narrator:'أبو أمامة الباهلي رضي الله عنه في حديث دبر الصلاة.',source:'النسائي في السنن الكبرى (9848) لحديث دبر الصلاة؛ وأصل الآية سورة البقرة (255).',grade:'حديث دبر الصلاة صححه الألباني؛ أما تخصيص فضل الصباح والمساء فله طرق وكلام لأهل العلم.',url:'https://dorar.net/hadith/search?q=آية%20الكرسي%20حين%20يصبح'},
 'سورة الإخلاص':{benefit:'مع المعوذتين ثلاث مرات صباحًا ومساءً؛ جاء أنها تكفي قائلها من كل شيء.',hadith:'«قل هو الله أحد والمعوذتين حين تمسي وحين تصبح ثلاث مرات تكفيك من كل شيء».',narrator:'عبد الله بن خبيب رضي الله عنه.',source:'أبو داود (5082)، والترمذي (3575).',grade:'حسن عند جماعة من أهل العلم.',url:'https://dorar.net/hadith/search?q=قل%20هو%20الله%20أحد%20والمعوذتين%20ثلاث%20مرات'},
 'سورة الفلق':{benefit:'تُقرأ مع الإخلاص والناس ثلاث مرات صباحًا ومساءً؛ والحديث يذكر كفايتها من كل شيء.',hadith:'«قل هو الله أحد والمعوذتين حين تمسي وحين تصبح ثلاث مرات تكفيك من كل شيء».',narrator:'عبد الله بن خبيب رضي الله عنه.',source:'أبو داود (5082)، والترمذي (3575).',grade:'حسن عند جماعة من أهل العلم.',url:'https://dorar.net/hadith/search?q=قل%20هو%20الله%20أحد%20والمعوذتين%20ثلاث%20مرات'},
 'سورة الناس':{benefit:'تُقرأ مع الإخلاص والفلق ثلاث مرات صباحًا ومساءً؛ والحديث يذكر كفايتها من كل شيء.',hadith:'«قل هو الله أحد والمعوذتين حين تمسي وحين تصبح ثلاث مرات تكفيك من كل شيء».',narrator:'عبد الله بن خبيب رضي الله عنه.',source:'أبو داود (5082)، والترمذي (3575).',grade:'حسن عند جماعة من أهل العلم.',url:'https://dorar.net/hadith/search?q=قل%20هو%20الله%20أحد%20والمعوذتين%20ثلاث%20مرات'},
 'أصبحنا وأصبح الملك لله':{benefit:'دعاء نبوي يقال في الصباح، وله صيغة للمساء.',hadith:'«إذا أصبح أحدكم فليقل: أصبحنا وأصبح الملك لله رب العالمين...».',narrator:'أبو مالك الأشعري رضي الله عنه.',source:'أبو داود (5084)، وصحيح الجامع (352).',grade:'حسن.',url:'https://dorar.net/h/Ou7uc0J1'},
 'فطرة الإسلام':{benefit:'من أذكار الصباح الواردة، وتقال مرة واحدة.',hadith:'«أصبحنا على فطرة الإسلام، وعلى كلمة الإخلاص، وعلى دين نبينا محمد...».',narrator:'عبد الرحمن بن أبزى رضي الله عنه.',source:'مسند أحمد (15367) بحسب ترقيم بعض الطبعات؛ وانظر الدرر السنية (1633).',grade:'ورد بإسناد حسنه بعض أهل العلم؛ يرجى مراجعة اختلاف ألفاظ الروايات.',url:'https://dorar.net/hadith/search?q=أصبحنا%20على%20فطرة%20الإسلام'},
 'شكر النعمة':{benefit:'دعاء شكر لله على النعمة، يقال مرة صباحًا ومساءً.',hadith:'«اللهم ما أصبح بي من نعمة أو بأحد من خلقك فمنك وحدك لا شريك لك، فلك الحمد ولك الشكر».',narrator:'عبد الله بن غنام البياضي رضي الله عنه.',source:'أبو داود (5073)؛ وله روايات في عمل اليوم والليلة.',grade:'حسنه بعض أهل الحديث.',url:'https://dorar.net/hadith/search?q=اللهم%20ما%20أصبح%20بي%20من%20نعمة'},
 'بسم الله الذي لا يضر':{benefit:'من قاله ثلاث مرات صباحًا لم تصبه فجأة بلاء حتى يمسي، ومن قاله مساءً لم تصبه فجأة بلاء حتى يصبح.',hadith:'«ما من عبد يقول في صباح كل يوم ومساء كل ليلة: بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم، ثلاث مرات، فيضره شيء».',narrator:'عثمان بن عفان رضي الله عنه.',source:'أبو داود (5088)، والترمذي (3388)، وابن ماجه (3869).',grade:'حسنه الترمذي، وصححه الألباني في صحيح أبي داود.',url:'https://dorar.net/hadith/sharh/61182'},
 'الرضا بالله':{benefit:'من قاله ثلاث مرات صباحًا ومساءً كان حقًا على الله أن يرضيه يوم القيامة.',hadith:'«من قال: رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد رسولًا، وجبت له الجنة» وجاءت روايات في قوله صباحًا ومساءً.',narrator:'ثوبان رضي الله عنه في أصل الحديث.',source:'أبو داود (5072)، والترمذي (3389) بألفاظ متقاربة.',grade:'حسن وصحيح بمجموع طرقه عند عدد من أهل العلم.',url:'https://dorar.net/hadith/search?q=رضيت%20بالله%20ربا%20وبالإسلام%20دينا%20وبمحمد'},
 'سيد الاستغفار':{benefit:'من قاله موقنًا به صباحًا ثم مات قبل المساء دخل الجنة، ومن قاله مساءً ثم مات قبل الصباح دخل الجنة.',hadith:'حديث شداد بن أوس في سيد الاستغفار.',narrator:'شداد بن أوس رضي الله عنه.',source:'صحيح البخاري (6306).',grade:'صحيح.',url:'https://sunnah.com/bukhari:6306'},
 'التسبيح':{benefit:'من قال «سبحان الله وبحمده» مائة مرة حين يصبح وحين يمسي لم يأت أحد يوم القيامة بأفضل مما جاء به إلا من قال مثل قوله أو زاد.',hadith:'حديث أبي هريرة رضي الله عنه في التسبيح مائة مرة صباحًا ومساءً.',narrator:'أبو هريرة رضي الله عنه.',source:'صحيح مسلم (2692)، وأبو داود (5091).',grade:'صحيح.',url:'https://sunnah.com/muslim:2692'},
 'التسبيح العظيم':{benefit:'ذكر جويرية رضي الله عنها؛ أخبر النبي ﷺ أن الكلمات التي قالتها تعدل ما قالته من الذكر في ذلك الوقت.',hadith:'«لقد قلت بعدك أربع كلمات ثلاث مرات، لو وزنت بما قلت منذ اليوم لوزنتهن...»',narrator:'جويرية بنت الحارث رضي الله عنها.',source:'صحيح مسلم (2726).',grade:'صحيح؛ والحديث في ذكر الصباح.',url:'https://sunnah.com/muslim:2726'},
 'سؤال العافية':{benefit:'دعاء بطلب العافية في البدن والسمع والبصر، ويقال ثلاث مرات صباحًا ومساءً.',hadith:'«اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري، لا إله إلا أنت».',narrator:'عبد الرحمن بن أبي بكرة عن أبيه رضي الله عنهما.',source:'أبو داود (5090).',grade:'حسنه الألباني، وضعفه بعض أهل العلم؛ لذلك يظهر اختلاف الحكم صراحة.',url:'https://dorar.net/hadith/search?q=اللهم%20عافني%20في%20بدني'},
 'الاستعاذة من الكفر والفقر':{benefit:'دعاء بالاستعاذة من الكفر والفقر وعذاب القبر، ويقال ثلاث مرات صباحًا ومساءً.',hadith:'«اللهم إني أعوذ بك من الكفر والفقر، وأعوذ بك من عذاب القبر، لا إله إلا أنت».',narrator:'عبد الرحمن بن أبي بكرة عن أبيه رضي الله عنهما.',source:'أبو داود (5090).',grade:'حسنه الألباني، وضعفه بعض أهل العلم؛ لذلك يظهر اختلاف الحكم صراحة.',url:'https://dorar.net/hadith/search?q=اللهم%20إني%20أعوذ%20بك%20من%20الكفر%20والفقر'},
 'الاستعاذة بكلمات الله':{benefit:'ورد التعوذ بكلمات الله التامات من شر ما خلق، وثبتت صيغة المساء ثلاث مرات في الحديث.',hadith:'«من نزل منزلًا ثم قال: أعوذ بكلمات الله التامات من شر ما خلق، لم يضره شيء حتى يرتحل من منزله ذلك».',narrator:'خولة بنت حكيم رضي الله عنها.',source:'صحيح مسلم (2708)؛ أما تخصيص المساء ثلاثًا فله رواية أخرى.',grade:'أصل الحديث صحيح؛ ولا نعمم فضله على كل صيغة أو توقيت دون تثبت.',url:'https://sunnah.com/muslim:2708'}
};
function detailHtml(it){
 const d=verifiedDetails[it.title],esc=escA;
 if(!d)return '<details class="adhkar-detail"><summary>فضل الذكر والحديث</summary><div class="adhkar-detail-body"><p>لم يُثبت في هذا الموضع فضل خاص مستقل يمكن نسبته إلى حديث محدد بعد المراجعة؛ وهذا لا يعني الحكم بضعف أصل الذكر.</p><p>عدد التكرار في الورد: '+Number(it.target)+'.</p></div></details>';
 return '<details class="adhkar-detail"><summary>فضل الذكر والحديث والتخريج</summary><div class="adhkar-detail-body"><b>الفضل</b><p>'+esc(d.benefit)+'</p><b>نص الحديث أو دلالته</b><blockquote>'+esc(d.hadith)+'</blockquote><p>الراوي: '+esc(d.narrator)+'</p><p>المصدر: '+esc(d.source)+'</p><p>درجة الحديث: '+esc(d.grade)+'</p><a href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">عرض المصدر والتخريج</a></div></details>';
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
