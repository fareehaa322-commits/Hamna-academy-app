/* ChooseMyTutor Teacher Onboarding (0127 frontend, augment-only).
   4-step wizard on /tutor/onboarding (teacher.js owns the page; this module
   only injects #cmt-ob-wizard, never overwrites #main), restricted nav,
   Find Students filters on /jobs, extended offer terms, learner compare
   offers with locked agreed terms, CEO/admin onboarding controls.
   Payments OFF everywhere. OCR is queued/manual until an external provider
   writes results - no OCR result is claimed client-side. */
(function(){
"use strict";
if(window.__cmtTeacherOnboardingLoaded)return; window.__cmtTeacherOnboardingLoaded=true;
var db=function(){return window.TuvioAPI&&window.TuvioAPI.browserClient?window.TuvioAPI.browserClient():null;};
var rpc=async function(n,a){var c=db();if(!c)throw new Error("not_configured");var r=await c.rpc(n,a||{});if(r.error)throw new Error(r.error.message);return r.data;};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});};
function lang(){try{var l=(localStorage.getItem("tuvio-lang")||localStorage.getItem("leresta-ui-lang")||document.documentElement.lang||"en");return String(l).toLowerCase().indexOf("ur")===0?"ur":"en";}catch(e){return "en";}}
var L={
 wizard:["Teacher onboarding — 4 steps","استاد آن بورڈنگ — 4 مراحل"],
 payOff:["Payments are not open yet — nothing will be charged. Fees/terms you enter are agreed terms only, locked when a student accepts.","ادائیگیاں ابھی کھلی نہیں — کوئی رقم نہیں کٹے گی۔ درج شدہ فیس/شرائط صرف متفقہ شرائط ہیں، طالب علم کی قبولیت پر لاک ہو جاتی ہیں۔"],
 restricted:["Until final approval you can use only onboarding, verification status, settings and support. Offers, bookings, learner messages, courses and contact unlocks stay locked.","حتمی منظوری تک صرف آن بورڈنگ، تصدیق کی حالت، سیٹنگز اور سپورٹ استعمال ہو سکتی ہے۔ پیشکش، بکنگ، پیغامات، کورسز اور رابطہ کھولنا بند رہیں گے۔"],
 blocking:["Still blocking approval","منظوری میں باقی رکاوٹیں"],
 ready:["All required steps are satisfied — submit for final review.","تمام ضروری مراحل مکمل ہیں — حتمی جائزے کے لیے جمع کریں۔"],
 profile:["1. Personal profile","1۔ ذاتی پروفائل"],identity:["2. Identity scan","2۔ شناختی اسکین"],
 intro_video:["3. Intro video","3۔ تعارفی ویڈیو"],
 final_review:["4. Final review & activation","4۔ حتمی جائزہ اور فعال ہونا"],
 save:["Save","محفوظ کریں"],upload:["Upload","اپ لوڈ کریں"],status:["Status","حالت"],
 findStudents:["Find Students","طالب علم تلاش کریں"],
 ocrNote:["Scan is queued for OCR/manual review. No result is claimed until a provider or reviewer writes one; sensitive numbers are kept only as last 4.","اسکین OCR/دستی جائزے کے لیے قطار میں ہے۔ فراہم کنندہ یا جائزہ کار کے نتیجہ لکھنے تک کوئی نتیجہ دعویٰ نہیں کیا جاتا؛ حساس نمبر صرف آخری 4 ہندسوں تک رکھے جاتے ہیں۔"]
};
function t(k){var v=L[k];return v?v[lang()==="ur"?1:0]:k;}
var STEP_LABEL={profile:t("profile"),identity:t("identity"),intro_video:t("intro_video"),final_review:t("final_review")};
var state={checked:false,role:null,restricted:false,uid:null,status:null,subjects:null,adminTried:{}};
function val(id){var e=document.getElementById(id);return e?String(e.value||"").trim():"";}
function card(title,body,id){return '<div class="card" '+(id?'id="'+id+'" ':"")+'style="padding:16px;margin:12px 0;border-radius:14px"><h2>'+esc(title)+"</h2>"+body+"</div>";}
function field(id,label,type,v,extra){return '<label style="display:block;margin:10px 0">'+esc(label)+'<input id="'+id+'" type="'+(type||"text")+'" value="'+esc(v==null?"":v)+'" '+(extra||"")+' style="display:block;width:100%;padding:10px;margin-top:4px;border-radius:10px"></label>';}
function area(id,label,v,rows){return '<label style="display:block;margin:10px 0">'+esc(label)+'<textarea id="'+id+'" rows="'+(rows||3)+'" style="display:block;width:100%;padding:10px;margin-top:4px;border-radius:10px">'+esc(v||"")+"</textarea></label>";}
function sel(id,label,opts,v){return '<label style="display:block;margin:10px 0">'+esc(label)+'<select id="'+id+'" style="display:block;width:100%;padding:10px;margin-top:4px;border-radius:10px">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(v||"")?" selected":"")+">"+esc(o[1])+"</option>";}).join("")+"</select></label>";}
function btn(id,label){return '<button id="'+id+'" type="button" class="btn" style="margin:8px 8px 8px 0;padding:10px 18px;border-radius:999px">'+esc(label)+"</button>";}
function pill(s){var ok=["approved","complete","waived","verified"].indexOf(s)>=0;return '<span style="display:inline-block;padding:2px 10px;border-radius:999px;border:1px solid '+(ok?"#2e7d32":"#b26a00")+'">'+esc(String(s||"not_started").replace(/_/g," "))+"</span>";}
function msg(id,text,ok){var e=document.getElementById(id);if(e)e.innerHTML='<p role="status" style="border:1px solid '+(ok?"#2e7d32":"#b3261e")+';padding:10px;border-radius:10px">'+esc(text)+"</p>";}
async function me(){var c=db();if(!c)return null;var u=await c.auth.getUser();if(!u.data||!u.data.user)return null;
 var r=await c.from("tuvio_profiles").select("id,role,display_name,country_code").eq("id",u.data.user.id).maybeSingle();
 if(r.data){state.uid=r.data.id;state.role=r.data.role;}return r.data||null;}
async function upload(bucket,file){var c=db();var safe=String(file.name||"file").replace(/[^A-Za-z0-9._-]/g,"_");
 var path=state.uid+"/"+Date.now()+"-"+safe;var r=await c.storage.from(bucket).upload(path,file,{upsert:true});
 if(r.error)throw new Error(r.error.message);return path;}
/* document row: singleton kinds update-in-place, certificate/cv always insert */
async function saveDoc(kind,path){var c=db();
 if(kind!=="certificate"){var ex=await c.from("tuvio_documents").select("id").eq("user_id",state.uid).eq("kind",kind).maybeSingle();
  if(ex.data&&ex.data.id){var u=await c.from("tuvio_documents").update({storage_path:path,status:"submitted",review_reason:null}).eq("id",ex.data.id).select().single();
   if(u.error)throw new Error(u.error.message);return u.data;}}
 var r=await c.from("tuvio_documents").insert({user_id:state.uid,kind:kind,storage_path:path,status:"submitted"}).select().single();
 if(r.error)throw new Error(r.error.message);return r.data;}
async function subjects(){if(state.subjects)return state.subjects;var c=db();
 var r=await c.from("tuvio_subjects").select("slug,name").eq("active",true).order("name");
 state.subjects=(r.data||[]);return state.subjects;}

/* ---------- client-side image quality: brightness + blur estimate ---------- */
function qualityOf(canvas){var w=Math.min(canvas.width,320),h=Math.max(1,Math.round(canvas.height*w/canvas.width));
 var tmp=document.createElement("canvas");tmp.width=w;tmp.height=h;var x=tmp.getContext("2d");x.drawImage(canvas,0,0,w,h);
 var d=x.getImageData(0,0,w,h).data,gray=new Float32Array(w*h),sum=0,i;
 for(i=0;i<w*h;i++){gray[i]=0.299*d[i*4]+0.587*d[i*4+1]+0.114*d[i*4+2];sum+=gray[i];}
 var mean=sum/(w*h),lap=0,n=0;
 for(var y=1;y<h-1;y++)for(var xx=1;xx<w-1;xx++){var idx=y*w+xx;var v=4*gray[idx]-gray[idx-1]-gray[idx+1]-gray[idx-w]-gray[idx+w];lap+=v*v;n++;}
 var blurVar=n?lap/n:0; /* Laplacian variance: low = blurry */
 var flags=[];if(mean<60)flags.push("too_dark");if(mean>225)flags.push("too_bright_glare");if(blurVar<60)flags.push("possibly_blurry");
 var score=Math.round(Math.max(0,Math.min(100,(mean>=60&&mean<=225?50:20)+Math.min(50,blurVar/8))));
 return {brightness:Math.round(mean),blur_variance:Math.round(blurVar),score:score,flags:flags};}

/* ---------- auto 1-page CV PDF (client-side, privacy-safe) ---------- */
function pdfEscape(s){return String(s||"").replace(/[^\x20-\x7E]/g,"?").replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)");}
function makeCvPdf(lines){var content="BT /F1 20 Tf 56 780 Td "+pdfEscape(lines[0]||"Teacher")+" Tj ET\n";
 var y=748;lines.slice(1,42).forEach(function(ln){var size=ln.indexOf("## ")===0?13:11;var txt=ln.replace(/^## /,"");
  content+="BT /F1 "+size+" Tf 56 "+y+" Td ("+pdfEscape(txt.slice(0,95))+") Tj ET\n";y-=size+7;});
 var objs=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  "<< /Length "+content.length+" >>\nstream\n"+content+"endstream","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
 var pdf="%PDF-1.4\n",offsets=[];
 objs.forEach(function(o,i){offsets.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+o+"\nendobj\n";});
 var xref=pdf.length;pdf+="xref\n0 "+(objs.length+1)+"\n0000000000 65535 f \n";
 offsets.forEach(function(o){pdf+=("0000000000"+o).slice(-10)+" 00000 n \n";});
 pdf+="trailer << /Size "+(objs.length+1)+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF";
 return new Blob([pdf],{type:"application/pdf"});}

/* ---------- wizard ---------- */
var wizardBusy=false,streams=[];
function stopStreams(){if(typeof stopAuto==="function")stopAuto();streams.forEach(function(s){try{s.getTracks().forEach(function(tr){tr.stop();});}catch(e){}});streams=[];}
function stopVideoStream(v){if(!v||!v.srcObject)return;try{v.srcObject.getTracks().forEach(function(tr){tr.stop();});}catch(e){}
 streams=streams.filter(function(x){return x!==v.srcObject;});v.srcObject=null;}

var OB_KEYS=["profile","identity","intro_video","final_review"];
var obStep=1;
function obPanel(n,inner){return '<div class="cmt-ob-panel" data-ob-step="'+n+'"'+(n===1?"":' style="display:none"')+'>'+inner+"</div>";}
function obCss(){if(document.getElementById("cmt-ob-wizard-css"))return;var st=document.createElement("style");st.id="cmt-ob-wizard-css";
 st.textContent=".cmt-ob-progress{height:10px;border-radius:999px;background:rgba(127,127,127,.25);overflow:hidden;margin:10px 0}.cmt-ob-progress>div{height:100%;background:#7c3aed;border-radius:999px;transition:width .25s}.cmt-ob-dots{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.cmt-ob-dots span{width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;border:2px solid #7c3aed;font-weight:700;font-size:13px}.cmt-ob-dots span.on{background:#7c3aed;color:#fff}.cmt-ob-dots span.done{background:#2e7d32;border-color:#2e7d32;color:#fff}.cmt-ob-nav{display:flex;gap:10px;justify-content:space-between;align-items:center;margin:16px 0 110px;position:sticky;bottom:78px;z-index:60;background:rgba(20,16,48,.92);padding:10px;border-radius:18px;box-shadow:0 8px 28px rgba(0,0,0,.35)}#cmt-ob-submit{background:#16a34a!important;color:#fff!important;border:0}#cmt-ob-submit[disabled]{background:#2e7d32!important;opacity:.85!important}.cmt-ob-nav button{flex:1;padding:14px 18px;border-radius:999px;font-weight:700;font-size:16px}.cmt-ob-nav button[disabled]{opacity:.35}body.cmt-ob-page footer{display:none!important}@media(max-width:640px){.cmt-ob-panel .card{margin:8px 0!important;padding:14px!important}}";
 document.head.appendChild(st);}
function obShow(n,scroll){
 obStep=Math.max(1,Math.min(4,n));var _m=document.getElementById("cmt-ob-msg");if(_m)_m.innerHTML="";
 document.querySelectorAll(".cmt-ob-panel").forEach(function(el){el.style.display=(+el.getAttribute("data-ob-step")===obStep)?"":"none";});
 var bar=document.getElementById("cmt-ob-bar");if(bar)bar.style.width=(obStep*100/4)+"%";
 var lab=document.getElementById("cmt-ob-steplabel");if(lab)lab.textContent="Step "+obStep+" of 4";
 document.querySelectorAll(".cmt-ob-dots span").forEach(function(el,i){el.className=(i+1===obStep)?"on":(el.getAttribute("data-done")==="1"?"done":"");});
 var back=document.getElementById("cmt-ob-back"),next=document.getElementById("cmt-ob-next"),skip=document.getElementById("cmt-ob-skip"),sub=document.getElementById("cmt-ob-submit"); if(sub)sub.style.display=obStep===4?"":"none";
 if(skip)skip.style.display=obStep===3?"":"none";
 if(back)back.disabled=obStep===1;
 if(next){next.style.display=obStep===4?"none":"";next.textContent="Next →";}
 try{localStorage.setItem("cmt-ob-step4-"+(state.uid||""),String(obStep));}catch(e){}
 try{var u=new URL(location.href);u.searchParams.set("step",String(obStep));history.replaceState(null,"",u.pathname+"?"+u.searchParams.toString());}catch(e){}
 if(scroll!==false){var h=document.getElementById("cmt-ob-wizard");if(h)h.scrollIntoView({behavior:"smooth",block:"start"});}
}


/* ---------- waiting-for-approval page (after submit) ---------- */
var waitTimer=null;
function fmtDT(d){try{return d.toLocaleString(undefined,{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"});}catch(e){return d.toISOString();}}
function renderWaiting(host,s){
 document.body.classList.add("cmt-ob-page");
 var approved=(s.status==="approved"||s.approval_status==="approved"||s.approved);
 var sub=s.submitted_at?new Date(s.submitted_at):new Date();
 var deadline=new Date(sub.getTime()+48*3600*1000);
 host.innerHTML='<section class="section"><div class="wrap">'+
  '<div class="card" style="text-align:center;padding:28px 20px;max-width:560px;margin:24px auto">'+
  '<div style="font-size:52px;line-height:1">'+(approved?"🎉":"⏳")+'</div>'+
  '<h1 style="margin:12px 0 6px">'+(approved?"Approved ✓ — welcome!":"Submitted ✓ — waiting for approval")+'</h1>'+
  (approved
    ? '<p>Your teacher account is approved. Your profile can now be listed and you can find students, send offers and take bookings.</p>'+
      '<p><a class="btn" href="/jobs">Find Students</a> <a class="btn" href="/tutor/profile">My profile</a></p>'
    : '<p style="font-size:17px"><b>You will get a response within 24–48 hours.</b></p>'+
      '<p>Your application is with the CEO/Admin for checking. You do not need to submit again. '+
      'Approval unlocks Find Students, offers, bookings and messages. Until then your profile stays private.</p>'+
      '<div style="border:1px solid #8884;border-radius:14px;padding:14px;margin:16px 0;text-align:left;line-height:1.9">'+
      '<div>Status: <b>Waiting for approval</b> ⏳</div>'+
      '<div>Submitted: <b>'+esc(fmtDT(sub))+'</b></div>'+
      '<div>Response by: <b>'+esc(fmtDT(deadline))+'</b> (within 48 hours)</div>'+
      '<div>Time left: <b id="cmt-wait-left">…</b></div></div>'+
      '<p style="opacity:.85">We will update this page when the CEO checks and approves. '+
      'If anything needs changing, we will tell you here.</p>'+
      '<p><a class="btn" href="/tutor/trust">Verification status</a> <a class="btn" href="/support">Support</a> <a class="btn" href="/settings">Settings</a></p>')+
  '</div></div></section>';
 try{var wrap=host.parentElement;if(wrap){Array.prototype.slice.call(wrap.children).forEach(function(el){if(el!==host)el.style.display="none";});}}catch(e){}
 if(waitTimer)clearInterval(waitTimer);
 if(!approved){
  var tickWait=function(){var el=document.getElementById("cmt-wait-left");if(!el){clearInterval(waitTimer);return;}
   var ms=deadline.getTime()-Date.now();
   if(ms<=0){el.textContent="48 hours completed — response due now, please contact Support if you have not heard.";return;}
   var h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),sec=Math.floor(ms%60000/1000);
   el.textContent=h+"h "+m+"m "+sec+"s";};
  tickWait();waitTimer=setInterval(tickWait,1000);
 }
}

async function renderWizard(host){
 obCss();document.body.classList.add("cmt-ob-page");
 var s=await rpc("tuvio_teacher_onboarding_status");state.status=s;state.restricted=!!s.restricted;
 if(s.status==="submitted"||s.approval_status==="submitted"||s.status==="under_review"||s.status==="approved"||s.approval_status==="approved"||s.approved){renderWaiting(host,s);return;}
 var steps=(s.steps||[]).filter(function(x){return x.step_key!=="availability"&&x.step_key!=="bank"&&x.step_key!=="certificates"&&x.step_key!=="assessment";}),blocking=(s.blocking_steps||[]).filter(function(k){return k!=="availability"&&k!=="bank"&&k!=="certificates"&&k!=="assessment";});
 var certStep=steps.filter(function(x){return x.step_key==="certificates";})[0]||{};
 var certDetail=certStep.detail||{};
 var subs=await subjects().catch(function(){return [];});
 var c=db();
 var myCerts=[],myScans=[],myDocs=[],myVideos=[];
 try{myCerts=(await c.from("tuvio_teacher_certificates").select("*").eq("user_id",state.uid).order("created_at",{ascending:false})).data||[];}catch(e){}
 try{myScans=(await c.from("tuvio_document_scans").select("id,document_id,status,quality_score,quality_flags,created_at").eq("user_id",state.uid).order("created_at",{ascending:false}).limit(8)).data||[];}catch(e){}
 try{myDocs=(await c.from("tuvio_documents").select("id,kind,status,created_at").eq("user_id",state.uid).order("created_at",{ascending:false})).data||[];}catch(e){}
 try{myVideos=(await c.from("tuvio_teacher_intro_videos").select("*").eq("user_id",state.uid).order("created_at",{ascending:false}).limit(3)).data||[];}catch(e){}
 var progress=(certDetail.subjects||[]).map(function(r){
   return "<li>"+esc(r.subject_slug)+": <b>"+esc(r.approved)+"/"+esc(r.min_certificates)+"</b> approved"+
     (r.submitted?" · "+esc(r.submitted)+" in review":"")+(r.met?" ✓":"")+"</li>";}).join("");
 var tp={},prof={};
 try{tp=(await c.from("tuvio_tutor_profiles").select("*").eq("user_id",state.uid).maybeSingle()).data||{};}catch(e){}
 try{prof=(await c.from("tuvio_profiles").select("display_name,country_code").eq("id",state.uid).maybeSingle()).data||{};}catch(e){}
 state.tp=tp;state.prof=prof;
 var pretty=function(x){return String(x||"").replace(/-/g," ").replace(/\b\w/g,function(ch){return ch.toUpperCase();});};
 var subjNames=(s.subjects||[]).map(pretty);
 var certNames=myCerts.map(function(x){return (x.title||pretty(x.subject_slug))+(x.issuer?" — "+x.issuer:"");});
 var genHeadline=(subjNames.length?subjNames.slice(0,3).join(", ")+" teacher":"Online teacher")+
   (s.experience_years!=null?" · "+s.experience_years+" years experience":"");
 var genBio="Assalamu alaikum / Hello, I am "+(prof.display_name||s.legal_name||"a teacher")+
   (s.country_name?" from "+s.country_name:"")+". I teach "+(subjNames.join(", ")||"online lessons")+
   (s.experience_years!=null?" and have "+s.experience_years+" years of teaching experience":"")+
   ". My lessons are one-to-one, structured and adapted to each student's level and goal, with regular feedback on progress."+
   (tp.education_text?" Education: "+tp.education_text+".":"")+
   (certNames.length?" Qualifications/certificates: "+certNames.join("; ")+".":"")+
   " Book a trial lesson to discuss your goals.";
 state.genHeadline=genHeadline;state.genBio=genBio;state.subjNames=subjNames;state.certNames=certNames;
 var doneCount=steps.filter(function(x){return x.satisfied||["approved","complete","waived","submitted"].indexOf(x.status)>=0;}).length;
 var html='<section class="section"><div class="wrap"><h1>'+esc(t("wizard"))+"</h1>"+
  '<div id="cmt-ob-msg" role="status"></div>'+
  '<p><b id="cmt-ob-steplabel">Step 1 of 4</b> · '+doneCount+'/4 done</p>'+
  '<div class="cmt-ob-progress"><div id="cmt-ob-bar" style="width:25%"></div></div>'+
  '<div class="cmt-ob-dots">'+steps.map(function(st,idx){var d=(st.satisfied||["approved","complete","waived","submitted"].indexOf(st.status)>=0)?"1":"0";return '<span data-done="'+d+'" title="'+esc(STEP_LABEL[st.step_key]||st.step_key)+'">'+(idx+1)+"</span>";}).join("")+"</div>"+
  "<p>"+esc(t("payOff"))+"</p>"+
  obPanel(1,card(t("profile"),
   "<p>Fill your legal name, country, experience and subjects below, then Save details. Missing: <b>"+esc((s.missing||[]).map(function(x){return String(x).replace(/_/g," ");}).join(", ")||"none")+"</b></p>"+
   '<p><a href="/tutor/profile">Edit tutor profile & photo</a> · <a href="/tutor/documents">Documents page</a></p>'+
   "<h3>Start with your CV</h3><p><b>Upload your CV first</b> (PDF, DOCX or TXT). We read it in your browser and auto-fill your name, phone, email, experience, subjects and education below. Check everything, fill anything still missing manually, then Save details.</p>"+
   field("cmt-cv-file","Upload CV (PDF / DOCX / TXT, max 10 MB)","file","","accept=\".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain\"")+
   btn("cmt-cv-parse","Upload CV & auto-fill")+
   '<div id="cmt-cv-parsed"></div>'+
   field("cmt-cv-phone","Phone / WhatsApp (from CV — check it)","tel",tp.phone||"")+
   field("cmt-cv-email","Email (from CV)","email","")+
   field("cmt-cv-education","Education (from CV)","text",tp.education_text||"")+
   area("cmt-cv-bio","Bio / summary (from CV — editable)",tp.bio||"",4)+
   "<h3>Profile photo</h3><p>Upload a clear profile photo (JPG/PNG, max 5 MB). It shows on your public profile after approval.</p>"+
   (tp.photo_path?"<p>Current photo uploaded ✓ — upload again to replace it.</p>":"")+
   field("cmt-photo-file","Upload profile photo","file","","accept=\"image/jpeg,image/png,image/webp\"")+
   btn("cmt-photo-upload","Upload photo")+'<div id="cmt-photo-preview"></div>') )+
  obPanel(2,card(t("identity"),
   "<p>"+esc(t("ocrNote"))+"</p>"+
   "<p><b>Automatic identity scan — one sequence:</b> ① ID card <b>front</b> → ② ID card <b>back</b> → ③ <b>liveness picture</b> (live face). Tap <b>Allow camera</b> once; each picture captures itself when clear and steady, all three upload automatically, and the next page opens by itself. No file upload, no capture button.</p>"+
   '<ol id="cmt-scan-seq" style="margin:8px 0 8px 18px;line-height:1.9"><li data-seq="front">ID card — front</li><li data-seq="back">ID card — back</li><li data-seq="liveness">Liveness picture (live face)</li></ol>'+
   '<h3 id="cmt-scan-phase">Tap Allow camera to start — ID card front</h3>'+
   '<div id="cmt-scan-wrap" style="position:relative;width:100%;max-width:560px;aspect-ratio:85.6/54;background:#000;border-radius:14px;overflow:hidden"><video id="cmt-scan-video" playsinline muted style="display:none;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000"></video>'+
   '<div id="cmt-scan-guide" style="display:none;position:absolute;inset:4%;border:3px dashed #fff;border-radius:12px;pointer-events:none;box-shadow:0 0 0 999px rgba(0,0,0,.45)"></div></div>'+
   "<p><b>Hold the card sideways (landscape)</b> so the whole ID card fits inside the dashed box.</p>"+
   '<div style="position:relative;max-width:420px"><video id="cmt-face-video" playsinline muted style="display:none;width:100%;border-radius:14px;background:#000;transform:scaleX(-1)"></video>'+
   '<div id="cmt-face-guide" style="display:none;position:absolute;inset:8% 22%;border:3px dashed #fff;border-radius:50%;pointer-events:none"></div></div>'+
   "<p>Fit the whole card inside the dashed guide, avoid glare, keep text sharp. For liveness keep your whole face inside the oval, good light. <b>Hold steady — capture is automatic.</b> Presence/clarity check on your device only, not facial recognition; a reviewer manually compares the pictures.</p>"+
   btn("cmt-scan-allow","Allow camera & start scan")+btn("cmt-scan-retake","Retake current")+btn("cmt-scan-stop","Close camera")+'<button id="cmt-scan-manual" type="button" class="btn" style="display:none;margin:8px 8px 8px 0;padding:10px 18px;border-radius:999px">Capture now</button>'+
   '<div id="cmt-scan-quality"></div><canvas id="cmt-scan-canvas" style="display:none;max-width:100%;border-radius:12px"></canvas>'+
   '<div id="cmt-face-quality"></div><canvas id="cmt-face-canvas" style="display:none;max-width:100%;border-radius:12px"></canvas>'+
   '<button id="cmt-scan-upload" type="button" class="btn" style="display:none;margin:8px 8px 8px 0;padding:10px 18px;border-radius:999px">Retry upload</button>'+
   '<p id="cmt-scan-lock">Waiting — tap Allow camera. Front, back and liveness capture and upload automatically, then the next page opens.</p>'+
   (myScans.length?"<h3>Scan queue</h3><ul>"+myScans.map(function(x){return "<li>"+esc(String(x.created_at).slice(0,10))+" — "+pill(x.status)+(x.quality_score!=null?" · quality "+esc(x.quality_score):"")+((x.quality_flags||[]).length?" · "+esc(x.quality_flags.join(", ")):"")+"</li>";}).join("")+"</ul>":"")) )+
  obPanel(3,card(t("intro_video"),
   "<p><b>Optional.</b> Upload an intro video file if you have one, or press <b>Skip</b> beside Back below. You can add it later; skipping does not block approval.</p>"+
   "<p><b>Target 30–60 seconds.</b> Script: “Assalamu alaikum / Hello, I am [name]. I teach [subjects] to [levels]. My experience is [years]. In my lessons students will [outcome]. I teach online in [languages]. Book a trial lesson with me.”</p>"+
   (myVideos.length?"<p>Latest video: "+pill(myVideos[0].status)+(myVideos[0].duration_seconds?" · "+esc(myVideos[0].duration_seconds)+"s":"")+(myVideos[0].review_reason?" — "+esc(myVideos[0].review_reason):"")+"</p>":"")+
   field("cmt-vid-file","Upload intro video MP4 / WebM / MOV (30–180s)","file","","accept=\"video/mp4,video/webm,video/quicktime\"")+
   btn("cmt-vid-upload","Submit intro video")) )+
  obPanel(4,card(t("final_review"),
   "<p>Admin verification status: <b>"+esc(s.approval_status)+"</b> · Application: <b>"+esc(s.status)+"</b>"+
   (s.review_reason?" · Reviewer note: "+esc(s.review_reason):"")+"</p>"+
   ((s.status==="submitted"||s.approval_status==="submitted")?"<p style=\"border:1px solid #2e7d32;padding:12px;border-radius:12px;font-weight:700\">✓ Submitted for final review — waiting for CEO/Admin approval. You do not need to submit again.</p>":"")+ "<p>Activation happens only after an admin approves every required step. Approval unlocks Find Students, offers, bookings and messages.</p>"+
   "<h3>Your profile preview</h3><p>Headline and bio below come from your CV and the details you entered. Preview them, edit anything, then submit. Your uploaded CV is already attached to your application.</p>"+
   field("cmt-final-headline","Headline (editable)","text",tp.headline||genHeadline)+
   area("cmt-final-bio","Bio (editable)",tp.bio||genBio,6)+
   btn("cmt-final-regen","Regenerate bio from my details")+btn("cmt-final-savebio","Save headline & bio")+
   '<div id="cmt-ob-final-msg" role="status"></div>'+
   '<p><a href="/tutor/trust">Verification status & appeals</a> · <a href="/support">Support</a> · <a href="/settings">Settings</a></p>'))+
  '<div class="cmt-ob-nav"><button id="cmt-ob-back" type="button" class="btn">← Back</button><button id="cmt-ob-skip" type="button" class="btn" style="display:none">Skip</button><button id="cmt-ob-next" type="button" class="btn">Next →</button><button id="cmt-ob-submit" type="button" class="btn" style="display:none" '+((s.status==="submitted"||s.approval_status==="submitted"||s.status==="approved"||s.approval_status==="approved")?"disabled":"")+'>'+(s.status==="approved"||s.approval_status==="approved"?"Approved ✓":(s.status==="submitted"||s.approval_status==="submitted"?"Submitted ✓ — waiting for approval":"Submit for final review"))+'</button></div>'+
  "</div></section>";
 host.innerHTML=html;
 /* one screen only: hide teacher.js heading/status above wizard, move Your details into step 1 */
 try{var wrap=host.parentElement;if(wrap){Array.prototype.slice.call(wrap.children).forEach(function(el){
   if(el===host)return;
   if(el.querySelector&&el.querySelector("#tp-legal")){var p1=host.querySelector('[data-ob-step="1"] .card');if(p1){var sub=el.querySelector("#tp-submit");if(sub)sub.remove();p1.appendChild(el);}return;}
   el.style.display="none";});}}catch(e){}
 wireWizard(s,myCerts);
 var startStep=0;
 try{startStep=parseInt(new URLSearchParams(location.search).get("step"),10)||0;}catch(e){}
 if(!startStep){try{startStep=parseInt(localStorage.getItem("cmt-ob-step4-"+(state.uid||"")),10)||0;}catch(e){}}
 if(!startStep){try{var oldStep=parseInt(localStorage.getItem("cmt-ob-step5-"+(state.uid||"")),10)||
   parseInt(localStorage.getItem("cmt-ob-step6-"+(state.uid||"")),10)||
   parseInt(localStorage.getItem("cmt-ob-step7-"+(state.uid||"")),10)||
   parseInt(localStorage.getItem("cmt-ob-step-"+(state.uid||"")),10)||0;
   if(oldStep>=4)startStep=4;else startStep=oldStep;}catch(e){}}
 if(!startStep){var bi=blocking.length?OB_KEYS.indexOf(blocking[0])+1:4;startStep=bi>0?bi:1;}
 obShow(startStep,false);
 var backBtn=document.getElementById("cmt-ob-back"),nextBtn=document.getElementById("cmt-ob-next");
 if(backBtn)backBtn.onclick=function(){stopStreams();obShow(obStep-1);};
 var skipBtn=document.getElementById("cmt-ob-skip");
 if(skipBtn)skipBtn.onclick=function(){stopStreams();msg("cmt-ob-msg","Intro video skipped — it is optional and can be added later.",true);obShow(4);};
 if(nextBtn)nextBtn.onclick=function(){
   /* single click always goes next — no double-click warning anywhere in the wizard */
   stopStreams();obShow(obStep+1);};

}
function assessmentHtml(steps){
 var st=steps.filter(function(x){return x.step_key==="assessment";})[0]||{};
 if(st.status==="waived")return "<p>"+pill("waived")+" Assessment is waived for your account.</p>";
 if(st.status==="approved")return "<p>"+pill("approved")+" Assessment passed"+(st.detail&&st.detail.best_score!=null?" — best score "+esc(st.detail.best_score)+"%":"")+".</p>";
 var d=st.detail||{};
 return "<p>"+pill(st.status)+" · Pass mark <b>70%</b> · 30 minutes</p>"+
  "<p>Questions come from your selected subjects (choose 2–3 subjects in your profile): 10 general teaching questions + up to 5 questions from each selected subject — Quran/Tajweed/Hifz/Noorani Qaida/Nazra/Islamic Studies teachers get Quran questions. Retake after 7 days if not passed.</p>"+
  (d.selected_subjects&&d.selected_subjects.length?"<p>Your selected subjects: <b>"+esc(d.selected_subjects.join(", "))+"</b></p>":"<p><b>Select your 2–3 subjects first</b> (step 1 / profile), then start.</p>")+
  (d.note?"<p>"+esc(d.note)+"</p>":"")+btn("cmt-assess-start","Start assessment")+'<div id="cmt-assess-body"></div>';
}

function on(id,fn){var e=document.getElementById(id);if(e)e.onclick=function(){Promise.resolve().then(fn).catch(function(err){msg("cmt-ob-msg",err.message||String(err));});};}
function refreshWizard(){var host=document.getElementById("cmt-ob-wizard");if(host)renderWizard(host).catch(function(e){msg("cmt-ob-msg",e.message);});}
var capturedBlob=null,capturedQuality=null,faceBlob=null,faceQuality=null,faceOk=false,idOk=false,idFrontBlob=null,idBackBlob=null,scanPhase="front",scanSeqStarted=false,autoTimers={},autoUploading=false,autoUploaded=false,videoBlob=null,videoMeta=null,cvBlob=null,recorder=null,recChunks=[],recStarted=0,recTimer=null;
async function faceCheck(canvas){
 var q=qualityOf(canvas);
 if(q.flags.length)return {ok:false,quality:q,reason:"Picture is not clear ("+q.flags.join(", ").replace(/_/g," ")+"). Face the light, hold steady and retake."};
 if(window.FaceDetector){try{
   var faces=await new FaceDetector({fastMode:false,maxDetectedFaces:3}).detect(canvas);
   if(!faces||!faces.length)return {ok:false,quality:q,reason:"No face visible. Keep your whole face inside the oval and retake."};
   var b=faces[0].boundingBox;
   if(b.width<canvas.width*0.15||b.height<canvas.height*0.15)return {ok:false,quality:q,reason:"Face is too small/far. Move closer so your face fills the oval and retake."};
   return {ok:true,quality:q,reason:"Face visible and clear."};
 }catch(e){/* fall through to device heuristic */}}
 /* fallback where FaceDetector is unavailable: skin-tone presence in the centre oval + clarity; manual review still decides */
 var w=Math.min(canvas.width,240),h=Math.max(1,Math.round(canvas.height*w/canvas.width));
 var tmp=document.createElement("canvas");tmp.width=w;tmp.height=h;var x=tmp.getContext("2d");x.drawImage(canvas,0,0,w,h);
 var d=x.getImageData(0,0,w,h).data,skin=0,total=0;
 for(var yy=0;yy<h;yy++)for(var xx=0;xx<w;xx++){var dx=(xx-w/2)/(w*0.28),dy=(yy-h/2)/(h*0.42);if(dx*dx+dy*dy>1)continue;total++;
  var i=(yy*w+xx)*4,r=d[i],g=d[i+1],bl=d[i+2];
  if(r>95&&g>40&&bl>20&&r>g&&r>bl&&Math.abs(r-g)>15&&(Math.max(r,g,bl)-Math.min(r,g,bl))>15)skin++;}
 var ratio=total?skin/total:0;
 if(ratio<0.08)return {ok:false,quality:q,reason:"Face not visible in the oval. Centre your face, improve light and retake."};
 return {ok:true,quality:q,reason:"Face visible and clear (device check; reviewer confirms manually)."};
}
function scanSeqUpdate(){
 document.querySelectorAll("#cmt-scan-seq li").forEach(function(li){
  var k=li.getAttribute("data-seq");
  var done=(k==="front"&&idFrontBlob)||(k==="back"&&idBackBlob)||(k==="liveness"&&faceOk&&faceBlob);
  li.innerHTML=(done?"✅ ":k===scanPhase?"▶️ ":"⏳ ")+esc(k==="front"?"ID card — front":k==="back"?"ID card — back":"Liveness picture (live face)")+(done?" — captured":"");});
 var h=document.getElementById("cmt-scan-phase");
 if(h)h.textContent=scanPhase==="front"?"① Scan ID card — FRONT":scanPhase==="back"?"② Flip the card — scan ID card BACK":scanPhase==="liveness"?"③ Liveness picture — look at the camera":"Identity scan complete ✓";
}
function scanLockUpdate(){
 scanSeqUpdate();
 var lock=document.getElementById("cmt-scan-lock");
 if(lock&&!autoUploading&&!autoUploaded)lock.textContent=
   "Automatic sequence: "+(idFrontBlob?"front ✓":"front waiting")+" · "+(idBackBlob?"back ✓":"back waiting")+" · "+
   (faceOk?"liveness ✓":"liveness waiting")+". Upload and next page happen automatically.";
}
function stopAuto(kind){Object.keys(autoTimers).forEach(function(k){
 if(kind&&k!==kind)return;clearInterval(autoTimers[k]);delete autoTimers[k];});}
/* small grayscale signature for stability (frame-to-frame difference) */
function frameSig(canvas){var w=64,h=Math.max(1,Math.round(canvas.height*64/canvas.width));
 var tmp=document.createElement("canvas");tmp.width=w;tmp.height=h;var x=tmp.getContext("2d");
 x.drawImage(canvas,0,0,w,h);var d=x.getImageData(0,0,w,h).data,sig=new Float32Array(w*h);
 for(var i=0;i<w*h;i++)sig[i]=0.299*d[i*4]+0.587*d[i*4+1]+0.114*d[i*4+2];return sig;}
function sigDiff(a,b){if(!a||!b||a.length!==b.length)return 999;var t=0;
 for(var i=0;i<a.length;i++)t+=Math.abs(a[i]-b[i]);return t/a.length;}
async function maybeAutoUpload(){
 if(autoUploading||autoUploaded||!idFrontBlob||!idBackBlob||!faceOk||!faceBlob)return;
 autoUploading=true;scanPhase="done";scanSeqUpdate();
 var lock=document.getElementById("cmt-scan-lock");
 if(lock)lock.textContent="Front, back and liveness captured — uploading automatically…";
 try{
  var parts=[["id_front",idFrontBlob,"id-front.jpg"],["id_back",idBackBlob,"id-back.jpg"],["live_selfie",faceBlob,"liveness.jpg"]];
  var lastStatus="";
  for(var i=0;i<parts.length;i++){
   var f=new File([parts[i][1]],parts[i][2],{type:"image/jpeg"});
   var path=await upload("tuvio-verification",f);var doc=await saveDoc(parts[i][0],path);
   var scan=await rpc("tuvio_document_scan_request",{p_document:doc.id}).catch(function(){return {};});
   if(scan&&scan.status)lastStatus=scan.status;}
  autoUploaded=true;autoUploading=false;stopStreams();
  if(lock)lock.textContent="ID front + back + liveness uploaded and queued for review"+(lastStatus?" ("+lastStatus+")":"")+".";
  msg("cmt-ob-msg","Identity scan complete — ID front, ID back and liveness uploaded and queued for review. "+t("ocrNote"),true);
  setTimeout(function(){obShow(3);},900); /* next page opens automatically */
 }catch(e){autoUploading=false;
  var b=document.getElementById("cmt-scan-upload");if(b)b.style.display="";
  if(lock)lock.textContent="Automatic upload failed: "+(e.message||e)+" — tap Retry upload.";
 }
}
function wireWizard(s,myCerts){
 /* CV upload + parse (first step): auto-fill, remaining manual */
 async function inflate(bytes,format){
   var ds=new DecompressionStream(format);
   var buf=await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
   return new Uint8Array(buf);}
 async function cvText(file){
   var buf=new Uint8Array(await file.arrayBuffer());
   var name=(file.name||"").toLowerCase();
   if(name.endsWith(".txt")||file.type==="text/plain")return new TextDecoder().decode(buf);
   if(name.endsWith(".docx")){
     /* minimal ZIP reader: find word/document.xml */
     var dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);
     for(var i=0;i<buf.length-30;i++){
       if(dv.getUint32(i,true)!==0x04034b50)continue;
       var method=dv.getUint16(i+8,true),csize=dv.getUint32(i+18,true);
       var nlen=dv.getUint16(i+26,true),elen=dv.getUint16(i+28,true);
       var fname=new TextDecoder().decode(buf.slice(i+30,i+30+nlen));
       var dataStart=i+30+nlen+elen;
       if(fname==="word/document.xml"){
         var raw=buf.slice(dataStart,dataStart+csize);
         var xml=method===8?new TextDecoder().decode(await inflate(raw,"deflate-raw")):new TextDecoder().decode(raw);
         return xml.replace(/<w:p[ >]/g,"\n<w:p ").replace(/<[^>]+>/g," ").replace(/[ \t]+/g," ");}
       if(csize>0)i=dataStart+csize-1;}
     throw new Error("Could not read this DOCX — try PDF or TXT.");}
   if(name.endsWith(".pdf")||file.type==="application/pdf"){
     var latin=new TextDecoder("latin1").decode(buf),out=[];
     /* uncompressed text strings */
     var re=/\((?:\\.|[^()\\]){2,}\)\s*Tj/g,m;
     while((m=re.exec(latin)))out.push(m[0]);
     /* FlateDecode streams */
     var idx=0;
     while(true){var si=latin.indexOf("stream",idx);if(si<0)break;
       var start=si+6;if(latin[start]==="\r")start++;if(latin[start]==="\n")start++;
       var ei=latin.indexOf("endstream",start);if(ei<0)break;
       var chunk=buf.slice(start,ei);
       try{var dec=await inflate(chunk,"deflate");
         out.push(new TextDecoder("latin1").decode(dec));}catch(e){
         try{var dec2=await inflate(chunk,"deflate-raw");
           out.push(new TextDecoder("latin1").decode(dec2));}catch(e2){}}
       idx=ei+9;}
     var joined=out.join("\n");
     var texts=[],re2=/\((?:\\.|[^()\\])*\)/g;
     while((m=re2.exec(joined))){
       var t=m[0].slice(1,-1).replace(/\\([()\\])/g,"$1").replace(/\\n/g,"\n").replace(/\\r/g,"");
       if(t.trim())texts.push(t);}
     var text=texts.join(" ").replace(/\s+/g," ").trim();
     if(text.length<40)throw new Error("Could not read text from this PDF (it may be a scanned image) — upload a text PDF, DOCX or TXT, or fill the fields manually below.");
     return text;}
   throw new Error("Upload CV as PDF, DOCX or TXT.");}
 function parseCv(text){
   var clean=text.replace(/\s+/g," ").trim();
   var email=(clean.match(/[\w.+-]+@[\w-]+\.[\w.]+/)||[])[0]||"";
   var phoneM=clean.match(/(?:\+?\d[\d\s().-]{7,}\d)/g)||[];
   var phone=(phoneM.filter(function(x){var d=x.replace(/\D/g,"");return d.length>=9&&d.length<=15;})[0]||"").trim();
   var expM=clean.match(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:teaching\s+)?experience/i)||
            clean.match(/experience[^.]{0,30}?(\d{1,2})\s*\+?\s*(?:years?|yrs?)/i);
   var experience=expM?parseInt(expM[1],10):null;
   var known=["Noorani Qaida","Nazra","Tajweed","Hifz","Quran","Islamic Studies","Arabic","Urdu","English","Mathematics","Maths","Science","Physics","Chemistry","Biology","Computer Science","Programming","IELTS"];
   var subjects=known.filter(function(k){return new RegExp("\\b"+k.replace(/ /g,"\\s+")+"\\b","i").test(clean);});
   if(subjects.indexOf("Maths")>=0&&subjects.indexOf("Mathematics")>=0)subjects.splice(subjects.indexOf("Maths"),1);
   var eduM=clean.match(/education\s*[:\-]\s*([^.]{3,90})/i)||
            clean.match(/\b((?:M\.?A|M\.?Sc|M\.?Phil|Ph\.?D|B\.?A|B\.?Sc|B\.?Ed|M\.?Ed|Alim|Dars[- ]e[- ]Nizami)\b[^.]{0,80})/);
   var education=eduM?eduM[1].trim():"";
   var countries={"Pakistan":"PK","United Kingdom":"GB","UK":"GB","USA":"US","United States":"US","Canada":"CA","Australia":"AU","UAE":"AE","Saudi Arabia":"SA","India":"IN","Bangladesh":"BD"};
   var country="",cc="";
   Object.keys(countries).forEach(function(k){if(!country&&new RegExp("\\b"+k+"\\b","i").test(clean)){country=k==="UK"?"United Kingdom":k;cc=countries[k];}});
   /* name: first plausible line before email/phone, or "Name: X" */
   var nameM=clean.match(/name\s*[:\-]\s*([A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+){1,3})/);
   var name=nameM?nameM[1]:"";
   if(!name){var lines=text.split(/\n+/).map(function(x){return x.trim();}).filter(Boolean);
     for(var li=0;li<Math.min(lines.length,5);li++){
       if(/^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/.test(lines[li])&&!/teacher|tutor|curriculum|resume/i.test(lines[li])){name=lines[li];break;}}
     if(!name){var head=clean.slice(0,160).split(/curriculum vitae|resume|\bcv\b|profile|objective|summary|teacher|tutor/i)[0];
       var nm=head.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})/);if(nm)name=nm[1];}}
   var bioM=clean.match(/(?:summary|profile|objective)\s*[:\-]?\s*([^.]{40,320}\.)/i);
   return {name:name,email:email,phone:phone,experience:experience,subjects:subjects,
     education:education,country:country,country_code:cc,bio:bioM?bioM[1].trim():""};}
 on("cmt-cv-parse",async function(){
   var input=document.getElementById("cmt-cv-file");
   var file=input&&input.files&&input.files[0];
   if(!file)throw new Error("Choose your CV file first (PDF, DOCX or TXT).");
   if(file.size>10485760)throw new Error("CV is too big — maximum 10 MB.");
   var cvStored=true;
   try{var path=await upload("tuvio-verification",file);await saveDoc("cv",path);}
   catch(storeErr){if(/approved_document_locked|does not need to be sent again/i.test(storeErr.message||""))cvStored=false;else throw storeErr;}
   var text="",d={name:"",email:"",phone:"",experience:null,subjects:[],education:"",country:"",country_code:"",bio:""};
   try{text=await cvText(file);d=parseCv(text);}catch(parseErr){
     document.getElementById("cmt-cv-parsed").innerHTML="<p><b>CV uploaded and stored as your education document ✓</b> "+
      "We could not read its text automatically, so please fill the fields below manually, then Save details.</p>";
     msg("cmt-ob-msg","CV stored ✓ Please fill your details manually below.",true);return;}
   var set=function(id,v){var e=document.getElementById(id);if(e&&v!=null&&v!=="")e.value=v;};
   set("tp-legal",d.name);set("tp-cc",d.country_code);set("tp-country",d.country);
   set("tp-exp",d.experience);set("tp-subjects",d.subjects.join(", "));
   set("cmt-cv-phone",d.phone);set("cmt-cv-email",d.email);
   set("cmt-cv-education",d.education);set("cmt-cv-bio",d.bio);
   /* CV already stored above as cv/education document; save what was found */
   try{await rpc("tuvio_teacher_onboarding_save",{
     p_legal_name:val("tp-legal")||null,p_country_code:(val("tp-cc")||"").toUpperCase()||null,
     p_country_name:val("tp-country")||null,
     p_experience_years:parseInt(val("tp-exp"),10)||null,
     p_subjects:val("tp-subjects").split(",").map(function(x){return x.trim();}).filter(Boolean)});}catch(e){}
   try{var c=db();await c.from("tuvio_tutor_profiles").update({
     education_text:val("cmt-cv-education")||null,bio:val("cmt-cv-bio")||null}).eq("user_id",state.uid);}catch(e){}
   var found=[],missing=[];
   [["Name",d.name],["Phone",d.phone],["Email",d.email],["Experience",d.experience!=null?d.experience+" years":""],
    ["Subjects",d.subjects.join(", ")],["Education",d.education],["Country",d.country]
   ].forEach(function(x){(x[1]?found:missing).push(x[0]+(x[1]?": "+x[1]:""));});
   document.getElementById("cmt-cv-parsed").innerHTML=
     "<p><b>"+(cvStored?"CV uploaded, stored as your education document, and read ✓":"Your approved CV/education document is already on file — it does not need to be sent again. This CV was read for auto-fill only.")+"</b> Auto-filled — "+esc(found.join(" · ")||"nothing found")+".</p>"+
     (missing.length?"<p><b>Please fill manually:</b> "+esc(missing.join(", "))+". Check every field, then Save details.</p>"
                    :"<p>Check every field, then Save details.</p>");
   msg("cmt-ob-msg","CV uploaded and auto-filled ✓ Opening identity scan automatically — tap Allow camera there.",true);setTimeout(function(){obShow(2);},900);});
 on("cmt-photo-upload",async function(){
   var input=document.getElementById("cmt-photo-file");
   var file=input&&input.files&&input.files[0];
   if(!file)throw new Error("Choose a profile photo first (JPG or PNG).");
   if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error("Profile photo must be JPG, PNG or WebP.");
   if(file.size>5242880)throw new Error("Profile photo is too big — maximum 5 MB.");
   var path=await upload("tuvio-tutor-photos",file);
   var c=db();var r=await c.from("tuvio_tutor_profiles").update({photo_path:path}).eq("user_id",state.uid).select();
   if(r.error)throw new Error(r.error.message);
   if(!r.data||!r.data.length){var ins=await c.from("tuvio_tutor_profiles").insert({user_id:state.uid,photo_path:path});
     if(ins.error)throw new Error(ins.error.message);}
   document.getElementById("cmt-photo-preview").innerHTML=
     '<p><b>Profile photo uploaded ✓</b></p><img alt="Profile photo preview" style="width:140px;height:140px;object-fit:cover;border-radius:16px" src="'+URL.createObjectURL(file)+'">';
   msg("cmt-ob-msg","Profile photo uploaded.",true);});
 /* identity camera scan: AUTOMATIC capture when card in guide, steady, clear */
 function autoIdLoop(){
  stopAuto("id");var prev=null,steady=0,busy=false;
  var status=function(txt){var e=document.getElementById("cmt-scan-quality");if(e)e.innerHTML="<p>"+txt+"</p>";};
  status("Camera open — fit the whole card inside the dashed guide and hold steady. Capture is automatic.");
  var loopStart=Date.now();var mb=document.getElementById("cmt-scan-manual");if(mb)mb.style.display="none";
  window.__cmtIdManual=function(){var v=document.getElementById("cmt-scan-video");if(!v||!v.videoWidth)return;
    var wrap=document.getElementById("cmt-scan-wrap"),cw=wrap?wrap.clientWidth:560,ch=wrap?wrap.clientHeight:Math.round(cw*54/85.6);
    var scale=Math.max(cw/v.videoWidth,ch/v.videoHeight),visW=cw/scale,visH=ch/scale;
    var sx=(v.videoWidth-visW)/2+visW*0.04,sy=(v.videoHeight-visH)/2+visH*0.04,sw=visW*0.92,sh=visH*0.92;
    var probe=document.createElement("canvas");probe.width=Math.round(sw);probe.height=Math.round(sh);
    probe.getContext("2d").drawImage(v,sx,sy,sw,sh,0,0,probe.width,probe.height);
    stopAuto("id");var canvas=document.getElementById("cmt-scan-canvas");
    canvas.width=probe.width;canvas.height=probe.height;canvas.getContext("2d").drawImage(probe,0,0);canvas.style.display="block";
    capturedQuality=qualityOf(probe);
    canvas.toBlob(function(b){capturedBlob=b;
      if(scanPhase==="front"){idFrontBlob=b;scanPhase="back";}else if(scanPhase==="back"){idBackBlob=b;scanPhase="liveness";}
      idOk=!!(idFrontBlob&&idBackBlob);scanLockUpdate();
      if(scanPhase==="back"){status("<b>Front captured ✓ Flip the card over</b> — back scan starts automatically in 3 seconds…");
        setTimeout(function(){var vv=document.getElementById("cmt-scan-video");if(scanPhase==="back"&&vv&&vv.srcObject)autoIdLoop();},3000);}
      else if(scanPhase==="liveness"){stopVideoStream(v);v.style.display="none";
        var g=document.getElementById("cmt-scan-guide");if(g)g.style.display="none";
        status("<b>ID front + back captured ✓</b> Opening liveness camera automatically…");
        startLiveness().catch(function(e){msg("cmt-ob-msg","Allow the front camera for the liveness picture: "+(e.message||e));});}
    },"image/jpeg",0.92);};
  autoTimers.id=setInterval(async function(){
   if(busy||idOk)return;busy=true;
   if(Date.now()-loopStart>12000){var mb2=document.getElementById("cmt-scan-manual");if(mb2&&mb2.style.display==="none"){mb2.style.display="inline-block";status("Auto scan slow hai — card box mein fit karke <b>Capture now</b> dabayen. / If auto capture is slow, fit the card in the box and tap Capture now.");}}
   try{
    var v=document.getElementById("cmt-scan-video");
    if(!v||!v.videoWidth){busy=false;return;}
    var probe=document.createElement("canvas");
    /* map dashed guide (inset 4% of card-ratio wrap, object-fit:cover) back to video pixels */
    var wrap=document.getElementById("cmt-scan-wrap"),cw=wrap?wrap.clientWidth:560,ch=wrap?wrap.clientHeight:Math.round(cw*54/85.6);
    var scale=Math.max(cw/v.videoWidth,ch/v.videoHeight),visW=cw/scale,visH=ch/scale;
    var sx=(v.videoWidth-visW)/2+visW*0.04,sy=(v.videoHeight-visH)/2+visH*0.04,sw=visW*0.92,sh=visH*0.92;
    probe.width=Math.round(sw);probe.height=Math.round(sh);
    probe.getContext("2d").drawImage(v,sx,sy,sw,sh,0,0,probe.width,probe.height);
    var q=qualityOf(probe),sig=frameSig(probe),diff=sigDiff(prev,sig);prev=sig;
    /* card present+clear: no quality flags, enough detail/edges (text), good brightness */
    var clear=q.brightness>=35&&q.brightness<=242&&q.blur_variance>=40; /* mobile-friendly: real cards in home light */
    if(!clear){steady=0;
     status(q.brightness<35?"Too dark — zyada roshni mein card rakhen / move to brighter light.":
       q.brightness>242?"Glare — card thora sa ghumayen / tilt the card slightly to remove glare.":
       "Card box ke andar fit karen aur phone steady rakhen / fit the whole card in the box, hold steady.");
     busy=false;return;}
    if(diff>14){steady=0;status("Card detected ✓ — hold steady…");busy=false;return;}
    steady++;
    if(steady<2){status("Card detected ✓ — hold steady… ("+steady+"/2)");busy=false;return;}
    /* capture automatically */
    stopAuto("id");
    var canvas=document.getElementById("cmt-scan-canvas");
    canvas.width=probe.width;canvas.height=probe.height;
    canvas.getContext("2d").drawImage(probe,0,0);canvas.style.display="block";
    capturedQuality=q;
    capturedBlob=await new Promise(function(res){canvas.toBlob(res,"image/jpeg",0.92);});
    if(scanPhase==="front"){idFrontBlob=capturedBlob;scanPhase="back";}
    else if(scanPhase==="back"){idBackBlob=capturedBlob;scanPhase="liveness";}
    idOk=!!(idFrontBlob&&idBackBlob);
    status("<b>Captured automatically ✓</b> ID quality score <b>"+q.score+"/100</b> · brightness "+q.brightness+" · sharpness "+q.blur_variance+".");
    scanLockUpdate();
    if(scanPhase==="back"){
      /* same camera stays open: give time to flip the card, then auto-capture back */
      status("<b>Front captured ✓ Flip the card over</b> — back scan starts automatically in 3 seconds…");
      setTimeout(function(){if(scanPhase==="back"&&v.srcObject)autoIdLoop();},3000);
    }else if(scanPhase==="liveness"){
      stopVideoStream(v);v.style.display="none";
      var g=document.getElementById("cmt-scan-guide");if(g)g.style.display="none";
      status("<b>ID front + back captured ✓</b> Opening liveness camera automatically…");
      startLiveness().catch(function(e){msg("cmt-ob-msg","Allow the front camera for the liveness picture: "+(e.message||e));});
    }
   }catch(e){/* keep trying */}
   busy=false;
  },450);
 }
 async function startIdCamera(){
   var stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment",width:{ideal:1280},height:{ideal:720}},audio:false});
   streams.push(stream);var v=document.getElementById("cmt-scan-video");
   v.srcObject=stream;v.style.display="block";document.getElementById("cmt-scan-guide").style.display="block";
   await v.play();autoIdLoop();scanLockUpdate();}
 async function startLiveness(){
   var stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false});
   streams.push(stream);var v=document.getElementById("cmt-face-video");
   v.srcObject=stream;v.style.display="block";document.getElementById("cmt-face-guide").style.display="block";
   await v.play();autoFaceLoop();scanLockUpdate();}
 on("cmt-scan-allow",async function(){
   if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error("Camera is not available in this browser — open this page in Chrome/Safari and allow camera.");
   if(scanPhase==="liveness"&&!faceOk){await startLiveness();return;}
   if(scanPhase==="done"){maybeAutoUpload();return;}
   await startIdCamera();});
 on("cmt-scan-retake",async function(){
   autoUploaded=false;
   if(scanPhase==="liveness"||faceOk){faceBlob=null;faceOk=false;faceQuality=null;scanPhase="liveness";
     var c=document.getElementById("cmt-face-canvas");if(c)c.style.display="none";
     var fv=document.getElementById("cmt-face-video");
     if(fv&&fv.srcObject)autoFaceLoop();else await startLiveness();}
   else if(idBackBlob){idBackBlob=null;idOk=false;scanPhase="back";
     var v=document.getElementById("cmt-scan-video");
     if(v&&v.srcObject)autoIdLoop();else await startIdCamera();}
   else{idFrontBlob=null;idOk=false;scanPhase="front";
     var v2=document.getElementById("cmt-scan-video");
     if(v2&&v2.srcObject)autoIdLoop();else await startIdCamera();}
   scanLockUpdate();});
 on("cmt-scan-manual",function(){if(window.__cmtIdManual)window.__cmtIdManual();});
 on("cmt-scan-stop",function(){stopStreams();
   ["cmt-scan-video","cmt-face-video"].forEach(function(id){var v=document.getElementById(id);if(v)v.style.display="none";});
   ["cmt-scan-guide","cmt-face-guide"].forEach(function(id){var g=document.getElementById(id);if(g)g.style.display="none";});});
 /* live face scan: AUTOMATIC capture when face visible, steady, clear */
 function autoFaceLoop(){
  stopAuto("face");var prev=null,steady=0,busy=false;
  var status=function(txt){var e=document.getElementById("cmt-face-quality");if(e)e.innerHTML="<p>"+txt+"</p>";};
  status("Face camera open — keep your whole face inside the oval and hold steady. Capture is automatic.");
  autoTimers.face=setInterval(async function(){
   if(busy||faceOk)return;busy=true;
   try{
    var v=document.getElementById("cmt-face-video");
    if(!v||!v.videoWidth){busy=false;return;}
    var probe=document.createElement("canvas");
    probe.width=v.videoWidth;probe.height=v.videoHeight;
    probe.getContext("2d").drawImage(v,0,0,probe.width,probe.height);
    var chk=await faceCheck(probe),sig=frameSig(probe),diff=sigDiff(prev,sig);prev=sig;
    if(!chk.ok){steady=0;status(esc(chk.reason));busy=false;return;}
    if(diff>9){steady=0;status("Face visible ✓ — hold steady…");busy=false;return;}
    steady++;
    if(steady<2){status("Face visible ✓ — hold steady… ("+steady+"/2)");busy=false;return;}
    stopAuto("face");
    var canvas=document.getElementById("cmt-face-canvas");
    canvas.width=probe.width;canvas.height=probe.height;
    canvas.getContext("2d").drawImage(probe,0,0);canvas.style.display="block";
    faceQuality=chk.quality;faceOk=true;
    faceBlob=await new Promise(function(res){canvas.toBlob(res,"image/jpeg",0.92);});
    status("<b>Liveness captured automatically ✓</b> Face visible and clear. Quality score "+faceQuality.score+"/100. Uploading all three…");
    stopVideoStream(v);v.style.display="none";
    var g=document.getElementById("cmt-face-guide");if(g)g.style.display="none";
    scanLockUpdate();maybeAutoUpload();
   }catch(e){/* keep trying */}
   busy=false;
  },550);
 }
 on("cmt-scan-upload",function(){autoUploaded=false;maybeAutoUpload();});
 /* intro video: upload file only */
 on("cmt-vid-upload",async function(){
   var input=document.getElementById("cmt-vid-file");var f=input&&input.files&&input.files[0];
   if(!f)throw new Error("Choose a video file to upload, or press Skip beside Back.");
   var meta=await probeVideo(f);videoBlob=f;
   if(meta&&meta.duration&&meta.duration<30)throw new Error("Intro video must be at least 30 seconds (this one is "+meta.duration+"s).");
   if(meta&&meta.duration&&meta.duration>180)throw new Error("Intro video must be at most 180 seconds.");
   var ext=(videoBlob.type||"").indexOf("mp4")>=0?"mp4":(videoBlob.type||"").indexOf("quicktime")>=0?"mov":"webm";
   var file=f;
   var path=await upload("tuvio-intro-videos",file);
   var mime=["video/mp4","video/webm","video/quicktime"].indexOf(file.type)>=0?file.type:null;
   await rpc("tuvio_intro_video_submit",{p_storage_path:path,p_external_url:null,
     p_duration_seconds:meta&&meta.duration?meta.duration:null,p_mime_type:mime,
     p_size_bytes:file.size,p_width:meta&&meta.width?meta.width:null,
     p_height:meta&&meta.height?meta.height:null,p_recorded_at:new Date().toISOString()});
   msg("cmt-ob-msg","Intro video submitted for admin review.",true);refreshWizard();});
 /* final submit */
 async function saveFinalBio(){
   var c=db();var patch={headline:val("cmt-final-headline")||null,bio:val("cmt-final-bio")||null};
   var r=await c.from("tuvio_tutor_profiles").update(patch).eq("user_id",state.uid).select();
   if(r.error)throw new Error(r.error.message);
   if(!r.data||!r.data.length){var ins=await c.from("tuvio_tutor_profiles").insert(Object.assign({user_id:state.uid},patch));
     if(ins.error)throw new Error(ins.error.message);}}
 on("cmt-final-regen",function(){
   document.getElementById("cmt-final-headline").value=state.genHeadline||"";
   document.getElementById("cmt-final-bio").value=state.genBio||"";
   msg("cmt-ob-msg","Bio regenerated from your entered details. Edit if needed, then submit.",true);});
 on("cmt-final-savebio",async function(){await saveFinalBio();
   msg("cmt-ob-msg","Headline and bio saved.",true);});
 on("cmt-ob-submit",async function(){
   var b=document.getElementById("cmt-ob-submit");
   if(b){if(b.disabled)return;b.disabled=true;b.textContent="Submitting…";}
   try{
     await saveFinalBio();
     var r=await rpc("tuvio_teacher_onboarding_submit");
     var host=document.getElementById("cmt-ob-wizard");
     var st2=null;try{st2=await rpc("tuvio_teacher_onboarding_status");}catch(e){}
     if(host){renderWaiting(host,st2||{status:"submitted",approval_status:"submitted",submitted_at:(r&&r.submitted_at)||new Date().toISOString()});
       host.scrollIntoView({behavior:"smooth",block:"start"});}
   }catch(err){
     if(b){b.disabled=false;b.textContent="Submit for final review";}
     var em=String(err&&err.message||err).replace("onboarding_incomplete: missing ","Still missing: ");
     msg("cmt-ob-final-msg",em,false);msg("cmt-ob-msg",em,false);
     var fm2=document.getElementById("cmt-ob-final-msg");if(fm2)fm2.scrollIntoView({behavior:"smooth",block:"center"});
   }});
}
function probeVideo(file){return new Promise(function(resolve){
 var v=document.createElement("video");v.preload="metadata";
 v.onloadedmetadata=function(){var d=isFinite(v.duration)?Math.round(v.duration):null;
   resolve({duration:d,width:v.videoWidth||null,height:v.videoHeight||null,mime:file.type,size:file.size});
   URL.revokeObjectURL(v.src);};
 v.onerror=function(){resolve({duration:null,mime:file.type,size:file.size});};
 v.src=URL.createObjectURL(file);});}

/* ---------- nav: restricted teacher + Find Students ---------- */
var RESTRICTED_OK={"/tutor/onboarding":1,"/tutor/trust":1,"/settings":1,"/support":1};
function fixNav(){
 if(state.role!=="tutor")return;
 document.querySelectorAll(".side nav, #drawer-links").forEach(function(nav){
   nav.querySelectorAll("a[href]").forEach(function(a){
     var href=a.getAttribute("href")||"";
     var path=href.split("?")[0].split("#")[0];
     if(path==="/tutors"||path==="/search"||path==="/jobs"){
       a.setAttribute("href","/jobs");a.textContent=t("findStudents");path="/jobs";}
     if(a.style.display==="none"&&state.checked)a.style.display="";
   });
   if(!nav.querySelector('a[href="/jobs"]')&&!state.restricted){
     var a=document.createElement("a");a.href="/jobs";a.textContent=t("findStudents");nav.appendChild(a);}
 });
}
/* ---------- /jobs Find Students filters (augment existing cards) ---------- */
function jobsFilters(){
 if(document.getElementById("cmt-jobs-filters"))return;
 var main=document.getElementById("main")||document.querySelector("main");if(!main)return;
 var host=document.createElement("div");host.id="cmt-jobs-filters";
 host.innerHTML=card(t("findStudents"),
  "<p>Filter open student requirements. Matching requirements are also distributed to approved teachers automatically, with an optional daily digest.</p>"+
  '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">'+
  field("cmt-j-subject","Subject","text","")+field("cmt-j-country","Country","text","")+
  field("cmt-j-language","Language","text","")+field("cmt-j-level","Level","text","")+
  field("cmt-j-budget","Max budget (number in card)","number","","min=\"0\"")+
  sel("cmt-j-mode","Mode",[["","Any"],["online","Online"],["home","Home / in person"]],"")+
  field("cmt-j-avail","Availability (e.g. evening, weekend)","text","")+"</div>"+
  btn("cmt-j-apply","Apply filters")+btn("cmt-j-clear","Clear")+'<p id="cmt-j-count"></p>');
 var anchor=main.querySelector(".wrap")||main;anchor.insertBefore(host,anchor.children[1]||null);
 function apply(){
   var q={subject:val("cmt-j-subject").toLowerCase(),country:val("cmt-j-country").toLowerCase(),
     language:val("cmt-j-language").toLowerCase(),level:val("cmt-j-level").toLowerCase(),
     mode:val("cmt-j-mode").toLowerCase(),avail:val("cmt-j-avail").toLowerCase(),
     budget:parseFloat(val("cmt-j-budget"))};
   var shown=0,total=0;
   main.querySelectorAll(".list-card").forEach(function(cardEl){
     if(host.contains(cardEl))return;total++;
     var text=(cardEl.textContent||"").toLowerCase();var ok=true;
     ["subject","country","language","level","mode","avail"].forEach(function(k){
       if(q[k]&&text.indexOf(q[k])<0)ok=false;});
     if(!isNaN(q.budget)){var nums=(text.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
       if(!nums.some(function(n){return n<=q.budget;}))ok=false;}
     cardEl.style.display=ok?"":"none";if(ok)shown++;});
   document.getElementById("cmt-j-count").textContent=shown+" of "+total+" requirement(s) shown.";}
 document.getElementById("cmt-j-apply").onclick=apply;
 document.getElementById("cmt-j-clear").onclick=function(){
   ["cmt-j-subject","cmt-j-country","cmt-j-language","cmt-j-level","cmt-j-budget","cmt-j-avail"].forEach(function(id){document.getElementById(id).value="";});
   document.getElementById("cmt-j-mode").value="";apply();};
}
/* ---------- offer extended terms ---------- */
function termsFields(prefix,ext){ext=ext||{};
 return sel(prefix+"-period","Price period",[["lesson","Per lesson"],["hour","Per hour"],["month","Per month"]],ext.price_period||"lesson")+
  field(prefix+"-weeks","Duration (weeks)","number",ext.duration_weeks,'min="1" max="260"')+
  field(prefix+"-classes","Classes per week","number",ext.classes_per_week,'min="1" max="21"')+
  field(prefix+"-schedule","Schedule (comma, e.g. Mon 18:00, Wed 18:00 PKT)","text",
    Array.isArray(ext.schedule)?ext.schedule.map(function(x){return typeof x==="string"?x:(x.day||"")+" "+(x.time||"");}).join(", "):"")+
  '<label style="display:block;margin:8px 0"><input id="'+prefix+'-trial" type="checkbox"'+(ext.trial_offered?" checked":"")+'> Trial lesson offered</label>'+
  field(prefix+"-trial-min","Trial minutes","number",ext.trial_minutes,'min="5" max="240"')+
  field(prefix+"-trial-price","Trial price (0 = free)","number",ext.trial_price,'min="0" step="0.01"')+
  field(prefix+"-valid","Offer valid until","datetime-local",ext.valid_until?String(ext.valid_until).slice(0,16):"");}
function readTerms(prefix,base){base=base||{};
 return {price_amount:base.price_amount!=null?base.price_amount:null,currency:base.currency||null,
  lesson_minutes:base.lesson_minutes||null,price_period:val(prefix+"-period")||"lesson",
  duration_weeks:parseInt(val(prefix+"-weeks"),10)||null,
  classes_per_week:parseInt(val(prefix+"-classes"),10)||null,
  schedule:val(prefix+"-schedule").split(",").map(function(x){return x.trim();}).filter(Boolean),
  trial_offered:!!(document.getElementById(prefix+"-trial")||{}).checked,
  trial_minutes:parseInt(val(prefix+"-trial-min"),10)||null,
  trial_price:val(prefix+"-trial-price")?parseFloat(val(prefix+"-trial-price")):null,
  valid_until:val(prefix+"-valid")?new Date(val(prefix+"-valid")).toISOString():null};}
function makeOfferAugment(){
 if(document.getElementById("cmt-offer-terms"))return;
 var form=document.querySelector("#main form");if(!form)return;
 var host=document.createElement("div");host.id="cmt-offer-terms";
 host.innerHTML=card("Offer terms (locked on acceptance)",
  "<p>"+esc(t("payOff"))+" When the student accepts, these agreed terms are locked in a snapshot — later public-rate changes do not alter them.</p>"+
  termsFields("cmt-ot",{}));
 form.appendChild(host);
 form.addEventListener("submit",function(){
   try{var fd=new FormData(form);
     var terms=readTerms("cmt-ot",{price_amount:parseFloat(fd.get("rate"))||null,
       currency:String(fd.get("currency")||"USD").toUpperCase(),
       lesson_minutes:parseInt(fd.get("lessonMinutes"),10)||60});
     sessionStorage.setItem("cmt-pending-offer-terms",JSON.stringify(
       {requirement_id:new URLSearchParams(location.search).get("id"),terms:terms,at:Date.now()}));
   }catch(e){} },true);
}
async function myOffersAugment(){
 if(document.getElementById("cmt-my-offers-terms"))return;
 var main=document.getElementById("main")||document.querySelector("main");if(!main)return;
 var c=db();var offers=(await c.from("tuvio_offers").select("*").eq("tutor_id",state.uid).order("created_at",{ascending:false})).data||[];
 /* auto-apply terms captured on make-offer */
 try{var pending=JSON.parse(sessionStorage.getItem("cmt-pending-offer-terms")||"null");
   if(pending&&Date.now()-pending.at<600000){
     var match=offers.filter(function(o){return o.requirement_id===pending.requirement_id&&o.status==="submitted";})[0];
     if(match){await rpc("tuvio_offer_terms_save",{p_offer:match.id,p_terms:pending.terms});
       sessionStorage.removeItem("cmt-pending-offer-terms");}}
 }catch(e){}
 var exts={};try{((await c.from("tuvio_offer_terms_ext").select("*")).data||[]).forEach(function(x){exts[x.offer_id]=x;});}catch(e){}
 var agreed={};try{((await c.from("tuvio_offer_agreed_snapshots").select("*")).data||[]).forEach(function(x){agreed[x.offer_id]=x;});}catch(e){}
 var host=document.createElement("div");host.id="cmt-my-offers-terms";
 host.innerHTML=card("Offer terms & locked agreed price",
  "<p>"+esc(t("payOff"))+"</p>"+
  (offers.length?offers.map(function(o){var ex=exts[o.id]||{},ag=agreed[o.id];
    return '<div style="border-top:1px solid #888;padding:10px 0"><p><b>'+esc(o.currency||"USD")+" "+esc(o.rate)+"</b> / "+esc(o.lesson_minutes||60)+" min "+pill(o.status)+"</p>"+
     (ag?"<p><b>Locked agreed terms:</b> "+esc(ag.agreed.currency)+" "+esc(ag.agreed.price_amount)+" per "+esc(ag.agreed.price_period)+
        (ag.agreed.duration_weeks?" · "+esc(ag.agreed.duration_weeks)+" weeks":"")+
        (ag.agreed.classes_per_week?" · "+esc(ag.agreed.classes_per_week)+" classes/week":"")+
        " · accepted "+esc(String(ag.accepted_at).slice(0,10))+". This cannot be changed.</p>"
       :o.status==="submitted"?termsFields("cmt-oe-"+o.id,ex)+
        '<button type="button" class="btn" data-cmt-terms="'+esc(o.id)+'" style="padding:8px 16px;border-radius:999px">Save terms</button>'
       :"<p>Terms can only change while the offer is submitted.</p>")+"</div>";}).join("")
   :"<p>No offers yet.</p>")+'<div id="cmt-oe-msg"></div>');
 (main.querySelector(".wrap")||main).appendChild(host);
 host.querySelectorAll("[data-cmt-terms]").forEach(function(b){b.onclick=async function(){
   var o=offers.filter(function(x){return x.id===b.dataset.cmtTerms;})[0]||{};
   try{await rpc("tuvio_offer_terms_save",{p_offer:b.dataset.cmtTerms,
     p_terms:readTerms("cmt-oe-"+b.dataset.cmtTerms,{price_amount:o.rate,currency:o.currency,lesson_minutes:o.lesson_minutes})});
     msg("cmt-oe-msg","Terms saved (versioned). They lock when the student accepts.",true);
   }catch(e){msg("cmt-oe-msg",e.message);}};});
}
/* ---------- learner compare offers ---------- */
async function learnerCompare(){
 if(document.getElementById("cmt-compare-offers"))return;
 var main=document.getElementById("main")||document.querySelector("main");if(!main)return;
 var c=db();
 var reqs=(await c.from("tuvio_requirements").select("id,subject_text,status").eq("owner_id",state.uid)).data||[];
 if(!reqs.length)return;
 var offers=(await c.from("tuvio_offers").select("*").in("requirement_id",reqs.map(function(r){return r.id;}))
   .order("created_at",{ascending:false})).data||[];
 var exts={},agreed={};
 try{((await c.from("tuvio_offer_terms_ext").select("*")).data||[]).forEach(function(x){exts[x.offer_id]=x;});}catch(e){}
 try{((await c.from("tuvio_offer_agreed_snapshots").select("*")).data||[]).forEach(function(x){agreed[x.offer_id]=x;});}catch(e){}
 var reqName={};reqs.forEach(function(r){reqName[r.id]=r.subject_text;});
 var host=document.createElement("div");host.id="cmt-compare-offers";
 host.innerHTML=card("Compare offers — agreed terms lock on acceptance",
  "<p>"+esc(t("payOff"))+"</p>"+
  (offers.length?'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><tr><th>Requirement</th><th>Price</th><th>Period</th><th>Duration</th><th>Classes/wk</th><th>Schedule</th><th>Trial</th><th>Valid until</th><th>Status</th><th>Action</th></tr>'+
   offers.map(function(o){var ex=exts[o.id]||{},ag=agreed[o.id],a=ag?ag.agreed:ex;
     return "<tr><td>"+esc(reqName[o.requirement_id]||"")+"</td><td><b>"+esc(a.currency||o.currency||"USD")+" "+esc(a.price_amount!=null?a.price_amount:o.rate)+"</b></td>"+
      "<td>"+esc(a.price_period||"lesson")+"</td><td>"+esc(a.duration_weeks?a.duration_weeks+" wks":"—")+"</td>"+
      "<td>"+esc(a.classes_per_week||"—")+"</td><td>"+esc(Array.isArray(a.schedule)?a.schedule.map(function(x){return typeof x==="string"?x:(x.day||"")+" "+(x.time||"");}).join(", "):"—")+"</td>"+
      "<td>"+esc(a.trial_offered?((a.trial_minutes||"")+" min"+(a.trial_price?" · "+a.trial_price:" · free")):"—")+"</td>"+
      "<td>"+esc(a.valid_until?String(a.valid_until).slice(0,10):"—")+"</td><td>"+pill(o.status)+
      (ag?"<br><b>Locked</b> "+esc(String(ag.accepted_at).slice(0,10)):"")+"</td>"+
      "<td>"+(o.status==="submitted"?
        '<input type="datetime-local" id="cmt-accept-when-'+esc(o.id)+'" style="display:block;margin:4px 0">'+
        '<button type="button" class="btn" data-cmt-accept="'+esc(o.id)+'">Accept</button> '+
        '<button type="button" class="btn" data-cmt-decline="'+esc(o.id)+'">Reject</button>':"")+"</td></tr>";}).join("")+
   "</table></div>":"<p>No offers on your requirements yet.</p>")+'<div id="cmt-co-msg"></div>');
 (main.querySelector(".wrap")||main).appendChild(host);
 host.querySelectorAll("[data-cmt-accept]").forEach(function(b){b.onclick=async function(){
   var when=val("cmt-accept-when-"+b.dataset.cmtAccept);
   if(!when){msg("cmt-co-msg","Choose the first lesson date/time first.");return;}
   var o=offers.filter(function(x){return x.id===b.dataset.cmtAccept;})[0]||{};
   try{await rpc("tuvio_accept_offer",{p_offer_id:b.dataset.cmtAccept,
     p_starts_at:new Date(when).toISOString(),p_lesson_minutes:o.lesson_minutes||60});
     msg("cmt-co-msg","Offer accepted — agreed price/terms are now locked in a snapshot. Payments are not open yet, so nothing was charged.",true);
     setTimeout(function(){location.reload();},1200);
   }catch(e){msg("cmt-co-msg",e.message);}};});
 host.querySelectorAll("[data-cmt-decline]").forEach(function(b){b.onclick=async function(){
   if(!confirm("Reject this offer? This cannot be undone."))return;
   try{await rpc("tuvio_decline_offer",{p_offer_id:b.dataset.cmtDecline,p_reason:null});
     msg("cmt-co-msg","Offer rejected.",true);setTimeout(function(){location.reload();},900);
   }catch(e){msg("cmt-co-msg",e.message);}};});
}

/* ---------- CEO/admin controls (queue RPC gates access server-side) ---------- */
async function adminPanel(path){
 if(document.getElementById("cmt-admin-onboarding")||state.adminTried[path])return;
 var main=document.getElementById("main")||document.querySelector("main");if(!main)return;
 state.adminTried[path]=true;
 var q;try{q=await rpc("tuvio_teacher_onboarding_queue");}catch(e){return;} /* not staff: no panel */
 var st=q.settings||{};
 var host=document.createElement("div");host.id="cmt-admin-onboarding";
 function decideBtns(attr,id){return ["approved","changes_required","rejected"].map(function(d){
   return '<button type="button" data-'+attr+'="'+esc(id)+'" data-d="'+d+'">'+d.replace(/_/g," ")+"</button>";}).join(" ");}
 host.innerHTML=card("Teacher onboarding controls (CEO/admin)",
  "<p>Payments enabled: <b>"+esc(st.payments_enabled)+"</b> — payments cannot be enabled from here. CEO/Admin check the queue below and approve here (Authenticator required). Teachers are promised a response within 24–48 hours of submitting.</p>"+
  '<div id="cmt-admin-msg"></div>'+
  "<h3>Certificate rules</h3><ul>"+(st.certificate_rules||[]).map(function(r){
    return "<li>"+esc(r.subject_slug)+": min "+esc(r.min_certificates)+(r.max_certificates?" max "+esc(r.max_certificates):"")+(r.active?"":" (inactive)")+"</li>";}).join("")+"</ul>"+
  field("cmt-rule-subject","Subject slug (* = default)","text","*")+
  field("cmt-rule-min","Minimum approved certificates","number","2",'min="0" max="10"')+
  field("cmt-rule-max","Maximum (optional)","number","","min=\"1\" max=\"20\"")+
  field("cmt-rule-reason","Reason (audit log)","text","")+btn("cmt-rule-save","Save certificate rule")+
  "<h3>Assessment config</h3><ul>"+((st.assessment_configs||[]).length?(st.assessment_configs||[]).map(function(a){
    return "<li>"+esc(a.subject_slug||"(general)")+": pass "+esc(a.pass_score_percent)+"% · "+esc(a.question_count)+" questions ("+esc(a.question_count_available)+" available) · "+esc(a.time_limit_minutes)+" min · "+(a.active?"active":"inactive")+" · v"+esc(a.version)+"</li>";}).join("")
    :"<li>Not configured — assessment step stays waived for teachers.</li>")+"</ul>"+
  field("cmt-ac-subject","Subject slug (empty = general)","text","")+
  field("cmt-ac-pass","Pass score %","number","70",'min="1" max="100"')+
  field("cmt-ac-count","Question count","number","10",'min="1" max="200"')+
  field("cmt-ac-time","Time limit (minutes)","number","30",'min="1" max="600"')+
  field("cmt-ac-cooldown","Retake cooldown (hours)","number","24",'min="0"')+
  field("cmt-ac-attempts","Max attempts","number","3",'min="1" max="100"')+
  '<label style="display:block;margin:8px 0"><input id="cmt-ac-active" type="checkbox"> Active</label>'+
  field("cmt-ac-reason","Reason (audit log)","text","")+btn("cmt-ac-save","Save assessment config")+
  "<h3>Add assessment question</h3>"+
  sel("cmt-aq-config","Config",(st.assessment_configs||[]).map(function(a){return [a.id,(a.subject_slug||"general")+" v"+a.version];}),"")+
  area("cmt-aq-prompt","Question","",2)+
  area("cmt-aq-choices","Choices (one per line, 2–8)","",4)+
  field("cmt-aq-correct","Correct choice number (1 = first line)","number","1",'min="1" max="8"')+
  btn("cmt-aq-save","Add question")+
  "<h3>Onboarding settings</h3>"+
  field("cmt-set-mincert","Default min certificates","number",st.default_min_certificates,'min="0" max="10"')+
  sel("cmt-set-mode","Certificate rule mode",[["per_subject","Per subject"],["any_subject","Any subject"]],st.certificate_rule_mode||"per_subject")+
  field("cmt-set-ocr","OCR quality threshold (below = manual review)","number",st.ocr_quality_threshold,'min="0" max="100"')+
  '<label style="display:block;margin:8px 0"><input id="cmt-set-video" type="checkbox"'+(st.intro_video_required?" checked":"")+'> Intro video required</label>'+
  '<label style="display:block;margin:8px 0"><input id="cmt-set-bank" type="checkbox"'+(st.bank_required_for_approval?" checked":"")+'> Bank required for approval</label>'+
  '<label style="display:block;margin:8px 0"><input id="cmt-set-dist" type="checkbox"'+(st.distribution_enabled?" checked":"")+'> Requirement distribution enabled</label>'+
  '<label style="display:block;margin:8px 0"><input id="cmt-set-digest" type="checkbox"'+(st.digest_enabled?" checked":"")+'> Daily digest enabled</label>'+
  field("cmt-set-reason","Reason (audit log)","text","")+btn("cmt-set-save","Save settings")+
  "<h3>Onboarding queue</h3>"+((q.onboarding||[]).length?q.onboarding.map(function(o){
    var g=o.gate||{};var subT=o.submitted_at?new Date(o.submitted_at):null;
     var hrs=subT?Math.floor((Date.now()-subT.getTime())/3600000):null;
     return "<p>"+esc(o.legal_name||o.user_id)+" · "+esc(o.country_code||"")+" "+pill(o.status)+
     (subT?"<br>Submitted: "+esc(fmtDT(subT))+" · waiting "+hrs+"h · response by "+esc(fmtDT(new Date(subT.getTime()+48*3600000)))+(hrs>=48?" ⚠️ OVERDUE":""):"")+
     "<br>Blocking: "+esc((g.blocking_steps||[]).join(", ")||"none")+" · ready: "+esc(g.ready_for_approval)+
     "<br>"+(g.steps||[]).map(function(s2){return esc(s2.step_key)+" "+pill(s2.status)+
       ' <button type="button" data-cmt-step="'+esc(o.user_id)+":"+esc(s2.step_key)+'" data-d="waived">waive</button>'+
       ' <button type="button" data-cmt-step="'+esc(o.user_id)+":"+esc(s2.step_key)+'" data-d="changes_required">changes</button>';}).join("<br>")+
     "<br>"+decideBtns("cmt-obdecide",o.user_id)+"</p>";}).join(""):"<p>None submitted.</p>")+
  "<h3>Scans awaiting OCR/manual review</h3>"+((q.scans_manual_review||[]).length?q.scans_manual_review.map(function(x){
    return "<p>"+esc(String(x.created_at).slice(0,10))+" "+pill(x.status)+
     (x.quality_score!=null?" quality "+esc(x.quality_score):"")+
     ((x.quality_flags||[]).length?" flags "+esc(x.quality_flags.join(", ")):"")+
     " "+decideBtns("cmt-scandecide",x.id)+"</p>";}).join(""):"<p>None.</p>")+
  "<h3>Certificates pending</h3>"+((q.certificates_pending||[]).length?q.certificates_pending.map(function(x){
    return "<p>"+esc(x.subject_slug)+" — "+esc(x.title||"certificate")+(x.issuer?" · "+esc(x.issuer):"")+" "+decideBtns("cmt-certdecide",x.id)+"</p>";}).join(""):"<p>None.</p>")+
  "<h3>Intro videos pending</h3>"+((q.videos_pending||[]).length?q.videos_pending.map(function(x){
    return "<p>"+esc(x.duration_seconds||"?")+"s · "+esc(x.mime_type||"")+" "+decideBtns("cmt-viddecide",x.id)+"</p>";}).join(""):"<p>None.</p>")+
  "<p>Assessment attempts submitted: "+esc((q.assessment_summary||{}).attempts_submitted||0)+
   " · passed: "+esc((q.assessment_summary||{}).attempts_passed||0)+
   " · requirements distributed: "+esc((q.distribution||{}).distributed_total||0)+
   " · digest queued: "+esc((q.distribution||{}).digest_queued||0)+"</p>");
 (main.querySelector(".wrap")||main).appendChild(host);
 function amsg(t2,ok){msg("cmt-admin-msg",t2,ok);}
 function wireBtn(id,fn){var e=document.getElementById(id);if(e)e.onclick=function(){Promise.resolve().then(fn).then(function(){amsg("Saved.",true);}).catch(function(err){amsg(err.message);});};}
 wireBtn("cmt-rule-save",async function(){await rpc("tuvio_certificate_rule_upsert",
   {p_subject_slug:val("cmt-rule-subject")||"*",p_min:parseInt(val("cmt-rule-min"),10),
    p_max:parseInt(val("cmt-rule-max"),10)||null,p_active:true,p_notes:null,p_reason:val("cmt-rule-reason")});});
 wireBtn("cmt-ac-save",async function(){await rpc("tuvio_assessment_config_upsert",
   {p_subject_slug:val("cmt-ac-subject"),p_pass_score:parseFloat(val("cmt-ac-pass")),
    p_question_count:parseInt(val("cmt-ac-count"),10),p_time_limit_minutes:parseInt(val("cmt-ac-time"),10),
    p_retake_cooldown_hours:parseInt(val("cmt-ac-cooldown"),10),p_max_attempts:parseInt(val("cmt-ac-attempts"),10),
    p_active:document.getElementById("cmt-ac-active").checked,p_reason:val("cmt-ac-reason")});});
 wireBtn("cmt-aq-save",async function(){
   var choices=val("cmt-aq-choices").split("\n").map(function(x){return x.trim();}).filter(Boolean);
   await rpc("tuvio_assessment_question_upsert",{p_config:val("cmt-aq-config"),p_prompt:val("cmt-aq-prompt"),
     p_choices:choices,p_correct_index:(parseInt(val("cmt-aq-correct"),10)||1)-1,p_active:true,p_question:null});});
 wireBtn("cmt-set-save",async function(){await rpc("tuvio_teacher_onboarding_settings_update",
   {p_patch:{default_min_certificates:parseInt(val("cmt-set-mincert"),10),
     certificate_rule_mode:val("cmt-set-mode"),ocr_quality_threshold:parseFloat(val("cmt-set-ocr")),
     intro_video_required:document.getElementById("cmt-set-video").checked,
     bank_required_for_approval:document.getElementById("cmt-set-bank").checked,
     distribution_enabled:document.getElementById("cmt-set-dist").checked,
     digest_enabled:document.getElementById("cmt-set-digest").checked},
    p_reason:val("cmt-set-reason")});});
 function wireDecisions(attr,fn){host.querySelectorAll("[data-"+attr+"]").forEach(function(b){
   b.onclick=async function(){var d=b.dataset.d;
     var reason=d==="approved"?null:prompt("Reason (required)");if(d!=="approved"&&!reason)return;
     try{await fn(b.getAttribute("data-"+attr),d,reason);amsg("Decision saved.",true);
       state.adminTried[path]=false;host.remove();adminPanel(path);
     }catch(e){amsg(e.message);}};});}
 wireDecisions("cmt-obdecide",function(id,d,r){return rpc("tuvio_teacher_onboarding_decide",{p_user:id,p_decision:d,p_reason:r});});
 wireDecisions("cmt-scandecide",function(id,d,r){return rpc("tuvio_document_scan_decide",{p_scan:id,p_decision:d,p_reason:r});});
 wireDecisions("cmt-certdecide",function(id,d,r){return rpc("tuvio_certificate_decide",{p_certificate:id,p_decision:d,p_reason:r});});
 wireDecisions("cmt-viddecide",function(id,d,r){return rpc("tuvio_intro_video_decide",{p_video:id,p_decision:d,p_reason:r});});
 host.querySelectorAll("[data-cmt-step]").forEach(function(b){b.onclick=async function(){
   var parts=b.getAttribute("data-cmt-step").split(":");var reason=prompt("Reason (required)");if(!reason)return;
   try{await rpc("tuvio_teacher_onboarding_step_decide",{p_user:parts[0],p_step:parts[1],p_decision:b.dataset.d,p_reason:reason});
     amsg("Step decision saved.",true);state.adminTried[path]=false;host.remove();adminPanel(path);
   }catch(e){amsg(e.message);}};});
}
/* ---------- tick ---------- */
var lastPath="";
async function tick(){
 if(!window.TuvioAPI)return;
 var path=location.pathname.replace(/\/$/,"")||"/";
 if(path!==lastPath){lastPath=path;stopStreams();}
 if(!state.checked){state.checked=true;try{await me();
   if(state.role==="tutor"){var s=await rpc("tuvio_teacher_onboarding_status");state.restricted=!!s.restricted;}
 }catch(e){}}
 fixNav();
 try{
  if(path==="/tutor/onboarding"&&state.role==="tutor"&&!document.getElementById("cmt-ob-wizard")&&!wizardBusy){
    var main=document.getElementById("main")||document.querySelector("main");
    if(main&&main.textContent.indexOf("Teacher onboarding")>=0){
      wizardBusy=true;var host=document.createElement("div");host.id="cmt-ob-wizard";
      host.innerHTML="<p>Loading 4-step onboarding…</p>";
      (main.querySelector(".wrap")||main).appendChild(host);
      renderWizard(host).catch(function(e){host.innerHTML="<p>"+esc(e.message)+"</p>";})
        .then(function(){wizardBusy=false;});}}
  if(path==="/jobs"&&state.role==="tutor"&&!state.restricted)jobsFilters();
  if(path==="/tutor/make-offer"&&state.role==="tutor")makeOfferAugment();
  if(path==="/tutor/offers"&&state.role==="tutor")await myOffersAugment();
  if((path==="/learner/offers"||path==="/learner/requirements"||path.indexOf("compare")>=0)&&state.uid)await learnerCompare();
  if(["/admin/teacher-portal","/ceo","/verification","/staff"].indexOf(path)>=0)await adminPanel(path);
 }catch(e){}
}
setInterval(tick,900);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",tick);else tick();
})();
