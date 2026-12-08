(function(){
'use strict';
const cfg=window.HAYATI_SUPABASE||{};
const ready=()=>!!(window.supabase&&cfg.url&&cfg.publishableKey&&!cfg.publishableKey.includes('PASTE_'));
let client=null,user=null,profile=null,busy=false;
const $=s=>document.querySelector(s);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function message(s){if(typeof toast==='function')toast(s);else alert(s)}
function setup(){
 const host=document.querySelector('.top-actions'); if(!host||$('#hayatiAccount'))return;
 const wrap=document.createElement('div');wrap.id='hayatiAccount';wrap.className='row';wrap.style.gap='7px';
 wrap.innerHTML='<button class="btn secondary" id="hayatiLogin">تسجيل الدخول</button><button class="btn ghost hidden" id="hayatiSync">مزامنة</button><button class="btn ghost hidden" id="hayatiLogout">خروج</button>';
 host.prepend(wrap);
 $('#hayatiLogin').onclick=authDialog;$('#hayatiSync').onclick=syncData;$('#hayatiLogout').onclick=()=>client.auth.signOut();
 if(!ready()){ $('#hayatiLogin').title='أضف Publishable key في supabase-config.js بعد نسخه من Supabase'; return; }
 client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 client.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;refreshAccount();if(user)loadProfile()});
 client.auth.getSession().then(({data})=>{user=data.session?.user||null;refreshAccount();if(user)loadProfile()});
}
function refreshAccount(){
 const logged=!!user;$('#hayatiLogin')?.classList.toggle('hidden',logged);$('#hayatiSync')?.classList.toggle('hidden',!logged);$('#hayatiLogout')?.classList.toggle('hidden',!logged);
 if($('#hayatiLogin'))$('#hayatiLogin').textContent='تسجيل الدخول';
 if($('#hayatiSync'))$('#hayatiSync').textContent='مزامنة البيانات';
}
async function loadProfile(){if(!user)return;const {data}=await client.from('profiles').select('display_name,role').eq('id',user.id).maybeSingle();profile=data||{role:'user'};if(profile.role==='admin'||profile.role==='super_admin')document.dispatchEvent(new CustomEvent('hayati:admin',{detail:profile}));}
function modal(html){const root=$('#modalRoot');root.innerHTML='<div class="modal-wrap" id="hayatiModal"><div class="modal" role="dialog" aria-modal="true">'+html+'</div></div>';$('#hayatiModal').addEventListener('click',e=>{if(e.target.id==='hayatiModal')closeModal()})}
function closeModal(){const r=$('#modalRoot');if(r)r.innerHTML=''}
function authDialog(){
 if(!ready()){message('أضف مفتاح Publishable من Supabase إلى ملف supabase-config.js أولًا.');return}
 modal('<h3>حسابك في حياتي</h3><p class="muted small">سجّل الدخول لمزامنة بياناتك بين أجهزتك.</p><div class="field"><label>البريد الإلكتروني</label><input id="authEmail" type="email" autocomplete="email" required placeholder="name@example.com"></div><div class="field"><label>كلمة المرور</label><input id="authPassword" type="password" autocomplete="current-password" required minlength="6" placeholder="6 أحرف على الأقل"></div><div class="toolbar"><button class="btn" id="authSignIn">دخول</button><button class="btn secondary" id="authSignUp">إنشاء حساب</button></div><div class="toolbar" style="margin-top:10px"><button class="btn ghost" id="authGoogle">المتابعة باستخدام Google</button><button class="btn ghost" id="authReset">نسيت كلمة المرور؟</button></div><div class="modal-actions"><button class="btn ghost" id="authClose">إغلاق</button></div><p class="muted small" id="authStatus" aria-live="polite"></p>');
 $('#authClose').onclick=closeModal;
 const email=()=>$('#authEmail').value.trim(),pass=()=>$('#authPassword').value;
 async function run(fn){const status=$('#authStatus');status.textContent='جارٍ التنفيذ...';try{const result=await fn();if(result?.error)throw result.error;status.textContent='تم بنجاح.';if(user)closeModal()}catch(e){status.textContent=e.message||'حدث خطأ. تحقق من الإعدادات.'}}
 $('#authSignIn').onclick=()=>run(()=>client.auth.signInWithPassword({email:email(),password:pass()}));
 $('#authSignUp').onclick=()=>run(()=>client.auth.signUp({email:email(),password:pass(),options:{data:{name:email().split('@')[0]}}}));
 $('#authGoogle').onclick=()=>run(()=>client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}}));
 $('#authReset').onclick=()=>run(()=>client.auth.resetPasswordForEmail(email(),{redirectTo:location.origin+location.pathname}));
}
function localPayload(){try{return JSON.parse(localStorage.getItem('lifeos_ar_v1')||'{}')}catch{return {}}}
function hasLocalData(d){return Object.entries(d||{}).some(([k,v])=>!['settings'].includes(k)&&Array.isArray(v)&&v.length>0)}
function downloadBackup(data){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=u;a.download='hayati-local-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function syncData(){
 if(!user||busy)return;busy=true;$('#hayatiSync').disabled=true;
 try{
  const local=localPayload();
  const {data:remote,error}=await client.from('user_data').select('payload,updated_at').eq('user_id',user.id).maybeSingle();
  if(error)throw error;
  if(!remote){
   if(!confirm('لا توجد بيانات سحابية لهذا الحساب. هل تريد رفع بيانات هذا الجهاز إلى حسابك؟'))return;
   const {error:e}=await client.from('user_data').insert({user_id:user.id,payload:local,updated_at:new Date().toISOString()});if(e)throw e;
   message('تم رفع بيانات هذا الجهاز إلى حسابك السحابي.');return;
  }
  const choice=prompt('توجد بيانات محفوظة على السحابة. اكتب 1 لتنزيل بيانات السحابة على هذا الجهاز، أو 2 لرفع بيانات هذا الجهاز واستبدال النسخة السحابية. تمهل: سيُنشأ ملف نسخة احتياطية قبل التنزيل.');
  if(choice==='1'){
   if(hasLocalData(local))downloadBackup(local);
   localStorage.setItem('lifeos_ar_v1',JSON.stringify(remote.payload||{}));
   location.reload();
  }else if(choice==='2'){
   if(!confirm('تأكيد استبدال النسخة السحابية بالبيانات المحلية؟'))return;
   const {error:e}=await client.from('user_data').upsert({user_id:user.id,payload:local,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(e)throw e;
   message('تم تحديث النسخة السحابية من هذا الجهاز.');
  }
 }catch(e){message('تعذرت المزامنة: '+(e.message||'خطأ غير معروف'))}
 finally{busy=false;if($('#hayatiSync'))$('#hayatiSync').disabled=false}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
