/* ChooseMyTutor student dashboard fixes + discovery feed/storefront 2026-12-19 */
(function(){
"use strict";
var CITY_FIX={lahore:{country:"Pakistan",code:"PK",tz:"Asia/Karachi",dial:"+92"},karachi:{country:"Pakistan",code:"PK",tz:"Asia/Karachi",dial:"+92"},islamabad:{country:"Pakistan",code:"PK",tz:"Asia/Karachi",dial:"+92"}};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function role(){try{return (window.__cmtRole||localStorage.getItem("cmt-role")||"")}catch(e){return""}}
function dedup(){
  // attendance panels xN -> keep first
  var seen={};
  document.querySelectorAll("[data-p20-my-panel],[data-p21-my-panel],[data-p24-my-panel],[data-p36c-my-panel]").forEach(function(el){
    var k=el.getAttributeNames().find(function(a){return /data-p.*-my-panel/.test(a)});
    if(seen[k])el.remove();else seen[k]=1;
  });
  // duplicate nav links canonical
  var alias={"my-requirements":"learner/requirements","search":"tutors","find":"tutors"};
  document.querySelectorAll(".side nav, .drawer nav, nav").forEach(function(nav){
    var s={};
    nav.querySelectorAll("a[href]").forEach(function(a){
      var h=(a.getAttribute("href")||"").replace(/^\//,"").split("?")[0];
      h=alias[h]||h;
      if(s[h]&&a.closest(".side"))a.remove();else s[h]=1;
    });
  });
  // student: hide institute management
  var r=role();
  if(r==="learner"||r==="guardian"||r==="student"){
    document.querySelectorAll('a[href*="institute/"],a[href*="institute-plans"],a[href*="institute/hiring"],a[href*="institute/team"],a[href*="institute/applicants"]').forEach(function(a){
      var h=a.getAttribute("href")||"";
      if(!/^\/institutes?\/?$/.test(h)&&!/^\/institute\/CMT-/.test(h))a.remove();
    });
    categorize();
  }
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
  var main=document.querySelector("#fn-main,#main,main");if(!main||main.dataset.cmtStore)return;
  var d=await rpc("tuvio_org_storefront",{p_key:decodeURIComponent(m[1])});
  if(!d||!d.institute)return;main.dataset.cmtStore=1;
  var i=d.institute,sec=document.createElement("section");
  sec.style.cssText="max-width:1000px;margin:24px auto;padding:20px";
  sec.innerHTML="<h2>"+esc(i.name)+"</h2>"+(i.tagline?"<p>"+esc(i.tagline)+"</p>":"")+
   "<h3>Courses ("+((d.counts||{}).courses||0)+")</h3>"+((d.courses||[]).map(function(c){return '<p><a href="'+esc(c.course_url||("/course/"+c.slug))+'">'+esc(c.title)+"</a> "+esc(c.price_amount||"")+" "+esc(c.currency||"")+"</p>"}).join("")||"<p>No published courses yet.</p>")+
   "<h3>Teachers ("+((d.counts||{}).teachers||0)+")</h3>"+((d.teachers||[]).map(function(t){return "<p>"+esc(t.name||t.display_name||"Teacher")+"</p>"}).join("")||"<p>No public teachers yet.</p>")+
   "<h3>Posts & announcements</h3>"+((d.posts||[]).map(function(p){return "<article><h4>"+esc(p.title)+"</h4><p>"+esc(p.excerpt||"")+"</p></article>"}).join("")||"<p>No posts yet.</p>")+
   '<p><a href="/feed">Discovery feed</a> · <a href="/courses">Course marketplace</a></p>';
  main.appendChild(sec);
}
var t;function run(){clearTimeout(t);t=setTimeout(function(){dedup();feed();storefront()},150)}
new MutationObserver(run).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener("DOMContentLoaded",run);run();
window.CMTDashboardFix={dedup:dedup,feed:feed,storefront:storefront};
})();
