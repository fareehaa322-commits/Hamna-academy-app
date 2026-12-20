/* ChooseMyTutor Teacher Portal frontend (2026-12-20 audit).
   One teacher sidebar, compact real-data dashboard cards, My Students /
   Class Schedule / Attendance / Points & Credits / Subscription /
   Verification pages, profile summary, Find Students relevance.
   Payments OFF: no charge, withdrawal or purchase is started here. */
(function(){
"use strict";
if(window.__cmtTeacherPortal)return; window.__cmtTeacherPortal=true;
var db=function(){return window.TuvioAPI&&window.TuvioAPI.browserClient?window.TuvioAPI.browserClient():null;};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
var plain=function(s){return esc(String(s==null?"—":s).replace(/_/g," ").replace(/\b\w/g,function(c){return c.toUpperCase();}));};
var money=function(n){return "$"+Number(n||0).toFixed(2);};
var dt=function(s){if(!s)return "—";try{return new Date(s).toLocaleString(undefined,{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});}catch(e){return String(s).slice(0,16);}};
async function rpc(n,a){var c=db();var r=await c.rpc(n,a||{});if(r.error)throw new Error(r.error.message);return r.data;}
async function rows(tbl,sel,build){var c=db();var q=c.from(tbl).select(sel);if(build)q=build(q);var r=await q;return r.error?[]:(r.data||[]);}
var state={checked:false,role:null,uid:null,profile:null,mounted:"",mounting:false};

var NAV=[["/tutor/overview","Dashboard"],["/jobs","Find Students"],["/tutor/offers","My Offers"],
["/tutor/students","My Students"],["/bookings","My Bookings"],["/tutor/schedule","Class Schedule"],
["/tutor/attendance","Attendance"],["/messages","Messages"],["/tutor/earnings","Earnings & Withdrawals"],
["/tutor/points-credits","Points & Credits"],["/tutor/subscription","Subscription"],
["/tutor/profile","My Profile"],["/tutor/verification","Verification"],["/notifications","Notifications"],
["/support","Support"],["/settings","Settings"]];

function css(){
 if(document.getElementById("cmt-tp-css"))return;
 var st=document.createElement("style");st.id="cmt-tp-css";
 st.textContent=".cmt-tp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin:14px 0}"+
 ".cmt-tp-card{display:block;padding:14px;border-radius:14px;border:1px solid rgba(127,127,127,.35);text-decoration:none;color:inherit;background:rgba(127,127,127,.07)}"+
 ".cmt-tp-card b{display:block;font-size:22px;margin:4px 0}.cmt-tp-card span{opacity:.8;font-size:14px}"+
 ".cmt-tp-card:hover{border-color:#7c3aed}.cmt-tp-sec{padding:16px;margin:12px 0;border-radius:14px;border:1px solid rgba(127,127,127,.3)}"+
 ".cmt-tp-sec table{width:100%;border-collapse:collapse}.cmt-tp-sec td,.cmt-tp-sec th{padding:7px 6px;text-align:left;border-top:1px solid rgba(127,127,127,.25);font-size:14px}"+
 ".side nav a.cmt-tp-active,#drawer-links a.cmt-tp-active{font-weight:800;text-decoration:underline}"+
 "@media(max-width:640px){.cmt-tp-grid{grid-template-columns:1fr 1fr}.cmt-tp-card b{font-size:19px}}";
 document.head.appendChild(st);
}
function shell(title,body){return '<section class="section"><div class="wrap"><h1>'+esc(title)+'</h1>'+body+"</div></section>";}
function sec(title,body){return '<div class="cmt-tp-sec"><h2>'+esc(title)+"</h2>"+body+"</div>";}
function mainEl(){return document.getElementById("main")||document.querySelector("main");}

async function me(){
 if(state.checked)return state;
 var c=db();if(!c)return state;
 try{var u=await c.auth.getUser();if(!u.data||!u.data.user){state.checked=true;return state;}
  state.uid=u.data.user.id;
  var r=await c.from("tuvio_profiles").select("id,role,display_name,country,country_code,status").eq("id",state.uid).maybeSingle();
  state.profile=r.data||null;state.role=r.data&&r.data.role;state.checked=true;
 }catch(e){state.checked=true;}
 return state;
}

/* ---------- one teacher sidebar ---------- */
function buildSidebar(){
 if(state.role!=="tutor")return;
 css();
 var path=location.pathname.replace(/\/$/,"")||"/";
 document.querySelectorAll(".side nav,#drawer-links").forEach(function(nav){
  var existing=[].map.call(nav.querySelectorAll("a"),function(a){return a.textContent.trim();});
  if(nav.getAttribute("data-cmt-tp-nav")==="1"&&existing.length===NAV.length+1&&existing[0]==="Dashboard"){
   nav.querySelectorAll("a").forEach(function(a){
    a.classList.toggle("cmt-tp-active",(a.getAttribute("href")||"")===path);});
   return;
  }
  nav.setAttribute("data-cmt-tp-nav","1");
  nav.innerHTML=NAV.map(function(l){
   return '<a href="'+l[0]+'"'+(l[0]===path?' class="cmt-tp-active"':"")+">"+esc(l[1])+"</a>";}).join("")+
   '<a href="#" data-cmt-tp-logout="1">Logout</a>';
  var lo=nav.querySelector("[data-cmt-tp-logout]");
  if(lo)lo.onclick=async function(e){e.preventDefault();try{await db().auth.signOut();}catch(err){}
   try{sessionStorage.removeItem("cmt-role");}catch(err){} location.href="/login";};
 });
 /* header: no Find Tutors / Become a Tutor / Courses / Post for teachers */
 document.querySelectorAll("header a[href],footer a[href]").forEach(function(a){
  var p=(a.getAttribute("href")||"").split("?")[0];
  if(["/tutors","/find","/become","/courses","/post","/post-requirement"].indexOf(p)>=0)
   a.style.display="none";
 });
 /* mobile bottom nav: teacher destinations only */
 document.querySelectorAll("#bottom-nav-root a[href]").forEach(function(a){
  var p=(a.getAttribute("href")||"").split("?")[0];
  if(p==="/tutors"||p==="/find"||p==="/search"){a.setAttribute("href","/jobs");a.style.display="";a.removeAttribute("data-cmt-role-hidden");
   a.innerHTML=a.innerHTML.replace(/Search|Find tutors/i,"Find Students");}
  if(p==="/"){a.setAttribute("href","/tutor/overview");
   a.innerHTML=a.innerHTML.replace(/Home/i,"Dashboard");}
  if(p==="/profile"){a.setAttribute("href","/tutor/profile");}
 });
}

/* ---------- shared real data ---------- */
async function dashboardData(){
 var uid=state.uid,now=new Date().toISOString();
 var res=await Promise.all([
  rpc("tuvio_teacher_onboarding_status").catch(function(){return {};}),
  rpc("tuvio_blue_tick_status").catch(function(){return {};}),
  rpc("tuvio_teacher_earnings").catch(function(){return {};}),
  rows("tuvio_credits","balance,promo_credits,purchased_credits,free_offers_used",function(q){return q.eq("user_id",uid);}),
  rows("tuvio_bookings","id,learner_id,starts_at,status,subject_text",function(q){return q.eq("tutor_id",uid).order("starts_at",{ascending:true}).limit(500);}),
  rows("tuvio_offers","id,status",function(q){return q.eq("tutor_id",uid).eq("status","submitted");}),
  rows("tuvio_notifications","id",function(q){return q.eq("user_id",uid).is("read_at",null);}),
  rows("tuvio_messages","id",function(q){return q.is("read_at",null).neq("sender_id",uid).limit(500);}),
  rows("tuvio_tutor_subjects","subject_id",function(q){return q.eq("tutor_id",uid);})
 ]);
 var mySubjects=res[8].map(function(x){return x.subject_id;});
 var reqs=[];
 if(mySubjects.length)reqs=await rows("tuvio_requirements","id,subject_id,subject_text,status",
   function(q){return q.eq("status","open").in("subject_id",mySubjects).limit(500);});
 var bookings=res[4];
 var students={};bookings.forEach(function(b){if(b.learner_id)students[b.learner_id]=1;});
 var upcoming=bookings.filter(function(b){return b.starts_at>=now&&["cancelled","completed","rejected"].indexOf(b.status)<0;});
 return {onb:res[0]||{},bt:res[1]||{},earn:res[2]||{},credits:res[3][0]||{},
  bookings:bookings,students:Object.keys(students).length,upcoming:upcoming,
  pendingOffers:res[5].length,notifications:res[6].length,unread:res[7].length,
  newReqs:reqs.length,mySubjects:mySubjects};
}
function card(href,label,value,sub){
 return '<a class="cmt-tp-card" href="'+href+'"><span>'+esc(label)+"</span><b>"+esc(value)+"</b><span>"+esc(sub||"")+"</span></a>";
}
async function mountDashboard(el){
 var d=await dashboardData();
 var status=d.onb.approval_status||d.onb.status||"—";
 var submitted=(d.onb.status==="submitted"||d.onb.approval_status==="submitted"||d.onb.approval_status==="under_review");
 var cards=
  card(submitted||!d.onb.approved?"/tutor/onboarding":"/tutor/verification","Account Status",
    plain(status),submitted?"Waiting for approval (24–48 hours)":d.onb.approved?"Approved — profile can be listed":"Complete onboarding to get approved")+
  card("/tutor/verification","Blue Tick",d.bt.verified?"Verified ✓":plain(d.bt.status||"not applied"),
    "Completely free · verified by Admin / CEO")+
  card("/tutor/points-credits","Points & Credits",String(d.credits.balance||0),
    "Free "+(d.credits.promo_credits||0)+" · Purchased "+(d.credits.purchased_credits||0))+
  card("/tutor/earnings","Available Balance",money(d.earn.available_balance),"Withdrawals are not open yet")+
  card("/tutor/earnings","Pending Earnings",money(d.earn.pending_earnings),"From classes not yet settled")+
  card("/tutor/earnings","Total Earnings",money(d.earn.total_earnings),"Commission "+(d.earn.commission_percent!=null?d.earn.commission_percent+"%":"—"))+
  card("/tutor/students","Total Students",String(d.students),"Students you have taught or booked")+
  card("/tutor/schedule","Upcoming Classes",String(d.upcoming.length),
    d.upcoming.length?"Next: "+dt(d.upcoming[0].starts_at):"No upcoming classes")+
  card("/jobs","New Requirements",String(d.newReqs),"Open requests in your subjects")+
  card("/tutor/offers","Pending Offers",String(d.pendingOffers),"Offers waiting for a student reply")+
  card("/messages","Unread Messages",String(d.unread),"Messages you have not read")+
  card("/notifications","Notifications",String(d.notifications),"Unread notifications");
 el.innerHTML=shell("Teacher Dashboard",
  "<p>Welcome"+(state.profile&&state.profile.display_name?", "+esc(state.profile.display_name):"")+
  ". Payments are not open yet — nothing will be charged.</p>"+
  '<div class="cmt-tp-grid">'+cards+"</div>"+
  (d.onb.approved?"":sec("Getting approved",
   "<p>Your profile stays private and you cannot send offers or take bookings until the CEO/Admin approves you.</p>"+
   '<p><a class="btn" href="/tutor/onboarding">'+(submitted?"See approval status":"Continue onboarding")+"</a></p>")));
}

async function learnerNames(ids){
 if(!ids.length)return {};
 var r=await rows("tuvio_profiles","id,display_name,country",function(q){return q.in("id",ids);});
 var m={};r.forEach(function(x){m[x.id]=x;});return m;
}
async function mountStudents(el){
 var bookings=await rows("tuvio_bookings","id,learner_id,starts_at,status,subject_text",
  function(q){return q.eq("tutor_id",state.uid).order("starts_at",{ascending:false}).limit(500);});
 var by={};bookings.forEach(function(b){if(!b.learner_id)return;
  if(!by[b.learner_id])by[b.learner_id]={count:0,last:b.starts_at,subjects:{}};
  by[b.learner_id].count++;if(b.subject_text)by[b.learner_id].subjects[b.subject_text]=1;});
 var ids=Object.keys(by),names=await learnerNames(ids);
 el.innerHTML=shell("My Students",sec("Students ("+ids.length+")",
  ids.length?"<table><tr><th>Student</th><th>Country</th><th>Subjects</th><th>Classes</th><th>Latest class</th></tr>"+
   ids.map(function(id){var n=names[id]||{};return "<tr><td>"+esc(n.display_name||"Student")+"</td><td>"+esc(n.country||"—")+
    "</td><td>"+esc(Object.keys(by[id].subjects).join(", ")||"—")+"</td><td>"+by[id].count+"</td><td>"+dt(by[id].last)+"</td></tr>";}).join("")+"</table>"
  :"<p>No students yet. When a student accepts your offer and books a class, they will appear here.</p>"+
   '<p><a class="btn" href="/jobs">Find Students</a></p>'));
}
async function mountSchedule(el){
 var now=new Date().toISOString();
 var bookings=await rows("tuvio_bookings","id,learner_id,starts_at,ends_at,status,subject_text,timezone",
  function(q){return q.eq("tutor_id",state.uid).order("starts_at",{ascending:true}).limit(500);});
 var names=await learnerNames(bookings.map(function(b){return b.learner_id;}).filter(Boolean));
 function list(items,empty){
  return items.length?"<table><tr><th>When</th><th>Student</th><th>Subject</th><th>Status</th></tr>"+
   items.map(function(b){return "<tr><td>"+dt(b.starts_at)+(b.timezone?" ("+esc(b.timezone)+")":"")+"</td><td>"+
    esc((names[b.learner_id]||{}).display_name||"Student")+"</td><td>"+esc(b.subject_text||"—")+"</td><td>"+plain(b.status)+"</td></tr>";}).join("")+"</table>"
   :"<p>"+empty+"</p>";}
 el.innerHTML=shell("Class Schedule",
  sec("Upcoming classes",list(bookings.filter(function(b){return b.starts_at>=now&&b.status!=="cancelled";}),"No upcoming classes."))+
  sec("Past classes",list(bookings.filter(function(b){return b.starts_at<now;}).reverse().slice(0,30),"No past classes yet."))+
  '<p><a href="/tutor/availability">Set your availability</a> · <a href="/bookings">My Bookings</a></p>');
}
async function mountAttendance(el){
 var data=[];try{data=await rpc("tuvio_my_attendance");}catch(e){}
 if(!Array.isArray(data))data=data.attendance||data.rows||[];
 el.innerHTML=shell("Attendance",sec("My class attendance",
  data.length?"<table><tr><th>Class</th><th>When</th><th>Status</th><th>Attendance</th></tr>"+
   data.map(function(a){return "<tr><td>"+esc(a.subject_text||"Class")+"</td><td>"+dt(a.starts_at)+"</td><td>"+
    plain(a.status)+"</td><td>"+plain(a.attendance||"not marked")+"</td></tr>";}).join("")+"</table>"
  :"<p>No attendance records yet. Attendance for your classes will appear here after classes take place.</p>"));
}
function reasonLabel(r){
 var m={welcome_free_credits:"Welcome free credits",daily_free_credits:"Daily free credits",
  offer_to_requirement:"Offer sent to a student",promote_tutor:"Profile promotion",
  test_promote_refund:"Promotion refund",refund:"Refund",credit_expiry:"Credits expired",
  admin_grant:"Granted by Admin",purchase:"Purchased credits"};
 return m[r]||plain(r);
}
async function mountPoints(el){
 var uid=state.uid;
 var res=await Promise.all([
  rows("tuvio_credits","balance,promo_credits,purchased_credits,free_offers_used",function(q){return q.eq("user_id",uid);}),
  rows("tuvio_credit_transactions","delta,reason,created_at,balance_after,expires_at",
    function(q){return q.eq("user_id",uid).order("created_at",{ascending:false}).limit(100);}),
  rpc("tuvio_my_credit_expiry").catch(function(){return {};}),
  rpc("tuvio_daily_credit_status").catch(function(){return {};}),
  rows("tuvio_settings","key,value",function(q){return q.in("key",["credit_packs","offer_terms"]);})
 ]);
 var c=res[0][0]||{},tx=res[1],exp=res[2]||{},daily=res[3]||{};
 var used=tx.filter(function(t){return t.delta<0;}).reduce(function(s,t){return s-t.delta;},0);
 var refunds=tx.filter(function(t){return t.delta>0&&/refund/i.test(t.reason||"");})
   .reduce(function(s,t){return s+t.delta;},0);
 var settings={};res[4].forEach(function(x){settings[x.key]=x.value;});
 var packs=((settings.credit_packs||{}).packs||[]);
 var lots=exp.lots||[];
 el.innerHTML=shell("Points & Credits",
  '<div class="cmt-tp-grid">'+
  card("/tutor/points-credits","Remaining balance",String(c.balance||0),"Credits you can use now")+
  card("/tutor/points-credits","Free credits",String(c.promo_credits||0),"Welcome, daily and granted credits")+
  card("/tutor/points-credits","Purchased credits",String(c.purchased_credits||0),"Purchased credits never expire")+
  card("/tutor/points-credits","Used",String(used),"Total credits spent")+
  card("/tutor/points-credits","Refunds",String(refunds),"Credits returned to you")+
  card("/tutor/points-credits","Free offers used",String(c.free_offers_used||0),
    "First "+(((settings.offer_terms||{}).free_offers)!=null?settings.offer_terms.free_offers:3)+" offers are free")+
  "</div>"+
  sec("Daily free credits","<p>"+(daily.claimed_today?"You have claimed today's free credits.":
    "Claim "+esc(daily.daily_credits||10)+" free credits every day.")+
    (daily.next_claim_at?" Next claim: "+dt(daily.next_claim_at)+".":"")+
    ' <a href="/credits">Open daily credits</a></p>')+
  sec("Expiry","<p>"+esc(exp.note||"Purchased credits never expire.")+"</p>"+
   (lots.length?"<table><tr><th>Credits</th><th>From</th><th>Expires</th></tr>"+
    lots.map(function(l){return "<tr><td>"+esc(l.remaining)+" of "+esc(l.original_amount)+"</td><td>"+
     plain(l.source)+"</td><td>"+(l.expires_at?dt(l.expires_at):"Never")+"</td></tr>";}).join("")+"</table>":"<p>No credit lots yet.</p>"))+
  sec("Buy credits","<p><b>Payments are not open yet</b> — buying credits is disabled and nothing will be charged.</p>"+
   (packs.length?"<p>"+packs.map(function(p){return esc(p.credits)+" credits — "+money(p.price);}).join(" · ")+"</p>":"")+
   '<button type="button" class="btn" disabled>Buy credits — payments not open yet</button>')+
  sec("History",tx.length?"<table><tr><th>Date</th><th>What</th><th>Credits</th><th>Balance after</th></tr>"+
   tx.map(function(t){return "<tr><td>"+dt(t.created_at)+"</td><td>"+esc(reasonLabel(t.reason))+"</td><td>"+
    (t.delta>0?"+":"")+esc(t.delta)+"</td><td>"+esc(t.balance_after!=null?t.balance_after:"—")+"</td></tr>";}).join("")+"</table>"
   :"<p>No credit history yet.</p>"));
}
async function mountSubscription(el){
 var res=await Promise.all([
  rpc("tuvio_my_subscriptions").catch(function(){return [];}),
  rpc("tuvio_my_teacher_tier").catch(function(){return {};}),
  rows("tuvio_settings","key,value",function(q){return q.eq("key","subscription_plans");}),
  rows("tuvio_plan_catalogue","plan_key,audience,name,description,price_usd,billing_period,status",
    function(q){return q.eq("status","active").limit(50);})
 ]);
 var subs=Array.isArray(res[0])?res[0]:(res[0].subscriptions||[]);
 var tier=res[1]||{};
 var planRow=res[2].filter(function(x){return x.key==="subscription_plans";})[0]||res[2][0]||{};var plans=(planRow.value||{}).tutor||{};
 var catalogue=res[3].filter(function(p){return /tutor|teacher/i.test(p.audience||"");});
 function planCard(name,p){
  return sec(name,"<p><b>"+money(p.monthly)+"/month</b>"+
   (p.yearly?" · "+money(p.yearly)+"/year":"")+"</p>"+
   ((p.features||[]).length?"<ul>"+p.features.map(function(f){return "<li>"+esc(f)+"</li>";}).join("")+"</ul>":"")+
   '<button type="button" class="btn" disabled>Subscribe — payments not open yet</button>');}
 el.innerHTML=shell("Subscription",
  sec("Your plan","<p>Current plan: <b>"+(subs.length?esc(subs.map(function(s){return s.plan_key||s.name||"Active";}).join(", ")):"Free")+"</b>"+
   (tier.premium_badge?" · Premium badge active":"")+"</p>"+
   "<p><b>Payments are not open yet</b> — subscribing is disabled and nothing will be charged.</p>")+
  Object.keys(plans).map(function(k){return planCard(plans[k].name||plain(k),plans[k]);}).join("")+
  catalogue.map(function(p){return sec(p.name,"<p>"+esc(p.description||"")+"</p><p><b>"+
    money(p.price_usd)+"/"+esc(p.billing_period||"month")+"</b></p>"+
    '<button type="button" class="btn" disabled>Subscribe — payments not open yet</button>');}).join(""));
}
async function mountVerification(el){
 var res=await Promise.all([
  rpc("tuvio_teacher_document_categories").catch(function(){return null;}),
  rpc("tuvio_blue_tick_status").catch(function(){return {};}),
  rpc("tuvio_teacher_onboarding_status").catch(function(){return {};}),
  rpc("tuvio_my_verification_appeals").catch(function(){return {};})
 ]);
 var cats=(res[0]&&res[0].categories)||[],bt=res[1]||{},onb=res[2]||{},app=res[3]||{};
 var catHtml=cats.length?cats.map(function(cat){
   var items=(cat.items||[]).map(function(i){
     return "<li>"+plain(i.kind)+" — <b>"+plain(i.status)+"</b>"+
      (i.reason?" ("+esc(i.reason)+")":"")+"</li>";}).join("");
   return '<div style="border-top:1px solid rgba(127,127,127,.3);padding:10px 0"><p><b>'+
    esc(cat.label||plain(cat.category))+"</b> — "+plain(cat.status)+
    (cat.mandatory?" · Required":" · Optional")+
    (cat.resubmit_allowed?" · You can submit / resubmit":"")+"</p>"+
    (cat.note?"<p>"+esc(cat.note)+"</p>":"")+(items?"<ul>"+items+"</ul>":"")+
    (cat.category==="education"?"<p>Your CV is stored here as your education document.</p>":"")+"</div>";
  }).join("")
  :"<p>Document categories are not available right now. <a href=\"/tutor/documents\">Open documents</a></p>";
 var history=bt.history||[];
 el.innerHTML=shell("Verification",
  sec("Account approval","<p>Status: <b>"+plain(onb.approval_status||onb.status||"—")+"</b>"+
   (onb.approved?" — approved, your profile can be listed.":" — your profile stays private until approved.")+"</p>"+
   '<p><a href="/tutor/onboarding">Onboarding</a> · <a href="/tutor/documents">Documents</a> · <a href="/tutor/trust">Appeals</a></p>')+
  sec("Documents by category",catHtml)+
  sec("Blue Tick","<p>Status: <b>"+(bt.verified?"Verified ✓":plain(bt.status||"not applied"))+"</b> · "+
   "<b>Completely free</b> — verified only by Admin, Super Admin or CEO.</p>"+
   "<p>Identity: "+plain(bt.identity_status||"not checked")+" · Qualification (CV / education): "+
   plain(bt.qualification_status||"not checked")+"</p>"+
   (bt.reason?"<p>Note: "+esc(bt.reason)+"</p>":"")+
   (history.length?"<h3>Blue Tick history</h3><ul>"+history.map(function(h){
     return "<li>"+dt(h.created_at||h.at)+" — "+plain(h.status||h.action||h.decision||"updated")+
      (h.reason?" ("+esc(h.reason)+")":"")+"</li>";}).join("")+"</ul>"
    :"<p>No Blue Tick history yet.</p>")+
   '<p><a class="btn" href="/tutor/blue-tick">Blue Tick details</a></p>')+
  sec("Appeals",((app.appeals||[]).length?"<ul>"+app.appeals.map(function(a){
     return "<li>"+plain(a.kind)+" — <b>"+plain(a.status)+"</b>: "+esc(a.reason)+"</li>";}).join("")+"</ul>"
    :"<p>No appeals yet.</p>")+'<p><a href="/tutor/trust">Appeal a decision</a></p>'));
}

/* ---------- profile summary augment ---------- */
async function augmentProfile(){
 if(document.getElementById("cmt-tp-profile-summary"))return;
 var main=mainEl();if(!main)return;
 var uid=state.uid;
 var res=await Promise.all([
  rows("tuvio_tutor_profiles","public_id,slug,headline,bio,hourly_rate,currency,fee_period,lesson_minutes,experience_years,education_text,photo_path,intro_video_path,approval_status,identity_check,qualification_check,timezone",
    function(q){return q.eq("user_id",uid);}),
  rows("tuvio_tutor_subjects","subject_id,level",function(q){return q.eq("tutor_id",uid);}),
  rows("tuvio_tutor_languages","language_code",function(q){return q.eq("tutor_id",uid);}),
  rows("tuvio_availability","weekday,start_time,end_time,timezone",function(q){return q.eq("tutor_id",uid).order("weekday");}),
  rows("tuvio_reviews","rating,body,created_at",function(q){return q.eq("tutor_id",uid).order("created_at",{ascending:false}).limit(20);}),
  rpc("tuvio_blue_tick_status").catch(function(){return {};}),
  rows("tuvio_teacher_certificates","title,issuer,subject_slug,status",function(q){return q.eq("user_id",uid).limit(20);}),
  rows("tuvio_teacher_intro_videos","status,duration_seconds",function(q){return q.eq("user_id",uid).order("created_at",{ascending:false}).limit(1);})
 ]);
 var tp=res[0][0]||{};
 var subjectIds=res[1].map(function(x){return x.subject_id;});
 var subjects=subjectIds.length?await rows("tuvio_subjects","id,name,category",
   function(q){return q.in("id",subjectIds);}):[];
 var langs=res[2].map(function(x){return x.language_code;});
 var langNames=langs.length?await rows("tuvio_languages","code,name",function(q){return q.in("code",langs);}):[];
 var days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
 var reviews=res[4],avg=reviews.length?(reviews.reduce(function(s,r){return s+Number(r.rating||0);},0)/reviews.length).toFixed(1):null;
 var host=document.createElement("div");host.id="cmt-tp-profile-summary";host.className="wrap";
 host.innerHTML=sec("My profile summary",
  "<p><b>Teacher ID:</b> "+esc(tp.public_id||"Issued after registration")+
  " · <b>Account:</b> "+plain(tp.approval_status||"—")+
  " · <b>Blue Tick:</b> "+(res[5].verified?"Verified ✓ (free)":plain(res[5].status||"not applied"))+"</p>"+
  "<p><b>Photo:</b> "+(tp.photo_path?"Uploaded ✓":"Not uploaded yet")+
  " · <b>Intro video:</b> "+(tp.intro_video_path||res[7].length?"Uploaded ✓":"Not uploaded (optional)")+"</p>"+
  "<p><b>Headline:</b> "+esc(tp.headline||"—")+"</p>"+
  "<p><b>Subjects:</b> "+esc(subjects.map(function(s){return s.name+(s.category?" ("+s.category+")":"");}).join(", ")||"None selected yet")+"</p>"+
  "<p><b>Qualifications:</b> "+esc(tp.education_text||"—")+
   (res[6].length?" · Certificates: "+esc(res[6].map(function(c){return (c.title||plain(c.subject_slug))+" ("+plain(c.status)+")";}).join(", ")):"")+"</p>"+
  "<p><b>Experience:</b> "+esc(tp.experience_years!=null?tp.experience_years+" years":"—")+
  " · <b>Languages:</b> "+esc(langNames.map(function(l){return l.name;}).join(", ")||langs.join(", ")||"—")+"</p>"+
  "<p><b>Your rate:</b> "+(tp.hourly_rate!=null?esc(tp.currency||"USD")+" "+esc(tp.hourly_rate)+" / "+esc(tp.fee_period||"hour"):"Set your own fee below")+
  " · <b>Lesson length:</b> "+esc(tp.lesson_minutes||60)+" minutes</p>"+
  "<p><b>Availability:</b> "+(res[3].length?esc(res[3].map(function(a){
     return days[a.weekday]+" "+String(a.start_time).slice(0,5)+"–"+String(a.end_time).slice(0,5);}).join(", "))
    :"Not set yet")+' <a href="/tutor/availability">Edit availability</a></p>'+
  "<p><b>Reviews:</b> "+(reviews.length?avg+" / 5 from "+reviews.length+" review(s)":"No reviews yet")+"</p>"+
  (reviews.length?"<ul>"+reviews.slice(0,5).map(function(r){
    return "<li>"+esc(r.rating)+"★ — "+esc(r.body||"")+" ("+dt(r.created_at)+")</li>";}).join("")+"</ul>":""));
 var anchor=main.querySelector(".wrap")||main;
 anchor.insertBefore(host,anchor.children[1]||null);
}

/* ---------- Find Students relevance ---------- */
async function augmentJobs(){
 if(document.getElementById("cmt-tp-jobs-relevance"))return;
 var main=mainEl();if(!main)return;
 var mine=await rows("tuvio_tutor_subjects","subject_id",function(q){return q.eq("tutor_id",state.uid);});
 var ids=mine.map(function(x){return x.subject_id;});
 var subjects=ids.length?await rows("tuvio_subjects","id,name,category",function(q){return q.in("id",ids);}):[];
 var all=await rows("tuvio_subjects","name,category",function(q){return q.eq("active",true).limit(500);});
 var cats={};all.forEach(function(s){if(s.category)cats[s.category]=1;});
 var host=document.createElement("div");host.id="cmt-tp-jobs-relevance";
 host.innerHTML=sec("Requirements for your subjects",
  "<p>Showing open student requirements in your subjects first: <b>"+
   esc(subjects.map(function(s){return s.name;}).join(", ")||"no subjects selected yet — add subjects in My Profile")+"</b>.</p>"+
  '<label style="display:block;margin:8px 0"><input type="checkbox" id="cmt-tp-only-mine" checked> Only my subjects / categories</label>'+
  '<label style="display:block;margin:8px 0">Category<select id="cmt-tp-category" style="display:block;width:100%;padding:10px;margin-top:4px;border-radius:10px">'+
  '<option value="">All categories</option>'+Object.keys(cats).sort().map(function(c){
    return '<option value="'+esc(c)+'">'+esc(c)+"</option>";}).join("")+"</select></label>"+
  '<p id="cmt-tp-jobs-count"></p>'+
  "<p>Use the filters below for subject, country, budget, language and availability. "+
  "Sending an offer uses your credits after your free offers; the agreed price locks when the student accepts. "+
  "Payments are not open yet — nothing will be charged.</p>");
 var anchor=main.querySelector(".wrap")||main;
 anchor.insertBefore(host,anchor.children[1]||null);
 var myNames=subjects.map(function(s){return s.name.toLowerCase();});
 var myCats=subjects.map(function(s){return (s.category||"").toLowerCase();});
 function apply(){
  var only=document.getElementById("cmt-tp-only-mine").checked;
  var cat=(document.getElementById("cmt-tp-category").value||"").toLowerCase();
  var catNames=all.filter(function(s){return (s.category||"").toLowerCase()===cat;})
    .map(function(s){return s.name.toLowerCase();});
  var shown=0,total=0;
  main.querySelectorAll(".list-card").forEach(function(cardEl){
   if(host.contains(cardEl))return;total++;
   var text=(cardEl.textContent||"").toLowerCase();var ok=true;
   if(only&&myNames.length&&!myNames.some(function(n){return text.indexOf(n)>=0;})&&
      !myCats.some(function(c){return c&&text.indexOf(c)>=0;}))ok=false;
   if(cat&&!catNames.some(function(n){return text.indexOf(n)>=0;})&&text.indexOf(cat)<0)ok=false;
   if(cardEl.getAttribute("data-cmt-tp-hidden")==="1"&&ok)cardEl.style.display="";
   if(!ok){cardEl.style.display="none";cardEl.setAttribute("data-cmt-tp-hidden","1");}
   else{cardEl.removeAttribute("data-cmt-tp-hidden");shown++;}
  });
  var c=document.getElementById("cmt-tp-jobs-count");
  if(c)c.textContent=shown+" of "+total+" requirement(s) shown for your subjects.";
 }
 document.getElementById("cmt-tp-only-mine").onchange=apply;
 document.getElementById("cmt-tp-category").onchange=apply;
 setTimeout(apply,1200);setTimeout(apply,3500);
}

/* ---------- earnings augment (bundle page wins the route) ---------- */
async function augmentEarnings(){
 var main=mainEl();if(!main)return;
 main.querySelectorAll("button").forEach(function(b){
  if(/request payout|^pay\b|withdraw/i.test(b.textContent||"")&&!b.disabled){
   b.disabled=true;b.textContent=b.textContent.trim()+" — not open yet";}});
 if(document.getElementById("cmt-tp-earnings-summary"))return;
 var res=await Promise.all([rpc("tuvio_teacher_earnings").catch(function(){return {};}),
  rpc("tuvio_teacher_bank_status").catch(function(){return {};})]);
 var e=res[0]||{},bank=res[1]||{};
 var host=document.createElement("div");host.id="cmt-tp-earnings-summary";host.className="wrap";
 var payouts=e.payout_requests||[],tx=e.transactions||[];
 host.innerHTML=sec("Earnings & Withdrawals summary",
  '<div class="cmt-tp-grid">'+
  card("/tutor/earnings","Available Balance",money(e.available_balance),"Withdrawals are not open yet")+
  card("/tutor/earnings","Pending Earnings",money(e.pending_earnings),"From classes not yet settled")+
  card("/tutor/earnings","Total Earnings",money(e.total_earnings),"All time")+
  card("/tutor/earnings","Platform Commission",(e.commission_percent!=null?e.commission_percent+"%":"—"),
    money(e.platform_commission)+" total commission")+"</div>"+
  "<p><b>Payments and withdrawals are not open yet</b> — no charge is taken and no payout is sent today.</p>"+
  "<p><b>Bank account:</b> "+(bank.has_bank?esc(bank.bank_name||"")+" "+esc(bank.account_masked||"")+
    " · Ownership: "+plain(bank.ownership_status):"No payout account yet")+
   ' <a href="/tutor/bank">Bank account & payout settings</a></p>'+
  "<h3>Withdrawal history</h3>"+(payouts.length?"<table><tr><th>Date</th><th>Amount</th><th>Status</th></tr>"+
   payouts.map(function(x){return "<tr><td>"+dt(x.created_at)+"</td><td>"+money(x.amount)+"</td><td>"+plain(x.status)+"</td></tr>";}).join("")+"</table>"
   :"<p>No withdrawal requests yet.</p>")+
  "<h3>Transaction history</h3>"+(tx.length?"<table><tr><th>Date</th><th>Type</th><th>Amount</th><th>Status</th></tr>"+
   tx.map(function(t){return "<tr><td>"+dt(t.created_at)+"</td><td>"+plain(t.type)+"</td><td>"+money(t.amount)+"</td><td>"+plain(t.status)+"</td></tr>";}).join("")+"</table>"
   :"<p>No transactions yet.</p>"));
 var anchor=main.querySelector(".wrap")||main;
 anchor.insertBefore(host,anchor.children[1]||null);
}
/* ---------- routing ---------- */
var PAGES={"/tutor/overview":mountDashboard,"/tutor/dashboard":mountDashboard,"/tutor":mountDashboard,
 "/tutor/students":mountStudents,"/tutor/schedule":mountSchedule,"/tutor/attendance":mountAttendance,
 "/tutor/points-credits":mountPoints,"/tutor/subscription":mountSubscription,
 "/tutor/verification":mountVerification};
async function tick(){
 await me();
 if(state.role!=="tutor")return;
 buildSidebar();
 var path=location.pathname.replace(/\/$/,"")||"/";
 if(path==="/tutor/profile"){augmentProfile().catch(function(){});return;}
 if(path==="/jobs"){augmentJobs().catch(function(){});return;}
 if(path==="/tutor/earnings"){augmentEarnings().catch(function(){});return;}
 if(!PAGES[path]){state.mounted="";return;}
 if(state.mounted===path||state.mounting)return;
 var el=mainEl();if(!el)return;
 state.mounting=true;
 el.innerHTML=shell("Teacher Portal","<p>Loading…</p>");
 try{await PAGES[path](el);state.mounted=path;}
 catch(e){el.innerHTML=shell("Teacher Portal","<p>Something went wrong loading this page. Please refresh, or contact Support.</p>");state.mounted=path;}
 state.mounting=false;
 buildSidebar();
}
setInterval(tick,900);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",tick);else tick();
window.CMTTeacherPortal={version:"20261220teacherportal1",nav:NAV};
})();
