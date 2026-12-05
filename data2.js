/* SKILLLUP v4 — business data (plans, universities, invoices, expenses), extra opportunity types, seeded test history.
   augmentData(D) upgrades an existing v3 store in place: nothing is deleted. */
(function(){
const addM=(d,n)=>{const x=new Date(d+"T12:00:00");x.setMonth(x.getMonth()+n);return x.toISOString().slice(0,10)};
const addD=(d,n)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const M=(en,ru,uz)=>({en,ru,uz});
function seedBiz(D){
  D.plans=[{id:"starter",price:150,students:500,aiTests:1000},{id:"professional",price:350,students:2000,aiTests:5000},{id:"enterprise",price:700,students:5000,aiTests:15000}];
  D.annualDiscount=15;D.uniId="u1";
  const P=id=>D.plans.find(p=>p.id===id);
  const mprice=(plan,billing)=>billing==="annual"?Math.round(P(plan).price*12*(1-D.annualDiscount/100)/12*100)/100:P(plan).price;
  const U=[];const INV=[];let n=0;
  const inv=(uni,plan,billing,from,to,amount,paid,due)=>{n++;INV.push({id:"INV-2026-"+String(n).padStart(4,"0"),uni,plan,billing,from,to,amount:Math.round(amount*100)/100,issued:from,due:due||addD(from,7),status:paid?"paid":"unpaid",paid:paid||null,kind:"period"})};
  const add=(id,name,city,students,plan,billing,start,o={})=>{const u=Object.assign({id,name,city,students,plan,billing,status:"active",start,end:null,trialEnd:null,price:plan?mprice(plan,billing):0,renewals:0,churned:false,joined:start?start.slice(0,7):"",aiUsed:{},pendingPlan:null},o);U.push(u);return u};
  /* client: Sarbon University — free 30-day demonstration period */
  add("u1","Sarbon University","Tashkent",0,"professional",null,null,{status:"trial",trialStart:"2026-11-20",trialEnd:"2026-12-20",price:0,joined:"2026-11",aiUsed:{"2026-12":14}});
  let u=add("u2","Zarafshan University of Technology","Samarkand",1650,"professional","annual","2026-03-01");u.end=addD(addM(u.start,12),-1);inv("u2","professional","annual",u.start,u.end,mprice("professional","annual")*12,"2026-03-04");
  u=add("u3","Aral Business Institute","Nukus",420,"starter","monthly","2026-04-01");u.end="2026-12-31";for(let m=0;m<9;m++){const f=addM("2026-04-01",m);inv("u3","starter","monthly",f,addD(addM(f,1),-1),150,m<8?addD(f,3):null)}
  u=add("u4","Tian Shan University","Tashkent",4300,"enterprise","annual","2026-06-01");u.end=addD(addM(u.start,12),-1);inv("u4","enterprise","annual",u.start,u.end,mprice("enterprise","annual")*12,"2026-06-05");
  u=add("u5","Navruz International College","Bukhara",380,"starter","annual","2026-05-15");u.end=addD(addM(u.start,12),-1);inv("u5","starter","annual",u.start,u.end,mprice("starter","annual")*12,"2026-05-20");
  u=add("u6","Chorsu Institute of Design","Tashkent",650,"professional","monthly","2026-07-01");u.end="2026-12-31";for(let m=0;m<6;m++){const f=addM("2026-07-01",m);inv("u6","professional","monthly",f,addD(addM(f,1),-1),350,m<4?addD(f,4):null,addD(f,7))}
  u=add("u7","Nurafshon Institute of Tourism","Nurafshon",900,"professional","monthly","2026-08-01");u.end="2026-12-31";for(let m=0;m<5;m++){const f=addM("2026-08-01",m);inv("u7","professional","monthly",f,addD(addM(f,1),-1),350,addD(f,2))}
  u=add("u8","Kokand Academy of Finance","Kokand",1200,"professional","annual","2026-09-01");u.end=addD(addM(u.start,12),-1);inv("u8","professional","annual",u.start,u.end,mprice("professional","annual")*12,"2026-09-06");
  u=add("u9","Fergana Valley Academy","Fergana",2600,"enterprise","monthly","2026-10-01");u.end="2026-12-31";for(let m=0;m<3;m++){const f=addM("2026-10-01",m);inv("u9","enterprise","monthly",f,addD(addM(f,1),-1),700,addD(f,3))}
  u=add("u10","Kyzylkum Institute of Engineering","Navoi",450,"starter","monthly","2026-05-01",{status:"cancelled",churned:true});u.end="2026-10-31";for(let m=0;m<6;m++){const f=addM("2026-05-01",m);inv("u10","starter","monthly",f,addD(addM(f,1),-1),150,addD(f,5))}
  u=add("u11","Afrosiyob Humanities Institute","Samarkand",300,"starter","annual","2026-09-01",{renewals:1,joined:"2025-09"});u.end=addD(addM(u.start,12),-1);inv("u11","starter","annual","2025-09-01","2026-08-31",mprice("starter","annual")*12,"2025-09-03");inv("u11","starter","annual","2026-09-01",u.end,mprice("starter","annual")*12,"2026-09-02");
  add("u12","Amu Darya Institute of Pedagogy","Termez",800,"starter",null,null,{status:"trial",trialStart:"2026-12-01",trialEnd:"2026-12-31",price:0,joined:"2026-12"});
  D.universities=U;D.invoices=INV.sort((a,b)=>b.issued.localeCompare(a.issued));
  const months=["2026-07","2026-08","2026-09","2026-10","2026-11","2026-12"];const E=[];
  const val={ai:[42,58,73,91,118,136],hosting:[80,80,95,95,110,110],salaries:[1200,1200,1200,1500,1500,1500],marketing:[300,420,350,500,450,400],other:[90,110,100,120,100,130]};
  months.forEach((m,i)=>Object.keys(val).forEach(c=>E.push({id:"x"+m+c,month:m,cat:c,amount:val[c][i]})));
  D.expenses=E;D.qbank=D.qbank||[];
}
const EXTRA_COMPANIES=[
  {id:"c9",name:"Kindness Bridge Foundation",industry:M("Non-profit organisation","Некоммерческая организация","Notijorat tashkilot"),size:"25",site:"kindnessbridge.example",about:M("Charity foundation supporting school education and social projects.","Благотворительный фонд, поддерживающий школьное образование и социальные проекты.","Maktab ta’limi va ijtimoiy loyihalarni qo‘llab-quvvatlovchi xayriya jamg‘armasi.")},
  {id:"c10",name:"GreenStep Uzbekistan",industry:M("Environmental NGO","Экологическая НКО","Ekologik NNT"),size:"18",site:"greenstep.example",about:M("Youth environmental initiative: tree planting, recycling and eco-education.","Молодёжная экологическая инициатива: посадка деревьев, переработка, экопросвещение.","Yoshlar ekologik tashabbusi: daraxt ekish, qayta ishlash va ekologik ta’lim.")}];
const TAS=M("Tashkent · on-site","Ташкент · в офисе","Toshkent · ofisda"),HYB=M("Tashkent · hybrid","Ташкент · гибрид","Toshkent · gibrid"),REM=M("Remote","Удалённо","Masofaviy");
const O=(id,type,company,title,faculties,skills,minScore,slots,deadline,location,duration,desc)=>({id,type,company,title,faculties,skills,minScore,slots,deadline,location,duration,desc,apps:[]});
const EXTRA_OPPS=[
  O("j1","job","c2",M("Junior QA Engineer","Младший QA-инженер","Kichik QA muhandisi"),["it"],["programming","itSupport","eng"],70,2,"2027-01-31",HYB,M("Full-time · salary","Полная занятость · оклад","To‘liq stavka · maosh"),M("Test web and mobile releases, write bug reports and automate simple checks.","Тестирование веб- и мобильных релизов, отчёты об ошибках и простая автоматизация.","Veb va mobil relizlarni sinash, xatolar haqida hisobot va oddiy avtomatlashtirish.")),
  O("j2","job","c5",M("Customer Service Specialist (part-time)","Специалист по обслуживанию клиентов (неполный день)","Mijozlarga xizmat ko‘rsatish mutaxassisi (yarim stavka)"),["finance","business","tourism","philology"],["clientService","comm","digital"],60,4,"2027-01-25",TAS,M("Part-time · 20 h/week","Неполный день · 20 ч/нед.","Yarim stavka · haftasiga 20 soat"),M("Advise clients on cards and mobile banking in the contact centre.","Консультирование клиентов по картам и мобильному банку в контакт-центре.","Kontakt-markazda mijozlarga kartalar va mobil bank bo‘yicha maslahat berish.")),
  O("j3","job","c8",M("Junior Content Writer (part-time)","Младший контент-райтер (неполный день)","Kichik kontent muallifi (yarim stavka)"),["philology","marketing"],["copywriting","editing","smm"],65,2,"2027-02-05",REM,M("Part-time · remote","Неполный день · удалённо","Yarim stavka · masofaviy"),M("Write posts and articles for consumer brands in three languages.","Тексты и статьи для потребительских брендов на трёх языках.","Iste’mol brendlari uchun uch tilda postlar va maqolalar yozish.")),
  O("v1","volunteer","c9",M("Volunteer English tutor for school students","Волонтёр — репетитор английского для школьников","Maktab o‘quvchilari uchun ingliz tili volontyor-repetitori"),[],["eng","comm","team"],0,10,"2027-01-15",TAS,M("3 months · 4 h/week","3 месяца · 4 ч/нед.","3 oy · haftasiga 4 soat"),M("Run weekly conversation clubs for pupils from partner schools.","Еженедельные разговорные клубы для учеников школ-партнёров.","Hamkor maktab o‘quvchilari uchun haftalik suhbat klublari.")),
  O("v2","volunteer","c10",M("Eco-campaign volunteer","Волонтёр экологической кампании","Ekologik kampaniya volontyori"),[],["eventMgmt","smm","team"],0,20,"2027-03-01",TAS,M("Spring season · weekends","Весенний сезон · выходные","Bahorgi mavsum · dam olish kunlari"),M("Organise tree planting and recycling events and promote them online.","Организация посадок деревьев и акций по переработке, продвижение в соцсетях.","Daraxt ekish va qayta ishlash aksiyalarini tashkil etish va ijtimoiy tarmoqlarda targ‘ib qilish.")),
  O("v3","volunteer","c9",M("Event volunteer: charity fair","Волонтёр благотворительной ярмарки","Xayriya yarmarkasi volontyori"),[],["eventMgmt","comm","clientService"],0,15,"2027-02-20",TAS,M("1 day · 8 hours","1 день · 8 часов","1 kun · 8 soat"),M("Help with registration, stands and guests at the annual charity fair.","Помощь с регистрацией, стендами и гостями ежегодной ярмарки.","Yillik yarmarkada ro‘yxatga olish, stendlar va mehmonlar bilan yordam."))];
function seedTests(D){let r=777;const rnd=()=>{r|=0;r=r+0x6D2B79F5|0;let t=Math.imul(r^r>>>15,1|r);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const months=["2026-08","2026-09","2026-10","2026-11","2026-12"];
  D.students.forEach(s=>{if(s.tests)return;s.tests=[];if(!/^s\d+$/.test(s.id)||!s.assessed||!QBANK[s.faculty])return;
    const n=s.id==="s1"?1:Math.floor(rnd()*4);let base=Math.round(avg6(s.dims)*.9+rnd()*10-8);
    for(let i=0;i<n;i++){const m=s.id==="s1"?"2026-11":months[Math.min(4,5-n+i)];const day=String(3+Math.floor(rnd()*24)).padStart(2,"0");
      const score=s.id==="s1"?58:Math.max(20,Math.min(98,base+i*5+Math.round(rnd()*8-4)));
      const pool=QBANK[s.faculty].concat(QGENERIC);const weak=score>=85?[]:[pool[Math.floor(rnd()*pool.length)].topic].concat(score<60?[pool[Math.floor(rnd()*pool.length)].topic]:[]);
      s.tests.push({id:"t"+s.id+i,date:m+"-"+(s.id==="s1"?"22":day),prog:s.faculty,year:s.year,src:"bank",score,level:score>=80?3:score>=50?2:1,weak:s.id==="s1"?[QBANK.law[2].topic,QGENERIC[2].topic]:weak,items:[]})}})}
const avg6=a=>a&&a.length?a.reduce((x,y)=>x+y,0)/a.length:50;
window.augmentData=function(D){
  if(!D.plans)seedBiz(D);
  D.internships.forEach(i=>{if(!i.type)i.type="internship"});
  EXTRA_COMPANIES.forEach(c=>{if(!D.companies.some(x=>x.id===c.id))D.companies.push(JSON.parse(JSON.stringify(c)))});
  EXTRA_OPPS.forEach(o=>{if(!D.internships.some(x=>x.id===o.id))D.internships.push(JSON.parse(JSON.stringify(o)))});
  seedTests(D);D.qbank=D.qbank||[];D.cur.owner="owner";D.v4=true;return D};
})();
