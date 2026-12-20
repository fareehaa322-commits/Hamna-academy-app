/* ChooseMyTutor: assigned-module nav gating, HR-first ticket flow panel,
   picture + voice in every chat, Blue Tick free wording. */
(function(){
"use strict";
if(window.__cmtAdminModules)return; window.__cmtAdminModules=true;
var db=function(){return window.TuvioAPI&&window.TuvioAPI.browserClient?window.TuvioAPI.browserClient():null;};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});};
var me={role:null,perms:[],id:null};

/* ---------- 1. Admin/staff sees only assigned modules ---------- */
var LINK_MODULE=[
 [/\/admin\/teacher-portal/,"documents"],[/\/verification/,"documents"],
 [/\/support-manager|\/support\b/,"support"],[/\/moderator/,"posts"],
 [/\/finance/,"finance"],[/\/hr\b/,"hr"],[/\/staff/,"staff"],
 [/\/admin\/users|\/admin\b/,"users"],[/\/admin\/courses/,"courses"],
 [/\/admin\/institutes/,"institutes"],[/\/admin\/bookings/,"bookings"],
 [/\/admin\/settings|\/platform-settings/,"settings"],[/\/audit/,"audit"],
 [/\/reports/,"reports"],[/\/security/,"security"]
];
function gateNav(){
  if(!me.role||["admin","hr","finance","support_manager","content_moderator","verification_officer"].indexOf(me.role)<0)return;
  var mods={}; me.perms.forEach(function(p){mods[p.split(".")[0]]=1;});
  document.querySelectorAll("a[href]").forEach(function(a){
    var href=a.getAttribute("href")||"";
    for(var i=0;i<LINK_MODULE.length;i++){
      if(LINK_MODULE[i][0].test(href)){
        if(!mods[LINK_MODULE[i][1]])a.style.display="none";
        break;
      }
    }
  });
}

/* ---------- 2. Ticket flow panel (HR first -> Admin/Super -> Solved) ---------- */
function ticketPanel(){
  var path=location.pathname;
  if(/^\/ceo(\/|$)/.test(path))return; /* new CEO portal has its own Live Support section */
  if(!/^\/(support|support-manager|hr|admin|super-admin)(\/|$)/.test(path))return;
  if(document.getElementById("cmt-ticket-flow"))return;
  if(!me.role||["hr","admin","super_admin","ceo","support_manager"].indexOf(me.role)<0)return;
  var host=document.querySelector("main")||document.body;
  var box=document.createElement("section");
  box.id="cmt-ticket-flow"; box.className="card";
  box.style.cssText="padding:16px;margin:16px auto;max-width:900px;border-radius:14px";
  box.innerHTML="<h2>Support tickets — HR first</h2>"+
    "<p>New tickets go to HR first. HR can solve, or share/escalate to Admin or Super Admin. "+
    "Solved tickets are marked <b>Solved</b>.</p><div id='cmt-tf-list'>Loading…</div>";
  host.appendChild(box);
  loadTickets();
}
async function loadTickets(){
  var c=db(),list=document.getElementById("cmt-tf-list"); if(!c||!list)return;
  var r=await c.from("tuvio_support_tickets")
    .select("id,ticket_number,subject,status,queue_stage,assigned_to,created_at")
    .order("created_at",{ascending:false}).limit(30);
  if(r.error){list.textContent=r.error.message;return;}
  if(!r.data.length){list.innerHTML="<p>No tickets in your queue.</p>";return;}
  list.innerHTML=r.data.map(function(t){
    var solved=t.status==="resolved"||t.status==="closed";
    return "<div style='border:1px solid #8884;border-radius:10px;padding:10px;margin:8px 0'>"+
      "<b>#"+esc(t.ticket_number||"")+" "+esc(t.subject)+"</b> · "+
      (solved?"<b>Solved</b>":esc(t.status))+" · queue: <b>"+esc(t.queue_stage||"hr")+"</b>"+
      (solved||me.role==="ceo"?"":" <span style='float:right'>"+
        (me.role==="hr"?"<button type='button' data-tf='admin' data-id='"+t.id+"'>Share to Admin</button> "+
                        "<button type='button' data-tf='super_admin' data-id='"+t.id+"'>Share to Super Admin</button> ":"")+
        "<button type='button' data-tf='solved' data-id='"+t.id+"'>Mark Solved</button></span>")+
      "</div>";
  }).join("");
  list.querySelectorAll("[data-tf]").forEach(function(b){
    b.onclick=async function(){
      b.disabled=true;
      var res;
      if(b.dataset.tf==="solved"){
        var why=prompt("Solved — short note:","Solved");
        if(!why){b.disabled=false;return;}
        res=await c.rpc("tuvio_support_set_ticket_status",
          {p_ticket_id:b.dataset.id,p_status:"resolved",p_reason:why});
      }else{
        res=await c.rpc("tuvio_ticket_escalate",
          {p_ticket_id:b.dataset.id,p_to_role:b.dataset.tf,p_reason:"Shared by "+me.role});
      }
      if(res.error)alert(res.error.message);
      loadTickets();
    };
  });
}

/* ---------- 3. Picture + voice in every chat ---------- */
var pending=null; /* {path,name,mime,size,kind} uploaded, awaiting message/reply */
async function uploadFile(file,kind){
  var c=db(); if(!c||!me.id)throw new Error("sign in first");
  var ext=(file.name&&file.name.split(".").pop())||(kind==="voice"?"webm":"jpg");
  var conv=(location.pathname.match(/[0-9a-f-]{36}/i)||[])[0];
  var ticketId=sessionStorage.getItem("cmt_ticket_id");
  var prefix=ticketId?("ticket-"+ticketId):(conv||"chat");
  var path=prefix+"/"+me.id+"/"+Date.now()+"-"+Math.random().toString(36).slice(2,8)+"."+ext;
  var mime=file.type||(kind==="voice"?"audio/webm":"image/jpeg");
  var up=await c.storage.from("tuvio-message-attachments").upload(path,file,{contentType:mime});
  if(up.error)throw new Error(up.error.message);
  pending={path:path,name:file.name||(kind+"."+ext),mime:mime,size:file.size,ticket:!!ticketId};
  return pending;
}
async function attachPending(){
  if(!pending)return; var c=db(); if(!c)return;
  var p=pending; pending=null;
  /* wait for the just-sent message/reply to land, then link the file to it */
  for(var i=0;i<6;i++){
    await new Promise(function(r){setTimeout(r,700);});
    if(p.ticket){
      var tr=await c.from("tuvio_support_ticket_replies").select("id")
        .eq("author_id",me.id).is("attachment_path",null)
        .order("created_at",{ascending:false}).limit(1);
      if(tr.data&&tr.data.length){
        await c.rpc("tuvio_ticket_reply_attach",{p_reply_id:tr.data[0].id,
          p_storage_path:p.path,p_file_name:p.name,p_mime_type:p.mime,p_size_bytes:p.size});
        renderAttachments(); return;
      }
    }else{
      var mr=await c.from("tuvio_messages").select("id")
        .eq("sender_id",me.id).order("created_at",{ascending:false}).limit(1);
      if(mr.data&&mr.data.length){
        var done=await c.from("tuvio_message_attachments").select("id")
          .eq("message_id",mr.data[0].id).eq("storage_path",p.path).limit(1);
        if(done.data&&done.data.length)return;
        var rr=await c.rpc("tuvio_register_message_attachment",{p_message_id:mr.data[0].id,
          p_storage_path:p.path,p_file_name:p.name,p_mime_type:p.mime,p_size_bytes:p.size});
        if(!rr.error){renderAttachments();return;}
      }
    }
  }
}
async function renderAttachments(){
  var c=db(); if(!c||!me.id)return;
  var forms=document.querySelectorAll("form[data-cmt-chat]");
  if(!forms.length)return;
  var r=await c.from("tuvio_message_attachments")
    .select("storage_path,mime_type,file_name,created_at")
    .order("created_at",{ascending:false}).limit(12);
  var items=(r.data||[]).slice().reverse();
  var tr=await c.from("tuvio_support_ticket_replies")
    .select("attachment_path,attachment_mime,attachment_name,created_at")
    .not("attachment_path","is",null).order("created_at",{ascending:false}).limit(12);
  (tr.data||[]).forEach(function(x){items.push({storage_path:x.attachment_path,
    mime_type:x.attachment_mime,file_name:x.attachment_name});});
  if(!items.length)return;
  var html="";
  for(var i=0;i<items.length;i++){
    var s=await c.storage.from("tuvio-message-attachments")
      .createSignedUrl(items[i].storage_path,3600);
    if(s.error||!s.data)continue;
    if(/^image\//.test(items[i].mime_type||""))
      html+="<img src='"+s.data.signedUrl+"' alt='"+esc(items[i].file_name)+"' style='max-width:220px;border-radius:10px;margin:4px'>";
    else if(/^audio\//.test(items[i].mime_type||""))
      html+="<audio controls src='"+s.data.signedUrl+"' style='display:block;margin:4px'></audio>";
    else html+="<a href='"+s.data.signedUrl+"' target='_blank' rel='noopener'>"+esc(items[i].file_name)+"</a> ";
  }
  forms.forEach(function(f){
    var strip=f.parentNode.querySelector(".cmt-attach-strip");
    if(!strip){strip=document.createElement("div");strip.className="cmt-attach-strip";
      f.parentNode.insertBefore(strip,f);}
    strip.innerHTML=html;
  });
}
function enhanceChats(){
  document.querySelectorAll("form").forEach(function(f){
    if(f.dataset.cmtChat)return;
    var field=f.querySelector("textarea,input[type='text']");
    if(!field)return;
    var hint=((field.placeholder||"")+" "+(field.name||"")+" "+f.textContent).toLowerCase();
    if(!/message|reply|chat|write|type/.test(hint))return;
    if(!/send|reply/.test(hint))return;
    f.dataset.cmtChat="1";
    var bar=document.createElement("div");
    bar.style.cssText="display:flex;gap:8px;margin:6px 0;flex-wrap:wrap";
    bar.innerHTML=
      "<label style='cursor:pointer;border:1px solid #8886;border-radius:999px;padding:6px 12px'>📷 Picture"+
      "<input type='file' accept='image/*' hidden></label>"+
      "<button type='button' style='border:1px solid #8886;border-radius:999px;padding:6px 12px;background:none;color:inherit'>🎤 Voice</button>"+
      "<span class='cmt-attach-note' role='status'></span>";
    f.appendChild(bar);
    var note=bar.querySelector(".cmt-attach-note");
    bar.querySelector("input[type='file']").onchange=async function(e){
      var file=e.target.files[0]; if(!file)return;
      note.textContent="Uploading picture…";
      try{await uploadFile(file,"picture");
        note.textContent="Picture ready — press Send.";
        if(!field.value)field.value="📷 Picture";
      }catch(err){note.textContent=err.message;}
    };
    var rec=null,chunks=[];
    bar.querySelector("button").onclick=async function(){
      var btn=this;
      if(rec&&rec.state==="recording"){rec.stop();return;}
      try{
        var stream=await navigator.mediaDevices.getUserMedia({audio:true});
        rec=new MediaRecorder(stream); chunks=[];
        rec.ondataavailable=function(e){chunks.push(e.data);};
        rec.onstop=async function(){
          stream.getTracks().forEach(function(t){t.stop();});
          btn.textContent="🎤 Voice"; note.textContent="Uploading voice…";
          try{await uploadFile(new Blob(chunks,{type:rec.mimeType||"audio/webm"}),"voice");
            note.textContent="Voice ready — press Send.";
            if(!field.value)field.value="🎤 Voice message";
          }catch(err){note.textContent=err.message;}
        };
        rec.start(); btn.textContent="⏹ Stop"; note.textContent="Recording…";
      }catch(err){note.textContent="Microphone not allowed.";}
    };
    f.addEventListener("submit",function(){setTimeout(attachPending,300);});
  });
  renderAttachments();
}

/* ---------- 4. Blue Tick free wording ---------- */
function blueTickFree(){
  document.querySelectorAll("p,span,div,li,td,label").forEach(function(el){
    if(el.children.length)return;
    var t=el.textContent||"";
    if(/blue tick/i.test(t)&&/\$\s?5|fee/i.test(t))
      el.textContent=t.replace(/\$\s?5(\.00)?/g,"Free")
                      .replace(/verification fee[^.]*\./gi,"Blue Tick verification is completely free.");
  });
}

async function init(){
  var c=db(); if(!c)return;
  var u=await c.auth.getUser();
  if(u.data&&u.data.user){
    me.id=u.data.user.id;
    var p=await c.from("tuvio_profiles").select("role").eq("id",me.id).single();
    if(p.data)me.role=p.data.role;
    var rp=await c.rpc("tuvio_my_effective_permissions");
    if(rp.data)me.perms=rp.data;
  }
  var run=function(){gateNav();ticketPanel();enhanceChats();blueTickFree();};
  run();
  var t=null;
  new MutationObserver(function(){clearTimeout(t);t=setTimeout(run,400);})
    .observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();
