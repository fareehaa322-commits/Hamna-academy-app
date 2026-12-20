(function(){'use strict';
var ACADEMY=[['Overview','/institute/overview'],['Teachers','/institute/teachers'],['Students','/institute/org-board'],['Courses','/institute/courses'],['Classes','/institute/classes'],['Admissions','/institute/applicants'],['Bookings','/bookings'],['Recruitment','/institute/jobs'],['Finance','/credits'],['Documents','/institute/documents'],['Settings','/settings']];
var COMPANY=[['Overview','/institute/overview'],['Team','/institute/team'],['Training','/institute/courses'],['Classes','/institute/classes'],['Applicants','/institute/applicants'],['Bookings','/bookings'],['Recruitment','/institute/jobs'],['Finance','/credits'],['Documents','/institute/documents'],['Settings','/settings']];
var PERSONAL=['/learner/','/tutor/overview','/tutor/onboarding','/tutor/bank','/tutor/blue-tick','/tutor/earnings','/post-requirement','/my-enrollments'];
function client(){return window.supabaseClient||window.__sb||null}
async function orgType(){try{var sb=client();if(!sb)return null;var u=await sb.auth.getUser();if(!u.data||!u.data.user)return null;var p=await sb.from('tuvio_profiles').select('role').eq('id',u.data.user.id).maybeSingle();if(!p.data||p.data.role!=='institute')return null;var i=await sb.from('tuvio_institutes').select('org_type,name').eq('owner_id',u.data.user.id).maybeSingle();return i.data?{type:(i.data.org_type||'academy'),name:i.data.name}:{type:'academy',name:''}}catch(e){return null}}
function hidePersonal(){document.querySelectorAll('a[href]').forEach(function(a){var h=a.getAttribute('href')||'';if(PERSONAL.some(function(x){return h.indexOf(x)>-1})&&!a.closest('#cmt-org-nav'))a.style.display='none'})}
function render(org){if(document.getElementById('cmt-org-nav'))return;var main=document.querySelector('main')||document.body;var isCo=org.type==='company';var items=isCo?COMPANY:ACADEMY;
var nav=document.createElement('nav');nav.id='cmt-org-nav';nav.setAttribute('aria-label',isCo?'Company':'Academy');
nav.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;padding:10px;border:1px solid var(--border,#ccc);border-radius:14px';
nav.innerHTML='<strong style="width:100%">'+(isCo?'Company Dashboard':'Academy / Institute Dashboard')+(org.name?' — '+org.name.replace(/</g,'&lt;'):'')+'</strong>'+items.map(function(x){var active=location.pathname===x[1];return '<a href="'+x[1]+'" style="padding:7px 12px;border-radius:999px;text-decoration:none;'+(active?'background:#6d28d9;color:#fff':'border:1px solid #999')+'">'+x[0]+'</a>'}).join('');
main.prepend(nav);
if(location.pathname==='/institute/overview'||location.pathname==='/company/overview'){var grid=document.createElement('section');grid.id='cmt-org-cards';grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:12px 0';grid.innerHTML=items.slice(1,-1).map(function(x){return '<a href="'+x[1]+'" style="padding:18px;border:1px solid var(--border,#ccc);border-radius:16px;text-decoration:none"><strong>'+x[0]+'</strong><br><small>Open</small></a>'}).join('');nav.after(grid)}
hidePersonal()}
var tries=0;var iv=setInterval(async function(){tries++;var o=await orgType();if(o){clearInterval(iv);render(o);new MutationObserver(function(){hidePersonal()}).observe(document.body,{childList:true,subtree:true})}else if(tries>20)clearInterval(iv)},700);
window.CMTOrgDashboard={academy:ACADEMY,company:COMPANY};
})();
