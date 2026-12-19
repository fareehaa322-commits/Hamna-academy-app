"use strict";
/* CEO/staff clean dashboard: no Find/Post/Search for staff; CEO sees backend only. */
(function(){
var STAFF=["ceo","super_admin","admin","hr","finance","support_manager","content_moderator","verification_officer"];
var HIDE=/find tutors|find students|find jobs|post requirement|post a|search|jobs|courses|feed|tutors|institutes|pricing|subscription|credits|advertise|blog|how it works/i;
var role=null,roleChecked=false;
function client(){try{var c=window.TUVIO_CONFIG;if(!window.supabase||!c)return null;if(!window.__cmtSb)window.__cmtSb=window.supabase.createClient(c.supabaseUrl,c.supabaseAnonKey);return window.__cmtSb;}catch(e){return null;}}
async function getRole(){if(roleChecked)return role;var sb=client();if(!sb)return null;try{var s=await sb.auth.getSession();var u=s.data&&s.data.session&&s.data.session.user;if(!u){roleChecked=true;return null;}var r=await sb.from("tuvio_profiles").select("role").eq("id",u.id).maybeSingle();role=r.data&&r.data.role;roleChecked=true;}catch(e){}return role;}
function cleanNav(){if(!role||STAFF.indexOf(role)<0)return;document.querySelectorAll("nav a,aside a,.sidebar a,.drawer a,header a").forEach(function(a){var t=(a.textContent||"").trim();var h=a.getAttribute("href")||"";if(HIDE.test(t)||/^\/(find|tutors|jobs|courses|feed|institutes|pricing|post)/.test(h)){var li=a.closest("li")||a;li.style.display="none";}});}
function card(title,desc,href,btn){return '<div style="border:1px solid var(--border,#334);border-radius:16px;padding:18px"><h3 style="margin:0 0 6px">'+title+'</h3><p style="margin:0 0 12px;opacity:.85">'+desc+'</p><a href="'+href+'" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#06b6d4;color:#04202b;font-weight:700;text-decoration:none">'+btn+'</a></div>';}
async function ceoPanel(){if(role!=="ceo"||location.pathname.replace(/\/$/,"")!=="/ceo")return;if(document.getElementById("ceo-clean"))return;var main=document.querySelector("main")||document.body;var d=document.createElement("section");d.id="ceo-clean";d.style.cssText="max-width:1100px;margin:16px auto;padding:0 16px";
d.innerHTML='<h2>CEO Control Room</h2><p>Yahan sirf backend nazar aayega: kya ho raha hai, kis ki approval baqi hai, documents, aur support/live chat. Find/Post/Search CEO ke liye nahi hai.</p><div id="ceo-counts" style="margin:12px 0;font-weight:600">Loading overview…</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px">'
+card("Approvals — Pending providers","Teacher / Academy / Company ki approval yahan CEO karega. Documents dekh kar Approve ya Reject karein.","/ceo#approvals","Approvals dekhein")
+card("Documents check","Identity, qualification aur academy/company documents ki verification queue.","/verification","Documents check karein")
+card("Support tickets / Live chat","Jis ki support ticket lagi hai, us ki chat aur ticket yahan milegi.","/support-manager","Support / Live chat")
+card("Create Admin / Staff","Naya Admin, HR, Finance ya koi staff banana ho to yahan se: naam, email, role chunein, invite link milega — woh apna password khud banayega.","/staff?create=admin","＋ Create Admin")
+card("Staff aur permissions","Tamam staff, un ke roles aur permissions yahan manage karein.","/staff","Staff manage karein")
+card("Business overview","Registrations, bookings, courses aur paiso ki report neeche isi page par hai.","/ceo#overview","Overview dekhein")
+'</div>';main.prepend(d);
try{var sb=client();var r=await sb.rpc("tuvio_ceo_overview",{p_days:30});var o=r.data||{};var el=document.getElementById("ceo-counts");if(el&&!r.error)el.textContent="Last 30 days: registrations "+(o.total_registrations??o.registrations??"—")+" · pending tutors "+(o.pending_tutors??"—")+" · courses "+(o.total_courses??o.courses??"—")+" · bookings "+(o.total_bookings??o.bookings??"—");else if(el)el.textContent="";}catch(e){}}
function staffCreate(){if(location.pathname.replace(/\/$/,"")!=="/staff")return;var q=new URLSearchParams(location.search);if(!q.get("create"))return;var tries=0;var iv=setInterval(function(){tries++;var sels=document.querySelectorAll("select");var done=false;sels.forEach(function(s){for(var i=0;i<s.options.length;i++){if(s.options[i].value===q.get("create")){s.value=q.get("create");s.dispatchEvent(new Event("change",{bubbles:true}));done=true;}}});var form=document.querySelector("form");if(form){form.scrollIntoView({behavior:"smooth"});form.style.outline="3px solid #06b6d4";}if(done||tries>20)clearInterval(iv);},500);}
async function run(){await getRole();cleanNav();ceoPanel();staffCreate();}
var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(run,300);}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",run);run();
})();
