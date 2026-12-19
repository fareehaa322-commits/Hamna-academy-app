"use strict";
/* CEO drawer/nav allowlist on EVERY page + staff clean nav. v20261219ceo2 */
(function(){
var STAFF=["ceo","super_admin","admin","hr","finance","support_manager","content_moderator","verification_officer"];
var HIDE=/find tutors|find students|find jobs|post requirement|post a|search|jobs|courses|feed|tutors|institutes|pricing|subscription|credits|advertise|blog|how it works/i;
var CEO_LINKS=[
 ["CEO Control Room","/ceo"],
 ["Approvals","/ceo#approvals"],
 ["Documents check","/verification"],
 ["Support tickets","/support-manager"],
 ["Staff","/staff"],
 ["Business overview","/ceo#overview"],
 ["Settings","/settings"]
];
var CEO_OK_HREF=/^\/ceo(\b|#|\?|\/)|^\/verification\b|^\/support-manager\b|^\/staff\b|^\/settings\b|^\/staff-accept\b/;
var CEO_OK_TEXT=/ceo control room|ceo home|approvals|documents|support tickets|support manager|staff|business overview|ceo metrics|ceo decisions|settings|log ?out|notifications/i;
var role=null,roleChecked=false,tries=0;
function client(){try{var c=window.TUVIO_CONFIG;if(!window.supabase||!c)return null;if(!window.__cmtSb)window.__cmtSb=window.supabase.createClient(c.supabaseUrl,c.supabaseAnonKey);return window.__cmtSb;}catch(e){return null;}}
async function getRole(){if(roleChecked)return role;var sb=client();if(!sb)return null;try{var s=await sb.auth.getSession();var u=s.data&&s.data.session&&s.data.session.user;if(!u){if(++tries>6)roleChecked=true;return null;}var r=await sb.from("tuvio_profiles").select("role").eq("id",u.id).maybeSingle();role=r.data&&r.data.role;if(role)roleChecked=true;else if(++tries>6)roleChecked=true;}catch(e){}return role;}
function navContainers(){return document.querySelectorAll("nav,aside,header,footer,[class*='drawer'],[class*='sidebar'],[class*='side-nav'],[class*='mobile-nav'],[class*='bottom-nav'],[id*='drawer'],[id*='sidebar']");}
function cleanCeo(){
  navContainers().forEach(function(box){
    box.querySelectorAll("a").forEach(function(a){
      if(a.dataset.ceoKeep)return;
      var t=(a.textContent||"").trim();var h=a.getAttribute("href")||"";
      var path=h;try{path=new URL(h,location.origin).pathname+ (new URL(h,location.origin).hash||"");}catch(e){}
      if(CEO_OK_HREF.test(path)||CEO_OK_TEXT.test(t)){a.dataset.ceoKeep="1";return;}
      var li=a.closest("li")||a;li.style.display="none";a.style.display="none";
    });
  });
  /* Inject CEO links into the drawer/sidebar once */
  if(document.getElementById("ceo-nav-links"))return;
  var target=null;
  navContainers().forEach(function(box){if(!target&&box.querySelectorAll("a").length>=3)target=box;});
  if(!target)return;
  var wrap=document.createElement("div");wrap.id="ceo-nav-links";wrap.style.cssText="display:flex;flex-direction:column;gap:2px;padding:8px 0";
  var existing="";target.querySelectorAll("a").forEach(function(a){if(a.style.display!=="none")existing+=" "+(a.textContent||"").toLowerCase();});
  CEO_LINKS.forEach(function(l){if(existing.indexOf(l[0].toLowerCase().split(" ")[0])>=0&&l[0]!=="Settings")return;if(l[0]==="Settings"&&existing.indexOf("settings")>=0)return;var a=document.createElement("a");a.href=l[1];a.textContent=l[0];a.dataset.ceoKeep="1";a.style.cssText="display:block;padding:10px 14px;font-weight:600;text-decoration:none;color:inherit";wrap.appendChild(a);});
  target.appendChild(wrap);
}
function cleanStaff(){document.querySelectorAll("nav a,aside a,header a,[class*='drawer'] a,[class*='sidebar'] a").forEach(function(a){var t=(a.textContent||"").trim();var h=a.getAttribute("href")||"";if(HIDE.test(t)||/^\/(find|tutors|jobs|courses|feed|institutes|pricing|post)/.test(h)){var li=a.closest("li")||a;li.style.display="none";}});}
function card(title,desc,href,btn){return '<div style="border:1px solid var(--border,#334);border-radius:16px;padding:18px"><h3 style="margin:0 0 6px">'+title+'</h3><p style="margin:0 0 12px;opacity:.85">'+desc+'</p><a href="'+href+'" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#06b6d4;color:#04202b;font-weight:700;text-decoration:none">'+btn+'</a></div>';}
function ceoPanel(){if(role!=="ceo"||location.pathname.replace(/\/$/,"")!=="/ceo")return;if(document.getElementById("ceo-clean"))return;var main=document.querySelector("main")||document.body;var d=document.createElement("section");d.id="ceo-clean";d.style.cssText="max-width:1100px;margin:16px auto;padding:0 16px";
d.innerHTML='<h2>CEO Control Room</h2><p>Yahan sirf backend nazar aayega: kya ho raha hai, kis ki approval baqi hai, documents, aur support/live chat.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px">'
+card("Approvals — Pending providers","Teacher / Academy / Company ki approval yahan CEO karega.","/ceo#approvals","Approvals dekhein")
+card("Documents check","Identity, qualification aur academy/company documents.","/verification","Documents check karein")
+card("Support tickets / Live chat","Jis ki support ticket lagi hai, us ki chat yahan milegi.","/support-manager","Support / Live chat")
+card("Create Admin / Staff","Naam, email, role chunein, invite link milega.","/staff?create=admin","＋ Create Admin")
+card("Staff aur permissions","Tamam staff aur permissions manage karein.","/staff","Staff manage karein")
+card("Business overview","Registrations, bookings, courses aur paiso ki report.","/ceo#overview","Overview dekhein")
+'</div>';main.prepend(d);}
function staffCreate(){if(location.pathname.replace(/\/$/,"")!=="/staff")return;var q=new URLSearchParams(location.search);if(!q.get("create"))return;var n=0;var iv=setInterval(function(){n++;var done=false;document.querySelectorAll("select").forEach(function(s){for(var i=0;i<s.options.length;i++){if(s.options[i].value===q.get("create")){s.value=q.get("create");s.dispatchEvent(new Event("change",{bubbles:true}));done=true;}}});if(done||n>20)clearInterval(iv);},500);}
async function run(){await getRole();if(!role||STAFF.indexOf(role)<0)return;if(role==="ceo"){cleanCeo();ceoPanel();}else cleanStaff();staffCreate();}
var t;new MutationObserver(function(){clearTimeout(t);t=setTimeout(run,250);}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",run);run();
var iv=setInterval(function(){run();if(roleChecked)clearInterval(iv);},1500);setTimeout(function(){clearInterval(iv);},20000);
})();
