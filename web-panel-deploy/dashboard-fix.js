/* ChooseMyTutor student dashboard fixes + discovery feed/storefront 2026-12-19 */
(function(){
"use strict";
var CITY_FIX={lahore:{country:"Pakistan",code:"PK",tz:"Asia/Karachi",dial:"+92"},karachi:{country:"Pakistan",code:"PK",tz:"Asia/Karachi",dial:"+92"},islamabad:{country:"Pakistan",code:"PK",tz:"Asia/Karachi",dial:"+92"}};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function role(){try{return (window.__cmtRole||sessionStorage.getItem("cmt-role")||"")}catch(e){return""}}
var roleLoading=false;
function loadRole(){if(role()||roleLoading)return;roleLoading=true;
 try{var db=window.TuvioAPI&&window.TuvioAPI.browserClient&&window.TuvioAPI.browserClient();if(!db){roleLoading=false;return}
 db.auth.getSession().then(function(r){var u=r&&r.data&&r.data.session&&r.data.session.user;if(!u){roleLoading=false;return}
  db.from("tuvio_profiles").select("role").eq("id",u.id).maybeSingle().then(function(p){
   var v=p&&p.data&&p.data.role||"";if(v){window.__cmtRole=v;try{sessionStorage.setItem("cmt-role",v)}catch(e){} dedup();}
   roleLoading=false;});}).catch(function(){roleLoading=false});}catch(e){roleLoading=false}}
function dedup(){
  loadRole();
  // attendance panels: keep exactly one of each panel type and one attendance heading
  var seen={},attSeen=false;
  document.querySelectorAll("[data-p20-my-panel],[data-p21-my-panel],[data-p24-my-panel],[data-p36c-my-panel]").forEach(function(el){
    var k=el.getAttributeNames().find(function(a){return /data-p.*-my-panel/.test(a)});
    var isAtt=/attendance/i.test(el.querySelector("h3")?el.querySelector("h3").textContent:"");
    if(seen[k]||(isAtt&&attSeen)){var w=el.parentElement&&el.parentElement.children.length===1?el.parentElement:el;w.remove();return}
    seen[k]=1;if(isAtt)attSeen=true;
  });
  // duplicate nav links per container (sidebar and drawer separately), canonical aliases
  var alias={"my-requirements":"learner/requirements","search":"tutors","find":"tutors","plans":"pricing","my-subscriptions":"my-subscription","my-subscription":"pricing","subscription":"pricing"};
  document.querySelectorAll(".side nav, .drawer nav").forEach(function(nav){
    var s={};
    nav.querySelectorAll("a[href]").forEach(function(a){
      var h=(a.getAttribute("href")||"").replace(/^\//,"").split("?")[0].replace(/\/$/,"");
      var canon=alias[h]||h;
      if(s[canon])a.remove();else s[canon]=1;
    });
  });
  // student: hide institute/staff management, add course marketplace + feed
  var r=role();
  if(r==="learner"||r==="guardian"||r==="student"){
    var bad=["institute/","institute-plans","staff-invites","institute/hiring","institute/team","institute/applicants","advertise","credits/expiry","resources/counter-notices"];
    document.querySelectorAll(".side nav a[href], .drawer nav a[href]").forEach(function(a){
      var h=a.getAttribute("href")||"";
      if(/^\/institutes?\/?$/.test(h)||/^\/institute\/CMT-/.test(h))return;
      if(bad.some(function(x){return h.indexOf(x)>-1}))a.remove();
    });
    document.querySelectorAll(".side nav, .drawer nav").forEach(function(nav){
      [["/courses","Course marketplace"],["/feed","Discovery feed"]].forEach(function(link){
        if(!nav.querySelector('a[href="'+link[0]+'"]')){
          var a=document.createElement("a");a.href=link[0];a.textContent=link[1];
          var ref=nav.querySelector('a[href="/institutes"]');
          if(ref&&ref.nextSibling)nav.insertBefore(a,ref.nextSibling);else nav.appendChild(a);
        }});
    });
    categorize();
    if(/pricing|plans|subscription/.test(location.pathname)){
      document.querySelectorAll("h2,h3").forEach(function(h){
        if(/teacher tiers|teacher plans|teacher starter|teacher pro|teacher premium/i.test(h.textContent||"")){
          var el=h;
          for(var i=0;i<6&&el.parentElement;i++){el=el.parentElement;
            if(/Student Premium/.test(el.textContent||"")){el=el===h?h:el;break}
            if(el.querySelectorAll("h2,h3").length>=2)break;}
          var target=h.closest(".card,.list-card")||h.parentElement;
          h.remove();
          if(target&&target!==document.body&&!/Student Premium/.test(target.textContent||""))target.remove();
        }});
    }
  }
  // course marketplace visible in main header nav for everyone
  document.querySelectorAll("header nav, .top nav, .nav-links").forEach(function(nav){
    if(nav.querySelector('a[href="/courses"]'))return;
    var ref=nav.querySelector('a[href="/tutors"],a[href="/find"]');if(!ref)return;
    var a=document.createElement("a");a.href="/courses";a.textContent="Courses";a.className=ref.className;
    if(ref.nextSibling)nav.insertBefore(a,ref.nextSibling);else nav.appendChild(a);
  });
  fixGeo();
}
function categorize(){
  var nav=document.querySelector(".dash .side nav");if(!nav||nav.dataset.cmtCat)return;nav.dataset.cmtCat=1;
  var groups=[["Discover",["tutors","institutes","courses","feed","jobs"]],["My Learning",["enrollments","my-enrollments","homework","progress","attendance"]],["Bookings",["bookings","calendar","requirements","offers"]],["Messages",["messages","notifications","support"]],["Payments",["subscription","pricing","billing","payments","credits"]],["Settings",["settings","profile"]]];
  groups.forEach(function(g){
    var first=null;
    nav.querySelectorAll("a[href]").forEach(function(a){var h=a.getAttribute("href")||"";if(!first&&g[1].some(function(x){return h.indexOf(x)>-1}))first=a});
    if(first){var h=document.createElement("div");h.textContent=g[0];h.style.cssText="font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.65;margin:14px 10px 4px;font-weight:700";nav.insertBefore(h,first)}
  });
}
function fixGeo(){
  document.querySelectorAll("form").forEach(function(f){
    var city=f.querySelector('[name="city"],[autocomplete="address-level2"]');
    var country=f.querySelector('[name="country"],[name="countryCode"],[autocomplete="country"]');
    var tz=f.querySelector('[name="timezone"]');
    if(!city||!country)return;
    var fix=CITY_FIX[String(city.value||"").trim().toLowerCase()];
    if(fix&&country.value&&country.value!=="PK"&&country.value!=="Pakistan"){
      // repair known mismatch Lahore+American Samoa etc.
      Array.prototype.forEach.call(country.options||[],function(o){if(o.value==="PK"||o.textContent.trim()==="Pakistan")country.value=o.value});
      if(tz){Array.prototype.forEach.call(tz.options||[],function(o){if(o.value===fix.tz)tz.value=o.value});if(tz.value!==fix.tz){var o=document.createElement("option");o.value=fix.tz;o.textContent=fix.tz;tz.appendChild(o);tz.value=fix.tz}}
      country.dispatchEvent(new Event("change",{bubbles:true}));
      city.value=city.value; // keep city after country change clears
    }
    if(!f.dataset.cmtGeo){f.dataset.cmtGeo=1;country.addEventListener("change",function(){
      var c=String(city.value||"").trim().toLowerCase(),fx=CITY_FIX[c];
      if(fx&&country.value!=="PK"&&country.value!=="Pakistan")city.value="";
    })}
  });
}
async function rpc(name,args){
  var db=window.TuvioAPI&&window.TuvioAPI.browserClient&&window.TuvioAPI.browserClient();
  if(!db)return null;var r=await db.rpc(name,args||{});return r.error?null:r.data;
}
async function feed(){
  if(location.pathname!=="/feed")return;
  var main=document.querySelector("#fn-main,#main,main");if(!main||main.dataset.cmtFeed)return;main.dataset.cmtFeed=1;
  main.innerHTML='<section style="max-width:900px;margin:auto;padding:24px"><h1>Discover</h1><p>Course promotions, admissions and educational posts from approved tutors, academies and companies.</p><div id="cmt-feed">Loading…</div></section>';
  var d=await rpc("tuvio_discovery_feed",{p_limit:30,p_offset:0});
  var box=document.getElementById("cmt-feed");if(!box)return;
  var posts=(d&&d.posts)||[];
  box.innerHTML=posts.length?posts.map(function(p){return '<article style="border:1px solid #8884;border-radius:16px;padding:18px;margin:14px 0"><small>'+esc(p.provider_type)+' · '+esc(p.author_name||"")+'</small><h2>'+esc(p.title)+'</h2><p>'+esc(p.excerpt||"")+'</p>'+(p.course?'<p><a href="'+esc(p.course.course_url||"#")+'">'+esc(p.course.title)+'</a></p>':"")+'</article>'}).join(""):'<p>No posts yet. Approved providers can publish course promotions and admission announcements here.</p>';
}
async function storefront(){
  var m=location.pathname.match(/^\/institute\/([^/]+)$/);if(!m)return;
  var main=document.querySelector("#fn-main,#main,main");if(!main||main.dataset.cmtStore||document.querySelector("[data-cmt-storefront]"))return;main.dataset.cmtStore="loading";
  var d=await rpc("tuvio_org_storefront",{p_key:decodeURIComponent(m[1])});
  if(document.querySelector("[data-cmt-storefront]"))return;
  if(!d||!d.institute)return;main.dataset.cmtStore=1;
  var i=d.institute,sec=document.createElement("section");
  sec.dataset.cmtStorefront="1";sec.style.cssText="max-width:1000px;margin:24px auto;padding:20px";
  sec.innerHTML="<h2>"+esc(i.name)+"</h2>"+(i.tagline?"<p>"+esc(i.tagline)+"</p>":"")+
   "<h3>Courses ("+((d.counts||{}).courses||0)+")</h3>"+((d.courses||[]).map(function(c){return '<p><a href="'+esc(c.course_url||("/course/"+c.slug))+'">'+esc(c.title)+"</a> "+esc(c.price_amount||"")+" "+esc(c.currency||"")+"</p>"}).join("")||"<p>No published courses yet.</p>")+
   "<h3>Teachers ("+((d.counts||{}).teachers||0)+")</h3>"+((d.teachers||[]).map(function(t){return "<p>"+esc(t.name||t.display_name||"Teacher")+"</p>"}).join("")||"<p>No public teachers yet.</p>")+
   "<h3>Posts & announcements</h3>"+((d.posts||[]).map(function(p){return "<article><h4>"+esc(p.title)+"</h4><p>"+esc(p.excerpt||"")+"</p></article>"}).join("")||"<p>No posts yet.</p>")+
   '<p><a href="/feed">Discovery feed</a> · <a href="/courses">Course marketplace</a></p>';
  main.appendChild(sec);
}
var t;function run(){clearTimeout(t);t=setTimeout(function(){dedup();feed();storefront()},150)}
new MutationObserver(run).observe(document.documentElement,{childList:true,subtree:true});
setInterval(function(){dedup();if(/^\/institute\//.test(location.pathname)&&!document.querySelector("[data-cmt-storefront]")){var m=document.querySelector("#fn-main,#main,main");if(m)delete m.dataset.cmtStore;storefront()}},900);
document.addEventListener("DOMContentLoaded",run);run();
window.CMTDashboardFix={dedup:dedup,feed:feed,storefront:storefront};
})();
