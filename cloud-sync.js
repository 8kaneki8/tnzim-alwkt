(function(){
'use strict';
const cfg=window.HAYATI_SUPABASE||{};
const ready=()=>!!(window.supabase&&cfg.url&&cfg.publishableKey&&!/PASTE_|YOUR_/i.test(cfg.publishableKey));
let client=null,user=null,profile=null,busy=false,recoveryMode=false,authInitialized=false;
const $=s=>document.querySelector(s);
function message(s){if(typeof toast==='function')toast(s);else alert(s)}
function errorText(e){
 const m=String(e?.message||e?.msg||e?.error_description||'');
 if(/Unsupported provider|provider is not enabled/i.test(m))return 'تسجيل الدخول بجوجل غير مفعّل في Supabase. فعّل Google من Authentication ثم Sign In / Providers وأدخل بيانات OAuth.';
 if(/Invalid login credentials/i.test(m))return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
 if(/Email not confirmed/i.test(m))return 'يجب تأكيد بريدك الإلكتروني أولًا. افتح رسالة التأكيد ثم حاول تسجيل الدخول.';
 if(/User already registered/i.test(m))return 'هذا البريد مسجل بالفعل. استخدم تسجيل الدخول بدل إنشاء حساب جديد.';
 if(/Password should be at least|password.*(characters|length)/i.test(m))return 'كلمة المرور لا تحقق الحد الأدنى المطلوب.';
 if(/Unable to validate email|invalid email/i.test(m))return 'اكتب بريدًا إلكترونيًا صحيحًا.';
 if(/rate limit|too many requests/i.test(m))return 'طلبات كثيرة في وقت قصير. انتظر قليلًا ثم حاول مجددًا.';
 if(/network|fetch failed|Failed to fetch/i.test(m))return 'تعذر الاتصال بالإنترنت أو بخدمة المصادقة. تحقق من الاتصال وحاول مجددًا.';
 if(/expired|invalid.*token|token.*expired/i.test(m))return 'رابط التحقق أو الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا.';
 return m||'حدث خطأ غير متوقع. حاول مرة أخرى.';
}
function setStatus(s){const el=$('#authStatus');if(el)el.textContent=s}
function modal(html){
 const root=$('#modalRoot');if(!root)return;
 root.innerHTML='<div class="modal-wrap" id="hayatiModal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="hayatiAuthTitle">'+html+'</div></div>';
 $('#hayatiModal').addEventListener('click',e=>{if(e.target.id==='hayatiModal')closeModal()});
}
function closeModal(){const r=$('#modalRoot');if(r)r.innerHTML=''}
function accountButtons(){
 const host=document.querySelector('.top-actions');if(!host||$('#hayatiAccount'))return;
 const wrap=document.createElement('div');wrap.id='hayatiAccount';wrap.className='row';wrap.style.gap='7px';
 wrap.innerHTML='<span id="hayatiUserEmail" class="muted small" hidden></span><button class="btn secondary" id="hayatiLogin">تسجيل الدخول</button><button class="btn ghost hidden" id="hayatiSync">مزامنة البيانات</button><button class="btn ghost hidden" id="hayatiLogout">تسجيل الخروج</button>';
 host.prepend(wrap);
 $('#hayatiLogin').onclick=authDialog;
 $('#hayatiSync').onclick=syncData;
 $('#hayatiLogout').onclick=signOut;
}
function refreshAccount(){
 const logged=!!user;
 $('#hayatiLogin')?.classList.toggle('hidden',logged);
 $('#hayatiSync')?.classList.toggle('hidden',!logged);
 $('#hayatiLogout')?.classList.toggle('hidden',!logged);
 const email=$('#hayatiUserEmail');if(email){email.hidden=!logged;email.textContent=logged?(user.email||'حسابك'):''}
}
async function loadProfile(){
 if(!user||!client)return;
 try{
  // A verified owner mailbox can claim the owner role through a protected database function.
  try{await client.rpc('hayati_claim_owner')}catch(e){}
  try{await client.rpc('hayati_touch_login')}catch(e){}
  const {data,error}=await client.from('profiles').select('id,email,username,display_name,age,country,city,timezone,avatar_url,role,account_status,profile_completed,created_at,last_login_at').eq('id',user.id).maybeSingle();
  if(error)throw error;
  profile=data||{id:user.id,email:user.email,role:'user',account_status:'active',profile_completed:false};
  window.HayatiAuthProfile=profile;
  document.dispatchEvent(new CustomEvent('hayati:profile',{detail:{profile,user}}));
  if(profile.role==='admin'||profile.role==='owner'||profile.role==='super_admin')document.dispatchEvent(new CustomEvent('hayati:admin',{detail:{role:profile.role}}));
 }catch(e){
  console.error('Hayati profile load failed:',errorText(e));
  profile={id:user.id,email:user.email,role:'user',account_status:'active',profile_completed:false};
  window.HayatiAuthProfile=profile;
  document.dispatchEvent(new CustomEvent('hayati:profile',{detail:{profile,user,error:errorText(e)}}));
 }
}
window.HayatiAuth={
 get client(){return client},
 get user(){return user},
 get profile(){return profile},
 refreshProfile:loadProfile,
 signOut,
 get ready(){return !!client},
 get authInitialized(){return authInitialized}
};
function recoveryDialog(){
 recoveryMode=true;
 modal('<h3 id="hayatiAuthTitle">تعيين كلمة مرور جديدة</h3><p class="muted small">أدخل كلمة مرور جديدة لحسابك.</p><div class="field"><label>كلمة المرور الجديدة</label><input id="authNewPassword" type="password" autocomplete="new-password" minlength="6" required></div><div class="field"><label>تأكيد كلمة المرور</label><input id="authConfirmPassword" type="password" autocomplete="new-password" minlength="6" required></div><div class="toolbar"><button class="btn" id="authSavePassword">حفظ كلمة المرور</button><button class="btn ghost" id="authClose">إغلاق</button></div><p class="muted small" id="authStatus" aria-live="polite"></p>');
 $('#authClose').onclick=()=>{recoveryMode=false;closeModal()};
 $('#authSavePassword').onclick=async()=>{
  const a=$('#authNewPassword').value,b=$('#authConfirmPassword').value;
  if(a.length<6){setStatus('كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.');return}
  if(a!==b){setStatus('كلمتا المرور غير متطابقتين.');return}
  const result=await runAuth(async()=>{const r=await client.auth.updateUser({password:a});if(r.error)throw r.error;return r});
  if(result){recoveryMode=false;closeModal();message('تم تحديث كلمة المرور بنجاح.')} 
 };
}
async function runAuth(fn,successText){
 if(busy)return;
 busy=true;
 const buttons=[...document.querySelectorAll('#hayatiModal button')];buttons.forEach(b=>b.disabled=true);
 setStatus('جارٍ التنفيذ...');
 try{const result=await fn();if(result?.error)throw result.error;if(successText)setStatus(successText);return result}
 catch(e){setStatus(errorText(e));return null}
 finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
function authDialog(){
 if(!ready()){message('إعداد الاتصال بـ Supabase غير مكتمل. راجع ملف supabase-config.js.');return}
 modal('<h3 id="hayatiAuthTitle">حسابك في حياتي</h3><p class="muted small">سجّل الدخول لمزامنة بياناتك بين أجهزتك.</p><div class="field"><label>البريد الإلكتروني</label><input id="authEmail" type="email" autocomplete="email" required placeholder="name@example.com"></div><div class="field"><label>كلمة المرور</label><input id="authPassword" type="password" autocomplete="current-password" minlength="6" required placeholder="6 أحرف على الأقل"></div><div class="toolbar"><button class="btn" id="authSignIn">دخول</button><button class="btn secondary" id="authSignUp">إنشاء حساب</button></div><div class="toolbar" style="margin-top:10px"><button class="btn ghost" id="authGoogle">المتابعة باستخدام Google</button><button class="btn ghost" id="authResend">إعادة إرسال تأكيد البريد</button><button class="btn ghost" id="authReset">نسيت كلمة المرور؟</button></div><div class="modal-actions"><button class="btn ghost" id="authClose">إغلاق</button></div><p class="muted small" id="authStatus" aria-live="polite"></p>');
 $('#authClose').onclick=closeModal;
 const email=()=>$('#authEmail')?.value.trim()||'',pass=()=>$('#authPassword')?.value||'';
 const valid=()=>{if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email())){setStatus('اكتب بريدًا إلكترونيًا صحيحًا.');return false}if(pass().length<6){setStatus('كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.');return false}return true};
 $('#authSignIn').onclick=async()=>{if(!valid())return;const r=await runAuth(()=>client.auth.signInWithPassword({email:email(),password:pass()}));if(r?.data?.user){closeModal();message('تم تسجيل الدخول بنجاح.')}};
 $('#authSignUp').onclick=async()=>{
  if(!valid())return;
  const r=await runAuth(()=>client.auth.signUp({email:email(),password:pass(),options:{data:{name:email().split('@')[0]},emailRedirectTo:location.origin+location.pathname}}));
  if(r?.data?.user){if(r.data.session){closeModal();message('تم إنشاء الحساب وتسجيل الدخول.')}else setStatus('تم إنشاء الحساب. افتح رسالة التأكيد التي أرسلناها إلى بريدك الإلكتروني، ثم ارجع لتسجيل الدخول.')}
 };
 $('#authResend').onclick=async()=>{
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email())){setStatus('اكتب بريدك الإلكتروني أولًا.');return}
  const r=await runAuth(()=>client.auth.resend({type:'signup',email:email(),options:{emailRedirectTo:location.origin+location.pathname}}));
  if(r)setStatus('إذا كان الحساب يحتاج إلى تأكيد، فسيتم إرسال رسالة جديدة. تحقق من البريد الوارد والرسائل غير المرغوب فيها.');
 };
 $('#authGoogle').onclick=async()=>{
  const r=await runAuth(()=>client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}}));
  if(r?.error)setStatus(errorText(r.error));
 };
 $('#authReset').onclick=async()=>{
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email())){setStatus('اكتب بريدك الإلكتروني أولًا لإرسال رابط الاستعادة.');return}
  const r=await runAuth(()=>client.auth.resetPasswordForEmail(email(),{redirectTo:location.origin+location.pathname}));
  if(r)setStatus('إذا كان البريد مسجلًا، ستصلك رسالة تحتوي على رابط آمن لإعادة تعيين كلمة المرور. تحقق من البريد الوارد والرسائل غير المرغوب فيها.');
 };
}
async function signOut(){
 if(!client||busy)return;
 const r=await runAuth(()=>client.auth.signOut(),'تم تسجيل الخروج.');
 if(r){user=null;profile=null;refreshAccount();message('تم تسجيل الخروج. بيانات هذا الجهاز لم تُحذف.')}
}
function localPayload(){try{return JSON.parse(localStorage.getItem('lifeos_ar_v1')||'{}')}catch{return {}}}
function hasLocalData(d){return Object.entries(d||{}).some(([k,v])=>!['settings'].includes(k)&&Array.isArray(v)&&v.length>0)}
function downloadBackup(data){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=u;a.download='hayati-local-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function syncData(){
 if(!user||busy)return;
 busy=true;const button=$('#hayatiSync');if(button)button.disabled=true;
 try{
  const local=localPayload();
  const {data:remote,error}=await client.from('user_data').select('payload,updated_at').eq('user_id',user.id).maybeSingle();
  if(error)throw error;
  if(!remote){
   if(!confirm('لا توجد بيانات سحابية لهذا الحساب. هل تريد رفع بيانات هذا الجهاز إلى حسابك؟'))return;
   const {error:e}=await client.from('user_data').insert({user_id:user.id,payload:local,updated_at:new Date().toISOString()});
   if(e)throw e;
   message('تم رفع بيانات هذا الجهاز إلى حسابك السحابي.');return;
  }
  const choice=prompt('توجد بيانات محفوظة على السحابة. اكتب 1 لتنزيل بيانات السحابة على هذا الجهاز، أو 2 لرفع بيانات هذا الجهاز واستبدال النسخة السحابية. سيتم إنشاء نسخة احتياطية قبل التنزيل.');
  if(choice==='1'){
   downloadBackup(local);
   localStorage.setItem('lifeos_ar_v1',JSON.stringify(remote.payload||{}));
   location.reload();
  }else if(choice==='2'){
   if(!confirm('تأكيد استبدال النسخة السحابية بالبيانات المحلية؟'))return;
   const {error:e}=await client.from('user_data').upsert({user_id:user.id,payload:local,updated_at:new Date().toISOString()},{onConflict:'user_id'});
   if(e)throw e;
   message('تم تحديث النسخة السحابية من هذا الجهاز.');
  }
 }catch(e){message('تعذرت المزامنة: '+errorText(e))}
 finally{busy=false;if(button)button.disabled=false}
}
function setup(){
 accountButtons();
 if(!ready()){const b=$('#hayatiLogin');if(b)b.title='إعداد Supabase غير مكتمل';return}
 client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
 client.auth.onAuthStateChange((event,session)=>{
  user=session?.user||null;authInitialized=true;refreshAccount();if(!user)document.dispatchEvent(new CustomEvent('hayati:auth',{detail:{user:null}}));
  if(event==='PASSWORD_RECOVERY'){recoveryDialog();return}
  if(user)loadProfile();
 });
 client.auth.getSession().then(({data,error})=>{
  if(error)throw error;
  user=data.session?.user||null;authInitialized=true;refreshAccount();if(user)loadProfile();else document.dispatchEvent(new CustomEvent('hayati:auth',{detail:{user:null}}));
 }).catch(e=>message('تعذر استعادة جلسة الدخول: '+errorText(e)));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();