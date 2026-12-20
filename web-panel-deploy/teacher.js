/* ChooseMyTutor Teacher Portal: onboarding, Blue Tick, bank, earnings,
   verification & appeals, management controls. Payments OFF. */
(function(){
"use strict";
(function(){if(document.getElementById("cmt-onboard-mobile-fix"))return;var st=document.createElement("style");st.id="cmt-onboard-mobile-fix";st.textContent="@media(max-width:640px){main{padding-bottom:96px!important}footer{position:relative!important;clear:both!important;margin-top:24px!important}.card{box-sizing:border-box!important;max-width:100%!important;overflow-wrap:break-word}input,select,textarea{box-sizing:border-box!important;max-width:100%!important;font-size:16px!important}h1{font-size:28px!important;line-height:1.15!important}.wrap{box-sizing:border-box!important;max-width:100%!important;padding-left:14px!important;padding-right:14px!important}}";document.head.appendChild(st);})();

if(window.__cmtTeacherLoaded)return; window.__cmtTeacherLoaded=true;
var db=function(){return window.TuvioAPI&&window.TuvioAPI.browserClient?window.TuvioAPI.browserClient():null;};
var rpc=async function(n,a){var c=db();if(!c)throw new Error("not_configured");var r=await c.rpc(n,a||{});if(r.error)throw new Error(r.error.message);return r.data;};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
var money=function(n){return "$"+Number(n||0).toFixed(2);};
var ROUTES={"/tutor/onboarding":1,"/tutor/blue-tick":1,"/tutor/bank":1,"/tutor/earnings":1,"/tutor/trust":1,"/admin/teacher-portal":1};
var ALLOWED_RESTRICTED={"/tutor/onboarding":1,"/tutor/documents":1,"/tutor/profile":1,"/tutor/trust":1,"/tutor/blue-tick":1,"/tutor/overview":1,"/tutor/dashboard":1,"/tutor/students":1,"/tutor/schedule":1,"/tutor/attendance":1,"/tutor/points-credits":1,"/tutor/subscription":1,"/tutor/verification":1,"/tutor/earnings":1,"/tutor/bank":1,"/tutor/availability":1,"/settings":1,"/support":1,"/notifications":1,"/messages":1,"/credits":1,"/login":1,"/register":1};
var state={checked:false,restricted:false,role:null};

function shell(title,body){
  return '<section class="section"><div class="wrap"><h1>'+esc(title)+'</h1><div id="tp-msg" role="status"></div>'+body+'</div></section>';
}
function msg(t,ok){var e=document.getElementById("tp-msg");if(e)e.innerHTML='<p class="lead" style="border:1px solid '+(ok?"#2e7d32":"#b3261e")+';padding:10px;border-radius:10px">'+esc(t)+"</p>";}
function card(t,b){return '<div class="card" style="padding:16px;margin:12px 0;border-radius:14px"><h2>'+esc(t)+"</h2>"+b+"</div>";}
function field(id,label,type,val,extra){return '<label style="display:block;margin:10px 0">'+esc(label)+'<input id="'+id+'" type="'+(type||"text")+'" value="'+esc(val||"")+'" '+(extra||"")+' style="display:block;width:100%;padding:10px;margin-top:4px;border-radius:10px"></label>';}
function btn(id,label){return '<button id="'+id+'" type="button" class="btn" style="margin:8px 8px 8px 0;padding:10px 18px;border-radius:999px">'+esc(label)+"</button>";}
function mainEl(){return document.getElementById("main")||document.querySelector("main");}
async function profile(){var c=db();if(!c)return null;var u=await c.auth.getUser();if(!u.data||!u.data.user)return null;
  var r=await c.from("tuvio_profiles").select("id,role,display_name,country_code").eq("id",u.data.user.id).maybeSingle();
  return r.data||null;}

async function mountOnboarding(el){
  var s=await rpc("tuvio_teacher_onboarding_status");
  var missing=(s.missing||[]).map(function(x){return String(x).replace(/_/g," ");}).join(", ")||"none";var doneSubmit=(s.status==="submitted"||s.approval_status==="submitted"||s.approval_status==="under_review"||s.approved||s.approval_status==="approved");var suspended=(s.approval_status==="suspended");
  el.innerHTML=shell("Teacher onboarding",
    card("Application status","<p>Status: <b>"+esc(String(s.status||"").replace(/_/g," "))+"</b> · Approval: <b>"+esc(String(s.approval_status||"").replace(/_/g," "))+"</b></p>"+(doneSubmit&&!s.approved?"<p><b>Submitted — waiting for approval.</b> You will get a response within 24–48 hours. You do not need to submit again.</p>":"")+(suspended?"<p><b>Your account is suspended.</b> Please contact Support.</p>":"")+
      (s.restricted?"<p>Your account is restricted to onboarding, verification status, settings and support until approved. You cannot publish, send offers or take bookings yet.</p>":"<p>Approved — full teacher dashboard is open.</p>")+
      "<p>Still needed: <b>"+esc(missing)+"</b></p>"+
      (s.review_reason?"<p>Reviewer note: "+esc(s.review_reason)+"</p>":"")+
      '<p><a href="/tutor/documents">Upload profile photo, government ID and certificates</a></p>'+
      "<p>Documents: "+esc((s.documents||[]).map(function(d){return String(d.kind).replace(/_/g," ")+" ("+String(d.status).replace(/_/g," ")+")";}).join(", ")||"none uploaded")+"</p>")+
    card("Your details",
      field("tp-legal","Full legal name","text",s.legal_name)+
      field("tp-cc","Country of residence (2-letter code, e.g. PK, GB, US)","text",s.country_code,'maxlength="2"')+
      field("tp-country","Country name","text",s.country_name)+
      field("tp-exp","Teaching experience (years)","number",s.experience_years,'min="0" max="70"')+
      field("tp-subjects","Subjects you teach (comma separated)","text",(s.subjects||[]).join(", "))+
      btn("tp-save","Save details")+(doneSubmit||suspended?"":btn("tp-submit","Submit for approval"))));
  document.getElementById("tp-save").onclick=async function(){try{
    await rpc("tuvio_teacher_onboarding_save",{p_legal_name:val("tp-legal"),p_country_code:val("tp-cc").toUpperCase(),
      p_country_name:val("tp-country"),p_experience_years:parseInt(val("tp-exp"),10)||null,
      p_subjects:val("tp-subjects").split(",").map(function(x){return x.trim();}).filter(Boolean)});
    msg("Saved.",true);mountOnboarding(el);}catch(e){msg(e.message);}};
  var _sub=document.getElementById("tp-submit");if(_sub)_sub.onclick=async function(){try{
    await rpc("tuvio_teacher_onboarding_submit");msg("Submitted. Status will show here after review.",true);mountOnboarding(el);
  }catch(e){msg(e.message);}};
}
function val(id){var e=document.getElementById(id);return e?e.value.trim():"";}

async function mountBlueTick(el){
  var s=await rpc("tuvio_blue_tick_status");
  el.innerHTML=shell("Blue Tick verification",
    card("Status","<p>Blue Tick: <b>"+esc(s.status)+"</b>"+(s.verified?" ✓ verified":"")+"</p>"+
      "<p>Identity: "+esc(s.identity_status||"pending")+" · Qualification: "+esc(s.qualification_status||"pending")+"</p>"+
      "<p><b>Blue Tick is completely free.</b> "+esc(s.fee_note||"Verified only by Admin, Super Admin or CEO.")+"</p>"+
      (s.expires_at?"<p>Expires: "+esc(String(s.expires_at).slice(0,10))+"</p>":"")+
      (s.reason?"<p>Note: "+esc(s.reason)+"</p>":"")+
      "<p>No subscription is needed to apply. The tick is issued only after identity and qualification checks pass.</p>"+
      btn("tp-bt-apply","Apply for Blue Tick")+
      '<p><a href="/tutor/documents">Upload / resubmit documents</a> · <a href="/tutor/trust">Appeal a decision</a></p>'));
  document.getElementById("tp-bt-apply").onclick=async function(){try{
    await rpc("tuvio_blue_tick_apply");msg("Application received — pending review. Blue Tick is free; no fee charged.",true);mountBlueTick(el);
  }catch(e){msg(e.message);}};
}

async function mountBank(el){
  var s=await rpc("tuvio_teacher_bank_status");
  var cur=s.has_bank?card("Your payout account",
    "<p>"+esc(s.bank_name)+" · "+esc(s.account_masked)+(s.iban_masked?" · IBAN "+esc(s.iban_masked):"")+"</p>"+
    "<p>Holder: "+esc(s.holder_name)+" · Country: "+esc(s.country_code)+" · "+esc(s.currency)+"</p>"+
    "<p>Ownership: <b>"+esc(s.ownership_status)+"</b> · Provider: "+esc(s.provider_status)+"</p>"+
    (s.review_reason?"<p>Note: "+esc(s.review_reason)+"</p>":"")+"<p>"+esc(s.provider_note)+"</p>")
    :card("No payout account yet","<p>"+esc(s.provider_note)+"</p>");
  el.innerHTML=shell("Bank account & payout settings",cur+
    card("Add / change bank account",
      "<p>Fields adapt to your country: PK needs IBAN, GB/EU/UAE need IBAN, US needs routing + account. Only masked details are stored and shown — full numbers are never shown to ordinary staff.</p>"+
      field("tp-bcc","Bank country code (must match your registered country)","text",s.country_code||"",'maxlength="2"')+
      field("tp-holder","Account holder legal name","text",s.holder_name)+
      field("tp-bank","Bank name","text",s.bank_name)+
      field("tp-acct","Account number","text","",'autocomplete="off"')+
      field("tp-iban","IBAN (if your country uses IBAN)","text","",'autocomplete="off"')+
      field("tp-routing","Routing / sort code (US/UK if applicable)","text","",'autocomplete="off"')+
      field("tp-currency","Currency (e.g. PKR, USD, GBP)","text",s.currency||"USD",'maxlength="3"')+
      '<label style="display:block;margin:10px 0"><input id="tp-confirm" type="checkbox"> I confirm this change — verified details will need re-verification</label>'+
      btn("tp-bank-save","Save bank account")));
  document.getElementById("tp-bank-save").onclick=async function(){try{
    await rpc("tuvio_teacher_bank_save",{p_country_code:val("tp-bcc").toUpperCase(),p_holder_name:val("tp-holder"),
      p_bank_name:val("tp-bank"),p_account_number:val("tp-acct"),p_iban:val("tp-iban")||null,
      p_routing:val("tp-routing")||null,p_currency:val("tp-currency").toUpperCase()||"USD",
      p_confirm_change:document.getElementById("tp-confirm").checked});
    msg("Saved masked. Ownership verification is pending.",true);mountBank(el);
  }catch(e){msg(e.message);}};
}

async function mountEarnings(el){
  var s=await rpc("tuvio_teacher_earnings");
  var rows=(s.transactions||[]).map(function(t){return "<tr><td>"+esc(String(t.created_at).slice(0,10))+"</td><td>"+esc(t.type)+"</td><td>"+money(t.amount)+"</td><td>"+esc(t.status)+"</td></tr>";}).join("");
  var payouts=(s.payout_requests||[]).map(function(p){return "<li>"+money(p.amount)+" — "+esc(p.status)+" ("+esc(String(p.created_at).slice(0,10))+")</li>";}).join("");
  el.innerHTML=shell("Earnings & payouts",
    card("Balances",
      "<p>Total earnings: <b>"+money(s.total_earnings)+"</b> · Pending: "+money(s.pending_earnings)+"</p>"+
      "<p>Available withdrawal balance: <b>"+money(s.available_balance)+"</b></p>"+
      "<p>Platform commission ("+esc(s.commission_percent)+"%): "+money(s.platform_commission)+
      " · Completed withdrawals: "+money(s.completed_withdrawals)+
      " · Refunds/adjustments: "+money(s.refunds_adjustments)+"</p>"+
      "<p>Minimum withdrawal: "+money(s.min_withdrawal)+" · Payout fee: "+esc(s.payout_fee_percent)+"% + "+money(s.payout_fee_fixed)+
      " · Processing: "+esc(s.processing_time||"")+"</p>"+
      "<p>Payout account: "+(s.bank&&s.bank.has_bank?esc(s.bank.bank_name)+" "+esc(s.bank.account_masked)+" ("+esc(s.bank.ownership_status)+")":"none — add one in Bank settings")+"</p>"+
      (s.payouts_enabled?"":'<p><b>Withdrawals are disabled</b> until the payment provider is configured, tested and approved by the CEO. No money is simulated.</p>'))+
    card("Request withdrawal",
      field("tp-amt","Amount (USD)","number","",'min="0" step="0.01"')+(s.payouts_enabled?btn("tp-withdraw","Request withdrawal"):'<button type="button" class="btn" disabled style="margin:8px 8px 8px 0;padding:10px 18px;border-radius:999px">Request withdrawal — not open yet</button>')+"<p><a href=\"/tutor/bank\">Bank account & payout settings</a> · Payments and withdrawals are not open yet — nothing will be charged or paid out today.</p>"+
      (payouts?"<ul>"+payouts+"</ul>":"<p>No payout requests yet.</p>"))+
    card("Transaction history & statement",
      (rows?'<table style="width:100%"><tr><th>Date</th><th>Type</th><th>Amount</th><th>Status</th></tr>'+rows+"</table>":"<p>No transactions yet.</p>")+
      btn("tp-statement","Download statement (CSV)")));
  var _wd=document.getElementById("tp-withdraw");if(_wd)_wd.onclick=async function(){try{
    var r=await rpc("tuvio_teacher_withdrawal_request",{p_amount:parseFloat(val("tp-amt"))});
    msg("Withdrawal requested: "+money(r.net_amount)+" net.",true);mountEarnings(el);
  }catch(e){msg(e.message);}};
  document.getElementById("tp-statement").onclick=function(){
    var csv="date,type,amount,status\n"+(s.transactions||[]).map(function(t){
      return [String(t.created_at).slice(0,10),t.type,t.amount,t.status].join(",");}).join("\n");
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    a.download="choosemytutor-statement.csv";a.click();};
}

async function mountTrust(el){
  var s=await rpc("tuvio_my_verification_appeals");
  var docs=(s.documents||[]).map(function(d){return "<li>"+esc(d.kind)+" — <b>"+esc(d.status)+"</b>"+(d.review_reason?" ("+esc(d.review_reason)+")":"")+"</li>";}).join("");
  var appeals=(s.appeals||[]).map(function(a){return "<li>"+esc(a.kind)+" — <b>"+esc(a.status)+"</b>: "+esc(a.reason)+(a.decision_reason?" · Decision: "+esc(a.decision_reason):"")+"</li>";}).join("");
  el.innerHTML=shell("Verification & appeals",
    card("My documents",docs?"<ul>"+docs+"</ul>":"<p>No documents yet.</p>"+
      '<p><a href="/tutor/documents">Upload documents</a> · <a href="/tutor/onboarding">Onboarding status</a> · <a href="/tutor/blue-tick">Blue Tick</a></p>')+
    card("Appeal a decision",
      '<label style="display:block;margin:10px 0">Type<select id="tp-appeal-kind" style="display:block;width:100%;padding:10px;margin-top:4px;border-radius:10px">'+
      '<option value="blue_tick">Blue Tick</option><option value="teacher_onboarding">Teacher onboarding</option>'+
      '<option value="document">Document</option><option value="tutor">Tutor profile</option><option value="suspension">Suspension</option></select></label>'+
      '<label style="display:block;margin:10px 0">Reason (at least 10 characters)<textarea id="tp-appeal-reason" rows="4" style="display:block;width:100%;padding:10px;margin-top:4px;border-radius:10px"></textarea></label>'+
      btn("tp-appeal","Submit appeal"))+
    card("My appeals",appeals?"<ul>"+appeals+"</ul>":"<p>No appeals yet.</p>"));
  document.getElementById("tp-appeal").onclick=async function(){try{
    await rpc("tuvio_submit_appeal",{p_kind:val("tp-appeal-kind"),p_entity_id:null,p_reason:val("tp-appeal-reason")});
    msg("Appeal submitted.",true);mountTrust(el);
  }catch(e){msg(e.message);}};
}

async function mountAdmin(el){
  var q=await rpc("tuvio_teacher_portal_queue");var s=q.settings||{};
  function rows(list,fn){return list&&list.length?list.map(fn).join(""):"<p>None.</p>";}
  el.innerHTML=shell("Teacher portal management",
    card("CEO controls",
      "<p>Payments enabled: <b>"+esc(s.payments_enabled)+"</b> · Payouts enabled: <b>"+esc(s.payouts_enabled)+"</b></p>"+
      field("tp-fee","Blue Tick fee (USD)","number",s.blue_tick_fee_usd,'step="0.01" min="0"')+
      field("tp-comm","Commission percent","number",s.commission_percent,'step="0.1" min="0" max="90"')+
      field("tp-min","Minimum withdrawal (USD)","number",s.min_withdrawal_usd,'step="1" min="0"')+
      field("tp-countries","Supported payout countries (comma codes)","text",(s.supported_payout_countries||[]).join(","))+
      field("tp-reason","Reason for change (audit log)","text","")+
      btn("tp-settings","Save controls"))+
    card("Onboarding queue",rows(q.onboarding,function(o){
      return "<p>"+esc(o.legal_name||o.user_id)+" · "+esc(o.country_code||"")+" · <b>"+esc(o.status)+"</b> "+
      '<button data-ob="'+esc(o.user_id)+'" data-d="approved">Approve</button> '+
      '<button data-ob="'+esc(o.user_id)+'" data-d="changes_required">Changes</button> '+
      '<button data-ob="'+esc(o.user_id)+'" data-d="rejected">Reject</button></p>';}))+
    card("Blue Tick applications",rows(q.blue_tick,function(a){
      return "<p>"+esc(a.user_id)+" · <b>"+esc(a.status)+"</b> · fee "+money(a.fee_amount)+" ("+esc(a.fee_status)+") "+
      '<button data-bt="'+esc(a.id)+'" data-d="approved">Approve</button> '+
      '<button data-bt="'+esc(a.id)+'" data-d="rejected">Reject</button> '+
      '<button data-bt="'+esc(a.id)+'" data-d="revoked">Revoke</button></p>';}))+
    card("Bank accounts (masked only)",rows(q.bank_accounts,function(b){
      return "<p>"+esc(b.holder_name)+" · "+esc(b.bank_name)+" "+esc(b.account_masked)+" · "+esc(b.country_code)+
      " · <b>"+esc(b.ownership_status)+"</b> "+
      '<button data-bank="'+esc(b.id)+'" data-d="verified">Verify ownership</button> '+
      '<button data-bank="'+esc(b.id)+'" data-d="rejected">Reject</button></p>';}))+
    card("Payout requests",rows(q.payouts,function(p){
      return "<p>"+money(p.amount)+" · <b>"+esc(p.status)+"</b> "+
      '<button data-po="'+esc(p.id)+'" data-d="under_review">Under review</button> '+
      '<button data-po="'+esc(p.id)+'" data-d="approved">Approve</button> '+
      '<button data-po="'+esc(p.id)+'" data-d="rejected">Reject</button></p>';})));
  document.getElementById("tp-settings").onclick=async function(){try{
    await rpc("tuvio_teacher_portal_settings_update",{p_patch:{
      blue_tick_fee_usd:parseFloat(val("tp-fee")),commission_percent:parseFloat(val("tp-comm")),
      min_withdrawal_usd:parseFloat(val("tp-min")),
      supported_payout_countries:val("tp-countries").split(",").map(function(x){return x.trim().toUpperCase();}).filter(Boolean)},
      p_reason:val("tp-reason")});
    msg("Controls saved and audit-logged.",true);mountAdmin(el);
  }catch(e){msg(e.message);}};
  el.querySelectorAll("[data-ob]").forEach(function(b){b.onclick=async function(){try{
    var reason=b.dataset.d==="approved"?null:prompt("Reason");if(b.dataset.d!=="approved"&&!reason)return;
    await rpc("tuvio_teacher_onboarding_decide",{p_user:b.dataset.ob,p_decision:b.dataset.d,p_reason:reason});
    mountAdmin(el);}catch(e){msg(e.message);}};});
  el.querySelectorAll("[data-bt]").forEach(function(b){b.onclick=async function(){try{
    var reason=b.dataset.d==="approved"?null:prompt("Reason");if(b.dataset.d!=="approved"&&!reason)return;
    await rpc("tuvio_blue_tick_decide",{p_application:b.dataset.bt,p_decision:b.dataset.d,p_reason:reason});
    mountAdmin(el);}catch(e){msg(e.message);}};});
  el.querySelectorAll("[data-bank]").forEach(function(b){b.onclick=async function(){try{
    var reason=b.dataset.d==="verified"?null:prompt("Reason");if(b.dataset.d!=="verified"&&!reason)return;
    await rpc("tuvio_teacher_bank_verify",{p_bank:b.dataset.bank,p_decision:b.dataset.d,p_reason:reason});
    mountAdmin(el);}catch(e){msg(e.message);}};});
  el.querySelectorAll("[data-po]").forEach(function(b){b.onclick=async function(){try{
    var reason=b.dataset.d==="rejected"?prompt("Reason"):null;if(b.dataset.d==="rejected"&&!reason)return;
    await rpc("tuvio_payout_decide",{p_request:b.dataset.po,p_decision:b.dataset.d,p_reason:reason});
    mountAdmin(el);}catch(e){msg(e.message);}};});
}

var MOUNTS={"/tutor/onboarding":mountOnboarding,"/tutor/blue-tick":mountBlueTick,
  "/tutor/bank":mountBank,"/tutor/earnings":mountEarnings,"/tutor/trust":mountTrust,
  "/admin/teacher-portal":mountAdmin};
var mounting="",mountedPath="";
async function tick(){
  var path=location.pathname.replace(/\/$/,"")||"/";
  // nav injection for teachers/staff
  injectNav();
  if(!state.checked){state.checked=true;try{
    var p=await profile();state.role=p&&p.role;
    if(state.role==="tutor"){var s=await rpc("tuvio_teacher_onboarding_status");state.restricted=!!s.restricted;}
  }catch(e){}}
  if(state.role==="tutor"&&state.restricted&&!ALLOWED_RESTRICTED[path]&&
     (path.indexOf("/tutor/")===0||path==="/jobs"||path==="/bookings"||path==="/credits")){
    if(path!=="/tutor/onboarding"){history.replaceState(null,"","/tutor/onboarding");path="/tutor/onboarding";}
  }
  if(!ROUTES[path])mountedPath="";
  if(ROUTES[path]&&mountedPath===path){var _el=mainEl();
    if(_el&&!_el.querySelector("#tp-msg")&&!document.getElementById("cmt-ob-wizard"))mountedPath="";}
  if(ROUTES[path]&&mounting!==path&&mountedPath!==path){
    mounting=path;var el=mainEl();if(!el){mounting="";return;}
    if(!el.querySelector("#tp-msg"))el.innerHTML=shell("Teacher onboarding","<p>Loading…</p>");
    try{await MOUNTS[path](el);mountedPath=path;}catch(e){
      el.innerHTML=shell("Teacher portal","<p>"+esc(e.message)+"</p><p>Please sign in with a teacher account.</p>");mountedPath=path;}
    mounting="";
  }
}
function injectNav(){ /* one teacher sidebar is built by teacher-portal.js */ }
setInterval(tick,900);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",tick);else tick();
})();
