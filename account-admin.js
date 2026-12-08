/* Hayati account completion and protected admin dashboard */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let currentProfile=null,profilePromptedFor=null,adminTab='overview',adminQuery='',adminRole='',adminStatus='',adminOffset=0;
const rpc=async(name,args={})=>{const a=window.HayatiAuth;if(!a?.client)throw new Error('اتصال الحساب غير جاهز');const {data,error}=await a.client.rpc(name,args);if(error)throw error;return data};
function toastMsg(s){if(typeof toast==='function')toast(s);else alert(s)}
function modal(html){const root=$('#modalRoot');if(root)root.innerHTML='<div class="modal-wrap" id="hayatiAccountModal"><div class="modal" role="dialog" aria-modal="true">'+html+'</div></div>'}
function closeModal(){const root=$('#modalRoot');if(root)root.innerHTML=''}
function openProfile(){
 const p=currentProfile||{},u=window.HayatiAuth?.user||{},meta=u.user_metadata||{},tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Riyadh';
 modal('<h3>أكمل بيانات حسابك</h3><p class="muted small">هذه الخطوة مطلوبة قبل استخدام لوحة حياتي. بياناتك تحفظ في حسابك.</p><form id="hayatiProfileForm"><div class="field"><label>اسم المستخدم (بالإنجليزية)</label><input name="username" required minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" value="'+esc(p.username||'')+'" placeholder="example_123"><small class="muted">3 إلى 24 حرفًا أو رقمًا أو _</small></div><div class="field"><label>الاسم الظاهر</label><input name="display_name" required minlength="2" maxlength="60" value="'+esc(p.display_name||meta.full_name||meta.name||'')+'"></div><div class="form-grid"><div class="field"><label>العمر</label><input name="age" type="number" min="13" max="120" required value="'+esc(p.age||'')+'"></div><div class="field"><label>الدولة</label><input name="country" required maxlength="80" value="'+esc(p.country||'')+'" placeholder="السعودية"></div><div class="field"><label>المدينة</label><input name="city" maxlength="80" value="'+esc(p.city||'')+'" placeholder="الرياض"></div><div class="field"><label>المنطقة الزمنية</label><input name="timezone" required value="'+esc(p.timezone||tz)+'"></div></div><div class="field"><label>رابط الصورة الشخصية (اختياري)</label><input name="avatar_url" type="url" value="'+esc(p.avatar_url||meta.avatar_url||'')+'" placeholder="https://..."></div><p id="hayatiProfileError" class="muted small" aria-live="polite"></p><div class="modal-actions"><button class="btn" id="hayatiProfileSave">حفظ واستمرار</button><button type="button" class="btn ghost" onclick="hayatiProfileSignOut()">تسجيل الخروج</button></div></form>');
 $('#hayatiProfileForm').addEventListener('submit',async e=>{
  e.preventDefault();const f=new FormData(e.target),b=$('#hayatiProfileSave'),err=$('#hayatiProfileError');
  const args={p_username:String(f.get('username')||'').trim().toLowerCase(),p_display_name:String(f.get('display_name')||'').trim(),p_age:Number(f.get('age')),p_country:String(f.get('country')||'').trim(),p_city:String(f.get('city')||'').trim(),p_timezone:String(f.get('timezone')||'').trim(),p_avatar_url:String(f.get('avatar_url')||'').trim()||null};
  if(!/^[a-z0-9_]{3,24}$/.test(args.p_username)){err.textContent='اسم المستخدم يجب أن يكون 3–24 حرفًا أو رقمًا أو _';return}
  if(!Number.isInteger(args.p_age)||args.p_age<13||args.p_age>120){err.textContent='أدخل عمرًا صحيحًا.';return}
  b.disabled=true;err.textContent='جارٍ حفظ البيانات…';
  try{await rpc('hayati_complete_profile',args);closeModal();await window.HayatiAuth.refreshProfile();toastMsg('تم استكمال ملفك الشخصي.')}
  catch(x){err.textContent=x.message||'تعذر حفظ البيانات.'}
  finally{b.disabled=false}
 });
}
window.hayatiProfileSignOut=async()=>{await window.HayatiAuth?.signOut?.();closeModal()};
function ensureAdminButton(){
 const host=$('.top-actions');if(!host||$('#hayatiAdminLink'))return;
 const b=document.createElement('button');b.id='hayatiAdminLink';b.className='btn secondary hidden';b.textContent='لوحة الإدارة';b.onclick=()=>{location.hash='#owner';renderAdmin()};host.prepend(b);
}
function onProfile(e){
 currentProfile=e.detail?.profile||window.HayatiAuth?.profile||null;ensureAdminButton();
 const b=$('#hayatiAdminLink'),p=currentProfile;
 if(p&&['owner','admin','super_admin'].includes(p.role)&&p.account_status==='active')b?.classList.remove('hidden');else b?.classList.add('hidden');
 if(!p)return;
 if(e.detail?.error){modal('<h3>يلزم إعداد قاعدة البيانات</h3><p class="muted small">تم تسجيل الدخول، لكن جداول الملف الشخصي وإجراءات الحساب لم تُجهّز بعد. شغّل ملف الترحيل SQL الموجود في المستودع داخل Supabase SQL Editor، ثم أعد تحميل الموقع.</p><button class="btn" onclick="hayatiProfileSignOut()">إغلاق وتسجيل الخروج</button>');return;}
 if(['banned','suspended'].includes(p.account_status)){
  modal('<h3>الحساب غير متاح</h3><p class="muted">حالة الحساب: '+(p.account_status==='banned'?'محظور':'معلّق')+'. تواصل مع إدارة الموقع إذا كنت تعتقد أن هذا خطأ.</p><button class="btn" onclick="hayatiProfileSignOut()">تسجيل الخروج</button>');return;
 }
 if(p.profile_completed!==true&&profilePromptedFor!==p.id){profilePromptedFor=p.id;openProfile()}
 if(location.hash==='#owner')renderAdmin();
}
window.addEventListener('hayati:profile',onProfile);
if(window.HayatiAuthProfile)onProfile({detail:{profile:window.HayatiAuthProfile}});
const css=document.createElement('style');css.textContent='.hayati-admin-wrap{display:grid;gap:16px}.hayati-admin-nav{display:flex;gap:8px;flex-wrap:wrap}.hayati-admin-nav button[aria-pressed=true]{background:var(--blue);color:#fff}.hayati-admin-table{overflow:auto}.hayati-admin-table table{min-width:850px}.hayati-admin-stat{font-size:25px;font-weight:800;margin-top:8px}.hayati-admin-toolbar{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.hayati-admin-toolbar input,.hayati-admin-toolbar select{padding:9px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--text)}.hayati-admin-user-actions{display:flex;gap:6px;align-items:center}.hayati-admin-user-actions select{max-width:130px;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text)}';document.head.appendChild(css);
function adminShell(body){
 const v=$('#view');if(!v)return;
 v.innerHTML='<div class="hayati-admin-wrap"><div class="row between"><div><h1 class="page-title">لوحة الإدارة</h1><p class="page-desc">إدارة المستخدمين ومتابعة حالة النظام.</p></div><button class="btn ghost" onclick="location.hash=\'#dashboard\';go(\'dashboard\')">العودة للموقع</button></div><div class="hayati-admin-nav"><button class="btn secondary" aria-pressed="'+(adminTab==='overview')+'" onclick="hayatiAdminTab(\'overview\')">نظرة عامة</button><button class="btn secondary" aria-pressed="'+(adminTab==='users')+'" onclick="hayatiAdminTab(\'users\')">المستخدمون</button><button class="btn secondary" aria-pressed="'+(adminTab==='logs')+'" onclick="hayatiAdminTab(\'logs\')">سجل النشاط</button></div>'+body+'</div>';
}
function statCard(label,value){return '<div class="card"><div class="muted small">'+esc(label)+'</div><div class="hayati-admin-stat">'+esc(value??0)+'</div></div>'}
async function overview(){
 adminShell('<div class="grid" id="hayatiAdminStats">'+Array.from({length:8},()=>'<div class="card">جارٍ التحميل…</div>').join('')+'</div><div class="card"><h3>إدارة الحسابات</h3><p class="muted small">يمكنك البحث عن المستخدمين ومراجعة صلاحياتهم وحالات حساباتهم من قسم المستخدمين.</p><button class="btn" onclick="hayatiAdminTab(\'users\')">فتح المستخدمين</button></div>');
 try{const d=await rpc('hayati_admin_overview');$('#hayatiAdminStats').innerHTML=[['إجمالي المستخدمين',d.total_users],['الحسابات النشطة',d.active_users],['جدد آخر 7 أيام',d.new_7_days],['ملفات مكتملة',d.completed_profiles],['ملفات غير مكتملة',d.incomplete_profiles],['حسابات معلّقة',d.suspended_users],['حسابات محظورة',d.banned_users],['المشرفون',Number(d.admins||0)+Number(d.moderators||0)]].map(x=>statCard(x[0],x[1])).join('');const countries=d.country_distribution||[],days=d.signups_last_14_days||[],maxCountry=Math.max(1,...countries.map(x=>Number(x.count)||0)),maxDay=Math.max(1,...days.map(x=>Number(x.count)||0));$('#hayatiAdminStats').insertAdjacentHTML('afterend','<div class="two"><div class="card"><h3>المستخدمون حسب الدولة</h3>'+(countries.length?countries.map(x=>'<div class="bar-row"><span>'+esc(x.country)+'</span><div class="bar"><i style="width:'+Math.round(Number(x.count||0)/maxCountry*100)+'%"></i></div><b>'+esc(x.count)+'</b></div>').join(''):'<div class="empty">لا توجد بيانات بعد.</div>')+'</div><div class="card"><h3>التسجيلات خلال 14 يومًا</h3><div style="display:flex;align-items:end;gap:5px;height:150px;padding:10px 0">'+days.map(x=>'<div title="'+esc(x.date)+': '+esc(x.count)+'" style="flex:1;min-width:4px;height:'+Math.max(4,Number(x.count||0)/maxDay*100)+'%;background:var(--blue);border-radius:5px 5px 0 0"></div>').join('')+'</div><p class="muted small">الأعمدة تمثل عدد الحسابات الجديدة يوميًا.</p></div></div>')}
 catch(e){$('#hayatiAdminStats').innerHTML='<div class="notice">تعذر تحميل الإحصائيات: '+esc(e.message)+'<br>تأكد من تشغيل ترحيل قاعدة البيانات في Supabase.</div>'}
}
async function users(){
 adminShell('<div class="card"><h3>إدارة المستخدمين</h3><div class="hayati-admin-toolbar"><input id="hayatiAdminQuery" placeholder="بحث بالاسم أو البريد أو اسم المستخدم" value="'+esc(adminQuery)+'"><select id="hayatiAdminRole"><option value="">كل الأدوار</option>'+['owner','admin','moderator','user'].map(x=>'<option '+(adminRole===x?'selected':'')+'>'+x+'</option>').join('')+'</select><select id="hayatiAdminStatus"><option value="">كل الحالات</option>'+['active','pending','suspended','banned'].map(x=>'<option '+(adminStatus===x?'selected':'')+'>'+x+'</option>').join('')+'</select><button class="btn" onclick="hayatiAdminSearch()">بحث</button></div><div id="hayatiAdminUsers" class="hayati-admin-table">جارٍ تحميل المستخدمين…</div><div class="row between" style="margin-top:12px"><button class="btn ghost" onclick="hayatiAdminPage(-1)">السابق</button><span id="hayatiAdminPageLabel" class="muted small"></span><button class="btn ghost" onclick="hayatiAdminPage(1)">التالي</button></div></div>');
 await loadUsers();
}
async function loadUsers(){
 const host=$('#hayatiAdminUsers');if(!host)return;host.textContent='جارٍ تحميل المستخدمين…';
 try{
  const rows=await rpc('hayati_admin_list_users',{p_query:adminQuery,p_role:adminRole,p_status:adminStatus,p_limit:50,p_offset:adminOffset});
  const owner=['owner','super_admin'].includes(currentProfile?.role);
  host.innerHTML='<table class="table"><thead><tr><th>المستخدم</th><th>البريد</th><th>العمر</th><th>الدولة</th><th>الدور</th><th>الحالة</th><th>التسجيل</th><th>الإجراءات</th></tr></thead><tbody>'+(rows||[]).map(u=>'<tr><td><b>'+esc(u.display_name||u.username||'—')+'</b><div class="muted small">@'+esc(u.username||'—')+'</div></td><td>'+esc(u.email||'—')+'</td><td>'+esc(u.age??'—')+'</td><td>'+esc(u.country||'—')+'</td><td>'+esc(u.role)+'</td><td>'+esc(u.account_status)+'</td><td>'+esc(u.created_at?new Date(u.created_at).toLocaleDateString('ar-SA'):'—')+'</td><td><div class="hayati-admin-user-actions">'+(owner&&!['owner','super_admin'].includes(u.role)?'<select id="role-'+u.id+'"><option value="user" '+(u.role==='user'?'selected':'')+'>User</option><option value="moderator" '+(u.role==='moderator'?'selected':'')+'>Moderator</option><option value="admin" '+(u.role==='admin'?'selected':'')+'>Admin</option></select><button class="btn secondary" onclick="hayatiAdminSetRole(\''+u.id+'\')">حفظ الدور</button>':'')+(!['owner','super_admin'].includes(u.role)?'<select id="status-'+u.id+'"><option value="active" '+(u.account_status==='active'?'selected':'')+'>نشط</option><option value="suspended" '+(u.account_status==='suspended'?'selected':'')+'>معلّق</option><option value="banned" '+(u.account_status==='banned'?'selected':'')+'>محظور</option></select><button class="btn ghost" onclick="hayatiAdminSetStatus(\''+u.id+'\')">تحديث الحالة</button>':'')+'</div></td></tr>').join('')+'</tbody></table>'+(rows?.length?'':'<div class="empty">لا توجد نتائج مطابقة.</div>');
  $('#hayatiAdminPageLabel').textContent='صفحة '+(adminOffset/50+1);
 }catch(e){host.innerHTML='<div class="notice">تعذر تحميل المستخدمين: '+esc(e.message)+'</div>'}
}
async function logs(){
 adminShell('<div class="card"><h3>سجل النشاطات الإدارية</h3><div id="hayatiAdminLogs" class="hayati-admin-table">جارٍ تحميل السجل…</div></div>');
 try{const rows=await rpc('hayati_admin_audit_logs',{p_limit:100});$('#hayatiAdminLogs').innerHTML='<table class="table"><thead><tr><th>التاريخ</th><th>العملية</th><th>المنفذ</th><th>المستخدم المتأثر</th><th>التفاصيل</th></tr></thead><tbody>'+(rows||[]).map(x=>'<tr><td>'+esc(new Date(x.created_at).toLocaleString('ar-SA'))+'</td><td>'+esc(x.action)+'</td><td>'+esc(x.actor_id||'—')+'</td><td>'+esc(x.target_user_id||'—')+'</td><td><code>'+esc(JSON.stringify(x.details||{}))+'</code></td></tr>').join('')+'</tbody></table>'}
 catch(e){$('#hayatiAdminLogs').innerHTML='<div class="notice">تعذر تحميل السجل: '+esc(e.message)+'</div>'}
}
window.hayatiAdminTab=function(tab){adminTab=tab;adminOffset=0;if(tab==='overview')overview();else if(tab==='users')users();else logs()};
window.hayatiAdminSearch=function(){adminQuery=$('#hayatiAdminQuery')?.value.trim()||'';adminRole=$('#hayatiAdminRole')?.value||'';adminStatus=$('#hayatiAdminStatus')?.value||'';adminOffset=0;loadUsers()};
window.hayatiAdminPage=function(delta){adminOffset=Math.max(0,adminOffset+delta*50);loadUsers()};
window.hayatiAdminSetRole=async function(id){const role=$('#role-'+id)?.value;if(!role)return;try{await rpc('hayati_admin_set_user_role',{p_user_id:id,p_role:role});toastMsg('تم تحديث صلاحية المستخدم');loadUsers()}catch(e){toastMsg(e.message)}};
window.hayatiAdminSetStatus=async function(id){const status=$('#status-'+id)?.value;if(!status)return;try{await rpc('hayati_admin_set_user_status',{p_user_id:id,p_status:status});toastMsg('تم تحديث حالة الحساب');loadUsers()}catch(e){toastMsg(e.message)}};
async function renderAdmin(){
 const p=window.HayatiAuth?.profile||currentProfile;
 if(!p||!['owner','admin','super_admin'].includes(p.role)){location.hash='#dashboard';toastMsg('ليس لديك صلاحية دخول لوحة الإدارة');return}
 if(p.profile_completed!==true){openProfile();return}
 if(adminTab==='overview')await overview();else if(adminTab==='users')await users();else await logs();
}
window.hayatiRenderAdmin=renderAdmin;
function route(){if(location.hash==='#owner')renderAdmin()}
window.addEventListener('hashchange',route);
if(location.hash==='#owner')setTimeout(route,0);
})();
