/* SARBON CAREER AI — application logic (vanilla JS, no build step) */
{
/* ================= helpers & i18n ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LANGS=["en","ru","uz"],LI={en:0,ru:1,uz:2},FLAG={en:"🇬🇧",ru:"🇷🇺",uz:"🇺🇿"};
const LANGKEY="sarbon-lang";
let lang="en";try{lang=localStorage.getItem(LANGKEY)||"en"}catch(e){}if(!LI.hasOwnProperty(lang))lang="en";
function t(k,...a){const e=I18N[k];let s;if(!e){console.warn("i18n-missing:"+k);s=k}else s=e[LI[lang]]||e[0];return s.replace(/\{(\d)\}/g,(m,i)=>a[i]??"")}
const tx=v=>v==null?"":typeof v==="string"||typeof v==="number"?String(v):Array.isArray(v)?(v[LI[lang]]||v[0]):(v[lang]||v.en||"");
const fac=k=>k&&FACULTIES[k]?tx(FACULTIES[k]):(k?String(k):t("notSet"));
const skl=k=>SKILLS[k]?tx(SKILLS[k]):String(k);
const dpt=k=>DEPTS[k]?tx(DEPTS[k]):String(k||"");
function skillKey(txt){const s=String(txt).trim().toLowerCase();if(!s)return"";for(const[k,v]of Object.entries(SKILLS)){if(k.toLowerCase()===s||v.some(x=>x.toLowerCase()===s))return k}return String(txt).trim()}
const TODAY="2026-12-04";
const MON={en:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],ru:["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"],uz:["yan","fev","mar","apr","may","iyn","iyl","avg","sen","okt","noy","dek"]};
const fmtD=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||"");return m?`${+m[3]} ${MON[lang][+m[2]-1]}`:String(d||"")};
const daysTo=d=>Math.round((new Date(d+"T12:00:00")-new Date(TODAY+"T12:00:00"))/864e5);
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const uid=p=>p+Math.random().toString(36).slice(2,8);
const ini=n=>String(n).replace(/^Dr\.\s*/,"").split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase();
const gpaFmt=g=>g===null||g===undefined||g===""||isNaN(+g)?"—":(+g).toFixed(1)+"/5.0";
const validGpa=v=>v!==""&&!isNaN(+v)&&+v>=0&&+v<=5;
const ago=d=>d>1?t("daysAgo",d):d===1?t("yesterday"):t("today");

/* ================= scoring (transparent) ================= */
const W={assess:40,gpa:15,prac:25,port:10,prof:10};
function completeness(s){const f=[s.name,s.email,s.faculty,s.year,validGpa(s.gpa),tx(s.goal),tx(s.bio),(s.interests||[]).length,Object.keys(s.skills||{}).length>=3,(s.certs||[]).length>0];return Math.round(f.filter(Boolean).length/f.length*100)}
function components(s){
  const assess=s.assessed?avg(s.dims):0,gpa=validGpa(s.gpa)?(+s.gpa)/5*100:0;
  const prac=Math.min(100,(s.grades||[]).reduce((a,g)=>a+g*10,0)+(s.projects||[]).length*10);
  const port=Math.min(100,(s.certs||[]).length*15+(s.projects||[]).length*15+(s.verified||[]).length*10);
  return [["comp_assess",W.assess,assess],["comp_gpa",W.gpa,gpa],["comp_prac",W.prac,prac],["comp_port",W.port,port],["comp_prof",W.prof,completeness(s)]]}
window.calcScore=s=>Math.round(components(s).reduce((a,c)=>a+c[1]*c[2]/100,0));
const score=s=>calcScore(s);
const hasExc=(s,iid)=>(s.exceptions||[]).some(e=>!e.iid||e.iid===iid);
const genExc=s=>(s.exceptions||[]).some(e=>!e.iid);
const eligible=s=>score(s)>=70||genExc(s);
const eligibleFor=(s,i)=>score(s)>=i.minScore||hasExc(s,i.id);
const facFit=(s,item)=>!item.faculties||!item.faculties.length||item.faculties.includes(s.faculty);
function match(s,item){const sk=avg(item.skills.map(k=>Math.min(1,(s.skills[k]||0)/4+((s.verified||[]).includes(k)?.15:0))));const ff=!item.faculties||!item.faculties.length?.7:item.faculties.includes(s.faculty)?1:.2;return Math.min(99,Math.round(100*(.5*sk+.3*ff+.2*score(s)/100)))}

/* ================= store ================= */
const KEY="sarbon-career-ai-v3",UIKEY=KEY+"-ui";let D=null,migrated=false;
try{D=JSON.parse(localStorage.getItem(KEY));if(!D||D.v!==3)D=null}catch(e){D=null}
if(!D){D=seedData();try{const old=JSON.parse(localStorage.getItem("sarbon-career-ai-v2")||"null");if(old&&old.students)migrate(old)}catch(e){}}
let upgraded=false;
function migrate(old){
  const OF={"Computer Science":"it","Business & Economics":"business","Tourism & Hospitality":"tourism","Law":"law","Design":"interior"};
  old.students.filter(s=>!/^s\d+$/.test(s.id)).forEach(o=>{const skills={};Object.entries(o.skills||{}).forEach(([k,v])=>skills[skillKey(k)]=v);
    const d=o.dims||[0,0,0,0,0];
    const n={id:o.id,name:o.name,email:o.email||"",faculty:OF[o.faculty]||null,year:+o.year||1,gpa:o.gpa,gpaLegacy:o.gpa!==undefined&&o.gpa!==null,goal:o.goal||"",bio:o.bio||"",interests:[],skills,
      verified:(o.verified||[]).map(skillKey),certs:o.certs||[],projects:o.projects||[],dims:o.assessed?[d[0],d[4],50,Math.round((d[1]+d[2])/2),d[1],d[4]]:[0,0,0,0,0,0],grades:o.grades||[],
      feedback:(o.feedback||[]).map(f=>({from:null,task:f.task,text:f.text,grade:f.grade,date:f.date})),exceptions:[],recommendedBy:null,lastActive:o.lastActive||0,assessed:!!o.assessed,asmDate:TODAY,road:{},prefs:{},history:[]};
    n.history=[{m:"m_now",v:score(n)}];D.students.push(n);migrated=true});
}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}};
if(!D.v4){upgraded=!!D.students.some(x=>!/^s\d+$/.test(x.id));augmentData(D);save()}
const S={view:"landing",role:"student",page:"dash",asm:null,f:{},roadYear:null,reg:false,chat:{},adv:{},loginErr:false};
try{Object.assign(S,JSON.parse(localStorage.getItem(UIKEY)||"{}"))}catch(e){}S.asm=null;S.chat={};S.adv={};
const saveUI=()=>{try{localStorage.setItem(UIKEY,JSON.stringify({view:S.view,role:S.role,page:S.page}))}catch(e){}};
const st=id=>D.students.find(s=>s.id===id);const me=()=>st(D.cur.student)||D.students[0];
const mentor=id=>D.mentors.find(m=>m.id===id)||{name:"—",dept:"",title:""};
const comp=id=>D.companies.find(c=>c.id===id)||{name:"—",industry:""};
const prac=id=>D.practice.find(p=>p.id===id);const intern=id=>D.internships.find(i=>i.id===id);
const appSid=a=>typeof a==="string"?a:a.sid;
const member=(p,sid)=>p.members.find(m=>m.sid===sid);
function notify(to,k,p){D.notifs.unshift({to,k,p:p||[],at:TODAY,read:false})}
const resolveP=p=>p&&typeof p==="object"&&p.ref?(p.ref==="p"?tx(prac(p.id)?.title):p.ref==="i"?tx(intern(p.id)?.title):p.ref==="t"?t(p.k):""):tx(p);
const ntext=n=>t(n.k,...(n.p||[]).map(resolveP));
function bump(s){const v=score(s);const h=s.history||(s.history=[]);if(h.length&&h[h.length-1].m==="m_now")h[h.length-1].v=v;else h.push({m:"m_now",v});s.lastActive=0}

/* ================= AI layer =================
   1) own server /api/ai with API key  2) Claude artifact capability  3) clearly labelled simulation */
let AI=null,aiChecked=false;
async function initAI(){
  try{const r=await fetch("/api/health");if(r.ok&&(await r.json()).ai)AI={call:async p=>{const x=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:p})});if(!x.ok)throw new Error("ai");return (await x.json()).text}}}catch(e){}
  if(!AI){try{if(window.claude&&claude.use){const smp=await claude.use("sample");if(smp)AI={call:async p=>(await smp(p,{modelTier:"default"})).text}}}catch(e){}}
  aiChecked=true;const b=$("#aib");if(b)b.textContent=AI?t("aiReal"):t("aiSim");
}
const LNAME={en:"English",ru:"Russian",uz:"Uzbek (Latin script)"};
async function ask(p){if(!AI)return null;try{return await AI.call(p+`\nRespond in ${LNAME[lang]} only.`)}catch(e){if(e&&e.code==="not_granted")AI=null;return null}}
async function askJSON(p){const r=await ask(p+"\nReturn ONLY valid JSON, no markdown.");if(!r)return null;try{const m=r.match(/\{[\s\S]*\}/);return JSON.parse(m?m[0]:r)}catch(e){return null}}
const loading=k=>`<div class="row muted"><span class="spin"></span>${esc(t(k))}</div>`;
const aiBadge=()=>aiChecked?(AI?t("aiReal"):t("aiSim")):t("aiChecking");

/* ================= UI helpers ================= */
const IC={home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',spark:'<path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',brief:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/>',check:'<path d="M4 12l5 5L20 6"/>',msg:'<path d="M4 5h16v11H8l-4 4z"/>',plus:'<path d="M12 5v14M5 12h14"/>',inbox:'<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',people:'<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c.8-3.5 3.6-5 7-5s6.2 1.5 7 5M15 15c3 0 5 1.5 6 4"/>',building:'<path d="M4 21V4h10v17M14 9h6v12M8 8h2M8 12h2M8 16h2"/>',file:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',uni:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',bell:'<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',out:'<path d="M9 21H5V3h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',bot:'<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 14h.01M15 14h.01"/>',gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M5 12v9h14v-9M12 8C10 4 7 4 7 6.5S10 8 12 8zM12 8c2-4 5-4 5-1.5S14 8 12 8z"/>',heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',coin:'<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.1 0-2.1-.5-2.6-1.5M12 6.5v11"/>',test:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7 15h10"/>'};
const ico=(n,sz)=>`<svg ${sz?`width="${sz}" height="${sz}"`:""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const NAV={student:[["dash","nDash","home"],["assessment","nAssess","spark"],["tests","nTests","test"],["practice","nPractice","uni"],["interns","nIntern","brief"],["roadmap","nRoad","map"],["portfolio","nPort","user"],["advisor","nAdvisor","bot"]],
 mentor:[["dash","nDash","home"],["assign","nAssign","file"],["apps","nApps","inbox"],["eval","nEval","star"],["qreview","nQr","shield"]],
 company:[["dash","nDash","home"],["cint","nCInt","brief"],["cand","nCand","people"],["cprof","nCProf","building"]],
 admin:[["dash","nAnalytics","chart"],["biz","nBiz","chart"],["students","nStudents","people"],["depts","nDepts","building"],["manage","nManage","user"],["qreview","nQr","shield"],["billing","nBilling","coin"],["reports","nReports","file"]],
 owner:[["dash","nOwnDash","chart"],["unis","nUnis","uni"],["plans","nPlans","coin"],["fin","nFin","file"]]};
const pill=(txt,c="")=>`<span class="pill ${c}">${esc(txt)}</span>`;
const bar=v=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></div>`;
const scls=v=>v>=70?"ok":v>=45?"warn":"bad";
const chips=(keys,fn=skl,cls="")=>keys.map(k=>`<span class="chip ${cls}">${esc(fn(k))}</span>`).join(" ");
function toast(m){$("#toastBox").innerHTML=`<div class="toast" role="status">${esc(m)}</div>`;clearTimeout(toast.t);toast.t=setTimeout(()=>$("#toastBox").innerHTML="",3000)}
function modal(h){$("#modal").innerHTML=h?`<div class="modal" data-act="close"><div class="box" role="dialog" aria-modal="true">${h}</div></div>`:""}
function gauge(v,mode="dark",size=180){const r=74,c=2*Math.PI*r;return `<div class="gauge ${mode}" style="width:${size}px;height:${size}px" role="img" aria-label="${esc(t("careerReadiness"))}: ${v}/100"><svg viewBox="0 0 180 180"><circle cx="90" cy="90" r="${r}" fill="none" stroke="${mode==="dark"?"rgba(255,255,255,.14)":"var(--sky)"}" stroke-width="14"/><circle cx="90" cy="90" r="${r}" fill="none" stroke="${mode==="dark"?"url(#gg)":"var(--blue)"}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-v/100)}" style="transition:stroke-dashoffset 1s"/><defs><linearGradient id="gg"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs></svg><div class="v"><b style="font-size:${size<150?34:46}px">${v}</b><span>${esc(t("careerReadiness"))}</span></div></div>`}
/* charts */
let charts=[];const CH=[];const chart=(id,cfg)=>CH.push([id,cfg]);
function flushCharts(){charts.forEach(c=>c.destroy());charts=[];if(!window.Chart){CH.length=0;return}
  const dk=document.documentElement.dataset.theme==="dark"||(document.documentElement.dataset.theme!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
  Chart.defaults.font.family="Inter, system-ui";Chart.defaults.color=dk?"#97a6c6":"#5a6a8a";Chart.defaults.borderColor=dk?"#1c2c52":"#e2e8f4";
  CH.splice(0).forEach(([id,cfg])=>{const el=document.getElementById(id);if(el)charts.push(new Chart(el,cfg))})}
const BL="#5b4cf5",BL2="#c4b5fd",NV="#1e1b4b",SKY="rgba(91,76,245,.14)";
const opt=(o={})=>Object.assign({responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}},o);

/* searchable faculty combobox */
function combo({name,value,multi=false,all=false}){
  const vals=multi?(value||[]):[value??""];const opts=(all?[["",t("allFac")]]:[]).concat(Object.keys(FACULTIES).map(k=>[k,fac(k)]));
  const label=multi?"":(value?fac(value):all?t("allFac"):"");
  return `<div class="combo" data-combo="${name}" data-multi="${multi?1:0}">${multi?`<div class="chips">${vals.map(v=>`<span class="chip">${esc(fac(v))}<button type="button" data-act="comboRm" data-v="${esc(v)}" aria-label="${esc(t("remove"))}">×</button></span>`).join("")}</div>`:""}
  <input class="combo-in" type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" autocomplete="off" placeholder="${esc(t("searchFac"))}" value="${esc(label)}" aria-label="${esc(t("facultyProgram"))}">
  <input type="hidden" name="${name}" value="${esc(multi?vals.join(","):vals[0])}">
  <ul class="combo-list" role="listbox" hidden>${opts.map(([k,l])=>`<li role="option" data-v="${esc(k)}" aria-selected="${vals.includes(k)}">${esc(l)}</li>`).join("")}<li class="nm" hidden aria-disabled="true">${esc(t("noMatch"))}</li></ul></div>`}
function comboOpen(c){const l=c.querySelector(".combo-list");l.hidden=false;c.querySelector(".combo-in").setAttribute("aria-expanded","true");comboFilter(c,"")}
function comboClose(c){const l=c.querySelector(".combo-list");l.hidden=true;const i=c.querySelector(".combo-in");i.setAttribute("aria-expanded","false");
  if(c.dataset.multi==="0"){const v=c.querySelector("input[type=hidden]").value;i.value=v?fac(v):(c.querySelector('li[data-v=""]')?t("allFac"):"")}else i.value=""}
function comboFilter(c,q){q=q.trim().toLowerCase();let n=0;c.querySelectorAll("li[data-v]").forEach(li=>{const k=li.dataset.v;const labels=k?FACULTIES[k]:[t("allFac")];const ok=!q||labels.some(x=>x.toLowerCase().includes(q));li.hidden=!ok;li.classList.remove("act");if(ok)n++});c.querySelector("li.nm").hidden=n>0}
function comboPick(c,v){const h=c.querySelector("input[type=hidden]");
  if(c.dataset.multi==="1"){const set=new Set(h.value?h.value.split(","):[]);set.has(v)?set.delete(v):set.add(v);h.value=[...set].join(",");
    c.querySelector(".chips").innerHTML=[...set].map(x=>`<span class="chip">${esc(fac(x))}<button type="button" data-act="comboRm" data-v="${esc(x)}" aria-label="${esc(t("remove"))}">×</button></span>`).join("");
    c.querySelectorAll("li[data-v]").forEach(li=>li.setAttribute("aria-selected",set.has(li.dataset.v)));c.querySelector(".combo-in").value="";comboFilter(c,"")}
  else{h.value=v;c.querySelectorAll("li[data-v]").forEach(li=>li.setAttribute("aria-selected",li.dataset.v===v));comboClose(c);c.querySelector(".combo-in").blur()}
  c.dispatchEvent(new CustomEvent("combochange",{bubbles:true,detail:{name:c.dataset.combo,value:h.value}}))}

/* ================= students: insights ================= */
function strengthsGaps(s){
  const sk=Object.entries(s.skills||{}).sort((a,b)=>b[1]-a[1]);
  let str=sk.filter(x=>x[1]>=4).slice(0,3).map(x=>skl(x[0]));
  if(str.length<2&&s.assessed)str=str.concat(DIMS.map((d,i)=>[d,s.dims[i]]).sort((a,b)=>b[1]-a[1]).slice(0,2-str.length).map(x=>t(x[0])));
  const gap=sk.filter(x=>x[1]<=2).sort((a,b)=>a[1]-b[1]).slice(0,2).map(x=>skl(x[0]));
  if(components(s)[2][2]<40)gap.push(t("gapPractical"));
  if(gap.length<2&&s.assessed){DIMS.map((d,i)=>[d,s.dims[i]]).sort((a,b)=>a[1]-b[1]).slice(0,2).forEach(x=>{if(gap.length<3&&!gap.includes(t(x[0])))gap.push(t(x[0]))})}
  return {str,gap}}
function bestPractice(s){return [...D.practice].sort((a,b)=>(facFit(s,b)-facFit(s,a))||match(s,b)-match(s,a))[0]}
function bestInterns(s,n=3){return D.internships.filter(i=>facFit(s,i)).map(i=>({i,m:match(s,i)})).sort((a,b)=>b.m-a.m).slice(0,n)}
function recs(s){const R=[];const sc=score(s);
  if(!s.assessed)R.push([t("r_asm"),t("r_asmWhy"),"assessment"]);
  if(eligible(s)&&stage(s)<4){const b=bestInterns(s,1)[0];if(b)R.push([t("r_applyInt"),t("r_applyIntWhy",tx(b.i.title),comp(b.i.company).name),"interns"])}
  const bp=bestPractice(s);if(bp&&sc<70&&!member(bp,s.id))R.push([t("r_practice",tx(bp.title),dpt(bp.dept)),t("r_practiceWhy"),"practice"]);
  if((s.skills.eng||0)<=2)R.push([t("r_eng"),t("r_engWhy",fac(s.faculty)),"advisor"]);
  if((s.skills.digital||0)<=2||(s.assessed&&s.dims[2]<60))R.push([t("r_digital",fac(s.faculty)),t("r_digitalWhy"),"advisor"]);
  const low=(FAC_SKILLS[s.faculty]||[]).filter(k=>(s.skills[k]||0)<=2);if(low.length)R.push([t("r_skill",skl(low[0])),t("r_skillWhy"),"portfolio"]);
  if(!tx(s.goal))R.push([t("r_goal"),t("r_goalWhy"),"portfolio"]);
  if((s.certs||[]).length<2)R.push([t("r_cert"),t("r_certWhy"),"portfolio"]);
  R.push([t("r_reassess"),t("r_reassessWhy"),"assessment"]);
  return R.slice(0,5)}
function stage(s){const apps=D.internships.flatMap(i=>i.apps.filter(a=>a.sid===s.id));
  if(apps.some(a=>a.status==="accepted"))return 4;if(apps.length)return 3;if(eligible(s))return 2;if(s.assessed)return 1;return 0}
function recBadge(s){if(score(s)>=70)return pill("★ "+t("recLabel"),"ok");if(genExc(s))return pill("★ "+t("recException"),"warn");return ""}
function scoreTable(s){const C=components(s);const tot=score(s);
  return `<div class="scroll"><table class="tbl"><thead><tr><th></th><th class="n">${t("weightL")}</th><th class="n">${t("yourValue")}</th><th class="n">${t("pointsL")}</th></tr></thead><tbody>${C.map(c=>`<tr><td>${esc(t(c[0]))}</td><td class="n">${c[1]}%</td><td class="n">${Math.round(c[2])}/100</td><td class="n"><b>${(c[1]*c[2]/100).toFixed(1)}</b></td></tr>`).join("")}<tr><td><b>${t("totalL")}</b></td><td></td><td></td><td class="n"><b>${tot}</b></td></tr></tbody></table></div>
  <div class="note ${tot<70?"warn":""} mt">${esc(tot<70?t("below70"):t("above70"))}</div><p class="small muted" style="margin:10px 0 0">${esc(t("scoreNote"))}</p>`}

/* ================= LANDING & LOGIN ================= */
const langSeg=(cls="seg")=>`<div class="${cls}" role="group" aria-label="${esc(t("lang"))}">${LANGS.map(l=>`<button data-lang="${l}" aria-pressed="${lang===l}" title="${l.toUpperCase()}">${FLAG[l]} ${l.toUpperCase()}</button>`).join("")}</div>`;
const logo=(sz=38)=>`<svg width="${sz}" height="${sz}" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c6cff"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#lg)"/><path d="M11 27h6v-6h6v-6h6" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 11h5v5" fill="none" stroke="#c4f1ff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="11" cy="27" r="2.2" fill="#c4f1ff"/></svg>`;
const wordmark=()=>`<span class="wm">SKILL<em>LUP</em></span>`;
const brand=()=>`<button class="brand" data-act="home">${logo()}<div><b>${wordmark()}</b><small>${esc(t("appTag"))}</small></div></button>`;
function heroArt(){return `<svg class="art" viewBox="0 0 540 460" role="img" aria-label="${esc(t("artAlt"))}"><defs>
<linearGradient id="hb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ede9fe"/><stop offset="1" stop-color="#dbeafe"/></linearGradient>
<linearGradient id="hv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c6cff"/><stop offset="1" stop-color="#4338ca"/></linearGradient>
<linearGradient id="hc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#1e1b4b" flood-opacity=".18"/></filter></defs>
<circle cx="285" cy="240" r="190" fill="url(#hb)"/><circle cx="450" cy="90" r="38" fill="#c4f1ff" opacity=".7"/><circle cx="90" cy="380" r="22" fill="#fbcfe8" opacity=".8"/>
<path d="M70 330 C150 300 190 250 250 230 S360 170 440 120" fill="none" stroke="#7c6cff" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>
<path d="M425 112l22 4-10 20" fill="none" stroke="#7c6cff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<g class="fl1"><rect x="314" y="40" width="200" height="66" rx="16" fill="#fff" filter="url(#sh)"/><circle cx="342" cy="73" r="16" fill="#dcfce7"/><path d="M335 73l5 5 9-10" stroke="#16a34a" stroke-width="3" fill="none" stroke-linecap="round"/><text x="366" y="68" font-size="13" font-weight="700" fill="#1e1b4b" font-family="Inter,sans-serif">${esc(t("artCard1"))}</text><text x="366" y="88" font-size="12" fill="#5f6080" font-family="Inter,sans-serif">92% ${esc(t("matchL"))}</text></g>
<g class="fl2"><rect x="20" y="150" width="190" height="62" rx="16" fill="#fff" filter="url(#sh)"/><path d="M52 168l4 8 9 1-6.5 6 1.6 9-8.1-4.3-8.1 4.3 1.6-9-6.5-6 9-1z" fill="url(#hc)"/><text x="76" y="178" font-size="13" font-weight="700" fill="#1e1b4b" font-family="Inter,sans-serif">${esc(t("artCard2"))}</text><text x="76" y="197" font-size="12" fill="#16a34a" font-weight="700" font-family="Inter,sans-serif">+12</text></g>
<rect x="150" y="372" width="300" height="12" rx="6" fill="#c7d2fe"/>
<g filter="url(#sh)"><path d="M205 300h190l16 72H189z" fill="#1e1b4b"/><rect x="214" y="214" width="172" height="92" rx="10" fill="#312e81"/><rect x="224" y="224" width="152" height="72" rx="6" fill="#eef2ff"/>
<rect x="236" y="262" width="14" height="24" rx="3" fill="#a78bfa"/><rect x="256" y="250" width="14" height="36" rx="3" fill="#7c6cff"/><rect x="276" y="240" width="14" height="46" rx="3" fill="#5b4cf5"/><path d="M318 248l6 13 13 2-10 9 3 14-12-7-12 7 3-14-10-9 13-2z" fill="#f59e0b" transform="translate(16 -14) scale(.8)"/></g>
<path d="M300 196c-30 0-52 22-56 60l-6 46h124l-6-46c-4-38-26-60-56-60z" fill="url(#hv)"/>
<circle cx="300" cy="150" r="34" fill="#f2c7a5"/><path d="M266 148c0-26 18-40 36-40s34 12 34 34c-8-10-22-16-36-14-12 2-22 10-34 20z" fill="#2b2440"/><path d="M269 150c-3 18 4 34 16 40" fill="none" stroke="#2b2440" stroke-width="8" stroke-linecap="round"/>
<circle cx="289" cy="152" r="2.6" fill="#2b2440"/><circle cx="311" cy="152" r="2.6" fill="#2b2440"/><path d="M292 165c5 4 11 4 16 0" stroke="#b45309" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M250 262c14 22 34 32 60 34" stroke="#f2c7a5" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M350 262c-10 20-26 30-44 34" stroke="#f2c7a5" stroke-width="16" fill="none" stroke-linecap="round"/>
<g class="fl3"><path d="M120 92l40-18 40 18-40 18z" fill="#1e1b4b"/><path d="M134 100v18c14 10 38 10 52 0v-18l-26 12z" fill="#4338ca"/><path d="M196 96v24" stroke="#f59e0b" stroke-width="3"/><circle cx="196" cy="122" r="4" fill="#f59e0b"/></g>
<g fill="#f59e0b"><path d="M470 230l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M110 260l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#7c6cff"/><path d="M420 330l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#38bdf8"/></g>
<g class="fl2"><rect x="400" y="268" width="124" height="54" rx="14" fill="#fff" filter="url(#sh)"/><text x="416" y="291" font-size="12" fill="#5f6080" font-family="Inter,sans-serif">${esc(t("careerReadiness"))}</text><rect x="416" y="301" width="92" height="8" rx="4" fill="#eef2ff"/><rect x="416" y="301" width="74" height="8" rx="4" fill="#5b4cf5"/></g></svg>`}
function landing(){const opps=["internship","job","volunteer"].map(k=>D.internships.find(i=>i.type===k)).filter(Boolean);
  return `<header class="lhead">${brand()}<nav class="row lnav"><a href="#how">${t("navHow")}</a><a href="#ai">${t("navAi")}</a><a href="#uni">${t("navUni")}</a></nav><div class="row">${langSeg("lseg")}<button class="btn pri" data-act="toLogin">${t("signIn")}</button></div></header>
  <section class="lhero"><div class="in"><div class="rv"><span class="kicker">${ico("spark",14)} ${esc(t("kicker"))}</span>
    <h1>${esc(t("heroT"))}</h1><p>${esc(t("heroP"))}</p>
    <div class="row mt"><button class="btn pri big" data-act="findOpps">${ico("brief")} ${t("findOpps")}</button><button class="btn big ghost" data-act="createProfile">${ico("user")} ${t("createProfile")}</button></div>
    <div class="row mt lstats">${[[Object.keys(FACULTIES).length,"stat1"],[D.internships.length,"stat5"],[D.companies.length,"stat3"]].map(x=>`<div><b>${x[0]}</b><span>${t(x[1])}</span></div>`).join("")}</div></div>
    <div class="rv d2">${heroArt()}</div></div></section>
  <section class="lband"><div class="in">${freeBanner()}<div class="row mt" style="gap:8px">${["fr1","fr2","fr3","fr4","fr5","fr6","fr7"].map(k=>`<span class="chip v">✓ ${esc(t(k))}</span>`).join("")}</div></div></section>
  <section class="lband" id="how"><div class="in"><span class="kicker dark">${esc(t("howK"))}</span><h2 class="lh2">${t("howT")}</h2><div class="g g4">${[1,2,3,4].map(i=>`<div class="card lstep rv d${i}"><span class="num">${i}</span><h3>${t("st"+i+"T")}</h3><p class="muted small" style="margin:6px 0 0">${esc(t("st"+i+"P"))}</p></div>`).join("")}</div></div></section>
  <section class="lband" id="ai"><div class="in"><div class="ai-panel"><div><span class="kicker">${ico("bot",14)} AI Assistant</span><h2 class="lh2" style="color:#fff">${t("aiPanelT")}</h2><ul class="ticks lt">${["aiP1","aiP2","aiP3","aiP4","aiP5"].map(k=>`<li>${esc(t(k))}</li>`).join("")}</ul></div>
    <div class="chatmock"><div class="bub u">${esc(t("mockQ"))}</div><div class="bub a">${esc(t("mockA"))}</div><div class="row" style="gap:6px">${["typeInt","typeJob","typeVol"].map(k=>`<span class="chip">${esc(t(k))}</span>`).join("")}</div></div></div></div></section>
  <section class="lband"><div class="in"><span class="kicker dark">${esc(t("oppK"))}</span><h2 class="lh2">${t("oppT")}</h2><div class="g g3">${opps.map(i=>{const c=comp(i.company);return `<div class="card opp"><div class="row sb"><span class="opp-ic t-${i.type}">${ico(OPPT[i.type][1],20)}</span>${pill(t(OPPT[i.type][0]))}</div><h3 style="margin-top:14px">${esc(tx(i.title))}</h3><div class="small muted">${esc(c.name)} · ${esc(tx(i.location))}</div><p class="small">${esc(tx(i.desc))}</p><div class="row">${chips(i.skills)}</div><button class="btn sm pri mt" data-act="findOpps">${t("details")} →</button></div>`}).join("")}</div></div></section>
  <section class="lband" id="uni" style="background:var(--card)"><div class="in g g2" style="align-items:center"><div><span class="kicker dark">${esc(t("uniK"))}</span><h2 class="lh2">${t("uniT2")}</h2><p class="muted">${esc(t("uniP2"))}</p><button class="btn pri mt" data-act="demoLogin" data-role="admin" data-id="admin">${t("uniCta")}</button></div>
    <div class="g g2" style="gap:12px">${[["rStuP","role_student","user"],["rMenP","role_mentor","uni"],["rComP","role_company","building"],["rAdmP","role_admin","chart"]].map(r=>`<div class="card"><span class="av">${ico(r[2],20)}</span><h3 style="margin-top:10px">${t(r[1])}</h3><p class="muted small" style="margin:6px 0 0">${esc(t(r[0]))}</p></div>`).join("")}</div></div></section>
  <section class="lband"><div class="in"><div class="card" style="background:var(--navy);color:#fff;border:0"><h2 style="color:#fff">${t("ethicsT")}</h2><p style="color:#c9c6ff;margin:8px 0 0;max-width:80ch">${esc(t("ethicsP"))}</p></div>
  <footer class="lfoot"><div class="row">${logo(28)} <b>${wordmark()}</b></div><span class="small muted">© 2026 SKILLLUP · ${esc(t("fictional"))}</span></footer></div></section>`}
function loginPage(){const m=D.students[0],e=D.mentors[0],c=D.companies[0];
  const accs=[["student",m.id,m.name,`${fac(m.faculty)} · ${t("yearN",m.year)} · ${t("readinessL")} ${score(m)}`,"user"],["mentor",e.id,e.name,`${dpt(e.dept)}`,"uni"],["company",c.id,c.name,tx(c.industry),"building"],["admin","admin","Sarbon University",t("role_admin"),"chart"],["owner","owner","SKILLLUP",t("role_owner"),"coin"]];
  const left=S.reg?`<form class="card" data-form="register"><h1 style="font-size:26px">${t("registerT")}</h1><p class="sub mt">${esc(t("loginP"))}</p>
    <div class="f"><label>${t("fullName")}</label><input name="name" required autocomplete="name"></div><div class="f"><label>${t("uniEmail")}</label><input name="email" type="email" required placeholder="name@sarbon.uz"></div>
    <div class="f"><label>${t("facultyProgram")}</label>${combo({name:"faculty",value:""})}</div>
    <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:0 14px"><div class="f"><label>${t("studyYear")}</label><select name="year">${[1,2,3,4].map(y=>`<option value="${y}">${esc(t("yearOrd",y))}</option>`).join("")}</select></div>
    <div class="f"><label>${t("gpaLabel")}</label><input name="gpa" type="number" step="0.1" min="0" max="5" required value="4.0"></div></div><div class="err" id="regErr"></div>
    <div class="row sb mt"><button type="button" class="btn" data-act="regToggle">${t("haveAcc")}</button><button class="btn pri">${t("createAcc")}</button></div></form>`
  :`<div class="card"><h1 style="font-size:26px">${t("loginT")}</h1><p class="sub mt">${esc(t("loginP"))}</p>
    <form data-form="login"><div class="f"><label>${t("email")}</label><input name="email" type="email" value="${esc(m.email)}" required></div><div class="f"><label>${t("password")}</label><input name="pw" type="password" value="demo2026" required></div>
    ${S.loginErr?`<div class="err" style="margin-bottom:10px">${esc(t("loginErr"))}</div>`:""}<div class="row sb"><span class="small muted">${t("demoPass")}</span><button class="btn pri">${t("signIn")}</button></div></form>
    <h3 class="mt" style="margin-bottom:10px">${t("orDemo")}</h3><div class="g" style="gap:10px">${accs.map(a=>`<button class="acc" data-act="demoLogin" data-role="${a[0]}" data-id="${a[1]}"><span class="av">${ico(a[4],20)}</span><span style="flex:1"><b>${esc(t("role_"+a[0]))}</b> · ${esc(a[2])}<br><span class="small muted">${esc(a[3])}</span></span><span class="small b" style="color:var(--blue2)">${t("continueAs")} →</span></button>`).join("")}</div>
    <button class="btn mt" data-act="regToggle" style="width:100%">${t("newStudent")}</button></div>`;
  return `<header class="lhead">${brand()}<div class="row">${langSeg("lseg")}</div></header>
  <section class="lband"><div class="in g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));align-items:start">${left}
  <div class="card" style="background:var(--navy);color:#fff;border:0"><h2 style="color:#fff">${t("demoGuideT")}</h2><div class="list mt">${[1,2,3,4].map(i=>`<div class="row nw" style="align-items:flex-start;border-color:rgba(255,255,255,.12)"><span class="av" style="background:var(--blue);color:#fff">${i}</span><span style="color:#dbe6ff">${esc(t("dg"+i))}</span></div>`).join("")}</div><p class="small" style="color:#9fb4e0;margin:14px 0 0">${esc(t("ethicsP"))}</p></div></div></section>`}

/* ================= STUDENT ================= */
function stuDash(){const s=me(),sc=score(s),stg=stage(s),{str,gap}=strengthsGaps(s),bp=bestPractice(s);
  const act=D.practice.filter(p=>{const m=member(p,s.id);return m&&m.status!=="evaluated"});
  const msg=stg===4?t("heroPlaced"):!s.assessed?t("heroNoAsm"):eligible(s)?t("heroRec"):t("heroLow",70-sc,`${tx(bp.title)} (${dpt(bp.dept)})`);
  if(s.assessed)chart("cRadar",{type:"radar",data:{labels:DIMS.map(d=>t(d)),datasets:[{data:s.dims,backgroundColor:SKY,borderColor:BL,pointBackgroundColor:BL}]},options:opt({scales:{r:{min:0,max:100,ticks:{display:false},pointLabels:{font:{size:11}}}}})});
  chart("cHist",{type:"line",data:{labels:s.history.map(h=>t(h.m)),datasets:[{data:s.history.map(h=>h.v),borderColor:BL,backgroundColor:SKY,fill:true,tension:.35,pointRadius:4},{data:s.history.map(()=>70),borderColor:"#f59e0b",borderDash:[6,6],pointRadius:0}]},options:opt({scales:{y:{min:0,max:100}}})});
  const done=D.practice.filter(p=>member(p,s.id)?.status==="evaluated").length;
  return `${freeBanner()}<div class="hero mt">${gauge(sc,"dark")}<div><div class="row"><span class="pill" style="background:rgba(255,255,255,.12);color:#dbe6ff">${esc(fac(s.faculty))} · ${esc(t("yearN",s.year))}</span>${recBadge(s)}</div>
    <h1 style="margin-top:10px">${esc(t("welcome",s.name.split(" ")[0]))}</h1><p>${esc(msg)}</p>
    <div class="pipe">${[0,1,2,3,4].map(i=>`<div class="${i<stg?"done":i===stg?"now":""}">${i+1}. ${esc(t("stg"+i))}</div>`).join("")}</div></div></div>
  ${s.gpaLegacy?`<div class="note warn mt">${esc(t("gpaLegacy"))} <button class="btn sm" data-act="go" data-p="portfolio">${t("open")}</button></div>`:""}
  ${!s.faculty?`<div class="note warn mt">${esc(t("facNotSet"))} <button class="btn sm" data-act="go" data-p="portfolio">${t("open")}</button></div>`:""}
  <div class="g g4 mt">${[[t("k_score"),sc+"/100",sc>=70?t("k_eligible"):t("k_target")],[t("k_gpa"),gpaFmt(s.gpa),t("scale5")],[t("k_tasks"),done,t("inProgressN",act.length)],[t("k_verified"),s.verified.length,t("byMentors")]].map(k=>`<div class="kpi"><span>${esc(k[0])}</span><b>${esc(k[1])}</b><small>${esc(k[2])}</small></div>`).join("")}</div>
  <div class="g g2 mt"><div class="card"><h2>${t("whyScore")}</h2><p class="sub">${esc(t("careerReadiness"))}: ${sc}/100</p>${scoreTable(s)}</div>
    <div class="card"><h2>${t("skillProfile")}</h2><p class="sub">${t("fromAssessment")}</p>${s.assessed?`<div class="fig" style="height:300px"><canvas id="cRadar"></canvas></div>`:`<div class="empty">${esc(t("heroNoAsm"))}<br><button class="btn pri mt" data-act="go" data-p="assessment">${t("startAsm")}</button></div>`}</div></div>
  <div class="g g3 mt"><div class="card"><h2>${t("strengths")}</h2><div class="row mt">${str.map(x=>`<span class="chip v">${esc(x)}</span>`).join("")||`<span class="muted">${t("noneYet")}</span>`}</div><h2 class="mt">${t("gaps")}</h2><div class="row mt">${gap.map(x=>`<span class="chip">${esc(x)}</span>`).join("")}</div></div>
    <div class="card"><h2>${t("nextActions")}</h2><div class="list">${recs(s).map(r=>`<div><div class="b">${esc(r[0])}</div><div class="small muted">${esc(r[1])}</div><button class="btn sm" style="margin-top:8px" data-act="go" data-p="${r[2]}">${t("open")}</button></div>`).join("")}</div></div>
    <div class="card"><h2>${t("activePractice")}</h2>${act.length?`<div class="list">${act.map(p=>{const m=member(p,s.id);const n=m.done.filter(Boolean).length;return `<div><div class="row sb"><span class="b">${esc(tx(p.title))}</span>${pill(m.status==="submitted"?t("underReview"):t("st_in"),m.status==="submitted"?"warn":"")}</div><div class="small muted" style="margin:4px 0 8px">${esc(dpt(p.dept))} · ${esc(t("taskProgress",n,m.done.length))}</div>${bar(n/m.done.length*100)}</div>`}).join("")}</div>`:`<div class="empty">${t("noActive")}<br><button class="btn sm mt" data-act="go" data-p="practice">${t("browsePractice")}</button></div>`}
    <h2 class="mt">${t("progressT")}</h2><div class="fig s"><canvas id="cHist"></canvas></div></div></div>`}

/* ---- assessment ---- */
const NSTEP=7;
function newAsm(s){return {step:0,interests:[...(s.interests||[])],goal:tx(s.goal),faculty:s.faculty,year:s.year,gpa:s.gpa,rate:{},know:{},dig:{},digQ:null,comm:{},prob:{},pref:Object.assign({},s.prefs||{})}}
function assessment(){const s=me();if(!S.asm)S.asm=s.assessed?{step:-1}:newAsm(s);const A=S.asm;
  if(A.step===-1)return asmResult(s);
  const qBlock=(Q,key)=>Q.map((q,i)=>`<div class="mt"><div class="b" style="margin-bottom:8px">${i+1}. ${esc(tx(q.q))}</div>${q.o.map((o,j)=>`<button class="opt" data-act="asmOpt" data-k="${key}" data-q="${i}" data-o="${j}" aria-pressed="${A[key][i]===j}">${esc(tx(o))}</button>`).join("")}</div>`).join("");
  let body="",can=true;
  if(A.step===0){body=`<h2>${t("s1T")}</h2><p class="sub">${esc(t("s1P"))} · ${esc(t("upTo3",A.interests.length))}</p><div>${Object.keys(INTERESTS).map(k=>`<button class="tog" data-act="asmInt" data-k="${k}" aria-pressed="${A.interests.includes(k)}">${esc(tx(INTERESTS[k]))}</button>`).join("")}</div>
    <div class="f mt"><label for="asmGoal">${t("careerGoal")}</label><input id="asmGoal" data-asm="goal" value="${esc(A.goal)}" placeholder="${esc(t("goalPh"))}"></div>`;can=A.interests.length>0}
  if(A.step===1){const fs=FAC_SKILLS[A.faculty]||[];fs.forEach(k=>{if(A.rate[k]===undefined)A.rate[k]=s.skills[k]||1});
    body=`<h2>${t("s2T")}</h2><div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:0 14px;margin-top:12px"><div class="f"><label>${t("facultyProgram")}</label>${combo({name:"asmFac",value:A.faculty})}</div>
    <div class="f"><label>${t("studyYear")}</label><select data-asm="year">${[1,2,3,4].map(y=>`<option value="${y}" ${+A.year===y?"selected":""}>${esc(t("yearOrd",y))}</option>`).join("")}</select></div>
    <div class="f"><label>${t("gpaLabel")}</label><input type="number" step="0.1" min="0" max="5" data-asm="gpa" value="${esc(A.gpa??"")}">${validGpa(A.gpa)?"":`<span class="err">${t("gpaErr")}</span>`}</div></div>
    ${A.faculty?`<p class="sub">${esc(t("s2P",fac(A.faculty),t("yearN",A.year)))}</p>${fs.map(k=>`<div class="rng"><label for="r-${k}" class="b">${esc(skl(k))}</label><input type="range" min="1" max="5" value="${A.rate[k]}" id="r-${k}" data-rate="${k}"><b data-out="${k}">${A.rate[k]}</b></div>`).join("")}`:`<div class="note warn">${esc(t("facNotSet"))}</div>`}`;
    can=!!A.faculty&&validGpa(A.gpa)}
  if(A.step===2){body=`<h2>${t("s3T")}</h2><p class="sub">${t("s3P")}</p>${qBlock(Q_KNOW,"know")}`;can=Object.keys(A.know).length===Q_KNOW.length}
  if(A.step===3){Object.keys(DIGITAL_ITEMS).forEach(k=>{if(A.dig[k]===undefined)A.dig[k]=3});
    body=`<h2>${t("s4T")}</h2><p class="sub">${t("s4P")}</p>${Object.keys(DIGITAL_ITEMS).map(k=>`<div class="rng"><label for="d-${k}" class="b">${esc(tx(DIGITAL_ITEMS[k]))}</label><input type="range" min="1" max="5" value="${A.dig[k]}" id="d-${k}" data-dig="${k}"><b data-out="${k}">${A.dig[k]}</b></div>`).join("")}
    <div class="mt"><div class="b" style="margin-bottom:8px">${esc(tx(Q_DIGITAL.q))}</div>${Q_DIGITAL.o.map((o,j)=>`<button class="opt" data-act="asmDigQ" data-o="${j}" aria-pressed="${A.digQ===j}">${esc(tx(o))}</button>`).join("")}</div>`;can=A.digQ!==null}
  if(A.step===4){body=`<h2>${t("s5T")}</h2><p class="sub">${t("s5P")}</p>${qBlock(Q_COMM,"comm")}`;can=Object.keys(A.comm).length===Q_COMM.length}
  if(A.step===5){body=`<h2>${t("s6T")}</h2><p class="sub">${t("s5P")}</p>${qBlock(Q_PROBLEM,"prob")}`;can=Object.keys(A.prob).length===Q_PROBLEM.length}
  if(A.step===6){body=`<h2>${t("s7T")}</h2><div class="note mt">${esc(t("s7P"))}</div>${qBlock(Q_PREF,"pref")}<div id="asmBusy" class="mt"></div>`;can=Object.keys(A.pref).length===Q_PREF.length}
  return `<div class="ph"><div><h1>${t("asmT")}</h1><p>${esc(t("asmP"))}</p></div><span class="pill">${esc(t("stepOf",A.step+1,NSTEP))}</span></div>
  <div class="card" style="max-width:880px"><div class="steps">${Array.from({length:NSTEP},(_,i)=>`<span class="${i<=A.step?"on":""}"></span>`).join("")}</div>${body}
  <div class="row sb mt"><button class="btn" data-act="asmBack" ${A.step===0?"disabled":""}>${t("back")}</button><button class="btn pri" data-act="${A.step===NSTEP-1?"asmFinish":"asmNext"}" ${can?"":"disabled"}>${A.step===NSTEP-1?t("finish"):t("next")}</button></div></div>`}
async function asmFinish(){const s=me(),A=S.asm;$("#asmBusy").innerHTML=loading("analysing");
  const sc=(Q,key)=>avg(Q.map((q,i)=>q.o[A[key][i]][3]));
  const fs=FAC_SKILLS[A.faculty]||[];
  const field=Math.round(Math.min(100,avg(fs.map(k=>A.rate[k]||1))/5*85+(+A.year)*4));
  const digital=Math.round(.6*avg(Object.values(A.dig))/5*100+.4*Q_DIGITAL.o[A.digQ][3]);
  const clarity=Math.min(100,10+A.interests.length*20+(A.goal.trim()?20:0)+(A.interests.includes(FAC_INTEREST[A.faculty])?10:0));
  const dims=[field,Math.round(sc(Q_KNOW,"know")),digital,Math.round(sc(Q_COMM,"comm")),Math.round(sc(Q_PROBLEM,"prob")),clarity];
  Object.assign(s,{faculty:A.faculty,year:+A.year,gpa:+A.gpa,gpaLegacy:false,interests:A.interests,goal:A.goal.trim()?A.goal.trim():s.goal,dims,assessed:true,asmDate:TODAY,prefs:A.pref});
  fs.forEach(k=>s.skills[k]=A.rate[k]);s.skills.digital=Math.max(1,Math.round(avg(Object.values(A.dig))));
  let ai=null;if(AI)ai=await askJSON(`You are a university career-readiness assessor at Sarbon University (Uzbekistan). Student: ${JSON.stringify({program:FACULTIES[s.faculty][0],year:s.year,gpa_out_of_5:s.gpa,interests:s.interests.map(k=>INTERESTS[k][0]),goal:tx(s.goal),skills:Object.fromEntries(Object.entries(s.skills).map(([k,v])=>[SKILLS[k]?SKILLS[k][0]:k,v])),dimension_scores:Object.fromEntries(DIMS.map((d,i)=>[I18N[d][0],dims[i]])),readiness:score(s)})}. Internal practice options: ${JSON.stringify(D.practice.map(p=>p.title.en||tx(p.title)))}. Return JSON {"summary":"2 sentences","strengths":["3 items"],"gaps":["3 items"],"recommendations":[{"title":"","why":"1 sentence"}] (5 items)}. The score is indicative only — never judge the person's worth.`);
  s.aiReport=ai?{summary:ai.summary,strengths:ai.strengths,gaps:ai.gaps,recs:(ai.recommendations||[]).map(r=>[r.title,r.why]),lang}:null;
  bump(s);save();S.asm={step:-1};render();toast(t("asmDone",score(s)))}
function prefEnv(s){const p=s.prefs||{};const tags=Object.entries(p).map(([i,j])=>Q_PREF[i]&&Q_PREF[i].o[j]?Q_PREF[i].o[j][3]:"").filter(Boolean);const c={};tags.forEach(x=>c[x]=(c[x]||0)+1);return Object.keys(c).sort((a,b)=>c[b]-c[a]).slice(0,2).map(k=>t("env_"+k))}
function asmResult(s){const sc=score(s),sg=strengthsGaps(s),bp=bestPractice(s),r=s.aiReport&&s.aiReport.lang===lang?s.aiReport:null;
  if(s.assessed)chart("cRadar2",{type:"radar",data:{labels:DIMS.map(d=>t(d)),datasets:[{data:s.dims,backgroundColor:SKY,borderColor:BL,pointBackgroundColor:BL}]},options:opt({scales:{r:{min:0,max:100,ticks:{stepSize:25,backdropColor:"transparent"}}}})});
  const env=prefEnv(s);
  return `<div class="ph"><div><h1>${t("asmT")}</h1><p>${esc(t("asmLast",fmtD(s.asmDate||TODAY),sc))}</p></div><button class="btn pri" data-act="asmStart">${t("retake")}</button></div>
  <div class="card"><div class="row" style="gap:28px;align-items:center">${gauge(sc,"lite")}<div style="flex:1;min-width:240px"><span class="small muted">${t("resultT")}</span><h2 style="font-size:24px;margin:4px 0">${esc(s.name)}</h2>
    <div class="muted">${esc(fac(s.faculty))} · ${esc(t("yearN",s.year))} · GPA ${gpaFmt(s.gpa)}</div><div class="row mt">${recBadge(s)}</div>
    <div class="note ${sc<70?"warn":""} mt"><b>${t("recommendationT")}:</b> ${esc(sc<70&&!genExc(s)?t("recInternal",dpt(bp.dept),tx(bp.title)):t("recExternal"))}</div></div></div></div>
  <div class="g g3 mt"><div class="card"><h2>${t("strengths")}</h2><ul>${(r?.strengths||sg.str).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div><div class="card"><h2>${t("gaps")}</h2><ul>${(r?.gaps||sg.gap).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>
    <div class="card"><h2>${t("aiRecsT")}</h2><p class="small muted" style="margin:0 0 6px">${esc(r?t("realNote"):t("simNote"))}</p>${r?.summary?`<p class="small">${esc(r.summary)}</p>`:""}<ol style="padding-left:18px;margin:0">${(r?.recs||recs(s).map(x=>[x[0],x[1]])).map(x=>`<li style="margin:6px 0"><b>${esc(x[0])}</b><br><span class="small muted">${esc(x[1])}</span></li>`).join("")}</ol></div></div>
  <div class="g g2 mt"><div class="card"><h2>${t("whyScore")}</h2>${scoreTable(s)}</div><div class="card"><h2>${t("skillProfile")}</h2><div class="fig" style="height:300px"><canvas id="cRadar2"></canvas></div>
    <h3 class="mt">${t("prefsT")}</h3><p class="small muted" style="margin:6px 0">${esc(t("s7P"))}</p>${env.length?`<p class="small">${esc(t("prefsHint"))} <b>${esc(env.join("; "))}</b></p>`:""}</div></div>`}

/* ---- university practice ---- */
function practicePage(){const s=me(),f=S.f;const q=(f.pq||"").toLowerCase(),dsel=f.pdept||"",mine=!!f.pmine;
  const myP=D.practice.filter(p=>member(p,s.id)),pend=D.practice.filter(p=>p.applicants.some(a=>appSid(a)===s.id));
  const L=D.practice.filter(p=>(!dsel||p.dept===dsel)&&(!mine||facFit(s,p))&&(!q||(tx(p.title)+tx(p.desc)+dpt(p.dept)+p.skills.map(skl).join(" ")).toLowerCase().includes(q))).sort((a,b)=>(facFit(s,b)-facFit(s,a))||match(s,b)-match(s,a));
  return `<div class="ph"><div><h1>${t("pracT")}</h1><p>${esc(t("pracP"))}</p></div></div>
  <div class="card"><h2>${t("myPractice")}</h2>${myP.length||pend.length?`<div class="g g2 mt">${myP.map(p=>myPracticeCard(s,p)).join("")}${pend.map(p=>`<div class="note"><b>${esc(tx(p.title))}</b><br>${esc(t("pendingApp",mentor(p.mentor).name))}</div>`).join("")}</div>`:`<p class="muted" style="margin:8px 0 0">${t("noPractice")}</p>`}</div>
  <div class="row sb mt" style="margin-top:26px"><h2>${t("oppsT")}</h2><div class="row"><input class="inp" id="pq" data-f="pq" value="${esc(f.pq||"")}" placeholder="${esc(t("search"))}" style="width:min(100%,240px)" aria-label="${esc(t("search"))}">
    <select class="inp" data-f="pdept" aria-label="${esc(t("departmentL"))}" style="width:auto"><option value="">${t("allDepts")}</option>${[...new Set(D.practice.map(p=>p.dept))].map(d=>`<option value="${d}" ${d===dsel?"selected":""}>${esc(dpt(d))}</option>`).join("")}</select>
    <button class="tog" data-act="pmine" aria-pressed="${mine}" style="margin:0">${t("onlyMyField")}</button></div></div>
  <div class="g g3 mt">${L.map(p=>{const m=member(p,s.id),ap=p.applicants.some(a=>appSid(a)===s.id),free=p.slots-p.members.length;
    return `<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="row sb">${pill(dpt(p.dept))}<b style="color:var(--ok)">${match(s,p)}% ${t("matchL")}</b></div>
    <h3>${esc(tx(p.title))}</h3>${facFit(s,p)?`<span class="small b" style="color:var(--blue2)">✓ ${t("fitsField")}</span>`:""}<p class="small muted" style="margin:0">${esc(tx(p.desc))}</p>
    <div class="row">${chips(p.skills)}</div>
    <div class="small"><b>${t("duration")}:</b> ${esc(tx(p.duration))}<br><b>${t("mentorL")}:</b> ${esc(mentor(p.mentor).name)}<br><b>${t("positions")}:</b> ${free>0?esc(t("posLeft",free,p.slots)):t("full")}</div>
    <div class="row" style="margin-top:auto"><button class="btn sm" data-act="pDetail" data-id="${p.id}">${t("details")}</button>${m?pill(m.status==="evaluated"?t("completedL"):t("assignedL"),"ok"):ap?pill(t("appSent"),"warn"):`<button class="btn pri sm" data-act="pApply" data-id="${p.id}" ${free<=0?"disabled":""}>${t("apply")}</button>`}</div></div>`}).join("")||`<div class="empty">${t("noMatch")}</div>`}</div>`}
function myPracticeCard(s,p){const m=member(p,s.id),n=m.done.filter(Boolean).length,all=n===m.done.length;
  return `<div class="card" style="box-shadow:none"><div class="row sb">${pill(dpt(p.dept))}${m.status==="evaluated"?pill(t("st_eval")+" · "+m.grade+"/5","ok"):m.status==="submitted"?pill(t("underReview"),"warn"):pill(t("st_in"))}</div>
  <h3 style="margin:10px 0 2px">${esc(tx(p.title))}</h3><div class="small muted">${t("mentorL")}: ${esc(mentor(p.mentor).name)} · ${esc(tx(p.duration))}</div>
  <div class="row sb mt small"><b>${t("tasksT")}</b><span>${esc(t("taskProgress",n,m.done.length))}</span></div>${bar(n/m.done.length*100)}
  <div style="margin-top:6px">${p.tasks.map((tk,i)=>`<label class="task ${m.done[i]?"d":""}"><input type="checkbox" data-tick="${p.id}" data-i="${i}" ${m.done[i]?"checked":""} ${m.status!=="in_progress"?"disabled":""}><span>${esc(tx(tk))}</span></label>`).join("")}</div>
  ${m.status==="in_progress"?`<div class="row mt"><button class="btn pri sm" data-act="pSubmit" data-id="${p.id}" ${all?"":"disabled"}>${t("submitReview")}</button>${all?"":`<span class="small muted">${t("completeAll")}</span>`}</div>`:""}
  ${m.feedback?`<div class="note mt"><b>${t("mentorFb")}:</b> ${esc(tx(m.feedback))}</div>`:""}</div>`}
function practiceModal(id,applyMode){const p=prac(id),s=me(),me_=mentor(p.mentor),free=p.slots-p.members.length;
  if(applyMode)return modal(`<h2>${esc(t("applyTo",tx(p.title)))}</h2><p class="sub">${esc(dpt(p.dept))} · ${esc(me_.name)}</p><form data-form="pApply" data-id="${id}">
    <div class="f"><label>${t("motivation")}</label><textarea name="mot" required placeholder="${esc(t("motivPh"))}"></textarea></div>
    <div class="f"><label>${t("availability")}</label><select name="hours">${[4,6,8,10].map(h=>`<option value="${h}">${esc(t("hoursW",h))}</option>`).join("")}</select></div>
    <label class="row small nw" style="margin-bottom:16px;align-items:flex-start"><input type="checkbox" name="consent" required style="width:18px;height:18px;flex:none"> ${esc(t("consent"))}</label>
    <div class="row sb"><button type="button" class="btn" data-act="close">${t("cancel")}</button><button class="btn pri">${t("submitApp")}</button></div></form>`);
  const m=member(p,s.id),ap=p.applicants.some(a=>appSid(a)===s.id);
  modal(`<div class="row sb">${pill(dpt(p.dept))}<b style="color:var(--ok)">${match(s,p)}% ${t("matchL")}</b></div><h2 style="margin:10px 0 6px;font-size:24px">${esc(tx(p.title))}</h2><p>${esc(tx(p.desc))}</p>
  <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:10px"><div class="note"><b>${t("duration")}</b><br>${esc(tx(p.duration))}</div><div class="note"><b>${t("positions")}</b><br>${free>0?esc(t("posLeft",free,p.slots)):t("full")}</div><div class="note"><b>${t("deadline")}</b><br>${fmtD(p.deadline)}</div></div>
  <h3 class="mt">${t("mentorL")}</h3><div class="row nw mt"><span class="av">${ini(me_.name)}</span><div><b>${esc(me_.name)}</b><div class="small muted">${esc(tx(me_.title))} · ${esc(dpt(me_.dept))}</div></div></div>
  <h3 class="mt">${t("reqSkills")}</h3><div class="row mt">${chips(p.skills)}</div>
  <h3 class="mt">${t("outcomes")}</h3><ul>${p.outcomes.map(o=>`<li>${esc(tx(o))}</li>`).join("")}</ul>
  <h3>${t("tasksT")}</h3><ol>${p.tasks.map(o=>`<li>${esc(tx(o))}</li>`).join("")}</ol>
  <h3>${t("suitableFac")}</h3><div class="row mt">${p.faculties.map(k=>`<span class="chip ${k===s.faculty?"v":""}">${esc(fac(k))}</span>`).join("")}</div>
  <div class="row sb mt"><button class="btn" data-act="close">${t("close")}</button>${S.role!=="student"?"":m?pill(t("assignedL"),"ok"):ap?pill(t("appSent"),"warn"):`<button class="btn pri" data-act="pApply" data-id="${id}" ${free<=0?"disabled":""}>${t("apply")}</button>`}</div>`)}

/* ---- partner internships ---- */
const APPC={recommended:"",applied:"warn",interview:"navy",accepted:"ok",rejected:"bad"};
function internsPage(){const s=me(),sc=score(s),f=S.f;if(f.ifac===undefined)f.ifac=s.faculty||"";const q=(f.iq||"").toLowerCase();
  const ty=f.itype||"";const L=D.internships.filter(i=>(!ty||i.type===ty)&&(!f.ifac||!i.faculties.length||i.faculties.includes(f.ifac))&&(!q||(tx(i.title)+comp(i.company).name+i.skills.map(skl).join(" ")).toLowerCase().includes(q))).map(i=>({i,m:match(s,i)})).sort((a,b)=>b.m-a.m);
  return `<div class="ph"><div><h1>${t("intT")}</h1><p>${esc(t("intP"))}</p></div><div class="row">${recBadge(s)}</div></div>
  ${sc<70&&!genExc(s)?`<div class="note warn" style="margin-bottom:18px">${esc(t("belowNote",sc))}</div>`:""}
  <div class="seg" style="margin-bottom:14px">${[["","allTypes"],["internship","typeInt"],["job","typeJob"],["volunteer","typeVol"]].map(([k,l])=>`<button data-act="itype" data-k="${k}" aria-pressed="${ty===k}">${t(l)} <span class="small muted">${D.internships.filter(i=>!k||i.type===k).length}</span></button>`).join("")}</div>
  <div class="row" style="margin-bottom:18px"><input class="inp" id="iq" data-f="iq" value="${esc(f.iq||"")}" placeholder="${esc(t("search"))}" style="width:min(100%,260px)" aria-label="${esc(t("search"))}"><div style="width:min(100%,380px)">${combo({name:"ifac",value:f.ifac,all:true})}</div></div>
  <div class="g g2">${L.map(({i,m})=>{const c=comp(i.company),a=i.apps.find(x=>x.sid===s.id),ok=eligibleFor(s,i),fit=facFit(s,i);
    return `<div class="card opp" style="display:flex;flex-direction:column;gap:10px"><div class="row nw"><span class="opp-ic t-${i.type}">${ico(OPPT[i.type][1],20)}</span><div style="flex:1"><b>${esc(c.name)}</b><div class="small muted">${esc(tx(c.industry))} · ${esc(tx(i.location))}</div></div><div style="text-align:right"><b style="font:800 24px var(--hd);color:var(--ok)">${m}%</b><div class="small muted">${t("matchL")}</div></div></div>
    <div class="row">${pill(t(OPPT[i.type][0]))}<h3 style="flex:1">${esc(tx(i.title))}</h3></div>${ok&&fit&&i.type!=="volunteer"?(score(s)>=i.minScore&&score(s)>=70?pill("★ "+t("recLabel"),"ok"):hasExc(s,i.id)?pill("★ "+t("recException"),"warn"):""):""}
    <p class="small muted" style="margin:0">${esc(tx(i.desc))}</p><div><span class="small b">${t("reqSkills")}:</span><div class="row" style="margin-top:6px">${chips(i.skills)}</div></div>
    <div class="small"><b>${t("duration")}:</b> ${esc(tx(i.duration))}<br><b>${t("eligibility")}:</b> ${esc(t("minReady",i.minScore))}; ${esc(i.faculties.length?i.faculties.map(fac).join(", "):t("allFac"))}<br><b>${t("deadline")}:</b> ${fmtD(i.deadline)}</div>
    <div class="row" style="margin-top:auto">${a?pill(t("app_"+a.status),APPC[a.status]):ok?`<button class="btn pri sm" data-act="iApply" data-id="${i.id}">${t("apply")}</button>`:`<button class="btn sm" data-act="iApplyLow" data-id="${i.id}">${t("applyAnyway")}</button>`}</div></div>`}).join("")||`<div class="empty">${t("noInternships")}</div>`}</div>`}

/* ---- roadmap ---- */
const ROAD=[["y1",["y1a","y1b","y1c","y1d"]],["y2",["y2a","y2b","y2c","y2d"]],["y3",["y3a","y3b","y3c","y3d"]],["y4",["y4a","y4b","y4c","y4d"]]];
function roadAuto(s){const mem=D.practice.filter(p=>member(p,s.id)),apps=D.internships.flatMap(i=>i.apps.filter(a=>a.sid===s.id));
  return {y1a:s.assessed,y1b:(s.interests||[]).length>0,y1c:Object.keys(s.skills).length>=5,y1d:mem.length>0||D.practice.some(p=>p.applicants.some(a=>appSid(a)===s.id)),
    y2a:mem.length>0,y2b:mem.some(p=>member(p,s.id).status==="evaluated")||s.projects.length>0,y2c:s.feedback.length>0||mem.some(p=>member(p,s.id).feedback),y2d:s.verified.length>0,
    y3a:apps.length>0,y3b:apps.some(a=>a.status==="accepted"),y3d:s.verified.length>=3,y4b:completeness(s)===100&&s.verified.length>=3&&s.certs.length>=3}}
function roadmap(){const s=me(),au=roadAuto(s),R=s.road||(s.road={});const isDone=k=>!!au[k]||!!R[k];
  const yr=S.roadYear??Math.min(3,Math.max(0,s.year-1));const pct=ROAD.map(y=>y[1].filter(isDone).length/4);const total=avg(pct);
  return `<div class="ph"><div><h1>${t("roadT")}</h1><p>${esc(t("roadP"))}</p></div><span class="pill">${esc(t("yearProgress",Math.round(total*100)))}</span></div>
  <div class="card"><div class="tl"><div class="fillln" style="width:${Math.min(75,75*Math.max(0,(s.year-1)/3))}%"></div>${ROAD.map((y,i)=>{const st=pct[i]===1?"done":i===s.year-1?"now":"";return `<button class="tln ${st}" data-act="roadYear" data-i="${i}" aria-pressed="${yr===i}"><span class="dot">${pct[i]===1?"✓":i+1}</span><b>${esc(t("yearN",i+1))}</b><small>${esc(t(y[0]+"T"))} · ${Math.round(pct[i]*100)}%</small></button>`}).join("")}</div>
  <div class="row sb"><h2>${esc(t("yearN",yr+1))} — ${esc(t(ROAD[yr][0]+"T"))}</h2>${yr===s.year-1?pill(t("youHere"),"navy"):""}</div>
  <div class="list mt">${ROAD[yr][1].map(k=>{const d=isDone(k),auto=!!au[k];return `<div class="row sb"><div class="row nw"><span class="av" style="${d?"background:var(--ok);color:#fff":""}">${d?"✓":"•"}</span><div><b>${esc(t(k))}</b><div class="small muted">${d?(auto?t("autoTracked"):t("statusDone")):yr<s.year-1?t("statusNow"):yr===s.year-1?t("statusNow"):t("statusNext")}</div></div></div>${auto?pill(t("statusDone"),"ok"):`<button class="btn sm" data-act="roadTog" data-k="${k}">${R[k]?t("undoL"):t("markDone")}</button>`}</div>`}).join("")}</div></div>
  <div class="card mt"><h2>${t("nextActions")}</h2><div class="list">${recs(s).map((r,i)=>`<div class="row nw" style="align-items:flex-start"><span class="av">${i+1}</span><div style="flex:1"><b>${esc(r[0])}</b><div class="small muted">${esc(r[1])}</div></div><button class="btn sm" data-act="go" data-p="${r[2]}">${t("open")}</button></div>`).join("")}</div></div>`}

/* ---- portfolio ---- */
function portfolio(){const s=me();const done=D.practice.filter(p=>member(p,s.id)?.status==="evaluated");
  const fbs=[...D.practice.filter(p=>member(p,s.id)?.feedback).map(p=>({from:p.mentor,task:{ref:"p",id:p.id},text:member(p,s.id).feedback,grade:member(p,s.id).grade})),...(s.feedback||[]).filter(f=>!(f.task&&f.task.ref==="p"))];
  return `<div class="ph"><div><h1>${t("portT")}</h1><p>${esc(t("portP",completeness(s)))}</p></div><div class="row">${recBadge(s)}</div></div>
  <div class="g g2"><form class="card" data-form="profile" novalidate><h2>${t("academic")}</h2><p class="sub">${esc(t("academicP"))}</p>
    <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:0 14px">
    <div class="f"><label>${t("fullName")}</label><input name="name" value="${esc(s.name)}" required></div><div class="f"><label>${t("uniEmail")}</label><input name="email" type="email" value="${esc(s.email)}"></div></div>
    <div class="f"><label>${t("facultyProgram")}</label>${combo({name:"faculty",value:s.faculty||""})}</div>
    <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:0 14px"><div class="f"><label>${t("studyYear")}</label><select name="year">${[1,2,3,4].map(y=>`<option value="${y}" ${y==s.year?"selected":""}>${esc(t("yearOrd",y))}</option>`).join("")}</select></div>
    <div class="f"><label>${t("gpaLabel")}</label><input name="gpa" type="number" step="0.1" min="0" max="5" value="${esc(s.gpa??"")}"></div></div>
    ${s.gpaLegacy?`<div class="note warn" style="margin-bottom:12px">${esc(t("gpaLegacy"))}<br><button type="button" class="btn sm mt" data-act="gpaOk">${t("gpaConfirm")}</button></div>`:""}
    <div class="f"><label>${t("careerGoal")}</label><input name="goal" value="${esc(tx(s.goal))}" placeholder="${esc(t("goalPh"))}"></div>
    <div class="f"><label>${t("about")}</label><textarea name="bio" style="min-height:80px">${esc(tx(s.bio))}</textarea></div>
    <div class="err" id="profErr"></div><button class="btn pri">${t("saveProfile")}</button></form>
  <div class="card"><h2>${t("skillsT")}</h2><p class="sub">${t("skillsP")}</p><div class="list">${Object.entries(s.skills).map(([k,v])=>`<div class="row sb"><span>${s.verified.includes(k)?`<span class="chip v">✓ ${esc(skl(k))}</span>`:`<span class="b">${esc(skl(k))}</span>`}</span><span class="row nw" style="gap:10px"><span style="width:90px">${bar(v*20)}</span><b>${v}/5</b><button class="btn sm danger" data-act="delSkill" data-k="${esc(k)}" aria-label="${esc(t("remove"))}">✕</button></span></div>`).join("")}</div>
    <form class="row mt" data-form="skill"><input class="inp" name="k" placeholder="${esc(t("newSkill"))}" required style="flex:1" list="skillList"><datalist id="skillList">${Object.keys(SKILLS).map(k=>`<option value="${esc(skl(k))}">`).join("")}</datalist><select class="inp" name="v" style="width:auto" aria-label="1–5">${[1,2,3,4,5].map(i=>`<option>${i}</option>`).join("")}</select><button class="btn">${t("add")}</button></form></div></div>
  <div class="g g2 mt">${[["certs","certsT","certPh"],["projects","projectsT","projPh"]].map(([k,tt,ph])=>`<div class="card"><h2>${t(tt)}</h2><div class="list">${s[k].length?s[k].map((c,i)=>`<div class="row sb"><span>${esc(tx(c))}</span><button class="btn sm danger" data-act="delItem" data-k="${k}" data-i="${i}" aria-label="${esc(t("remove"))}">✕</button></div>`).join(""):`<div class="muted">${t("emptyItems")}</div>`}</div><form class="row mt" data-form="item" data-k="${k}"><input class="inp" name="v" placeholder="${esc(t(ph))}" required style="flex:1"><button class="btn">${t("add")}</button></form></div>`).join("")}</div>
  <div class="g g2 mt"><div class="card"><h2>${t("verifiedPractice")}</h2>${done.length?`<div class="list">${done.map(p=>`<div class="row sb"><div><b>${esc(tx(p.title))}</b><div class="small muted">${esc(dpt(p.dept))} · ${esc(mentor(p.mentor).name)}</div></div>${pill(member(p,s.id).grade+"/5","ok")}</div>`).join("")}</div>`:`<div class="muted">${t("noneYet")}</div>`}
    <h2 class="mt">${t("exceptionsT")}</h2>${(s.exceptions||[]).length?`<div class="list">${s.exceptions.map(e=>`<div><b>${esc(t(e.crit))}</b><div class="small muted">${esc(e.by)} · ${fmtD(e.date)} · ${esc(t("excScope",e.iid?tx(intern(e.iid)?.title):t("excAll")))}</div><div class="small">${esc(e.note)}</div></div>`).join("")}</div>`:`<div class="muted">${t("noneYet")}</div>`}</div>
  <div class="card"><h2>${t("feedbackT")}</h2>${fbs.length?`<div class="list">${fbs.map(f=>{const nm=f.from&&f.from[0]==="c"?comp(f.from).name:f.from?mentor(f.from).name:"";return `<div class="row nw" style="align-items:flex-start"><span class="av">${ini(nm||"SU")}</span><div><div class="row"><b>${esc(nm)}</b><span class="small muted">${esc(resolveP(f.task))}</span>${f.grade?pill(f.grade+"/5","ok"):""}</div><div style="margin-top:4px">${esc(tx(f.text))}</div></div></div>`}).join("")}</div>`:`<div class="muted">${t("noFeedback")}</div>`}</div></div>`}

/* ---- AI advisor ---- */
function simAnswer(s,txt){const q=txt.toLowerCase(),sc=score(s),bp=bestPractice(s);
  if(/score|ball|балл|повыс|oshir|raise/.test(q)){const sim=JSON.parse(JSON.stringify(s));sim.grades.push(5);(bp.skills||[]).slice(0,3).forEach(k=>{if(!sim.verified.includes(k))sim.verified.push(k)});return t("a_score",sc,tx(bp.title),Math.max(0,score(sim)-sc))}
  if(/english|англ|ingliz/.test(q))return t("a_eng",fac(s.faculty));
  if(/intern|стажир|stajir|amaliyot|vacanc|ваканс/.test(q))return t("a_int",bestInterns(s).map(x=>`${tx(x.i.title)} — ${comp(x.i.company).name} (${x.m}%)`).join("; ")||t("noneL"),sc>=70||genExc(s)?t("a_intOk"):t("a_intLow"));
  if(/cv|resume|резюме|rezyume/.test(q))return t("a_cv",tx(s.goal)||t("notSet"),s.verified.map(skl).join(", ")||t("noneL"));
  return t("a_def",recs(s)[0][0])}
function advisor(){const s=me(),chat=S.chat[lang]||(S.chat[lang]=[]),adv=S.adv[lang];
  return `<div class="ph"><div><h1>${t("advT")}</h1><p>${esc(t("advP"))}</p></div><span class="aib">${esc(aiBadge())}</span></div>
  <div class="g g2"><div class="card"><div class="row sb"><h2>${t("aiRecsT")}</h2><button class="btn pri" data-act="analyse">${ico("spark")} ${t("analyse")}</button></div>
    <div class="row mt"><span class="chip">${esc(fac(s.faculty))}</span><span class="chip">${esc(t("yearN",s.year))}</span><span class="chip">GPA ${gpaFmt(s.gpa)}</span><span class="chip">${t("readinessL")} ${score(s)}</span>${(s.interests||[]).map(k=>`<span class="chip">${esc(tx(INTERESTS[k]))}</span>`).join("")}</div>
    <div id="advBox" class="mt">${adv?`<p class="small muted">${esc(adv.real?t("realNote"):t("simNote"))}</p><ol style="padding-left:18px">${adv.items.map(x=>`<li style="margin:10px 0"><b>${esc(x[0])}</b><br><span class="small muted">${esc(x[1])}</span></li>`).join("")}</ol>`:`<div class="empty">${esc(t("analysedFor",`${s.name} · ${fac(s.faculty)} · ${t("yearN",s.year)} · ${score(s)}/100`))}</div>`}</div></div>
  <div class="card" style="display:flex;flex-direction:column"><h2>${t("chatT")}</h2><p class="small muted" style="margin:4px 0 10px">${esc(AI?t("realNote"):t("simNote"))}</p>
    <div id="chat" style="display:grid;gap:10px;max-height:420px;overflow-y:auto;padding:4px"><div class="note" style="max-width:92%">${esc(t("hello",s.name.split(" ")[0]))}</div>${chat.map(m=>`<div class="${m.r==="u"?"":"note"}" style="${m.r==="u"?"justify-self:end;background:var(--blue);color:#fff;border-radius:12px;padding:10px 14px;max-width:85%":"max-width:92%;white-space:pre-wrap"}">${esc(m.t)}</div>`).join("")}</div>
    <div class="row mt">${["q1","q2","q3","q4"].map(k=>`<button class="btn sm" data-act="ask" data-q="${k}">${t(k)}</button>`).join("")}</div>
    <form class="row mt nw" data-form="chat"><input class="inp" name="m" placeholder="${esc(t("chatPh"))}" autocomplete="off" style="flex:1" aria-label="${esc(t("chatPh"))}"><button class="btn pri">${t("send")}</button></form></div></div>`}
async function chatAsk(txt){const s=me(),c=S.chat[lang]||(S.chat[lang]=[]);c.push({r:"u",t:txt});c.push({r:"a",t:"…"});render();
  let a=null;if(AI)a=await ask(`You are the SKILLLUP career assistant at Sarbon University (Uzbekistan). Be practical, 4-6 sentences, no markdown, never promise a job. Student: ${JSON.stringify({program:FACULTIES[s.faculty]?.[0],year:s.year,gpa_out_of_5:s.gpa,readiness:score(s),skills:s.skills,verified:s.verified,goal:tx(s.goal)})}. Internal practice: ${D.practice.map(p=>p.title.en||tx(p.title)).join("; ")}. Question: ${txt}`);
  c[c.length-1].t=a||simAnswer(s,txt);render();const ch=$("#chat");if(ch)ch.scrollTop=1e9}
async function analyse(){const s=me();$("#advBox").innerHTML=loading("analysing");
  let r=null;if(AI)r=await askJSON(`Career advisor at Sarbon University (Uzbekistan). Student: ${JSON.stringify({program:FACULTIES[s.faculty]?.[0],year:s.year,gpa_out_of_5:s.gpa,interests:(s.interests||[]).map(k=>INTERESTS[k][0]),readiness:score(s),skills:s.skills,verified:s.verified})}. Threshold 70 for external internships; below 70 recommend internal practice. Internal practice options: ${D.practice.map(p=>(p.title.en||tx(p.title))+" ("+DEPTS[p.dept][0]+")").join("; ")}. Partner internships: ${D.internships.map(i=>(i.title.en||tx(i.title))+" at "+comp(i.company).name).join("; ")}. Give 5 numbered recommendations that fit this student's program and year. JSON {"items":[{"title":"","why":""}]}`);
  S.adv[lang]=r&&r.items?{real:true,items:r.items.map(x=>[x.title,x.why])}:{real:false,items:recs(s).map(x=>[x[0],x[1]])};render()}

/* ================= MENTOR ================= */
const myP=()=>D.practice.filter(p=>p.mentor===D.cur.mentor);
function menDash(){const m=mentor(D.cur.mentor),P=myP();const apps=P.reduce((n,p)=>n+p.applicants.length,0),inP=P.flatMap(p=>p.members.filter(x=>x.status==="in_progress")),sub=P.flatMap(p=>p.members.filter(x=>x.status==="submitted").map(x=>({p,x})));
  chart("cMen",{type:"bar",data:{labels:P.map(p=>{const s=tx(p.title);return s.length>24?s.slice(0,22)+"…":s}),datasets:[{label:t("assignedS"),data:P.map(p=>p.members.length),backgroundColor:BL,borderRadius:6},{label:t("applicantsS"),data:P.map(p=>p.applicants.length),backgroundColor:BL2,borderRadius:6}]},options:opt({plugins:{legend:{display:true,position:"bottom"}},scales:{y:{ticks:{precision:0}}}})});
  return `<div class="ph"><div><h1>${esc(t("goodDay",m.name))}</h1><p>${esc(tx(m.title))} · ${esc(dpt(m.dept))}</p></div><button class="btn pri" data-act="go" data-p="assign">${ico("plus")} ${t("newAssign")}</button></div>
  <div class="g g4">${[["mk1",P.length],["mk2",apps],["mk3",inP.length],["mk4",sub.length]].map(k=>`<div class="kpi"><span>${t(k[0])}</span><b>${k[1]}</b></div>`).join("")}</div>
  <div class="g g2 mt"><div class="card"><h2>${t("pipelineT")}</h2><div class="fig"><canvas id="cMen"></canvas></div></div>
  <div class="card"><h2>${t("needsReview")}</h2>${sub.length?`<div class="list">${sub.map(({p,x})=>{const s=st(x.sid);return `<div class="row sb"><div class="row nw"><span class="av">${ini(s.name)}</span><div><b>${esc(s.name)}</b><div class="small muted">${esc(tx(p.title))}</div></div></div><button class="btn pri sm" data-act="evalT" data-p="${p.id}" data-s="${s.id}">${t("evaluate")}</button></div>`}).join("")}</div>`:`<div class="empty">${t("nothingReview")}</div>`}
  ${apps?`<button class="btn mt" data-act="go" data-p="apps">${t("nApps")} (${apps})</button>`:""}</div></div>`}
function menAssign(){const P=myP();
  return `<div class="ph"><div><h1>${t("nAssign")}</h1><p>${esc(t("createAssignP"))}</p></div></div>
  <form class="card" data-form="assignment"><h2>${t("createAssignT")}</h2><div class="g mt" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:0 14px">
  <div class="f"><label>${t("f_title")}</label><input name="title" required></div><div class="f"><label>${t("f_skills")}</label><input name="skills" required list="skillList2"><datalist id="skillList2">${Object.keys(SKILLS).map(k=>`<option value="${esc(skl(k))}">`).join("")}</datalist></div>
  <div class="f"><label>${t("deadline")}</label><input name="deadline" type="date" required value="2027-01-31"></div><div class="f"><label>${t("f_slots")}</label><input name="slots" type="number" min="1" max="30" value="3"></div>
  <div class="f"><label>${t("f_duration")}</label><input name="duration" required placeholder="${esc(t("f_durPh"))}"></div></div>
  <div class="f"><label>${t("suitableFac")}</label>${combo({name:"facs",value:[],multi:true})}<span class="small muted">${t("f_facsHint")}</span></div>
  <div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:0 14px"><div class="f"><label>${t("f_outcomes")}</label><textarea name="outcomes" required></textarea></div><div class="f"><label>${t("f_tasks")}</label><textarea name="tasks" required></textarea></div></div>
  <div class="f"><label>${t("f_desc")}</label><textarea name="desc" style="min-height:70px" required></textarea></div><button class="btn pri">${t("publish")}</button></form>
  <div class="card mt"><h2>${t("myAssign")}</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>${t("f_title")}</th><th>${t("reqSkills")}</th><th>${t("deadline")}</th><th>${t("positions")}</th><th>${t("applicantsS")}</th><th>${t("progressL")}</th></tr></thead><tbody>${P.map(p=>`<tr><td data-l="${esc(t("f_title"))}"><button class="btn sm" data-act="pDetail" data-id="${p.id}">${esc(tx(p.title))}</button></td><td data-l="${esc(t("reqSkills"))}">${esc(p.skills.map(skl).join(", "))}</td><td data-l="${esc(t("deadline"))}">${fmtD(p.deadline)}</td><td data-l="${esc(t("positions"))}" class="n">${p.members.length}/${p.slots}</td><td data-l="${esc(t("applicantsS"))}" class="n">${p.applicants.length}</td><td data-l="${esc(t("progressL"))}" style="min-width:120px">${bar(avg(p.members.map(x=>x.done.filter(Boolean).length/x.done.length*100)))}</td></tr>`).join("")||`<tr><td colspan="6" class="muted">${t("noAssign")}</td></tr>`}</tbody></table></div></div>`}
function menApps(){const L=myP().flatMap(p=>p.applicants.map(a=>({p,a,s:st(appSid(a))}))).filter(x=>x.s);
  return `<div class="ph"><div><h1>${t("appsT")}</h1><p>${esc(t("appsP"))}</p></div></div>
  ${L.length?`<div class="card"><div class="scroll"><table class="tbl stack"><thead><tr><th>${t("studentL")}</th><th>${t("nPractice")}</th><th>${t("facultyProgram")}</th><th>${t("readinessL")}</th><th>${t("matchL")}</th><th>${t("motivationL")}</th><th></th></tr></thead><tbody>${L.map(({p,a,s})=>`<tr><td data-l="${esc(t("studentL"))}"><button class="btn sm" data-act="viewS" data-id="${s.id}">${esc(s.name)}</button></td><td data-l="${esc(t("nPractice"))}">${esc(tx(p.title))}</td><td data-l="${esc(t("facultyProgram"))}">${esc(fac(s.faculty))} · ${esc(t("yearN",s.year))}</td><td data-l="${esc(t("readinessL"))}" class="n">${pill(score(s),scls(score(s)))}</td><td data-l="${esc(t("matchL"))}" class="n"><b>${match(s,p)}%</b></td><td data-l="${esc(t("motivationL"))}" class="small">${esc(typeof a==="object"?a.motivation||"":"")}${typeof a==="object"&&a.hours?` <span class="muted">(${esc(t("hoursW",a.hours))})</span>`:""}</td>
  <td data-l="${esc(t("actionL"))}"><div class="row"><button class="btn pri sm" data-act="accept" data-p="${p.id}" data-s="${s.id}" ${p.members.length>=p.slots?"disabled":""}>${t("acceptL")}</button><button class="btn sm" data-act="decline" data-p="${p.id}" data-s="${s.id}">${t("declineL")}</button></div></td></tr>`).join("")}</tbody></table></div></div>`:`<div class="empty">${t("noApps")}</div>`}`}
function menEval(){const L=myP().flatMap(p=>p.members.map(x=>({p,x,s:st(x.sid)}))).filter(o=>o.s);
  return `<div class="ph"><div><h1>${t("nEval")}</h1><p>${esc(t("evalP"))}</p></div></div>
  <div class="card"><div class="scroll"><table class="tbl stack"><thead><tr><th>${t("studentL")}</th><th>${t("nPractice")}</th><th>${t("progressL")}</th><th>${t("statusL")}</th><th>${t("gradeL")}</th><th></th></tr></thead><tbody>${L.map(({p,x,s})=>{const n=x.done.filter(Boolean).length,sc=score(s);return `<tr><td data-l="${esc(t("studentL"))}"><b>${esc(s.name)}</b><div class="small muted">${t("readinessL")} ${sc} ${recBadge(s)}</div></td><td data-l="${esc(t("nPractice"))}">${esc(tx(p.title))}</td><td data-l="${esc(t("progressL"))}" style="min-width:130px">${bar(n/x.done.length*100)}<span class="small muted">${esc(t("taskProgress",n,x.done.length))}</span></td>
  <td data-l="${esc(t("statusL"))}">${x.status==="evaluated"?pill(t("st_eval"),"ok"):x.status==="submitted"?pill(t("st_sub"),"warn"):pill(t("st_in"))}</td><td data-l="${esc(t("gradeL"))}" class="n">${x.grade?x.grade+"/5":"—"}</td>
  <td data-l="${esc(t("actionL"))}"><div class="row">${x.status==="submitted"?`<button class="btn pri sm" data-act="evalT" data-p="${p.id}" data-s="${s.id}">${t("evaluate")}</button>`:""}${x.status==="evaluated"&&!s.recommendedBy?`<button class="btn sm" data-act="recommend" data-s="${s.id}">${t("recommendL")}</button>`:s.recommendedBy?pill(t("recommendedL"),"navy"):""}${sc<70&&!genExc(s)?`<button class="btn sm" data-act="exc" data-s="${s.id}">${t("exceptionBtn")}</button>`:""}</div></td></tr>`}).join("")||`<tr><td colspan="6" class="muted">${t("noStudents")}</td></tr>`}</tbody></table></div></div>`}
function evalModal(pid,sid){const p=prac(pid),s=st(sid);
  modal(`<h2>${esc(t("evalOf",s.name))}</h2><p class="sub">${esc(tx(p.title))}</p><form data-form="eval" data-p="${pid}" data-s="${sid}">
  <div class="f"><label>${t("overallGrade")}</label><div class="row">${[1,2,3,4,5].map(g=>`<label class="chip" style="cursor:pointer"><input type="radio" name="grade" value="${g}" ${g===5?"checked":""}> ${g}</label>`).join("")}</div></div>
  <div class="f"><label>${t("verifySkills")}</label><div class="row">${p.skills.map(k=>`<label class="chip" style="cursor:pointer"><input type="checkbox" name="verify" value="${esc(k)}" checked> ${esc(skl(k))}</label>`).join("")}</div></div>
  <div class="f"><label for="fbText">${t("fbToStudent")}</label><textarea name="fb" id="fbText" required placeholder="${esc(t("fbPh"))}"></textarea></div>
  <div class="row" style="margin-bottom:12px"><button type="button" class="btn sm" data-act="aiFb" data-p="${pid}" data-s="${sid}">${ico("spark")} ${t("draftAI")}</button><span id="fbBusy"></span></div>
  <label class="row small nw" style="margin-bottom:16px;align-items:flex-start"><input type="checkbox" name="rec" checked style="width:18px;height:18px;flex:none"> ${esc(t("recCheck"))}</label>
  <div class="row sb"><button type="button" class="btn" data-act="close">${t("cancel")}</button><button class="btn pri">${t("saveEval")}</button></div></form>`)}
function excModal(sid,iid,role){const s=st(sid);
  modal(`<h2>${esc(t("excT",s.name))}</h2><p class="sub">${esc(t("excP"))}</p><div class="note" style="margin-bottom:12px">${t("readinessL")}: <b>${score(s)}</b> · ${esc(t("excScope",iid?tx(intern(iid).title):t("excAll")))}</div>
  <form data-form="exc" data-s="${sid}" data-i="${iid||""}" data-role="${role}"><div class="f"><label>${t("excCrit")}</label><select name="crit">${["exc_c1","exc_c2","exc_c3","exc_c4"].map(k=>`<option value="${k}">${esc(t(k))}</option>`).join("")}</select></div>
  <div class="f"><label>${t("excNote")}</label><textarea name="note" required></textarea></div><div class="row sb"><button type="button" class="btn" data-act="close">${t("cancel")}</button><button class="btn pri">${t("grantExc")}</button></div></form>`)}
function recommend(s,byName){s.recommendedBy=s.recommendedBy||D.cur.mentor;let n=0;
  if(eligible(s))D.internships.forEach(i=>{if((i.type||"internship")==="internship"&&facFit(s,i)&&eligibleFor(s,i)&&!i.apps.some(a=>a.sid===s.id)&&match(s,i)>=55){i.apps.push({sid:s.id,status:"recommended",date:TODAY});n++;notify("company:"+i.company,"n_recCompany",[byName,s.name,{ref:"i",id:i.id}])}});
  notify("student:"+s.id,"n_recommended",[byName]);return n}

/* ================= COMPANY ================= */
const myI=()=>D.internships.filter(i=>i.company===D.cur.company);
function pool(i){const ids=new Set(i.apps.map(a=>a.sid));return D.students.filter(s=>!ids.has(s.id)&&facFit(s,i)&&eligibleFor(s,i)).map(s=>({s,m:match(s,i)})).filter(x=>x.m>=50).sort((a,b)=>(!!b.s.recommendedBy-!!a.s.recommendedBy)||b.m-a.m).slice(0,8)}
function comDash(){const c=comp(D.cur.company),I=myI(),apps=I.flatMap(i=>i.apps);const cnt=k=>apps.filter(a=>a.status===k).length;
  chart("cFun",{type:"bar",data:{labels:[t("app_recommended"),t("app_applied"),t("app_interview"),t("app_accepted")],datasets:[{data:[cnt("recommended")+I.reduce((n,i)=>n+pool(i).length,0),cnt("applied"),cnt("interview"),cnt("accepted")],backgroundColor:[BL2,"#60a5fa",BL,NV],borderRadius:8}]},options:opt({indexAxis:"y",scales:{x:{ticks:{precision:0}}}})});
  const top=I.flatMap(i=>[...i.apps.filter(a=>a.status==="recommended").map(a=>({s:st(a.sid),m:match(st(a.sid),i),i})),...pool(i).slice(0,2).map(p=>({...p,i}))]).filter(x=>x.s).slice(0,5);
  return `<div class="ph"><div><h1>${esc(c.name)}</h1><p>${esc(t("cDashP",tx(c.industry)))}</p></div><button class="btn pri" data-act="go" data-p="cint">${ico("plus")} ${t("pubInternship")}</button></div>
  <div class="g g4">${[["ck1",I.length],["ck2",apps.length],["ck3",cnt("interview")],["ck4",cnt("accepted")]].map(k=>`<div class="kpi"><span>${t(k[0])}</span><b>${k[1]}</b></div>`).join("")}</div>
  <div class="g g2 mt"><div class="card"><h2>${t("funnelT")}</h2><p class="sub">${esc(t("funnelP"))}</p><div class="fig s"><canvas id="cFun"></canvas></div></div>
  <div class="card"><h2>${t("topRec")}</h2><div class="list">${top.map(({s,m,i})=>`<div class="row sb"><div class="row nw"><span class="av">${ini(s.name)}</span><div><b>${esc(s.name)}</b><div class="small muted">${esc(fac(s.faculty))} · ${esc(t("forX",tx(i.title)))}</div></div></div><span class="row nw"><b style="color:var(--ok)">${m}%</b><button class="btn sm" data-act="viewS" data-id="${s.id}">${t("portfolioL")}</button></span></div>`).join("")||`<div class="muted">${t("noEligible")}</div>`}</div></div></div>`}
function comInts(){const I=myI();
  return `<div class="ph"><div><h1>${t("nCInt")}</h1><p>${esc(t("cIntP"))}</p></div></div>
  <form class="card" data-form="internship"><h2>${t("pubInternship")}</h2><div class="g mt" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:0 14px">
  <div class="f"><label>${t("typeL")}</label><select name="type">${["internship","job","volunteer"].map(k=>`<option value="${k}">${esc(t(OPPT[k][0]))}</option>`).join("")}</select></div><div class="f"><label>${t("f_position")}</label><input name="title" required></div><div class="f"><label>${t("f_skills")}</label><input name="skills" required list="skillList3"><datalist id="skillList3">${Object.keys(SKILLS).map(k=>`<option value="${esc(skl(k))}">`).join("")}</datalist></div>
  <div class="f"><label>${t("f_min")}</label><input name="min" type="number" min="0" max="100" value="70"></div><div class="f"><label>${t("f_slots")}</label><input name="slots" type="number" min="1" value="2"></div>
  <div class="f"><label>${t("deadline")}</label><input name="deadline" type="date" value="2027-02-28" required></div><div class="f"><label>${t("f_location")}</label><input name="location" required></div><div class="f"><label>${t("f_durPay")}</label><input name="duration" required></div></div>
  <div class="f"><label>${t("f_facs")}</label>${combo({name:"facs",value:[],multi:true})}<span class="small muted">${t("f_facsHint")}</span></div>
  <div class="f"><label>${t("f_descElig")}</label><textarea name="desc" style="min-height:80px" required></textarea></div><button class="btn pri">${t("publish")}</button></form>
  <div class="g g2 mt">${I.map(i=>`<div class="card"><div class="row sb"><h3>${esc(tx(i.title))}</h3>${pill(daysTo(i.deadline)>=0?t("openL"):t("closedL"),daysTo(i.deadline)>=0?"ok":"bad")}</div><div class="small muted" style="margin:4px 0 10px">${esc(tx(i.location))} · ${esc(tx(i.duration))} · ${esc(t("minReady",i.minScore))}</div><div class="row">${chips(i.skills)}</div>
  <div class="small mt"><b>${t("suitableFac")}:</b> ${esc(i.faculties.length?i.faculties.map(fac).join(", "):t("allFac"))}</div><div class="row sb mt small"><span>${esc(t("candCount",i.apps.length,pool(i).length))}</span><button class="btn sm" data-act="cand" data-id="${i.id}">${t("reviewCand")}</button></div></div>`).join("")||`<div class="empty">${t("noNew")}</div>`}</div>`}
function comCand(){const I=myI();if(!I.length)return `<div class="empty">${t("noPipeline")}</div>`;if(!I.some(i=>i.id===S.cand))S.cand=I[0].id;const i=intern(S.cand);
  const row=(s,status)=>{const m=match(s,i),sc=score(s),ok=eligibleFor(s,i);return `<tr><td data-l="${esc(t("studentL"))}"><div class="row nw"><span class="av">${ini(s.name)}</span><div><b>${esc(s.name)}</b><div class="small muted">${esc(fac(s.faculty))} · ${esc(t("yearN",s.year))} · GPA ${gpaFmt(s.gpa)}</div></div></div></td>
  <td data-l="${esc(t("readinessL"))}" class="n">${pill(sc,scls(sc))}${ok?"":` ${pill(t("belowThr"),"warn")}`}${hasExc(s,i.id)?` ${pill(t("recException"),"warn")}`:""}</td><td data-l="${esc(t("matchL"))}" class="n"><b>${m}%</b></td>
  <td data-l="${esc(t("k_verified"))}">${s.verified.slice(0,3).map(v=>`<span class="chip v">✓ ${esc(skl(v))}</span>`).join(" ")||"—"}</td><td data-l="${esc(t("statusL"))}">${status?pill(t("app_"+status),APPC[status]):pill(t("newMatch"))}</td>
  <td data-l="${esc(t("actionL"))}"><div class="row"><button class="btn sm" data-act="viewS" data-id="${s.id}">${t("portfolioL")}</button>${!status||status==="recommended"||status==="applied"?(ok?`<button class="btn pri sm" data-act="cAct" data-k="interview" data-s="${s.id}">${t("invite")}</button>`:`<button class="btn sm" data-act="exc" data-s="${s.id}" data-i="${i.id}" title="${esc(t("belowThrHint"))}">${t("exceptionBtn")}</button>`):""}${status==="interview"?`<button class="btn pri sm" data-act="cAct" data-k="accepted" data-s="${s.id}">${t("acceptL")}</button><button class="btn sm danger" data-act="cAct" data-k="rejected" data-s="${s.id}">${t("rejectL")}</button>`:""}${status==="accepted"?`<button class="btn sm" data-act="cFb" data-s="${s.id}">${t("intFb")}</button>`:""}</div></td></tr>`};
  const head=`<thead><tr><th>${t("studentL")}</th><th>${t("readinessL")}</th><th>${t("matchL")}</th><th>${t("k_verified")}</th><th>${t("statusL")}</th><th></th></tr></thead>`;
  return `<div class="ph"><div><h1>${t("candT")}</h1><p>${esc(t("candP"))}</p></div><select class="inp" id="candSel" aria-label="${esc(t("positionL"))}" style="width:auto">${I.map(x=>`<option value="${x.id}" ${x.id===i.id?"selected":""}>${esc(tx(x.title))}</option>`).join("")}</select></div>
  <div class="card"><h2>${esc(t("pipelineOf",tx(i.title)))}</h2><div class="scroll mt"><table class="tbl stack">${head}<tbody>${i.apps.map(a=>st(a.sid)?row(st(a.sid),a.status):"").join("")||`<tr><td colspan="6" class="muted">${t("noPipeline")}</td></tr>`}</tbody></table></div></div>
  <div class="card mt"><h2>${t("recMatches")}</h2><p class="sub">${esc(t("recMatchesP",i.minScore))}</p><div class="scroll"><table class="tbl stack">${head}<tbody>${pool(i).map(p=>row(p.s,null)).join("")||`<tr><td colspan="6" class="muted">${t("noNew")}</td></tr>`}</tbody></table></div></div>`}
function comProf(){const c=comp(D.cur.company);return `<div class="ph"><div><h1>${t("nCProf")}</h1><p>${esc(t("cProfP"))}</p></div></div>
  <form class="card" data-form="company" style="max-width:760px"><div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:0 14px"><div class="f"><label>${t("c_name")}</label><input name="name" value="${esc(c.name)}" required></div><div class="f"><label>${t("c_ind")}</label><input name="industry" value="${esc(tx(c.industry))}"></div><div class="f"><label>${t("c_size")}</label><input name="size" value="${esc(c.size)}"></div><div class="f"><label>${t("c_site")}</label><input name="site" value="${esc(c.site)}"></div></div><div class="f"><label>${t("c_about")}</label><textarea name="about">${esc(tx(c.about))}</textarea></div><button class="btn pri">${t("save")}</button></form>`}
function studentModal(id){const s=st(id),sc=score(s);const lim=S.role==="company"&&!D.internships.some(i=>i.company===D.cur.company&&i.apps.some(a=>a.sid===s.id&&["interview","accepted"].includes(a.status)));const done=D.practice.filter(p=>member(p,s.id)?.status==="evaluated");
  modal(`<div class="row nw"><span class="av" style="width:56px;height:56px;font-size:18px">${ini(s.name)}</span><div style="flex:1"><h2>${esc(s.name)}</h2><div class="muted small">${esc(fac(s.faculty))} · ${esc(t("yearN",s.year))} ${lim?"":` · GPA ${gpaFmt(s.gpa)} · ${esc(s.email)}`}</div></div>${pill(t("readinessL")+" "+sc,scls(sc))}</div>${lim?`<div class="note mt small">🔒 ${esc(t("privacyNote"))}</div>`:""}
  <div class="row mt">${recBadge(s)}</div>${tx(s.goal)?`<p><b>${t("careerGoal")}:</b> ${esc(tx(s.goal))}</p>`:""}${tx(s.bio)?`<p class="muted">${esc(tx(s.bio))}</p>`:""}
  <h3 class="mt">${t("skillsT")}</h3><div class="row mt">${Object.entries(s.skills).map(([k,v])=>`<span class="chip ${s.verified.includes(k)?"v":""}">${s.verified.includes(k)?"✓ ":""}${esc(skl(k))} · ${v}/5</span>`).join("")}</div>
  <h3 class="mt">${t("skillProfile")}</h3><div class="list">${DIMS.map((d,i)=>`<div class="row sb small nw"><span style="flex:1">${esc(t(d))}</span><span style="width:40%">${bar(s.assessed?s.dims[i]:0)}</span><b>${s.assessed?s.dims[i]:"—"}</b></div>`).join("")}</div>
  <h3 class="mt">${t("portfolioL")}</h3><ul>${[...s.certs.map(c=>t("certsT")+": "+tx(c)),...s.projects.map(p=>t("projectsT")+": "+tx(p)),...done.map(p=>`${t("verifiedPractice")}: ${tx(p.title)} (${member(p,s.id).grade}/5)`)].map(x=>`<li>${esc(x)}</li>`).join("")||"<li>—</li>"}</ul>
  ${s.recommendedBy?`<p>★ ${esc(t("recBy",mentor(s.recommendedBy).name,dpt(mentor(s.recommendedBy).dept)))}</p>`:""}${(s.exceptions||[]).map(e=>`<div class="note warn" style="margin-bottom:8px"><b>${esc(t("recException"))}:</b> ${esc(t(e.crit))} — ${esc(e.note)} <span class="small muted">(${esc(e.by)}, ${fmtD(e.date)})</span></div>`).join("")}
  <div class="row sb mt"><span class="small muted">${esc(t("consentShared"))}</span><button class="btn" data-act="close">${t("close")}</button></div>`)}

/* ================= ADMIN ================= */
const admFilter=()=>D.students.filter(s=>(!S.f.afac||s.faculty===S.f.afac)&&(!S.f.ayear||s.year==S.f.ayear));
const needSupport=s=>!s.assessed||score(s)<45||s.lastActive>30;
function admDash(){const all=admFilter(),scs=all.map(score);const placed=D.internships.flatMap(i=>i.apps.filter(a=>a.status==="accepted"&&all.some(s=>s.id===a.sid))).length;
  const inPrac=new Set(D.practice.flatMap(p=>p.members.map(m=>m.sid))),prc=all.filter(s=>inPrac.has(s.id)||s.grades.length).length;const gp=all.filter(s=>validGpa(s.gpa)).map(s=>+s.gpa);
  const bins=[[0,20],[20,40],[40,60],[60,80],[80,101]].map(([a,b])=>scs.filter(v=>v>=a&&v<b).length);
  const gb=[[0,3],[3,3.5],[3.5,4],[4,4.5],[4.5,5.01]].map(([a,b])=>gp.filter(v=>v>=a&&v<b).length);
  const fk=Object.keys(FACULTIES),fav=fk.map(f=>Math.round(avg(D.students.filter(s=>s.faculty===f&&(!S.f.ayear||s.year==S.f.ayear)).map(score))));
  chart("cDist",{type:"bar",data:{labels:["0–19","20–39","40–59","60–79","80–100"],datasets:[{data:bins,backgroundColor:["#fca5a5","#fcd34d",BL2,"#60a5fa",BL],borderRadius:8}]},options:opt({scales:{y:{ticks:{precision:0}}}})});
  chart("cFac",{type:"bar",data:{labels:fk.map(fac),datasets:[{data:fav,backgroundColor:fk.map(f=>f===S.f.afac?NV:BL),borderRadius:6}]},options:opt({indexAxis:"y",scales:{x:{min:0,max:100},y:{ticks:{autoSkip:false,font:{size:11},callback:function(v){const l=this.getLabelForValue(v);return l.length>30?l.slice(0,28)+"…":l}}}}})});
  chart("cStage",{type:"doughnut",data:{labels:[0,1,2,3,4].map(i=>t("stg"+i)),datasets:[{data:[0,1,2,3,4].map(i=>all.filter(s=>stage(s)===i).length),backgroundColor:["#cbd5e1",BL2,"#60a5fa",BL,NV],borderWidth:0}]},options:opt({cutout:"62%",plugins:{legend:{display:true,position:"bottom"}}})});
  chart("cGpa",{type:"bar",data:{labels:["< 3.0","3.0–3.4","3.5–3.9","4.0–4.4","4.5–5.0"],datasets:[{data:gb,backgroundColor:BL,borderRadius:8}]},options:opt({scales:{y:{ticks:{precision:0}}}})});
  chart("cTrend",{type:"line",data:{labels:["m_sep","m_oct","m_nov","m_dec"].map(k=>t(k)),datasets:[{data:[0,1,2,3].map(j=>Math.round(avg(all.map(s=>s.history[j]?.v??score(s))))),borderColor:BL,backgroundColor:SKY,fill:true,tension:.35}]},options:opt({scales:{y:{min:0,max:100}}})});
  return `<div class="ph"><div><h1>${t("admT")}</h1><p>${esc(t("admP"))}</p></div><div class="row"><div style="width:min(100%,340px)">${combo({name:"afac",value:S.f.afac||"",all:true})}</div><select class="inp" data-f="ayear" style="width:auto" aria-label="${esc(t("studyYear"))}"><option value="">${t("allYears")}</option>${[1,2,3,4].map(y=>`<option value="${y}" ${S.f.ayear==y?"selected":""}>${esc(t("yearOrd",y))}</option>`).join("")}</select></div></div>
  <div class="g g4">${[["ak1",all.length,""],["ak2",Math.round(avg(scs))+"/100",""],["ak3",gp.length?avg(gp).toFixed(2)+"/5.0":"—",t("scale5")],["ak4",(all.length?Math.round(prc/all.length*100):0)+"%",""],["ak5",placed,""],["ak6",all.filter(needSupport).length,t("ak6s")]].map(k=>`<div class="kpi"><span>${t(k[0])}</span><b>${esc(k[1])}</b><small style="${k[0]==="ak6"?"color:var(--warn)":""}">${esc(k[2])}</small></div>`).join("")}</div>
  <div class="g g2 mt"><div class="card"><h2>${t("distT")}</h2><div class="fig"><canvas id="cDist"></canvas></div></div><div class="card"><h2>${t("gpaDistT")}</h2><div class="fig"><canvas id="cGpa"></canvas></div></div></div>
  <div class="card mt"><h2>${t("byFacT")}</h2><div class="fig t"><canvas id="cFac"></canvas></div></div>
  <div class="g g2 mt"><div class="card"><h2>${t("stageT")}</h2><div class="fig" style="height:300px"><canvas id="cStage"></canvas></div></div><div class="card"><h2>${t("trendT")}</h2><div class="fig" style="height:300px"><canvas id="cTrend"></canvas></div></div></div>
  ${needTable(all,8)}`}
function needTable(pool,n){const L=pool.filter(needSupport).map(s=>({s,sc:score(s)})).sort((a,b)=>a.sc-b.sc).slice(0,n);
  return `<div class="card mt"><h2>${t("supportT")}</h2><p class="sub">${esc(t("supportP"))}</p><div class="scroll"><table class="tbl stack"><thead><tr><th>${t("studentL")}</th><th>${t("facultyProgram")}</th><th>${t("studyYear")}</th><th>GPA</th><th>${t("readinessL")}</th><th>${t("lastActive")}</th><th>${t("reasonL")}</th><th></th></tr></thead><tbody>${L.map(({s,sc})=>`<tr><td data-l="${esc(t("studentL"))}"><b>${esc(s.name)}</b></td><td data-l="${esc(t("facultyProgram"))}">${esc(fac(s.faculty))}</td><td data-l="${esc(t("studyYear"))}" class="n">${s.year}</td><td data-l="GPA" class="n">${gpaFmt(s.gpa)}</td><td data-l="${esc(t("readinessL"))}" class="n">${pill(sc,scls(sc))}</td><td data-l="${esc(t("lastActive"))}">${esc(ago(s.lastActive))}</td><td data-l="${esc(t("reasonL"))}">${t(!s.assessed?"rs_noAsm":sc<45?"rs_low":"rs_idle")}</td><td data-l="${esc(t("actionL"))}"><button class="btn sm" data-act="nudge" data-id="${s.id}">${t("assignMentor")}</button></td></tr>`).join("")||`<tr><td colspan="8" class="muted">—</td></tr>`}</tbody></table></div></div>`}
function admStudents(){const q=(S.f.sq||"").toLowerCase();const L=admFilter().filter(s=>!q||(s.name+fac(s.faculty)).toLowerCase().includes(q)).map(s=>({s,sc:score(s)})).sort((a,b)=>b.sc-a.sc);
  return `<div class="ph"><div><h1>${t("nStudents")}</h1><p>${esc(t("stuP",D.students.length))}</p></div><div class="row"><input class="inp" id="sq" data-f="sq" value="${esc(S.f.sq||"")}" placeholder="${esc(t("search"))}" style="width:min(100%,220px)" aria-label="${esc(t("search"))}"><div style="width:min(100%,320px)">${combo({name:"afac",value:S.f.afac||"",all:true})}</div><select class="inp" data-f="ayear" style="width:auto" aria-label="${esc(t("studyYear"))}"><option value="">${t("allYears")}</option>${[1,2,3,4].map(y=>`<option value="${y}" ${S.f.ayear==y?"selected":""}>${esc(t("yearOrd",y))}</option>`).join("")}</select></div></div>
  <div class="card"><div class="scroll"><table class="tbl stack"><thead><tr><th>${t("studentL")}</th><th>${t("facultyProgram")}</th><th>${t("studyYear")}</th><th>GPA</th><th>${t("readinessL")}</th><th>${t("stageL")}</th><th>${t("practiceL")}</th><th></th></tr></thead><tbody>${L.slice(0,60).map(({s,sc})=>`<tr><td data-l="${esc(t("studentL"))}"><b>${esc(s.name)}</b></td><td data-l="${esc(t("facultyProgram"))}">${esc(fac(s.faculty))}</td><td data-l="${esc(t("studyYear"))}" class="n">${s.year}</td><td data-l="GPA" class="n">${gpaFmt(s.gpa)}${s.gpaLegacy?` ${pill(t("gpaLegacyShort"),"warn")}`:""}</td><td data-l="${esc(t("readinessL"))}" class="n">${pill(sc,scls(sc))}</td><td data-l="${esc(t("stageL"))}">${esc(t("stg"+stage(s)))}</td><td data-l="${esc(t("practiceL"))}" class="n">${D.practice.filter(p=>member(p,s.id)).length+s.grades.length}</td><td data-l="${esc(t("actionL"))}"><div class="row"><button class="btn sm" data-act="viewS" data-id="${s.id}">${t("profileBtn")}</button>${sc<70&&!genExc(s)?`<button class="btn sm" data-act="exc" data-s="${s.id}">${t("exceptionBtn")}</button>`:""}</div></td></tr>`).join("")||`<tr><td colspan="8" class="muted">${t("noMatch")}</td></tr>`}</tbody></table></div>${L.length>60?`<p class="small muted">${esc(t("showingN",60,L.length))}</p>`:""}</div>`}
function deptStats(){return [...new Set(D.mentors.map(m=>m.dept))].map(d=>{const P=D.practice.filter(p=>p.dept===d),M=P.flatMap(p=>p.members),E=M.filter(x=>x.status==="evaluated");return {d,mentors:D.mentors.filter(m=>m.dept===d).length,prac:P.length,students:M.length,done:M.length?Math.round(E.length/M.length*100):0,grade:E.length?avg(E.map(x=>x.grade)).toFixed(1):"—",rec:D.students.filter(s=>s.recommendedBy&&mentor(s.recommendedBy).dept===d).length}})}
function admDepts(){const L=deptStats();chart("cDept",{type:"bar",data:{labels:L.map(x=>dpt(x.d)),datasets:[{label:t("studentsEngaged"),data:L.map(x=>x.students),backgroundColor:BL,borderRadius:6},{label:t("rp5"),data:L.map(x=>x.prac),backgroundColor:BL2,borderRadius:6}]},options:opt({plugins:{legend:{display:true,position:"bottom"}},scales:{y:{ticks:{precision:0}}}})});
  return `<div class="ph"><div><h1>${t("deptT")}</h1><p>${esc(t("deptP"))}</p></div></div><div class="card"><div class="fig"><canvas id="cDept"></canvas></div></div>
  <div class="card mt"><div class="scroll"><table class="tbl stack"><thead><tr><th>${t("departmentL")}</th><th>${t("mentorsL")}</th><th>${t("rp5")}</th><th>${t("studentsEngaged")}</th><th>${t("completionL")}</th><th>${t("avgGrade")}</th><th>${t("recsL")}</th></tr></thead><tbody>${L.map(x=>`<tr><td data-l="${esc(t("departmentL"))}"><b>${esc(dpt(x.d))}</b></td><td data-l="${esc(t("mentorsL"))}" class="n">${x.mentors}</td><td data-l="${esc(t("rp5"))}" class="n">${x.prac}</td><td data-l="${esc(t("studentsEngaged"))}" class="n">${x.students}</td><td data-l="${esc(t("completionL"))}" style="min-width:120px">${bar(x.done)}<span class="small muted">${x.done}%</span></td><td data-l="${esc(t("avgGrade"))}" class="n">${x.grade}</td><td data-l="${esc(t("recsL"))}" class="n">${x.rec}</td></tr>`).join("")}</tbody></table></div></div>`}
function admManage(){return `<div class="ph"><div><h1>${t("nManage")}</h1><p>${esc(t("manP"))}</p></div></div>
  <div class="g g2"><div class="card"><h2>${t("employees")}</h2><div class="list">${D.mentors.map(m=>`<div class="row sb"><div class="row nw"><span class="av">${ini(m.name)}</span><div><b>${esc(m.name)}</b><div class="small muted">${esc(dpt(m.dept))} · ${esc(m.email)}</div></div></div><button class="btn sm danger" data-act="delM" data-id="${m.id}">${t("remove")}</button></div>`).join("")}</div>
  <form class="mt" data-form="mentor"><div class="f"><label>${t("fullName")}</label><input name="name" required></div><div class="f"><label>${t("departmentL")}</label><select name="dept">${Object.keys(DEPTS).map(d=>`<option value="${d}">${esc(dpt(d))}</option>`).join("")}</select></div><div class="f"><label>${t("email")}</label><input name="email" type="email"></div><button class="btn pri">${t("addEmp")}</button></form></div>
  <div class="card"><h2>${t("partners")}</h2><div class="list">${D.companies.map(c=>`<div class="row sb"><div class="row nw"><span class="av">${ini(c.name)}</span><div><b>${esc(c.name)}</b><div class="small muted">${esc(tx(c.industry))} · ${esc(t("internshipsN",D.internships.filter(i=>i.company===c.id).length))}</div></div></div><button class="btn sm danger" data-act="delC" data-id="${c.id}">${t("remove")}</button></div>`).join("")}</div>
  <form class="mt" data-form="partner"><div class="f"><label>${t("c_name")}</label><input name="name" required></div><div class="f"><label>${t("c_ind")}</label><input name="industry" required></div><button class="btn pri">${t("addPartner")}</button></form></div></div>`}
function admReports(){const all=D.students,gp=all.filter(s=>validGpa(s.gpa)).map(s=>+s.gpa);
  return `<div class="ph"><div><h1>${t("nReports")}</h1><p>${esc(t("repP"))}</p></div><div class="row"><button class="btn" data-act="csv">${t("copyCsv")}</button><button class="btn pri" data-act="aiIns">${ico("spark")} ${t("genIns")}</button></div></div>
  <div class="card"><h2>${t("semSummary")}</h2><div class="scroll"><table class="tbl"><tbody>${[["ak1",all.length],["rp1",all.filter(s=>s.assessed).length],["ak2",Math.round(avg(all.map(score)))+"/100"],["ak3",avg(gp).toFixed(2)+"/5.0"],["rp2",all.filter(s=>score(s)>=70).length],["rp3",all.filter(s=>s.recommendedBy).length],["rp4",all.reduce((n,s)=>n+(s.exceptions||[]).length,0)],["rp5",D.practice.length],["rp6",new Set(D.practice.flatMap(p=>p.members.map(m=>m.sid))).size],["stat3",D.companies.length],["rp7",D.internships.flatMap(i=>i.apps.filter(a=>a.status==="accepted")).length]].map(r=>`<tr><td>${esc(t(r[0]))}</td><td class="n"><b>${esc(r[1])}</b></td></tr>`).join("")}</tbody></table></div></div>
  <div class="card mt"><h2>${t("insT")}</h2><div id="insBox" class="muted" style="white-space:pre-wrap">${esc(t("insHint"))}</div></div>`}
async function aiIns(){const all=D.students;$("#insBox").innerHTML=loading("analysing");
  const byF=Object.keys(FACULTIES).map(f=>[f,Math.round(avg(all.filter(s=>s.faculty===f).map(score)))]).sort((a,b)=>a[1]-b[1]);
  const stats={students:all.length,avgReadiness:Math.round(avg(all.map(score))),eligible:all.filter(s=>score(s)>=70).length,needSupport:all.filter(needSupport).length,avgGpaOutOf5:+avg(all.filter(s=>validGpa(s.gpa)).map(s=>+s.gpa)).toFixed(2),byFaculty:Object.fromEntries(byF.map(([f,v])=>[FACULTIES[f][0],v])),departments:deptStats().map(d=>({...d,d:DEPTS[d.d]?.[0]}))};
  let r=null;if(AI)r=await ask(`Analytics advisor to the rector of Sarbon University (Uzbekistan). Aggregate platform statistics, no personal data: ${JSON.stringify(stats)}. Write 3 key findings with numbers and 3 concrete actions (who, what, by when). Plain text lines starting with "•", no markdown.`);
  $("#insBox").textContent=r||t("insSim",stats.avgReadiness,stats.eligible,fac(byF[0][0]),byF[0][1],stats.needSupport)}

/* ================= v4: helpers ================= */
const addM=(d,n)=>{const x=new Date(d+"T12:00:00");x.setMonth(x.getMonth()+n);return x.toISOString().slice(0,10)};
const addD=(d,n)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const MKEY=TODAY.slice(0,7);
const money=v=>"$"+(Math.round(v*100)/100).toLocaleString("en-US",{maximumFractionDigits:2});
const planOf=id=>D.plans.find(p=>p.id===id)||D.plans[1];
const uniById=id=>D.universities.find(u=>u.id===id);
const uni=()=>uniById(D.uniId);
const annualPrice=p=>Math.round(p.price*12*(1-D.annualDiscount/100)*100)/100;
const uniStudents=u=>u.id===D.uniId?D.students.length:u.students;
function effStatus(u){if(u.status==="cancelled")return"expired";if(u.status==="trial"&&daysTo(u.trialEnd)>=0)return"trial";
  if(!u.end||daysTo(u.end)<0)return"expired";return D.invoices.some(i=>i.uni===u.id&&i.status==="unpaid"&&daysTo(i.due)<0)?"due":"active"}
const STC={trial:"",active:"ok",due:"warn",expired:"bad"};
const mrrOf=u=>["active","due"].includes(effStatus(u))?(u.price||0):0;
function issue(u,plan,billing,amount,from,to,due,kind){const n=D.invoices.length+1;const inv={id:"INV-2026-"+String(n).padStart(4,"0"),uni:u.id,plan,billing,from,to,amount:Math.round(amount*100)/100,issued:TODAY,due,status:"unpaid",paid:null,kind:kind||"period"};D.invoices.unshift(inv);return inv}
const shuffle=a=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const lvlName=l=>t("lvl"+l);
const OPPT={internship:["typeInt","brief"],job:["typeJob","building"],volunteer:["typeVol","heart"]};
function freeBanner(){return `<div class="free"><span class="free-ic">${ico("gift",20)}</span><div><b>${esc(t("freeT"))}</b><div class="small">${esc(t("freeP"))}</div></div></div>`}

/* ================= AI TESTS (student) ================= */
function bankFor(prog){const P=QBANK[prog]||[];
  const ai=D.qbank.filter(x=>x.program===prog&&x.status==="approved"&&x.lang===lang);
  return {mcq:P.filter(q=>q.type!=="open").concat(QGENERIC).concat(ai.filter(x=>x.type==="mcq")),open:P.filter(q=>q.type==="open").concat(ai.filter(x=>x.type==="open"))}}
function startLevel(s){const L=(s.tests||[]).filter(x=>x.prog===s.faculty);if(L.length){const sc=L[L.length-1].score;return sc>=80?3:sc>=50?2:1}return s.year>=3?2:1}
async function genQuestions(s,level){const prev=(s.tests||[]).flatMap(x=>(x.items||[]).map(i=>tx(i.q))).slice(-12);
  const r=await askJSON(`You are a careful exam author at Sarbon University (Uzbekistan). Program: ${FACULTIES[s.faculty][0]}. Academic year: ${s.year} of 4. Student's current level: ${level} (1 beginner, 2 intermediate, 3 advanced). Write all question text in ${LNAME[lang]}.
Return JSON {"mcq":[{"level":1,"topic":{"en":"","ru":"","uz":""},"question":"","options":["","","",""],"answer":0,"explanation":""}],"open":[{"level":2,"topic":{"en":"","ru":"","uz":""},"task":"","key_points":["","","",""],"model_answer":""}]}.
Rules: exactly 9 mcq (3 per level) mixing knowledge, case and professional-scenario questions, and 1 open practical task or scenario. Each mcq has exactly 4 options and exactly one correct answer; the explanation says why it is correct and why the others are not. Questions must be factually correct, unambiguous, relevant to this program and year, free of trick wording and of country-specific legal details you are not certain about. Make them new and different from: ${JSON.stringify(prev)}.`);
  if(!r||!Array.isArray(r.mcq))return null;
  const mcq=r.mcq.filter(q=>q&&q.question&&Array.isArray(q.options)&&q.options.length===4&&q.answer>=0&&q.answer<=3&&q.explanation).map(q=>({id:uid("q"),src:"ai",type:"mcq",lvl:Math.min(3,Math.max(1,+q.level||2)),topic:q.topic,q:q.question,o:q.options,a:+q.answer,ex:q.explanation}));
  const open=(r.open||[]).filter(q=>q&&q.task).map(q=>({id:uid("q"),src:"ai",type:"open",lvl:+q.level||2,topic:q.topic,q:q.task,pts:(q.key_points||[]).map(l=>({l})),model:q.model_answer||""}));
  if(mcq.length<6)return null;
  mcq.concat(open).forEach(q=>D.qbank.unshift({...q,program:s.faculty,year:s.year,lang,status:"pending",date:TODAY}));D.qbank=D.qbank.slice(0,300);
  const b=bankFor(s.faculty);return {mcq,open:open.length?open:b.open}}
async function startTest(){const s=me();if(!s.faculty)return toast(t("facNotSet"));
  const level=startLevel(s);S.test={loading:true};render();
  const u=uni(),allow=planOf(u.plan).aiTests,used=(u.aiUsed||{})[MKEY]||0;let pool=null,src="bank",limited=false;
  if(AI){if(used<allow){pool=await genQuestions(s,level);if(pool){src="ai";u.aiUsed=u.aiUsed||{};u.aiUsed[MKEY]=used+1}}else limited=true}
  if(!pool)pool=bankFor(s.faculty);
  S.test={prog:s.faculty,year:s.year,level,startLevel:level,pool,src,limited,items:[],phase:"q"};nextItem();save();render();scrollTo({top:0})}
const NMCQ=4;
function nextItem(){const T=S.test,used=new Set(T.items.map(i=>i.ref));
  if(T.items.length<NMCQ){const c=T.pool.mcq.filter(q=>!used.has(q));const pick=c.filter(q=>q.lvl===T.level)[0]||c.sort((a,b)=>Math.abs(a.lvl-T.level)-Math.abs(b.lvl-T.level))[0];
    if(pick){const order=shuffle([0,1,2,3]);T.items.push({ref:pick,type:"mcq",lvl:pick.lvl,topic:pick.topic,q:pick.q,o:order.map(i=>pick.o[i]),a:order.indexOf(pick.a),ex:pick.ex,ans:null});T.phase="q";return}}
  const op=T.pool.open.filter(q=>!used.has(q));if(T.items.filter(i=>i.type==="open").length===0&&op.length){const pick=op.sort((a,b)=>Math.abs(a.lvl-T.level)-Math.abs(b.lvl-T.level))[0];T.items.push({ref:pick,type:"open",lvl:pick.lvl,topic:pick.topic,q:pick.q,pts:pick.pts,model:pick.model,ans:null});T.phase="q";return}
  finishTest()}
function answerMcq(i){const T=S.test,it=T.items[T.items.length-1];if(it.ans!==null)return;it.ans=i;it.ok=i===it.a;T.level=it.ok?Math.min(3,T.level+1):Math.max(1,T.level-1);T.phase="fb";render()}
async function answerOpen(txt){const T=S.test,it=T.items[T.items.length-1];it.ans=txt;T.phase="eval";render();
  let res=null;if(T.src==="ai"&&AI)res=await askJSON(`Evaluate a university student's answer (program: ${FACULTIES[T.prog][0]}, year ${T.year}). Task: ${tx(it.q)}. Key points expected: ${JSON.stringify((it.pts||[]).map(p=>tx(p.l)))}. Student answer: """${txt.slice(0,2000)}""". Be fair and supportive. JSON {"score":0-100,"feedback":"2-3 sentences","covered":[],"missing":[]}`);
  if(res&&typeof res.score==="number"){it.score=Math.max(0,Math.min(100,Math.round(res.score)));it.fb=res.feedback||"";it.covered=res.covered||[];it.missing=res.missing||[];it.fbLang=lang}
  else{const pts=it.pts||[];const hit=pts.filter(p=>p.r&&new RegExp(p.r,"i").test(txt));const words=txt.trim().split(/\s+/).length;
    it.score=pts.length?Math.round(Math.min(100,hit.length/pts.length*100*(words<8?.6:1))):Math.min(100,words*3);it.covered=hit.map(p=>p.l);it.missing=pts.filter(p=>!hit.includes(p)).map(p=>p.l);it.fb=null}
  it.ok=it.score>=60;T.phase="fb";render()}
function finishTest(){const T=S.test,s=me();let pts=0,max=0;T.items.forEach(i=>{if(i.type==="mcq"){max+=i.lvl;if(i.ok)pts+=i.lvl}else{max+=3;pts+=3*(i.score||0)/100}});
  const score=max?Math.round(pts/max*100):0;const weak=T.items.filter(i=>!i.ok).map(i=>i.topic);
  const rec={id:uid("t"),date:TODAY,prog:T.prog,year:T.year,src:T.src,score,level:T.level,weak,lang,items:T.items.map(i=>({type:i.type,lvl:i.lvl,topic:i.topic,q:i.q,o:i.o,a:i.a,ex:i.ex,ans:i.ans,ok:i.ok,score:i.score,fb:i.fb,fbLang:i.fbLang,covered:i.covered,missing:i.missing,model:i.model}))};
  s.tests=s.tests||[];s.tests.push(rec);
  if(s.assessed){s.dims[1]=Math.round(.6*s.dims[1]+.4*score)}bump(s);save();S.test={done:true,rec,prev:s.tests.length>1?s.tests[s.tests.length-2].score:null}}
function testsPage(){const s=me(),T=S.test;
  if(T&&T.loading)return `<div class="ph"><div><h1>${t("tstT")}</h1></div></div><div class="card ai-card" style="max-width:820px">${loading("tstGen")}<p class="small muted" style="margin-top:10px">${esc(t("tstGenP",fac(s.faculty),t("yearN",s.year)))}</p></div>`;
  if(T&&T.done)return testResult(T.rec,T.prev);
  if(T&&T.items)return testRunner();
  const L=s.tests||[],last=L[L.length-1];const wk={};L.forEach(x=>(x.weak||[]).forEach(w=>{const k=tx(w);wk[k]=(wk[k]||0)+1}));const weakTop=Object.entries(wk).sort((a,b)=>b[1]-a[1]).slice(0,6);
  if(L.length)chart("cTests",{type:"line",data:{labels:L.map(x=>fmtD(x.date)),datasets:[{data:L.map(x=>x.score),borderColor:BL,backgroundColor:SKY,fill:true,tension:.35,pointRadius:5}]},options:opt({scales:{y:{min:0,max:100}}})});
  const badges=[[L.length>=1,"bdg1","spark"],[L.some(x=>x.score>=80),"bdg2","star"],[L.length>=2&&L[L.length-1].score>L[L.length-2].score,"bdg3","chart"],[L.some(x=>x.level===3),"bdg4","uni"]];
  return `<div class="ph"><div><h1>${t("tstT")}</h1><p>${esc(t("tstP"))}</p></div><span class="aib">${esc(aiBadge())}</span></div>
  ${freeBanner()}
  <div class="g g2 mt"><div class="card ai-card"><span class="pill">${esc(fac(s.faculty))} · ${esc(t("yearN",s.year))}</span><h2 style="margin:12px 0 6px;font-size:24px">${t("tstNew")}</h2>
    <p class="muted" style="margin:0 0 14px">${esc(t("tstNewP",lvlName(startLevel(s))))}</p>
    <ul class="ticks">${["tstF1","tstF2","tstF3","tstF4"].map(k=>`<li>${esc(t(k))}</li>`).join("")}</ul>
    <button class="btn pri mt" data-act="tStart" ${s.faculty?"":"disabled"}>${ico("spark")} ${t("tstStart")}</button>${s.faculty?"":`<p class="err mt">${esc(t("facNotSet"))}</p>`}
    <p class="small muted" style="margin:12px 0 0">${esc(AI?t("tstSrcAi"):t("tstSrcBank"))}</p></div>
  <div class="card"><h2>${t("tstStats")}</h2><div class="g g3 mt" style="gap:10px">${[[L.length,"tstTaken"],[L.length?Math.round(avg(L.map(x=>x.score)))+"%":"—","tstAvg"],[last?lvlName(last.level):"—","tstLevel"]].map(k=>`<div class="note"><b style="font:800 22px var(--hd)">${esc(k[0])}</b><div class="small muted">${t(k[1])}</div></div>`).join("")}</div>
    ${L.length?`<div class="fig s mt"><canvas id="cTests"></canvas></div>`:`<div class="empty mt">${t("tstNone")}</div>`}
    <h3 class="mt">${t("badgesT")}</h3><div class="row mt">${badges.map(b=>`<span class="badge ${b[0]?"on":""}" title="${esc(t(b[1]))}">${ico(b[2],16)} ${esc(t(b[1]))}</span>`).join("")}</div></div></div>
  <div class="g g2 mt"><div class="card"><h2>${t("weakT")}</h2><p class="sub">${t("weakP")}</p>${weakTop.length?`<div class="list">${weakTop.map(([k,n])=>`<div class="row sb"><span>${esc(k)}</span>${pill("×"+n,"warn")}</div>`).join("")}</div>`:`<div class="muted">${t("noneYet")}</div>`}</div>
  <div class="card"><h2>${t("histT")}</h2>${L.length?`<div class="list">${[...L].reverse().map(x=>`<div class="row sb"><div><b>${fmtD(x.date)}</b> · ${esc(fac(x.prog))}<div class="small muted">${esc(lvlName(x.level))} · ${esc(x.src==="ai"?t("srcAi"):t("srcBank"))}</div></div><span class="row nw">${pill(x.score+"%",scls(x.score))}${x.items&&x.items.length?`<button class="btn sm" data-act="tReview" data-id="${x.id}">${t("review")}</button>`:""}</span></div>`).join("")}</div>`:`<div class="muted">${t("tstNone")}</div>`}</div></div>`}
function testRunner(){const T=S.test,it=T.items[T.items.length-1],n=T.items.length,total=NMCQ+1;
  let body="";
  if(it.type==="mcq"){body=`<div class="qopts">${it.o.map((o,i)=>{const st=it.ans===null?"":i===it.a?"ok":i===it.ans?"no":"";return `<button class="opt ${st}" data-act="tAns" data-i="${i}" ${it.ans!==null?"disabled":""}>${String.fromCharCode(65+i)}. ${esc(tx(o))}</button>`}).join("")}</div>
    ${it.ans!==null?`<div class="note ${it.ok?"":"warn"} mt"><b>${it.ok?"✓ "+t("correct"):"✗ "+t("incorrect")}</b><br>${esc(tx(it.ex))}</div>`:""}`}
  else{body=it.ans===null?`<form data-form="tOpen"><div class="f"><label for="tOpenIn">${t("yourAnswer")}</label><textarea id="tOpenIn" name="a" required style="min-height:150px" placeholder="${esc(t("openPh"))}"></textarea></div><button class="btn pri">${t("submitAns")}</button></form>`
    :T.phase==="eval"?loading("evaluating"):openFeedback(it)}
  return `<div class="ph"><div><h1>${t("tstT")}</h1><p>${esc(fac(T.prog))} · ${esc(t("yearN",T.year))} · ${esc(T.src==="ai"?t("srcAi"):t("srcBank"))}</p></div><button class="btn" data-act="tQuit">${t("tstQuit")}</button></div>
  ${T.limited?`<div class="note" style="margin-bottom:14px">${esc(t("tstLimited"))}</div>`:""}
  <div class="card ai-card" style="max-width:880px"><div class="steps">${Array.from({length:total},(_,i)=>`<span class="${i<n?"on":""}"></span>`).join("")}</div>
  <div class="row sb"><span class="pill">${esc(t("qOf",n,total))}</span><span class="row">${pill(lvlName(it.lvl),it.lvl===3?"navy":it.lvl===2?"":"ok")}<span class="chip">${esc(tx(it.topic))}</span><span class="chip">${esc(it.type==="mcq"?t("typeMcq"):t("typeOpen"))}</span></span></div>
  <h2 style="margin:16px 0;font-size:20px;line-height:1.35">${esc(tx(it.q))}</h2>${body}
  ${T.phase==="fb"?`<div class="row mt" style="justify-content:flex-end"><button class="btn pri" data-act="tNext">${n>=total?t("tstFinish"):t("next")} →</button></div>`:""}</div>`}
function openFeedback(it){return `<div class="note ${it.score>=60?"":"warn"}"><b>${t("scoreL")}: ${it.score}/100</b>${it.fb&&it.fbLang===lang?`<br>${esc(it.fb)}`:""}</div>
  ${(it.covered||[]).length?`<p class="small" style="margin:10px 0 4px"><b>${t("covered")}:</b> ${esc(it.covered.map(tx).join("; "))}</p>`:""}${(it.missing||[]).length?`<p class="small" style="margin:4px 0"><b>${t("missing")}:</b> ${esc(it.missing.map(tx).join("; "))}</p>`:""}
  ${it.model?`<details class="mt"><summary class="b" style="cursor:pointer">${t("modelAns")}</summary><p class="small">${esc(tx(it.model))}</p></details>`:""}`}
function testResult(rec,prev){const delta=prev===null?null:rec.score-prev;
  return `<div class="ph"><div><h1>${t("tstDone")}</h1><p>${esc(fac(rec.prog))} · ${esc(t("yearN",rec.year))} · ${fmtD(rec.date)}</p></div><div class="row"><button class="btn" data-act="tBack">${t("back")}</button><button class="btn pri" data-act="tStart">${t("tstAgain")}</button></div></div>
  <div class="card"><div class="row" style="gap:28px">${gauge(rec.score,"lite",160).split(esc(t("careerReadiness"))).join(esc(t("scoreL")))}<div style="flex:1;min-width:240px">
    <div class="row">${pill(t("levelReached")+": "+lvlName(rec.level),"navy")}${delta!==null?pill((delta>=0?"▲ +":"▼ ")+delta+" "+t("vsPrev"),delta>=0?"ok":"warn"):""}</div>
    <h3 class="mt">${t("weakT")}</h3><div class="row mt">${rec.weak.length?rec.weak.map(w=>`<span class="chip">${esc(tx(w))}</span>`).join(""):`<span class="muted">${t("noWeak")}</span>`}</div>
    <h3 class="mt">${t("studyRec")}</h3><ul>${(rec.weak.length?rec.weak:[]).slice(0,3).map(w=>`<li>${esc(t("studyTopic",tx(w)))}</li>`).join("")}<li>${esc(t("studyPractice"))}</li></ul>
    <p class="small muted">${esc(t("knowUpdated"))}</p></div></div></div>
  <div class="card mt"><h2>${t("reviewT")}</h2>${reviewList(rec)}</div>`}
function reviewList(rec){return `<div class="list">${rec.items.map((i,n)=>`<div><div class="row sb"><b>${n+1}. ${esc(tx(i.q))}</b>${i.type==="mcq"?pill(i.ok?t("correct"):t("incorrect"),i.ok?"ok":"bad"):pill((i.score||0)+"/100",scls(i.score||0))}</div>
  ${i.type==="mcq"?`<div class="small mt">${i.o.map((o,k)=>`<div style="${k===i.a?"color:var(--ok);font-weight:600":k===i.ans?"color:var(--bad)":""}">${String.fromCharCode(65+k)}. ${esc(tx(o))}${k===i.a?" ✓":k===i.ans?" ✗":""}</div>`).join("")}</div><p class="small muted" style="margin:6px 0 0">${esc(tx(i.ex))}</p>`:`<p class="small" style="margin:6px 0"><b>${t("yourAnswer")}:</b> ${esc(i.ans||"")}</p>${openFeedback(i)}`}</div>`).join("")}</div>`}

/* ================= QUESTION REVIEW (mentor + admin) ================= */
function qreview(){const f=S.f;const prog=f.qprog||"",st=f.qst||"";
  const L=D.qbank.filter(q=>(!prog||q.program===prog)&&(!st||q.status===st));const cnt=k=>D.qbank.filter(q=>q.status===k).length;
  const bankN=Object.values(QBANK).reduce((n,a)=>n+a.length,0)+QGENERIC.length;
  return `<div class="ph"><div><h1>${t("qrT")}</h1><p>${esc(t("qrP"))}</p></div><span class="aib">${esc(aiBadge())}</span></div>
  <div class="g g4">${[["qrPending",cnt("pending")],["qrApproved",cnt("approved")],["qrFlagged",cnt("flagged")],["qrBank",bankN]].map(k=>`<div class="kpi"><span>${t(k[0])}</span><b>${k[1]}</b></div>`).join("")}</div>
  <div class="card mt ai-card"><h2>${t("qrGenT")}</h2><p class="sub">${esc(t("qrGenP"))}</p><div class="row"><div style="width:min(100%,360px)">${combo({name:"qgen",value:f.qgen||"law"})}</div><select class="inp" data-f="qyear" style="width:auto" aria-label="${esc(t("studyYear"))}">${[1,2,3,4].map(y=>`<option value="${y}" ${(+f.qyear||2)===y?"selected":""}>${esc(t("yearOrd",y))}</option>`).join("")}</select><button class="btn pri" data-act="qGen">${ico("spark")} ${t("qrGenBtn")}</button></div><div id="qGenBox" class="mt"></div></div>
  <div class="row mt" style="margin-top:22px"><div style="width:min(100%,360px)">${combo({name:"qprog",value:prog,all:true})}</div><select class="inp" data-f="qst" style="width:auto" aria-label="${esc(t("statusL"))}"><option value="">${t("qrAll")}</option>${["pending","approved","flagged"].map(k=>`<option value="${k}" ${st===k?"selected":""}>${esc(t("qs_"+k))}</option>`).join("")}</select></div>
  <div class="g mt">${L.slice(0,40).map(q=>`<div class="card"><div class="row sb"><span class="row">${pill(t("qs_"+q.status),q.status==="approved"?"ok":q.status==="flagged"?"bad":"warn")}<span class="chip">${esc(fac(q.program))}</span><span class="chip">${esc(t("yearN",q.year))}</span><span class="chip">${esc(lvlName(q.lvl))}</span><span class="chip">${esc(q.lang.toUpperCase())}</span></span><span class="small muted">${fmtD(q.date)}</span></div>
    <h3 style="margin:12px 0 8px">${esc(tx(q.q))}</h3><div class="small muted" style="margin-bottom:6px">${esc(tx(q.topic))} · ${esc(q.type==="mcq"?t("typeMcq"):t("typeOpen"))}</div>
    ${q.type==="mcq"?`<div class="small">${q.o.map((o,k)=>`<div style="${k===q.a?"color:var(--ok);font-weight:600":""}">${String.fromCharCode(65+k)}. ${esc(o)}${k===q.a?" ✓":""}</div>`).join("")}</div><p class="small muted">${esc(q.ex)}</p>`:`<p class="small"><b>${t("keyPoints")}:</b> ${esc((q.pts||[]).map(p=>tx(p.l)).join("; "))}</p>`}
    <div class="row"><button class="btn sm pri" data-act="qSet" data-id="${q.id}" data-k="approved" ${q.status==="approved"?"disabled":""}>${t("approve")}</button><button class="btn sm danger" data-act="qSet" data-id="${q.id}" data-k="flagged" ${q.status==="flagged"?"disabled":""}>${t("flag")}</button></div></div>`).join("")||`<div class="empty">${t("qrEmpty")}</div>`}</div>`}

/* ================= BUSINESS ANALYTICS (university admin) ================= */
function bizPage(){const tab=S.f.btab||"stu",all=admFilter(),f=S.f;
  const tabs=`<div class="seg" role="tablist" style="margin-bottom:18px">${[["stu","btStu"],["car","btCar"],["uni","btUni"]].map(([k,l])=>`<button data-act="btab" data-k="${k}" aria-pressed="${tab===k}">${t(l)}</button>`).join("")}</div>`;
  const filters=`<div class="row"><div style="width:min(100%,340px)">${combo({name:"afac",value:f.afac||"",all:true})}</div><select class="inp" data-f="ayear" style="width:auto" aria-label="${esc(t("studyYear"))}"><option value="">${t("allYears")}</option>${[1,2,3,4].map(y=>`<option value="${y}" ${f.ayear==y?"selected":""}>${esc(t("yearOrd",y))}</option>`).join("")}</select><button class="btn" data-act="bizCsv">${t("exportCsv")}</button></div>`;
  let body="";const fk=Object.keys(FACULTIES);
  const lastTest=s=>(s.tests||[]).length?s.tests[s.tests.length-1].score:null;const tsc=all.map(lastTest).filter(v=>v!==null);
  if(tab==="stu"){const gp=all.filter(s=>validGpa(s.gpa)).map(s=>+s.gpa);const act=all.filter(s=>s.lastActive<=30).length;
    const wk={};all.forEach(s=>(s.tests||[]).forEach(x=>(x.weak||[]).forEach(w=>{const k=tx(w);wk[k]=(wk[k]||0)+1})));const wkTop=Object.entries(wk).sort((a,b)=>b[1]-a[1]).slice(0,8);
    const gs={};all.forEach(s=>Object.entries(s.skills||{}).forEach(([k,v])=>{if(v<=2)gs[k]=(gs[k]||0)+1}));const gsTop=Object.entries(gs).sort((a,b)=>b[1]-a[1]).slice(0,8);
    chart("bFac",{type:"bar",data:{labels:fk.map(fac),datasets:[{data:fk.map(k=>all.filter(s=>s.faculty===k).length),backgroundColor:BL,borderRadius:6}]},options:opt({indexAxis:"y",scales:{x:{ticks:{precision:0}},y:{ticks:{autoSkip:false,font:{size:11},callback:function(v){const l=this.getLabelForValue(v);return l.length>30?l.slice(0,28)+"…":l}}}}})});
    chart("bYear",{type:"bar",data:{labels:[1,2,3,4].map(y=>t("yearN",y)),datasets:[{data:[1,2,3,4].map(y=>all.filter(s=>s.year===y).length),backgroundColor:[BL2,"#a78bfa",BL,NV],borderRadius:8}]},options:opt({scales:{y:{ticks:{precision:0}}}})});
    chart("bProg",{type:"line",data:{labels:["m_sep","m_oct","m_nov","m_dec"].map(k=>t(k)),datasets:[{label:t("ak2"),data:[0,1,2,3].map(j=>Math.round(avg(all.map(s=>s.history[j]?.v??score(s))))),borderColor:BL,backgroundColor:SKY,fill:true,tension:.35},{label:t("bAvgTest"),data:["2026-09","2026-10","2026-11","2026-12"].map(m=>{const v=all.flatMap(s=>(s.tests||[]).filter(x=>x.date.slice(0,7)<=m).slice(-1).map(x=>x.score));return v.length?Math.round(avg(v)):null}),borderColor:"#f59e0b",tension:.35}]},options:opt({plugins:{legend:{display:true,position:"bottom"}},scales:{y:{min:0,max:100}}})});
    chart("bGaps",{type:"bar",data:{labels:wkTop.map(x=>x[0].length>34?x[0].slice(0,32)+"…":x[0]),datasets:[{data:wkTop.map(x=>x[1]),backgroundColor:"#f59e0b",borderRadius:6}]},options:opt({indexAxis:"y",scales:{x:{ticks:{precision:0}}}})});
    body=`<div class="g g4">${[["ak1",all.length],["bActive",act],["ak3",gp.length?avg(gp).toFixed(2)+"/5.0":"—"],["bAvgTest",tsc.length?Math.round(avg(tsc))+"%":"—"]].map(k=>`<div class="kpi"><span>${t(k[0])}</span><b>${esc(k[1])}</b></div>`).join("")}</div>
    <div class="g g2 mt"><div class="card"><h2>${t("bByFac")}</h2><div class="fig t"><canvas id="bFac"></canvas></div></div><div class="g"><div class="card"><h2>${t("bByYear")}</h2><div class="fig s"><canvas id="bYear"></canvas></div></div><div class="card"><h2>${t("bProgT")}</h2><div class="fig s"><canvas id="bProg"></canvas></div></div></div></div>
    <div class="g g2 mt"><div class="card"><h2>${t("bGapsT")}</h2><p class="sub">${t("bGapsP")}</p>${wkTop.length?`<div class="fig"><canvas id="bGaps"></canvas></div>`:`<div class="muted">${t("noneYet")}</div>`}</div>
    <div class="card"><h2>${t("bSkillsImp")}</h2><div class="list">${gsTop.map(([k,n])=>`<div class="row sb"><span>${esc(skl(k))}</span><span class="row nw"><span style="width:120px">${bar(n/Math.max(1,gsTop[0][1])*100)}</span><b>${n}</b></span></div>`).join("")}</div></div></div>`}
  if(tab==="car"){const O=D.internships,apps=O.flatMap(i=>i.apps);const ids=new Set(all.map(s=>s.id));const appS=new Set(apps.filter(a=>ids.has(a.sid)).map(a=>a.sid));const placed=apps.filter(a=>a.status==="accepted"&&ids.has(a.sid)).length;
    const ints={};all.forEach(s=>(s.interests||[]).forEach(k=>ints[k]=(ints[k]||0)+1));const intTop=Object.entries(ints).sort((a,b)=>b[1]-a[1]).slice(0,8);
    const dem={};O.forEach(i=>i.skills.forEach(k=>dem[k]=(dem[k]||0)+1));const demTop=Object.entries(dem).sort((a,b)=>b[1]-a[1]).slice(0,10);
    chart("bInt",{type:"bar",data:{labels:intTop.map(x=>tx(INTERESTS[x[0]])),datasets:[{data:intTop.map(x=>x[1]),backgroundColor:BL,borderRadius:6}]},options:opt({indexAxis:"y",scales:{x:{ticks:{precision:0}}}})});
    chart("bDem",{type:"bar",data:{labels:demTop.map(x=>skl(x[0])),datasets:[{data:demTop.map(x=>x[1]),backgroundColor:"#a78bfa",borderRadius:6}]},options:opt({indexAxis:"y",scales:{x:{ticks:{precision:0}}}})});
    chart("bApp",{type:"doughnut",data:{labels:["recommended","applied","interview","accepted","rejected"].map(k=>t("app_"+k)),datasets:[{data:["recommended","applied","interview","accepted","rejected"].map(k=>apps.filter(a=>a.status===k&&ids.has(a.sid)).length),backgroundColor:[BL2,"#a78bfa",BL,NV,"#fca5a5"],borderWidth:0}]},options:opt({cutout:"62%",plugins:{legend:{display:true,position:"bottom"}}})});
    body=`<div class="g g4">${[["bOpps",O.length,`${O.filter(o=>o.type==="internship").length} · ${O.filter(o=>o.type==="job").length} · ${O.filter(o=>o.type==="volunteer").length}`],["bApplicants",appS.size,""],["bPlaced",placed,t("bVerified")],["bEmployers",D.companies.length,""]].map(k=>`<div class="kpi"><span>${t(k[0])}</span><b>${esc(k[1])}</b><small>${esc(k[2])}</small></div>`).join("")}</div>
    <p class="small muted">${esc(t("bOppsHint"))}</p>
    <div class="g g2 mt"><div class="card"><h2>${t("bFields")}</h2><div class="fig"><canvas id="bInt"></canvas></div></div><div class="card"><h2>${t("bDemand")}</h2><div class="fig"><canvas id="bDem"></canvas></div></div></div>
    <div class="g g2 mt"><div class="card"><h2>${t("bAppsT")}</h2><div class="fig" style="height:300px"><canvas id="bApp"></canvas></div></div>
    <div class="card"><h2>${t("bByType")}</h2><div class="scroll"><table class="tbl"><thead><tr><th>${t("typeL")}</th><th class="n">${t("bOpps")}</th><th class="n">${t("positions")}</th><th class="n">${t("bApplicants")}</th></tr></thead><tbody>${["internship","job","volunteer"].map(k=>{const L=O.filter(o=>o.type===k);return `<tr><td>${esc(t(OPPT[k][0]))}</td><td class="n">${L.length}</td><td class="n">${L.reduce((n,o)=>n+o.slots,0)}</td><td class="n">${L.reduce((n,o)=>n+o.apps.length,0)}</td></tr>`}).join("")}</tbody></table></div></div></div>`}
  if(tab==="uni"){const months=["2026-07","2026-08","2026-09","2026-10","2026-11","2026-12"];const ML=m=>MON[lang][+m.slice(5)-1];
    chart("bAct",{type:"line",data:{labels:months.map(ML),datasets:[{label:t("bTests"),data:months.map(m=>all.reduce((n,s)=>n+(s.tests||[]).filter(x=>x.date.startsWith(m)).length,0)),borderColor:BL,backgroundColor:SKY,fill:true,tension:.35},{label:t("bAsm"),data:months.map(m=>all.filter(s=>(s.asmDate||"").startsWith(m)).length),borderColor:"#f59e0b",tension:.35}]},options:opt({plugins:{legend:{display:true,position:"bottom"}},scales:{y:{ticks:{precision:0}}}})});
    const rows=fk.map(k=>{const L=all.filter(s=>s.faculty===k);const ts=L.map(lastTest).filter(v=>v!==null);return {k,n:L.length,rd:L.length?Math.round(avg(L.map(score))):0,gpa:L.length?avg(L.filter(s=>validGpa(s.gpa)).map(s=>+s.gpa)).toFixed(2):"—",ts:ts.length?Math.round(avg(ts)):"—",asm:L.length?Math.round(L.filter(s=>s.assessed).length/L.length*100):0,pl:D.internships.flatMap(i=>i.apps).filter(a=>a.status==="accepted"&&L.some(s=>s.id===a.sid)).length}}).filter(r=>r.n);
    const comp=all.length?Math.round(all.filter(s=>s.assessed).length/all.length*100):0,tcomp=all.length?Math.round(all.filter(s=>(s.tests||[]).length).length/all.length*100):0;
    const per=S.f.bper||"month";const inP=d=>per==="month"?d.startsWith(MKEY):d.startsWith(TODAY.slice(0,4));
    const rep=[["bRepTests",all.reduce((n,s)=>n+(s.tests||[]).filter(x=>inP(x.date)).length,0)],["bRepAsm",all.filter(s=>inP(s.asmDate||"")).length],["bRepApps",D.internships.flatMap(i=>i.apps).filter(a=>inP(a.date||"")).length],["bRepPlaced",D.internships.flatMap(i=>i.apps).filter(a=>a.status==="accepted").length],["ak2",Math.round(avg(all.map(score)))+"/100"]];
    body=`<div class="g g4">${[["bAsmRate",comp+"%"],["bTestRate",tcomp+"%"],["ak2",Math.round(avg(all.map(score)))+"/100"],["bAvgTest",tsc.length?Math.round(avg(tsc))+"%":"—"]].map(k=>`<div class="kpi"><span>${t(k[0])}</span><b>${esc(k[1])}</b></div>`).join("")}</div>
    <div class="g g2 mt"><div class="card"><h2>${t("bActT")}</h2><div class="fig"><canvas id="bAct"></canvas></div></div>
    <div class="card"><div class="row sb"><h2>${t("bRepT")}</h2><div class="seg"><button data-act="bper" data-k="month" aria-pressed="${per==="month"}">${t("perMonth")}</button><button data-act="bper" data-k="year" aria-pressed="${per==="year"}">${t("perYear")}</button></div></div>
      <table class="tbl mt"><tbody>${rep.map(r=>`<tr><td>${esc(t(r[0]))}</td><td class="n"><b>${esc(r[1])}</b></td></tr>`).join("")}</tbody></table><button class="btn mt" data-act="bizCsv">${t("exportCsv")}</button></div></div>
    <div class="card mt"><h2>${t("bCompare")}</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>${t("facultyProgram")}</th><th class="n">${t("nStudents")}</th><th class="n">${t("ak2")}</th><th class="n">GPA</th><th class="n">${t("bAvgTest")}</th><th class="n">${t("bAsmRate")}</th><th class="n">${t("bPlaced")}</th></tr></thead><tbody>${rows.map(r=>`<tr><td data-l="${esc(t("facultyProgram"))}"><b>${esc(fac(r.k))}</b></td><td data-l="${esc(t("nStudents"))}" class="n">${r.n}</td><td data-l="${esc(t("ak2"))}" class="n">${pill(r.rd,scls(r.rd))}</td><td data-l="GPA" class="n">${r.gpa}${r.gpa!=="—"?"/5.0":""}</td><td data-l="${esc(t("bAvgTest"))}" class="n">${r.ts}${r.ts!=="—"?"%":""}</td><td data-l="${esc(t("bAsmRate"))}" class="n">${r.asm}%</td><td data-l="${esc(t("bPlaced"))}" class="n">${r.pl}</td></tr>`).join("")}</tbody></table></div></div>`}
  return `<div class="ph"><div><h1>${t("bizT")}</h1><p>${esc(t("bizP"))}</p></div>${filters}</div>${pill("🔒 "+t("confidential"),"navy")}<div class="mt">${tabs}</div>${body}`}
function bizCsv(){const all=admFilter();const rows=[["Program","Students","Avg readiness","Avg GPA (max 5.0)","Avg AI test %","Assessment completion %","Placements"],...Object.keys(FACULTIES).map(k=>{const L=all.filter(s=>s.faculty===k);if(!L.length)return null;const ts=L.map(s=>(s.tests||[]).slice(-1)[0]?.score).filter(v=>v!=null);return [FACULTIES[k][0],L.length,Math.round(avg(L.map(score))),avg(L.filter(s=>validGpa(s.gpa)).map(s=>+s.gpa)).toFixed(2),ts.length?Math.round(avg(ts)):"",Math.round(L.filter(s=>s.assessed).length/L.length*100),D.internships.flatMap(i=>i.apps).filter(a=>a.status==="accepted"&&L.some(s=>s.id===a.sid)).length]}).filter(Boolean)];
  return rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n")}

/* ================= SUBSCRIPTION (university admin) ================= */
const FEAT={starter:["f_s1","f_s2","f_s3","f_s4","f_s5","f_s6","f_s7"],professional:["f_p0","f_p1","f_p2","f_p3","f_p4","f_p5","f_p6","f_p7"],enterprise:["f_e0","f_e1","f_e2","f_e3","f_e4","f_e5","f_e6"]};
function billingPage(){const u=uni(),st=effStatus(u),cur=planOf(u.plan),bill=S.f.bill||u.billing||"monthly",used=uniStudents(u),ai=(u.aiUsed||{})[MKEY]||0;
  const inv=D.invoices.filter(i=>i.uni===u.id);const tdays=u.status==="trial"?Math.max(0,daysTo(u.trialEnd)):0;
  return `<div class="ph"><div><h1>${t("billT")}</h1><p>${esc(t("billP"))}</p></div>${pill("🔒 "+t("confidential"),"navy")}</div>
  <div class="note" style="margin-bottom:18px">${esc(t("noPayNote"))}</div>
  <div class="g g2"><div class="card"><div class="row sb"><h2>${t("curSub")}</h2>${pill(t("ss_"+st),STC[st])}</div>
    <div class="g mt" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px">
    ${[["planL",t("plan_"+cur.id)],["billCycle",u.billing?t("bill_"+u.billing):"—"],["startL",u.start?fmtD(u.start)+" "+u.start.slice(0,4):"—"],["endL",u.end?fmtD(u.end)+" "+u.end.slice(0,4):"—"]].map(k=>`<div class="note"><span class="small muted">${t(k[0])}</span><br><b>${esc(k[1])}</b></div>`).join("")}</div>
    ${u.status==="trial"?`<div class="note warn mt">${esc(t("trialLeft",tdays,fmtD(u.trialEnd)))}</div>`:""}${u.pendingPlan?`<div class="note mt">${esc(t("pendingDown",t("plan_"+u.pendingPlan.plan),fmtD(u.end)))}</div>`:""}
    <div class="mt"><div class="row sb small"><b>${t("capacity")}</b><span>${used} / ${cur.students.toLocaleString("en-US")} · ${esc(t("remainingN",Math.max(0,cur.students-used)))}</span></div>${bar(used/cur.students*100)}</div>
    <div class="mt"><div class="row sb small"><b>${t("aiAllow")}</b><span>${ai} / ${cur.aiTests.toLocaleString("en-US")}</span></div>${bar(ai/cur.aiTests*100)}</div>
    ${st==="active"||st==="due"?`<button class="btn mt" data-act="renew">${t("renewNow")}</button>`:""}</div>
  <div class="card"><h2>${t("invT")}</h2>${inv.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>№</th><th>${t("periodL")}</th><th class="n">${t("amountL")}</th><th>${t("dueL")}</th><th>${t("statusL")}</th><th></th></tr></thead><tbody>${inv.map(i=>`<tr><td data-l="№"><b>${i.id}</b><div class="small muted">${esc(t("plan_"+i.plan))} · ${esc(t("bill_"+i.billing))}${i.kind==="proration"?" · "+esc(t("proration")):""}</div></td><td data-l="${esc(t("periodL"))}">${fmtD(i.from)} – ${fmtD(i.to)}</td><td data-l="${esc(t("amountL"))}" class="n">${money(i.amount)}</td><td data-l="${esc(t("dueL"))}">${fmtD(i.due)}</td><td data-l="${esc(t("statusL"))}">${i.status==="paid"?pill(t("paid")+" "+fmtD(i.paid),"ok"):pill(daysTo(i.due)<0?t("overdue"):t("unpaid"),daysTo(i.due)<0?"bad":"warn")}</td><td data-l="${esc(t("actionL"))}">${i.status==="unpaid"?`<button class="btn sm" data-act="payInv" data-id="${i.id}">${t("recordPay")}</button>`:""}</td></tr>`).join("")}</tbody></table></div>`:`<div class="empty">${t("noInv")}</div>`}</div></div>
  <div class="row sb mt" style="margin-top:28px"><h2>${t("plansT")}</h2><div class="seg"><button data-act="bill" data-k="monthly" aria-pressed="${bill==="monthly"}">${t("bill_monthly")}</button><button data-act="bill" data-k="annual" aria-pressed="${bill==="annual"}">${t("bill_annual")} · −${D.annualDiscount}%</button></div></div>
  <div class="g g3 mt">${D.plans.map(p=>{const isCur=p.id===u.plan&&u.billing===bill&&st!=="expired"&&st!=="trial";const tooSmall=used>p.students;const price=bill==="annual"?annualPrice(p):p.price;
    return `<div class="card plan ${p.id==="professional"?"hl":""}">${p.id==="professional"?`<span class="pill navy" style="position:absolute;top:-12px;right:18px">${t("popular")}</span>`:""}<h3>${t("plan_"+p.id)}</h3><div class="price">${money(price)}<span>/${bill==="annual"?t("perYr"):t("perMo")}</span></div>${bill==="annual"?`<div class="small muted">≈ ${money(price/12)} / ${t("perMo")} · ${esc(t("saveX",money(p.price*12-price)))}</div>`:`<div class="small muted">${esc(t("annualIs",money(annualPrice(p))))}</div>`}
    <div class="note mt small"><b>${t("upToStudents",p.students.toLocaleString("en-US"))}</b><br>${esc(t("aiTestsMo",p.aiTests.toLocaleString("en-US")))}</div>
    <ul class="ticks mt">${FEAT[p.id].map(k=>`<li>${esc(t(k))}</li>`).join("")}</ul>
    ${isCur?pill(t("curPlan"),"ok"):`<button class="btn ${p.id==="professional"?"pri":""}" style="width:100%" data-act="pickPlan" data-id="${p.id}" data-bill="${bill}" ${tooSmall?"disabled":""}>${t(st==="trial"||st==="expired"?"choosePlan":p.price>cur.price?"upgrade":p.price<cur.price?"downgrade":"switchBill")}</button>${tooSmall?`<p class="small err">${esc(t("tooSmall",used))}</p>`:""}`}</div>`}).join("")}</div>
  <p class="small muted mt">${esc(t("pricesNote"))}</p>`}
function planQuote(pid,bill){const u=uni(),p=planOf(pid),st=effStatus(u),price=bill==="annual"?annualPrice(p):p.price,months=bill==="annual"?12:1;
  if(st==="trial")return {kind:"scheduled",amount:price,from:u.trialEnd,to:addD(addM(u.trialEnd,months),-1),due:u.trialEnd};
  if(st==="expired")return {kind:"start",amount:price,from:TODAY,to:addD(addM(TODAY,months),-1),due:addD(TODAY,7)};
  const newM=bill==="annual"?price/12:price;const diff=newM-(u.price||0);
  if(diff>0){const days=Math.max(0,daysTo(u.end));return {kind:"upgrade",amount:Math.round(diff*days/30*100)/100,from:TODAY,to:u.end,due:addD(TODAY,7),days}}
  return {kind:"downgrade",amount:0,from:addD(u.end,1),to:addD(addM(addD(u.end,1),months),-1),due:addD(u.end,1)}}
function applyPlan(pid,bill){const u=uni(),p=planOf(pid),q=planQuote(pid,bill),price=bill==="annual"?annualPrice(p):p.price;
  if(q.kind==="scheduled"){u.plan=pid;u.billing=bill;u.start=q.from;u.end=q.to;u.price=bill==="annual"?price/12:price;issue(u,pid,bill,q.amount,q.from,q.to,q.due)}
  else if(q.kind==="start"){Object.assign(u,{status:"active",plan:pid,billing:bill,start:q.from,end:q.to,price:bill==="annual"?price/12:price});issue(u,pid,bill,q.amount,q.from,q.to,q.due)}
  else if(q.kind==="upgrade"){if(q.amount>0)issue(u,pid,bill,q.amount,q.from,q.to,q.due,"proration");Object.assign(u,{plan:pid,billing:bill,price:bill==="annual"?price/12:price,pendingPlan:null})}
  else u.pendingPlan={plan:pid,billing:bill};
  return q.kind}
function renew(){const u=uni(),pp=u.pendingPlan||{plan:u.plan,billing:u.billing},p=planOf(pp.plan),months=pp.billing==="annual"?12:1,price=pp.billing==="annual"?annualPrice(p):p.price;
  const from=addD(u.end,1),to=addD(addM(from,months),-1);issue(u,pp.plan,pp.billing,price,from,to,from);Object.assign(u,{plan:pp.plan,billing:pp.billing,end:to,price:pp.billing==="annual"?price/12:price,pendingPlan:null,renewals:(u.renewals||0)+1})}

/* ================= PLATFORM OWNER ================= */
const OMONTHS=["2026-07","2026-08","2026-09","2026-10","2026-11","2026-12"];
function ownStats(){const U=D.universities;const st=U.map(effStatus);const mrr=U.reduce((n,u)=>n+mrrOf(u),0);
  const recv=m=>D.invoices.filter(i=>i.status==="paid"&&(i.paid||"").startsWith(m)).reduce((n,i)=>n+i.amount,0);
  const exp=(m,c)=>D.expenses.filter(e=>e.month===m&&(!c||e.cat===c)).reduce((n,e)=>n+e.amount,0);
  const contracted=m=>U.filter(u=>u.start&&u.start.slice(0,7)<=m&&u.end&&u.end.slice(0,7)>=m).reduce((n,u)=>n+(u.price||0),0);
  const renewed=U.reduce((n,u)=>n+(u.renewals||0),0),churned=U.filter(u=>u.churned).length;
  const rev6=OMONTHS.reduce((n,m)=>n+recv(m),0),ai6=OMONTHS.reduce((n,m)=>n+exp(m,"ai"),0),host6=OMONTHS.reduce((n,m)=>n+exp(m,"hosting"),0),opex6=OMONTHS.reduce((n,m)=>n+exp(m,"salaries")+exp(m,"marketing")+exp(m,"other"),0);
  const unpaid=D.invoices.filter(i=>i.status==="unpaid").reduce((n,i)=>n+i.amount,0);
  return {U,st,mrr,recv,exp,contracted,renewRate:renewed+churned?Math.round(renewed/(renewed+churned)*100):null,rev6,ai6,host6,opex6,gross6:rev6-ai6-host6,unpaid}}
function ownDash(){const S6=ownStats(),{U,st}=S6;const cnt=k=>st.filter(x=>x===k).length;const ML=m=>MON[lang][+m.slice(5)-1];
  const byPlan=D.plans.map(p=>U.filter(u=>u.plan===p.id).reduce((n,u)=>n+mrrOf(u),0));
  chart("oPlan",{type:"doughnut",data:{labels:D.plans.map(p=>t("plan_"+p.id)),datasets:[{data:byPlan,backgroundColor:[BL2,BL,NV],borderWidth:0}]},options:opt({cutout:"62%",plugins:{legend:{display:true,position:"bottom"}}})});
  const allM=["2025-09"].concat(["2026-01","2026-02","2026-03","2026-04","2026-05","2026-06"],OMONTHS);
  chart("oGrow",{type:"line",data:{labels:allM.map(m=>ML(m)+" "+m.slice(2,4)),datasets:[{data:allM.map(m=>U.filter(u=>u.joined&&u.joined<=m).length),borderColor:BL,backgroundColor:SKY,fill:true,tension:.35,stepped:false}]},options:opt({scales:{y:{ticks:{precision:0}}}})});
  chart("oRev",{data:{labels:OMONTHS.map(ML),datasets:[{type:"bar",label:t("oReceived"),data:OMONTHS.map(S6.recv),backgroundColor:BL,borderRadius:6},{type:"line",label:t("oContracted"),data:OMONTHS.map(S6.contracted),borderColor:"#f59e0b",borderDash:[6,4],tension:.3}]},options:opt({plugins:{legend:{display:true,position:"bottom"}}})});
  chart("oCost",{type:"bar",data:{labels:OMONTHS.map(ML),datasets:["ai","hosting","salaries","marketing","other"].map((c,i)=>({label:t("ex_"+c),data:OMONTHS.map(m=>S6.exp(m,c)),backgroundColor:["#f59e0b",BL2,NV,"#a78bfa","#cbd5e1"][i]}))},options:opt({plugins:{legend:{display:true,position:"bottom"}},scales:{x:{stacked:true},y:{stacked:true}}})});
  return `<div class="ph"><div><h1>${t("ownT")}</h1><p>${esc(t("ownP"))}</p></div>${pill("🔒 "+t("ownOnly"),"navy")}</div>
  <div class="note" style="margin-bottom:18px">${esc(t("projVsActual"))}</div>
  <div class="g g4">${[["oUnis",U.length,t("oUnisSub",cnt("active")+cnt("due"),cnt("trial"),cnt("expired"))],["oMrr",money(S6.mrr),t("projected")],["oArr",money(S6.mrr*12),t("projected")],["oRecv6",money(S6.rev6),t("actual")],["oRenew",S6.renewRate===null?"—":S6.renewRate+"%",""],["oAi6",money(S6.ai6),t("actual")],["oGross",money(S6.gross6),t("oGrossSub")],["oOpex",money(S6.opex6),t("oOpRes",money(S6.gross6-S6.opex6))]].map(k=>`<div class="kpi"><span>${t(k[0])}</span><b>${esc(k[1])}</b><small>${esc(k[2])}</small></div>`).join("")}</div>
  <div class="g g2 mt"><div class="card"><h2>${t("oRevT")}</h2><div class="fig"><canvas id="oRev"></canvas></div></div><div class="card"><h2>${t("oPlanT")}</h2><div class="fig"><canvas id="oPlan"></canvas></div></div>
  <div class="card"><h2>${t("oGrowT")}</h2><div class="fig"><canvas id="oGrow"></canvas></div></div><div class="card"><h2>${t("oCostT")}</h2><div class="fig"><canvas id="oCost"></canvas></div></div></div>
  ${S6.unpaid?`<div class="note warn mt">${esc(t("oUnpaid",money(S6.unpaid)))}</div>`:""}`}
function ownUnis(){const U=D.universities;
  return `<div class="ph"><div><h1>${t("oUnisT")}</h1><p>${esc(t("oUnisP"))}</p></div></div>
  <div class="card"><div class="scroll"><table class="tbl stack"><thead><tr><th>${t("uniL")}</th><th>${t("planL")}</th><th>${t("statusL")}</th><th class="n">${t("nStudents")}</th><th class="n">MRR</th><th>${t("endL")}</th><th class="n">${t("oRenewals")}</th></tr></thead><tbody>${U.map(u=>{const s=effStatus(u);return `<tr><td data-l="${esc(t("uniL"))}"><b>${esc(u.name)}</b><div class="small muted">${esc(u.city)}${u.id===D.uniId?" · "+esc(t("demoClient")):""}</div></td><td data-l="${esc(t("planL"))}">${esc(t("plan_"+u.plan))}${u.billing?" · "+esc(t("bill_"+u.billing)):""}</td><td data-l="${esc(t("statusL"))}">${pill(t("ss_"+s),STC[s])}</td><td data-l="${esc(t("nStudents"))}" class="n">${uniStudents(u).toLocaleString("en-US")}</td><td data-l="MRR" class="n">${money(mrrOf(u))}</td><td data-l="${esc(t("endL"))}">${u.status==="trial"?fmtD(u.trialEnd)+" ("+esc(t("ss_trial"))+")":u.end?fmtD(u.end)+" "+u.end.slice(0,4):"—"}</td><td data-l="${esc(t("oRenewals"))}" class="n">${u.renewals||0}${u.churned?" · "+esc(t("churned")):""}</td></tr>`}).join("")}</tbody></table></div></div>
  <form class="card mt" data-form="addUni"><h2>${t("addUni")}</h2><p class="sub">${esc(t("addUniP"))}</p><div class="g" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:0 14px"><div class="f"><label>${t("uniL")}</label><input name="name" required></div><div class="f"><label>${t("cityL")}</label><input name="city" required></div><div class="f"><label>${t("nStudents")}</label><input name="students" type="number" min="1" value="500" required></div><div class="f"><label>${t("planL")}</label><select name="plan">${D.plans.map(p=>`<option value="${p.id}">${esc(t("plan_"+p.id))}</option>`).join("")}</select></div></div><button class="btn pri">${t("startTrial")}</button></form>`}
function ownPlans(){return `<div class="ph"><div><h1>${t("oPlansT")}</h1><p>${esc(t("oPlansP"))}</p></div></div>
  <form class="card" data-form="plans"><div class="g g3">${D.plans.map(p=>`<div class="note"><h3>${t("plan_"+p.id)}</h3><div class="f mt"><label>${t("priceMo")}</label><input name="price_${p.id}" type="number" min="0" step="1" value="${p.price}" required></div><div class="f"><label>${t("maxStudents")}</label><input name="students_${p.id}" type="number" min="1" value="${p.students}" required></div><div class="f"><label>${t("aiPerMo")}</label><input name="ai_${p.id}" type="number" min="0" value="${p.aiTests}" required></div><div class="small muted">${esc(t("annualIs",money(annualPrice(p))))}</div></div>`).join("")}</div>
  <div class="f mt" style="max-width:260px"><label>${t("annualDisc")}</label><input name="disc" type="number" min="0" max="50" value="${D.annualDiscount}"></div><p class="small muted">${esc(t("plansEditNote"))}</p><button class="btn pri">${t("save")}</button></form>`}
function ownFin(){const S6=ownStats();const ML=m=>MON[lang][+m.slice(5)-1]+" "+m.slice(0,4);
  const rows=OMONTHS.map(m=>{const r=S6.recv(m),ai=S6.exp(m,"ai"),h=S6.exp(m,"hosting"),op=S6.exp(m,"salaries")+S6.exp(m,"marketing")+S6.exp(m,"other");return [m,S6.contracted(m),r,ai,h,r-ai-h,op,r-ai-h-op]});
  return `<div class="ph"><div><h1>${t("oFinT")}</h1><p>${esc(t("projVsActual"))}</p></div></div>
  <div class="card"><h2>${t("pnlT")}</h2><div class="scroll"><table class="tbl"><thead><tr><th>${t("monthL")}</th><th class="n">${t("oContracted")}</th><th class="n">${t("oReceived")}</th><th class="n">${t("ex_ai")}</th><th class="n">${t("ex_hosting")}</th><th class="n">${t("grossL")}</th><th class="n">${t("oOpex")}</th><th class="n">${t("opResL")}</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${ML(r[0])}</td>${r.slice(1).map((v,i)=>`<td class="n" style="${i===0?"color:var(--mut)":""}${(i===4||i===6)&&v<0?";color:var(--bad)":""}">${money(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="small muted">${esc(t("pnlNote"))}</p></div>
  <div class="g g2 mt"><div class="card"><h2>${t("invAll")}</h2><div class="scroll" style="max-height:420px;overflow-y:auto"><table class="tbl"><thead><tr><th>№</th><th>${t("uniL")}</th><th class="n">${t("amountL")}</th><th>${t("statusL")}</th></tr></thead><tbody>${D.invoices.slice(0,60).map(i=>`<tr><td>${i.id}</td><td>${esc(uniById(i.uni)?.name||"—")}</td><td class="n">${money(i.amount)}</td><td>${i.status==="paid"?pill(t("paid"),"ok"):pill(daysTo(i.due)<0?t("overdue"):t("unpaid"),daysTo(i.due)<0?"bad":"warn")}</td></tr>`).join("")}</tbody></table></div></div>
  <form class="card" data-form="expense"><h2>${t("addExp")}</h2><div class="f"><label>${t("monthL")}</label><select name="month">${OMONTHS.map(m=>`<option value="${m}" ${m===MKEY?"selected":""}>${ML(m)}</option>`).join("")}</select></div><div class="f"><label>${t("catL")}</label><select name="cat">${["ai","hosting","salaries","marketing","other"].map(c=>`<option value="${c}">${esc(t("ex_"+c))}</option>`).join("")}</select></div><div class="f"><label>${t("amountL")} (USD)</label><input name="amount" type="number" min="0" step="0.01" required></div><button class="btn pri">${t("add")}</button></form></div>`}

/* ================= RENDER ================= */
const PAGES={student:{dash:stuDash,assessment,tests:testsPage,practice:practicePage,interns:internsPage,roadmap,portfolio,advisor},mentor:{dash:menDash,assign:menAssign,apps:menApps,eval:menEval,qreview},company:{dash:comDash,cint:comInts,cand:comCand,cprof:comProf},admin:{dash:admDash,biz:bizPage,students:admStudents,depts:admDepts,manage:admManage,qreview,billing:billingPage,reports:admReports},owner:{dash:ownDash,unis:ownUnis,plans:ownPlans,fin:ownFin}};
const idKey=()=>S.role==="admin"?"admin":S.role==="owner"?"owner":S.role+":"+D.cur[S.role];
function render(){const pk=S.view+S.role+S.page+lang,anim=pk!==render.last?"pg":"";render.last=pk;document.documentElement.lang=lang==="uz"?"uz-Latn":lang;document.title="SKILLLUP — "+t("appTag");saveUI();CH.length=0;
  if(S.view==="landing"){$("#root").innerHTML=`<div class="${anim}">${landing()}</div>`;return flushCharts()}
  if(S.view==="login"){$("#root").innerHTML=`<div class="pg">${loginPage()}</div>`;return}
  if(!PAGES[S.role][S.page])S.page="dash";
  const W={student:D.students.slice(0,10).concat(D.students.filter(s=>s.id===D.cur.student&&D.students.indexOf(s)>=10)),mentor:D.mentors,company:D.companies,admin:[{id:"admin",name:"Sarbon University · "+t("role_admin")}],owner:[{id:"owner",name:"SKILLLUP · "+t("role_owner")}]}[S.role];
  const n=D.notifs.filter(x=>x.to===idKey()&&!x.read).length;
  $("#root").innerHTML=`<div class="app"><aside class="side">${brand()}<nav class="nav" aria-label="Main">${NAV[S.role].map(([k,l,i])=>`<button data-act="go" data-p="${k}" aria-current="${S.page===k}">${ico(i)}${esc(t(l))}</button>`).join("")}</nav><div class="foot">Sarbon University · SHE UNITES 2026<br>${esc(t("fictional"))}<br><button data-act="reset">${t("reset")}</button></div></aside>
  <div><header class="top"><div class="seg" role="group" aria-label="Role">${["student","mentor","company","admin","owner"].map(r=>`<button data-role="${r}" aria-pressed="${S.role===r}">${t("role_"+r)}</button>`).join("")}</div>
  <div class="who">${langSeg()}<span class="aib" id="aib">${esc(aiBadge())}</span><select id="who" aria-label="${esc(t("viewingAs"))}" title="${esc(t("viewingAs"))}">${W.map(x=>`<option value="${x.id}" ${x.id===D.cur[S.role]?"selected":""}>${esc(x.name)}</option>`).join("")}</select>
  <button class="icb" data-act="notifs" aria-label="${esc(t("notifs"))}">${ico("bell",20)}${n?`<i>${n}</i>`:""}</button><button class="icb" data-act="logout" aria-label="${esc(t("logout"))}" title="${esc(t("logout"))}">${ico("out",20)}</button></div></header>
  <main id="main" class="${anim}">${PAGES[S.role][S.page]()}</main></div></div>`;
  flushCharts()}
function go(p){S.page=p;S.asm=null;if(p!=="tests"||(S.test&&S.test.done))S.test=null;render();scrollTo({top:0})}
function setLang(l){lang=l;$("#toastBox").innerHTML="";try{localStorage.setItem(LANGKEY,l)}catch(e){}const y=scrollY;render();scrollTo({top:y})}

/* ================= EVENTS ================= */
document.addEventListener("click",async e=>{
  const li=e.target.closest(".combo-list li[data-v]");if(li)return;
  const b=e.target.closest("[data-act],[data-role]:not(form),[data-lang]");if(!b)return;
  if(b.dataset.lang)return setLang(b.dataset.lang);
  const a=b.dataset.act;
  if(!a&&b.dataset.role){S.role=b.dataset.role;S.page="dash";S.f={};S.test=null;return render()}
  if(a==="close"){if(e.target===b||b.tagName==="BUTTON")modal("");return}
  if(a==="home"){S.view=S.view==="app"?"app":"landing";if(S.view==="app")return go("dash");return render()}
  if(a==="toLogin"){S.view="login";S.reg=false;return render()}
  if(a==="regToggle"){S.reg=!S.reg;return render()}
  if(a==="demoLogin"){S.role=b.dataset.role;if(!["admin","owner"].includes(S.role))D.cur[S.role]=b.dataset.id;S.view="app";S.page="dash";S.f={};save();render();return scrollTo({top:0})}
  if(a==="logout"){S.view="login";S.reg=false;S.loginErr=false;return render()}
  if(a==="go")return go(b.dataset.p);
  if(a==="reset"){D=augmentData(seedData());save();S.test=null;S.asm=null;S.f={};render();return toast(t("demoReset"))}
  if(a==="notifs"){const L=D.notifs.filter(x=>x.to===idKey());modal(`<h2>${t("notifs")}</h2><div class="list mt">${L.map(x=>`<div><div>${esc(ntext(x))}</div><div class="small muted">${fmtD(x.at)}</div></div>`).join("")||`<div class="muted">${t("noNotifs")}</div>`}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-act="close">${t("close")}</button></div>`);L.forEach(x=>x.read=true);save();const i=document.querySelector(".icb i");if(i)i.remove();return}
  if(a==="comboRm"){const c=b.closest(".combo");return comboPick(c,b.dataset.v)}
  const s=me();
  /* assessment */
  if(a==="asmStart"){S.asm=newAsm(s);return render()}
  if(a==="asmNext"){const g=$("[data-asm=goal]");if(g)S.asm.goal=g.value;S.asm.step++;render();return scrollTo({top:0})}
  if(a==="asmBack"){const g=$("[data-asm=goal]");if(g)S.asm.goal=g.value;S.asm.step--;return render()}
  if(a==="asmFinish"){b.disabled=true;return asmFinish()}
  if(a==="asmInt"){const g=$("[data-asm=goal]");if(g)S.asm.goal=g.value;const I=S.asm.interests,k=b.dataset.k;I.includes(k)?I.splice(I.indexOf(k),1):I.length<3&&I.push(k);const y=scrollY;render();return scrollTo({top:y})}
  if(a==="asmOpt"){S.asm[b.dataset.k][b.dataset.q]=+b.dataset.o;const y=scrollY;render();return scrollTo({top:y})}
  if(a==="asmDigQ"){S.asm.digQ=+b.dataset.o;const y=scrollY;render();return scrollTo({top:y})}
  /* practice */
  if(a==="pmine"){S.f.pmine=!S.f.pmine;return render()}
  if(a==="pDetail")return practiceModal(b.dataset.id,false);
  if(a==="pApply")return practiceModal(b.dataset.id,true);
  if(a==="pSubmit"){const p=prac(b.dataset.id),m=member(p,s.id);m.status="submitted";notify("mentor:"+p.mentor,"n_submitted",[s.name,{ref:"p",id:p.id}]);bump(s);save();render();return toast(t("submittedToast"))}
  /* internships */
  if(a==="iApply"||a==="iApplyConfirm"){const i=intern(b.dataset.id);if(!i.apps.some(x=>x.sid===s.id))i.apps.push({sid:s.id,status:"applied",date:TODAY});notify("company:"+i.company,"n_intApplied",[s.name,{ref:"i",id:i.id}]);modal("");save();render();return toast(t("appliedToast",comp(i.company).name))}
  if(a==="iApplyLow"){const i=intern(b.dataset.id);return modal(`<h2>${esc(tx(i.title))}</h2><p class="sub">${esc(comp(i.company).name)}</p><div class="note warn">${esc(t("belowNote",score(s)))}</div><p class="small muted mt">${esc(t("scoreNote"))}</p><div class="row sb mt"><button class="btn" data-act="close">${t("cancel")}</button><button class="btn pri" data-act="iApplyConfirm" data-id="${i.id}">${t("applyAnyway")}</button></div>`)}
  /* roadmap */
  if(a==="roadYear"){S.roadYear=+b.dataset.i;return render()}
  if(a==="roadTog"){s.road=s.road||{};s.road[b.dataset.k]=!s.road[b.dataset.k];save();return render()}
  /* portfolio */
  if(a==="delSkill"){delete s.skills[b.dataset.k];s.verified=s.verified.filter(v=>v!==b.dataset.k);bump(s);save();return render()}
  if(a==="delItem"){s[b.dataset.k].splice(+b.dataset.i,1);bump(s);save();return render()}
  if(a==="gpaOk"){s.gpaLegacy=false;save();render();return toast(t("profileSaved"))}
  /* advisor */
  if(a==="analyse"){b.disabled=true;return analyse()}
  if(a==="ask")return chatAsk(t(b.dataset.q));
  if(a==="viewS")return studentModal(b.dataset.id);
  /* mentor */
  if(a==="accept"||a==="decline"){const p=prac(b.dataset.p),sid=b.dataset.s;p.applicants=p.applicants.filter(x=>appSid(x)!==sid);
    if(a==="accept"){p.members.push({sid,done:p.tasks.map(()=>false),status:"in_progress",grade:null,feedback:null});notify("student:"+sid,"n_assigned",[mentor(p.mentor).name,{ref:"p",id:p.id}])}else notify("student:"+sid,"n_declined",[{ref:"p",id:p.id}]);
    save();render();return toast(a==="accept"?t("studentAssigned"):t("appDeclined"))}
  if(a==="evalT")return evalModal(b.dataset.p,b.dataset.s);
  if(a==="aiFb"){const p=prac(b.dataset.p),x=st(b.dataset.s),g=(document.querySelector("[name=grade]:checked")||{}).value||5;$("#fbBusy").innerHTML=loading("loading");
    const r=await ask(`Write constructive mentor feedback (3-4 sentences, warm and specific, no markdown) for student ${x.name} (${FACULTIES[x.faculty]?.[0]}, year ${x.year}) who completed the university practice "${p.title.en||tx(p.title)}" with grade ${g}/5. Skills: ${p.skills.map(k=>SKILLS[k]?.[0]||k).join(", ")}. Mention one strength and one concrete next step toward a partner internship.`);
    const low=Object.entries(x.skills).sort((q,w)=>q[1]-w[1])[0];$("#fbText").value=r||t("fbDraft",tx(p.title),skl(p.skills[0]),skl(low?low[0]:p.skills[1]||p.skills[0]));$("#fbBusy").innerHTML="";return}
  if(a==="recommend"){const x=st(b.dataset.s),n=recommend(x,mentor(D.cur.mentor).name);save();render();return toast(n?t("recSent",n):t("recPending"))}
  if(a==="exc")return excModal(b.dataset.s,b.dataset.i||null,S.role);
  /* company */
  if(a==="cand"){S.cand=b.dataset.id;return go("cand")}
  if(a==="cAct"){const i=intern(S.cand),sid=b.dataset.s,k=b.dataset.k;let ap=i.apps.find(x=>x.sid===sid);if(!ap){ap={sid,status:"recommended",date:TODAY};i.apps.push(ap)}ap.status=k;const c=comp(i.company).name;
    notify("student:"+sid,"n_"+k,[c,{ref:"i",id:i.id}]);if(k==="accepted")notify("admin","n_placed",[st(sid).name,c]);save();render();return toast(t("t_"+k))}
  if(a==="cFb"){const x=st(b.dataset.s);return modal(`<h2>${esc(t("fbFor",x.name))}</h2><form data-form="cfb" data-s="${x.id}"><div class="f"><label>${t("perf")}</label><select name="g"><option>5</option><option selected>4</option><option>3</option><option>2</option><option>1</option></select></div><div class="f"><label>${t("fbText")}</label><textarea name="t" required></textarea></div><div class="row sb"><button type="button" class="btn" data-act="close">${t("cancel")}</button><button class="btn pri">${t("sendFb")}</button></div></form>`)}
  /* admin */
  if(a==="nudge"){const x=st(b.dataset.id),m=D.mentors.find(q=>q.dept==="career")||D.mentors[0];notify("student:"+x.id,"n_support",[m.name]);notify("mentor:"+m.id,"n_supportMentor",[x.name]);save();render();return toast(t("mentorAssigned",m.name,x.name))}
  if(a==="delM"){D.mentors=D.mentors.filter(m=>m.id!==b.dataset.id);save();render();return toast(t("empRemoved"))}
  if(a==="delC"){const id=b.dataset.id;D.companies=D.companies.filter(c=>c.id!==id);D.internships=D.internships.filter(i=>i.company!==id);if(D.cur.company===id)D.cur.company=D.companies[0]?.id;save();render();return toast(t("partnerRemoved"))}
  if(a==="csv"){const rows=[["Name","Program","Year","GPA (max 5.0)","Readiness","Stage"],...D.students.map(x=>[x.name,FACULTIES[x.faculty]?.[0]||"",x.year,x.gpa,score(x),I18N["stg"+stage(x)][0]])].map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\n");try{await navigator.clipboard.writeText(rows);toast(t("csvCopied"))}catch(err){toast(t("csvFail"))}return}
  if(a==="aiIns"){b.disabled=true;await aiIns();b.disabled=false;return}
  /* ---- v4 ---- */
  if(a==="findOpps"){if(S.view!=="app"){S.view="app";S.role="student"}S.page="interns";S.f={};render();return scrollTo({top:0})}
  if(a==="createProfile"){S.view="login";S.reg=true;render();return scrollTo({top:0})}
  if(a==="itype"){S.f.itype=b.dataset.k;return render()}
  if(a==="tStart"){b.disabled=true;return startTest()}
  if(a==="tAns")return answerMcq(+b.dataset.i);
  if(a==="tNext"){if(S.test.items.length>=NMCQ+1)finishTest();else nextItem();render();return scrollTo({top:0})}
  if(a==="tQuit"||a==="tBack"){S.test=null;return render()}
  if(a==="tReview"){const r=(s.tests||[]).find(x=>x.id===b.dataset.id);if(r)modal(`<h2>${t("reviewT")}</h2><p class="sub">${fmtD(r.date)} · ${esc(fac(r.prog))} · ${r.score}%</p>${reviewList(r)}<div class="row mt" style="justify-content:flex-end"><button class="btn" data-act="close">${t("close")}</button></div>`);return}
  if(a==="qSet"){const q=D.qbank.find(x=>x.id===b.dataset.id);if(q){q.status=b.dataset.k;q.reviewedBy=S.role;save();render();toast(t("qs_"+q.status))}return}
  if(a==="qGen"){const box=$("#qGenBox");if(!AI){box.innerHTML=`<div class="note">${esc(t("qrNoAi"))}</div>`;return}b.disabled=true;box.innerHTML=loading("tstGen");
    const r=await genQuestions({faculty:S.f.qgen||"law",year:+S.f.qyear||2,tests:[]},2);save();render();toast(r?t("qrGenerated",r.mcq.length+(r.open||[]).length):t("aiUnavailable"));return}
  if(a==="btab"){S.f.btab=b.dataset.k;return render()}
  if(a==="bper"){S.f.bper=b.dataset.k;return render()}
  if(a==="bizCsv"){try{await navigator.clipboard.writeText(bizCsv());toast(t("csvCopied"))}catch(err){toast(t("csvFail"))}return}
  if(a==="bill"){S.f.bill=b.dataset.k;return render()}
  if(a==="pickPlan"){const pid=b.dataset.id,bl=b.dataset.bill,q=planQuote(pid,bl),p=planOf(pid);
    return modal(`<h2>${esc(t("plan_"+pid))} · ${esc(t("bill_"+bl))}</h2><p class="sub">${esc(t("pq_"+q.kind))}</p><table class="tbl"><tbody>${[["priceL",money(bl==="annual"?annualPrice(p):p.price)+" / "+(bl==="annual"?t("perYr"):t("perMo"))],["periodL",fmtD(q.from)+" "+q.from.slice(0,4)+" – "+fmtD(q.to)+" "+q.to.slice(0,4)],["amountL",money(q.amount)+(q.kind==="upgrade"?" ("+t("prorated",q.days)+")":"")],["dueL",fmtD(q.due)+" "+q.due.slice(0,4)]].map(r=>`<tr><td>${t(r[0])}</td><td class="n"><b>${esc(r[1])}</b></td></tr>`).join("")}</tbody></table><div class="note mt small">${esc(t("noPayNote"))}</div><div class="row sb mt"><button class="btn" data-act="close">${t("cancel")}</button><button class="btn pri" data-act="confirmPlan" data-id="${pid}" data-bill="${bl}">${t("confirmL")}</button></div>`)}
  if(a==="confirmPlan"){const k=applyPlan(b.dataset.id,b.dataset.bill);modal("");save();render();return toast(t("pl_"+k))}
  if(a==="payInv"){const i=D.invoices.find(x=>x.id===b.dataset.id);if(i){i.status="paid";i.paid=TODAY;save();render();toast(t("payRecorded",i.id))}return}
  if(a==="renew"){renew();save();render();return toast(t("renewed"))}
});
document.addEventListener("submit",e=>{const f=e.target.closest("[data-form]");if(!f)return;e.preventDefault();const F=Object.fromEntries(new FormData(f));const k=f.dataset.form;
  if(k==="login"){const em=(F.email||"").trim().toLowerCase(),ok=F.pw==="demo2026";let hit=null;
    if(ok){const s=D.students.find(x=>x.email.toLowerCase()===em),m=D.mentors.find(x=>x.email.toLowerCase()===em),c=D.companies.find(x=>("hr@"+x.site).toLowerCase()===em);
      if(s)hit=["student",s.id];else if(m)hit=["mentor",m.id];else if(c)hit=["company",c.id];else if(em==="admin@sarbon.uz")hit=["admin","admin"]}
    if(!hit){S.loginErr=true;return render()}S.loginErr=false;S.role=hit[0];if(hit[0]!=="admin")D.cur[hit[0]]=hit[1];S.view="app";S.page="dash";S.f={};save();return render()}
  if(k==="register"){const err=$("#regErr");if(!F.faculty){err.textContent=t("facNotSet");return}if(!validGpa(F.gpa)){err.textContent=t("gpaErr");return}
    const n={id:uid("s"),name:F.name.trim(),email:F.email.trim(),faculty:F.faculty,year:+F.year,gpa:Math.round(+F.gpa*100)/100,goal:"",bio:"",interests:[],skills:{},verified:[],certs:[],projects:[],dims:[0,0,0,0,0,0],grades:[],feedback:[],exceptions:[],recommendedBy:null,lastActive:0,assessed:false,road:{},prefs:{},history:[]};
    D.students.push(n);D.cur.student=n.id;bump(n);notify("admin","n_newStudent",[n.name]);save();S.view="app";S.role="student";S.page="assessment";S.asm=null;render();return toast(t("accCreated"))}
  const s=me();
  if(k==="profile"){const err=$("#profErr");if(!F.faculty){err.textContent=t("facNotSet");return}if(!validGpa(F.gpa)){err.textContent=t("gpaErr");return}
    const gpaChanged=+F.gpa!==+s.gpa;Object.assign(s,{name:F.name.trim(),email:F.email.trim(),faculty:F.faculty,year:+F.year,gpa:Math.round(+F.gpa*100)/100,goal:F.goal.trim()===tx(s.goal)?s.goal:F.goal.trim(),bio:F.bio.trim()===tx(s.bio)?s.bio:F.bio.trim()});if(gpaChanged)s.gpaLegacy=false;
    bump(s);save();render();return toast(t("profileSaved"))}
  if(k==="skill"){const key=skillKey(F.k);if(key)s.skills[key]=+F.v;bump(s);save();return render()}
  if(k==="item"){s[f.dataset.k].push(F.v.trim());bump(s);save();render();return toast(t("added"))}
  if(k==="pApply"){const p=prac(f.dataset.id);p.applicants.push({sid:s.id,motivation:F.mot.trim(),hours:+F.hours,date:TODAY});notify("mentor:"+p.mentor,"n_applied",[s.name,{ref:"p",id:p.id}]);s.lastActive=0;modal("");save();render();return toast(t("appSentToast",mentor(p.mentor).name))}
  if(k==="chat"){const v=(F.m||"").trim();if(v)chatAsk(v);return}
  if(k==="assignment"){const m=mentor(D.cur.mentor);const lines=x=>String(x||"").split("\n").map(q=>q.trim()).filter(Boolean);
    D.practice.unshift({id:uid("p"),dept:m.dept,mentor:m.id,title:F.title.trim(),desc:F.desc.trim(),skills:F.skills.split(",").map(skillKey).filter(Boolean),outcomes:lines(F.outcomes),duration:F.duration.trim(),slots:+F.slots||1,deadline:F.deadline,faculties:F.facs?F.facs.split(","):[],tasks:lines(F.tasks),members:[],applicants:[]});
    save();render();return toast(t("assignPublished"))}
  if(k==="eval"){const p=prac(f.dataset.p),m=member(p,f.dataset.s),x=st(f.dataset.s),g=+F.grade,mn=mentor(p.mentor);
    Object.assign(m,{status:"evaluated",grade:g,feedback:F.fb.trim()});m.done=m.done.map(()=>true);x.grades.push(g);
    new FormData(f).getAll("verify").forEach(v=>{if(!x.verified.includes(v))x.verified.push(v);if(!x.skills[v]||x.skills[v]<3)x.skills[v]=3});
    bump(x);notify("student:"+x.id,"n_evaluated",[mn.name,{ref:"p",id:p.id},g,score(x)]);modal("");let n=-1;if(F.rec)n=recommend(x,mn.name);
    save();render();toast(t("evalSaved",x.name,score(x))+(n>0?" · "+t("recSent",n):""));return}
  if(k==="exc"){const x=st(f.dataset.s),iid=f.dataset.i||null,role=f.dataset.role;const by=role==="company"?comp(D.cur.company).name:role==="mentor"?mentor(D.cur.mentor).name:"Sarbon University";
    x.exceptions=x.exceptions||[];x.exceptions.push({by,role,iid,crit:F.crit,note:F.note.trim(),date:TODAY});notify("student:"+x.id,"n_exception",[by,{ref:"t",k:F.crit}]);
    if(!iid&&role!=="company")recommend(x,by);modal("");save();render();return toast(t("excSaved"))}
  if(k==="internship"){D.internships.unshift({id:uid("i"),type:F.type||"internship",company:D.cur.company,title:F.title.trim(),faculties:F.facs?F.facs.split(","):[],skills:F.skills.split(",").map(skillKey).filter(Boolean),minScore:Math.max(0,Math.min(100,+F.min||70)),slots:+F.slots||1,deadline:F.deadline,location:F.location.trim(),duration:F.duration.trim(),desc:F.desc.trim(),apps:[]});save();render();return toast(t("intPublished"))}
  if(k==="company"){const c=comp(D.cur.company);Object.assign(c,{name:F.name.trim(),industry:F.industry.trim(),size:F.size.trim(),site:F.site.trim(),about:F.about.trim()});save();render();return toast(t("cSaved"))}
  if(k==="cfb"){const x=st(f.dataset.s),c=comp(D.cur.company);x.feedback.unshift({from:c.id,task:t("internshipOf",c.name),text:F.t.trim(),grade:+F.g,date:TODAY});notify("student:"+x.id,"n_companyFb",[c.name]);save();modal("");render();return toast(t("fbSent"))}
  if(k==="mentor"){D.mentors.push({id:uid("e"),name:F.name.trim(),dept:F.dept,email:F.email.trim(),title:""});save();render();return toast(t("empAdded"))}
  if(k==="tOpen"){const v=(F.a||"").trim();if(v)answerOpen(v);return}
  if(k==="addUni"){const n=D.universities.length+1;D.universities.push({id:"u"+Date.now().toString(36),name:F.name.trim(),city:F.city.trim(),students:+F.students||0,plan:F.plan,billing:null,status:"trial",start:null,end:null,trialStart:TODAY,trialEnd:addD(TODAY,30),price:0,renewals:0,churned:false,joined:MKEY,aiUsed:{},pendingPlan:null});save();render();return toast(t("trialStarted"))}
  if(k==="plans"){D.plans.forEach(p=>{p.price=Math.max(0,+F["price_"+p.id]||0);p.students=Math.max(1,+F["students_"+p.id]||1);p.aiTests=Math.max(0,+F["ai_"+p.id]||0)});D.annualDiscount=Math.max(0,Math.min(50,+F.disc||0));save();render();return toast(t("plansSaved"))}
  if(k==="expense"){D.expenses.push({id:uid("x"),month:F.month,cat:F.cat,amount:Math.round(+F.amount*100)/100});save();render();return toast(t("added"))}
  if(k==="partner"){D.companies.push({id:uid("c"),name:F.name.trim(),industry:F.industry.trim(),size:"",site:"",about:""});save();render();return toast(t("partnerAdded"))}
});
let ft=null;
document.addEventListener("input",e=>{const x=e.target;
  if(x.classList.contains("combo-in")){const c=x.closest(".combo");c.querySelector(".combo-list").hidden=false;return comboFilter(c,x.value)}
  if(x.dataset.rate){S.asm.rate[x.dataset.rate]=+x.value;document.querySelector(`[data-out="${x.dataset.rate}"]`).textContent=x.value;return}
  if(x.dataset.dig){S.asm.dig[x.dataset.dig]=+x.value;document.querySelector(`[data-out="${x.dataset.dig}"]`).textContent=x.value;return}
  if(x.dataset.asm==="goal"){S.asm.goal=x.value;return}
  if(x.dataset.asm==="gpa"){S.asm.gpa=x.value;clearTimeout(ft);ft=setTimeout(()=>{const y=scrollY;render();const i=$("[data-asm=gpa]");if(i){i.focus();const v=i.value;i.value="";i.value=v}scrollTo({top:y})},500);return}
  if(x.dataset.f&&x.tagName==="INPUT"){S.f[x.dataset.f]=x.value;clearTimeout(ft);ft=setTimeout(()=>{const id=x.id;render();const i=document.getElementById(id);if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}});
document.addEventListener("change",e=>{const x=e.target;
  if(x.dataset.tick){const p=prac(x.dataset.tick),m=member(p,me().id);m.done[+x.dataset.i]=x.checked;me().lastActive=0;save();const y=scrollY;render();return scrollTo({top:y})}
  if(x.dataset.asm==="year"){S.asm.year=+x.value;return render()}
  if(x.dataset.f&&x.tagName==="SELECT"){S.f[x.dataset.f]=x.value;return render()}
  if(x.id==="who"){D.cur[S.role]=x.value;save();S.asm=null;S.roadYear=null;return render()}
  if(x.id==="candSel"){S.cand=x.value;return render()}});
document.addEventListener("combochange",e=>{const {name,value}=e.detail;
  if(name==="asmFac"){S.asm.faculty=value;S.asm.rate={};return render()}
  if(name==="ifac"){S.f.ifac=value;return render()}
  if(name==="afac"){S.f.afac=value;return render()}
  if(name==="qgen"){S.f.qgen=value;return}
  if(name==="qprog"){S.f.qprog=value;return render()}});
document.addEventListener("focusin",e=>{if(e.target.classList&&e.target.classList.contains("combo-in")){const c=e.target.closest(".combo");comboOpen(c);if(c.dataset.multi==="0")e.target.select()}});
document.addEventListener("focusout",e=>{const c=e.target.closest&&e.target.closest(".combo");if(c)setTimeout(()=>{if(!c.contains(document.activeElement))comboClose(c)},120)});
document.addEventListener("mousedown",e=>{const li=e.target.closest(".combo-list li[data-v]");if(li){e.preventDefault();comboPick(li.closest(".combo"),li.dataset.v)}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!e.target.classList.contains("combo-in"))modal("");
  if(!e.target.classList.contains("combo-in"))return;const c=e.target.closest(".combo"),L=[...c.querySelectorAll("li[data-v]:not([hidden])")],i=L.findIndex(x=>x.classList.contains("act"));
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();c.querySelector(".combo-list").hidden=false;L.forEach(x=>x.classList.remove("act"));const n=L[(i+(e.key==="ArrowDown"?1:-1)+L.length)%L.length];if(n){n.classList.add("act");n.scrollIntoView({block:"nearest"})}}
  else if(e.key==="Enter"){e.preventDefault();const n=L[i]||(L.length===1?L[0]:null);if(n)comboPick(c,n.dataset.v)}
  else if(e.key==="Escape"){comboClose(c)}});

render();initAI().then(()=>{if(S.view==="app"&&S.page==="advisor")render()});
if(migrated){save();setTimeout(()=>toast(t("migrated")),600)}
if(upgraded)setTimeout(()=>toast(t("upgradedV4")),900);
}
