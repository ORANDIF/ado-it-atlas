/* ---------- constants and helpers ---------- */
const TODAY_S='2026-12-20';
const TODAY=new Date(TODAY_S+'T00:00:00Z');
const DAY=864e5;
const dateAgo=n=>new Date(TODAY.getTime()-n*DAY).toISOString().slice(0,10);
const fd=v=>/^\d{4}-\d{2}-\d{2}/.test(String(v||''))?String(v).slice(8,10)+'/'+String(v).slice(5,7)+'/'+String(v).slice(0,4):(v||'');
const toIso=t=>{t=String(t||'').trim();if(/^\d{4}-\d{2}-\d{2}$/.test(t))return t;const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);if(!m)return t;const i=m[3]+'-'+m[2]+'-'+m[1],d=new Date(i+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===i?i:t;};
const daysAgo=s=>Math.round((TODAY-new Date(s+'T00:00:00Z'))/DAY);
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const TL={client:'Clients',edge:'Edge',web:'Web tier',api:'API tier',app:'Application tier',mw:'Middleware',db:'Database'};
const TIERS=Object.keys(TL);
const TEAM={client:'—',edge:'Network Security',web:'Web Platform',api:'API Engineering',app:'Core Applications',mw:'Integration',db:'Database Admins'};
const DEFLANE={edge:'DMZ',web:'DMZ',api:'App',app:'App',mw:'App',db:'DB'};
const LANES=['External','DMZ','App','DB','Infra'];
const LL={External:'External',DMZ:'DMZ',App:'App zone',DB:'DB zone',Infra:'Infrastructure'};
const PROTO={edge:'HTTPS',web:'HTTPS',api:'HTTPS',app:'HTTP',mw:'AMQP',db:'TCP'};
const LCIDR={prod:{DMZ:'10.10.0.0/24',App:'10.20.0.0/22',DB:'10.30.0.0/24'},dr:{DMZ:'10.110.0.0/24',App:'10.120.0.0/22',DB:'10.130.0.0/24'}};
const ZONES=[['10.10.0.','DMZ','10.10.0.0/24'],['10.110.0.','DMZ','10.110.0.0/24'],['10.20.','App','10.20.0.0/22'],['10.120.','App','10.120.0.0/22'],['10.30.0.','DB','10.30.0.0/24'],['10.130.0.','DB','10.130.0.0/24'],['10.99.','Mgmt','10.99.0.0/24']];
const LIFE={'Windows Server 2012 R2':'2023-10-10','Windows Server 2016':'2027-01-12','RHEL 7.9':'2024-06-30','Oracle Linux 7':'2024-12-31','VMware ESXi 7.0':'2025-10-02','Dell Unity OE 5.1':'2027-06-30'};
const CI_TYPES=['Server','Switch','Load balancer','Firewall','Hypervisor','Storage','Other'];
const STATES=['Discovered','Mapped','Attested','Retire candidate'];
const HLABEL={eol:'End of life',seen:'Not seen',soon:'EOL soon',ok:'Healthy',unk:'Not in CMDB'};
const HPILL={eol:'crit',seen:'warn',soon:'warn',ok:'ok',unk:'mute'};

function zoneOf(ip){ for(const z of ZONES) if(ip&&ip.startsWith(z[0])) return z[1]; return 'Unknown'; }
function lifecycle(os){
  const k=Object.keys(LIFE).find(x=>(os||'').includes(x)), d=k?LIFE[k]:null; if(!d) return {state:'none'};
  const left=-daysAgo(d);
  if(left<0) return {state:'eol',date:d,days:-left};
  return {state:left<=90?'soon':'ok',date:d,days:left};
}
function lifeText(os){
  const l=lifecycle(os);
  if(l.state==='none') return 'No lifecycle rule for this OS';
  if(l.state==='eol') return 'Support ended '+fd(l.date)+' ('+l.days+' d ago)';
  if(l.state==='soon') return 'Support ends '+fd(l.date)+' (in '+l.days+' d)';
  return 'Supported until '+fd(l.date);
}
const status=c=>(c.missing||daysAgo(c.lastSeen)>30)?'Not seen':'Active';
function health(c){
  if(!c) return 'unk';
  const l=lifecycle(c.os);
  if(l.state==='eol') return 'eol';
  if(status(c)==='Not seen') return 'seen';
  if(l.state==='soon') return 'soon';
  return 'ok';
}

/* ---------- seed data (stands in for a Lansweeper export plus declared mappings) ---------- */
function seed(){
  let n=1000;
  const mk=(type,name,ip,serial,os,model,kind,host,sw,seen)=>({id:'CI-'+(++n),type,name,ip,serial,os:os||'',model:model||'',kind:kind||'',host:host||'',switch:sw||'',lastSeen:seen?dateAgo(seen):TODAY_S,missing:false});
  const S=(name,ip,serial,os,kind,model,host,sw,seen)=>mk('Server',name,ip,serial,os,model,kind,host,sw,seen);
  const W19='Windows Server 2019',W16='Windows Server 2016',W12='Windows Server 2012 R2',R8='RHEL 8.6',R7='RHEL 7.9',O7='Oracle Linux 7',VM='VMware VM';
  const cis=[
    S('WEB-DMZ-01','10.10.0.11','SN-W001',W19,'VM',VM,'esx-dmz-01','SW-DMZ-01'),
    S('WEB-DMZ-02','10.10.0.12','SN-W002',W19,'VM',VM,'esx-dmz-02','SW-DMZ-01'),
    S('API-APP-01','10.20.0.21','SN-A001',R8,'VM',VM,'esx-app-01','SW-APP-01'),
    S('API-APP-02','10.20.0.22','SN-A002',R8,'VM',VM,'esx-app-02','SW-APP-01'),
    S('APP-APP-01','10.20.1.31','SN-A011',W16,'VM',VM,'esx-app-01','SW-APP-01'),
    S('APP-APP-02','10.20.1.32','SN-A012',W16,'VM',VM,'esx-app-02','SW-APP-01'),
    S('MQ-APP-01','10.20.2.41','SN-M001',R7,'VM',VM,'esx-app-01','SW-APP-01'),
    S('MQ-APP-02','10.20.2.42','SN-M002',R7,'VM',VM,'esx-app-02','SW-APP-01'),
    S('SQL-DB-01','10.30.0.51','SN-D001',W19,'Physical','Dell PowerEdge R750','','SW-DB-01'),
    S('SQL-DB-02','10.30.0.52','SN-D002',W19,'Physical','Dell PowerEdge R750','','SW-DB-01'),
    S('WEB-DR-01','10.110.0.11','SN-W101',W19,'VM',VM,'esx-dr-01','SW-DR-01'),
    S('API-DR-01','10.120.0.21','SN-A101',R8,'VM',VM,'esx-dr-01','SW-DR-01'),
    S('SQL-DR-01','10.130.0.51','SN-D101',W19,'Physical','Dell PowerEdge R650','','SW-DR-01',41),
    S('PAY-WEB-01','10.10.0.21','SN-P001',W19,'VM',VM,'esx-dmz-01','SW-DMZ-01'),
    S('PAY-API-01','10.20.0.61','SN-P011',R8,'VM',VM,'esx-app-01','SW-APP-01'),
    S('PAY-API-02','10.20.0.62','SN-P012',R8,'VM',VM,'esx-app-02','SW-APP-01'),
    S('PAY-APP-01','10.20.1.71','SN-P021',W16,'VM',VM,'esx-app-02','SW-APP-01'),
    S('ORA-DB-01','10.30.0.71','SN-P031',O7,'Physical','HPE ProLiant DL380 Gen10','','SW-DB-01'),
    S('ORA-DR-01','10.130.0.71','SN-P131',O7,'Physical','HPE ProLiant DL380 Gen10','','SW-DR-01'),
    S('LOS-WEB-01','10.10.0.31','SN-L001',W12,'VM',VM,'esx-dmz-02','SW-DMZ-01'),
    S('LOS-APP-01','10.20.1.81','SN-L011',W12,'VM',VM,'esx-app-01','SW-APP-01'),
    S('LOS-DB-01','10.30.0.81','SN-L021',W12,'Physical','Dell PowerEdge R740','','SW-DB-01'),
    S('BRN-APP-07','10.20.3.7','SN-B001',W12,'VM',VM,'esx-app-02','SW-APP-01',63),
    S('BRN-DB-07','10.30.0.97','SN-B002',W12,'VM',VM,'esx-app-02','SW-DB-01',63),
    S('FILE-MGT-01','10.99.0.20','SN-X001',W19,'VM',VM,'esx-app-01','SW-APP-01'),
    S('UAT-WEB-09','10.10.0.99','SN-X002',W19,'VM',VM,'esx-dmz-01','SW-DMZ-01'),
    S('TEST-APP-77','10.20.3.77','SN-X003',R8,'VM',VM,'esx-app-01','SW-APP-01',12),
    mk('Load balancer','F5-LTM-DMZ-01','10.10.0.5','SN-F001','BIG-IP 16.1','F5 BIG-IP i5800','','', 'SW-DMZ-01'),
    mk('Load balancer','F5-LTM-DR-01','10.110.0.5','SN-F101','BIG-IP 16.1','F5 BIG-IP i2800','','','SW-DR-01'),
    mk('Firewall','FW-EDGE-01','10.10.0.2','SN-FW01','PAN-OS 10.2','Palo Alto PA-5220','','','SW-DMZ-01'),
    mk('Switch','SW-DMZ-01','10.99.0.11','SN-S011','NX-OS 10.3','Cisco Nexus 9300'),
    mk('Switch','SW-APP-01','10.99.0.12','SN-S012','NX-OS 10.3','Cisco Nexus 9300'),
    mk('Switch','SW-DB-01','10.99.0.13','SN-S013','NX-OS 10.3','Cisco Nexus 9300'),
    mk('Switch','SW-DR-01','10.99.0.14','SN-S014','NX-OS 10.3','Cisco Nexus 9300'),
    mk('Hypervisor','esx-dmz-01','10.99.0.31','SN-H001','VMware ESXi 7.0','Dell PowerEdge R750','','','SW-DMZ-01'),
    mk('Hypervisor','esx-dmz-02','10.99.0.32','SN-H002','VMware ESXi 8.0','Dell PowerEdge R750','','','SW-DMZ-01'),
    mk('Hypervisor','esx-app-01','10.99.0.33','SN-H003','VMware ESXi 8.0','Dell PowerEdge R760','','','SW-APP-01'),
    mk('Hypervisor','esx-app-02','10.99.0.34','SN-H004','VMware ESXi 7.0','Dell PowerEdge R750','','','SW-APP-01'),
    mk('Hypervisor','esx-dr-01','10.99.0.35','SN-H005','VMware ESXi 8.0','Dell PowerEdge R760','','','SW-DR-01'),
    mk('Storage','SAN-01','10.99.0.41','SN-ST01','Dell Unity OE 5.1','Dell Unity XT 480','','','SW-DB-01'),
    mk('Storage','SAN-DR-01','10.99.0.42','SN-ST02','Dell Unity OE 5.1','Dell Unity XT 480','','','SW-DR-01')
  ];
  cis.forEach(c=>{ c.storage=c.type==='Hypervisor'?(c.name==='esx-dr-01'?'SAN-DR-01':'SAN-01'):''; });
  const C=(id,tier,name,tech,port,prod,dr)=>({id,tier,name,tech,port,items:{prod,dr:dr||[]}});
  const F=(from,to,label)=>({from,to,label});
  const apps=[
    {id:'web',service:'Customer Services',name:'Customer Web Portal',code:'APP-0001',tier:'Tier 1',crit:'Critical',owner:'Digital Channels',dataClass:'Confidential',rto:'4 h',state:'Attested',attested:dateAgo(67),
     changes:{wb:{id:'CHG-10482',title:'IIS cumulative patch · 22 Dec'},db:{id:'CHG-10497',title:'AG failover test · 3 Jan'}},
     comps:[
      C('cl','client','Customers','Internet and mobile app','',[]),
      C('ed','edge','Edge load balancing','F5 BIG-IP LTM + firewall','443',['F5-LTM-DMZ-01','FW-EDGE-01'],['F5-LTM-DR-01']),
      C('wb','web','Website front-end','IIS 10 · ASP.NET','443',['WEB-DMZ-01','WEB-DMZ-02'],['WEB-DR-01']),
      C('ap','api','Public API','Spring Boot 2.7','8443',['API-APP-01','API-APP-02'],['API-DR-01']),
      C('sv','app','Core account services','.NET Framework 4.8','8080',['APP-APP-01','APP-APP-02'],[]),
      C('mq','mw','Message queue','IBM MQ 9.1','1414',['MQ-APP-01','MQ-APP-02'],[]),
      C('db','db','Customer database','SQL Server 2019 AG','1433',['SQL-DB-01','SQL-DB-02'],['SQL-DR-01'])],
     flows:[F('cl','ed','HTTPS 443'),F('ed','wb','HTTPS 443'),F('wb','ap','HTTPS 8443'),F('ap','sv','HTTP 8080'),F('sv','mq','AMQP 1414'),F('sv','db','TDS 1433')]},
    {id:'pay',service:'Payments',name:'Payments Gateway',code:'APP-0002',tier:'Tier 1',crit:'Critical',owner:'Payments Engineering',dataClass:'Restricted (PCI)',rto:'2 h',state:'Mapped',attested:dateAgo(162),
     changes:{},
     comps:[
      C('cl','client','Merchants and cardholders','Internet','',[]),
      C('ed','edge','Edge load balancing','F5 BIG-IP LTM + firewall','443',['F5-LTM-DMZ-01','FW-EDGE-01'],[]),
      C('wb','web','Payment front-end','IIS 10','443',['PAY-WEB-01'],[]),
      C('ap','api','Payments API','Spring Boot 2.7','8443',['PAY-API-01','PAY-API-02'],[]),
      C('sv','app','Authorisation engine','Java 11 · WebLogic','7001',['PAY-APP-01'],[]),
      C('db','db','Cards database','Oracle 19c','1521',['ORA-DB-01'],['ORA-DR-01'])],
     flows:[F('cl','ed','HTTPS 443'),F('ed','wb','HTTPS 443'),F('wb','ap','HTTPS 8443'),F('ap','sv','T3 7001'),F('sv','db','SQLNet 1521')]},
    {id:'los',service:'Customer Services',name:'Order Management Portal',code:'APP-0003',tier:'Tier 2',crit:'High',owner:'Lending Technology',dataClass:'Confidential',rto:'24 h',state:'Discovered',attested:'',
     changes:{},
     comps:[
      C('cl','client','Loan officers','Intranet and internet','',[]),
      C('ed','edge','Edge load balancing','F5 BIG-IP LTM','443',['F5-LTM-DMZ-01'],[]),
      C('wb','web','Order portal front-end','IIS 8.5','443',['LOS-WEB-01'],[]),
      C('sv','app','Order processing','.NET 4.6','8080',['LOS-APP-01'],[]),
      C('db','db','Order database','SQL Server 2012','1433',['LOS-DB-01'],[])],
     flows:[F('cl','ed','HTTPS 443'),F('ed','wb','HTTPS 443'),F('wb','sv','HTTP 8080'),F('sv','db','TDS 1433')]},
    {id:'brn',service:'Corporate Services',name:'Finance Reporting',code:'APP-0004',tier:'Tier 3',crit:'Low',owner:'Finance IT',dataClass:'Internal',rto:'72 h',state:'Retire candidate',attested:dateAgo(210),
     changes:{},
     comps:[
      C('sv','app','Report service','SSRS 2012','80',['BRN-APP-07'],[]),
      C('db','db','Reporting database','SQL Server 2012','1433',['BRN-DB-07'],[])],
     flows:[F('sv','db','TDS 1433')]}
  ];
  return {cis,apps,nextId:n,importLog:[{when:'12/12/2026 06:00',text:'Initial load: 40 CIs from Lansweeper export (40 new)'}]};
}

/* ---------- state ---------- */
let state=null;
/* ---------- storage: Azure DevOps Extension Data Service (collection scope), localStorage when run standalone ---------- */
const Store={COLL:'it-atlas',DOC:'state',svc:null,timer:null,last:'',blocked:false,
  init(cb){
    const local=()=>{ let d=null; try{ d=JSON.parse(localStorage.getItem('it-atlas-state')||'null'); }catch(e){} cb(d); };
    if(!window.VSS){ local(); return; }
    document.body.classList.add('hosted');
    VSS.init({explicitNotifyLoaded:true,usePlatformStyles:false,applyTheme:false});
    VSS.ready(()=>{
      VSS.getService(VSS.ServiceIds.ExtensionData).then(svc=>{
        Store.svc=svc;
        svc.getDocument(Store.COLL,Store.DOC).then(doc=>{ cb(doc&&doc.state); VSS.notifyLoadSucceeded(); },
          err=>{ const m=String((err&&(err.message||err.serverError&&err.serverError.message))||''), st=err&&err.status;
            if(st===404||/DocumentDoesNotExist|does not exist|not found/i.test(m)) cb(null); else { Store.blocked=true; cb(null); setTimeout(()=>toast('Could not read saved data ('+(m||st||'error')+'). Changes will not be saved.'),600); }
            VSS.notifyLoadSucceeded(); });
      },err=>{ Store.blocked=true; cb(null); VSS.notifyLoadSucceeded(); });
    });
  },
  touch(){ if(!state||Store.blocked) return; clearTimeout(Store.timer); Store.timer=setTimeout(Store.flush,700); },
  flush(){
    if(!state||Store.blocked) return; clearTimeout(Store.timer);
    const json=JSON.stringify(LIVE?Object.assign({},state,LIVE.keep):state); if(json===Store.last) return; Store.last=json;
    if(Store.svc){
      Store.svc.setDocument(Store.COLL,{id:Store.DOC,state:JSON.parse(json),__etag:-1}).then(()=>Store.status('Saved'),err=>{ Store.last=''; Store.status('Save failed'); toast('Could not save: '+((err&&err.message)||'unknown error')); });
    } else { try{ localStorage.setItem('it-atlas-state',json); Store.status('Saved'); }catch(e){ Store.status('Save failed'); } }
  },
  status(t){ const el=$('#savestat'); if(el) el.textContent=t; }
};
window.addEventListener('beforeunload',()=>Store.flush());
document.addEventListener('visibilitychange',()=>{ if(document.hidden) Store.flush(); });

const ui={appGroup:false,scope:'portfolio',app:'web',env:'prod',overlay:'health',detail:'comp',infra:false,exp:new Set(),sel:null,hover:null,pos:{},view:{x:0,y:0,k:1},hintOff:false,sqlOpen:false,pendingPan:null,inv:{q:'',type:'',h:'',unm:false},imp:{csv:'',res:null},aimp:{csv:'',res:null},bulk:null,stype:{},appq:'',edit:false,pal:{q:'',k:'all'},armed:null,invF:new Set(),invSort:{k:'name',d:1},appF:new Set(),appSort:{k:'name',d:1},appGroup:false,shut:new Set()};
const ci=name=>state.cis.find(c=>c.name===name);
const curApp=()=>state.apps.find(a=>a.id===ui.app)||state.apps[0];
const attDays=a=>a.attested?daysAgo(a.attested):null;
const attOver=a=>{const d=attDays(a);return d===null||d>90;};
function mappedTo(name){
  const r=[];
  state.apps.forEach(a=>a.comps.forEach(c=>['prod','dr'].forEach(e=>{ if(c.items[e].includes(name)) r.push({app:a,comp:c,env:e}); })));
  return r;
}
function appCIs(a){ const s=new Set(); a.comps.forEach(c=>['prod','dr'].forEach(e=>c.items[e].forEach(n=>s.add(n)))); return [...s]; }
function appStats(a){
  const names=appCIs(a); let eol=0,seen=0,soon=0;
  names.forEach(n=>{const h=health(ci(n)); if(h==='eol')eol++; else if(h==='seen')seen++; else if(h==='soon')soon++;});
  const real=a.comps.filter(c=>c.tier!=='client');
  return {n:names.length,eol,seen,soon,dr:real.filter(c=>c.items.dr.length).length,total:real.length};
}
const pill=(cls,t)=>`<span class="pill ${cls}">${esc(t)}</span>`;
const critPill=c=>pill(c==='Critical'?'crit':c==='High'?'warn':'mute',c);
const statePill=s=>pill(s==='Attested'?'ok':s==='Mapped'?'info':s==='Discovered'?'warn':'mute',s);
function toast(t){ const el=$('#toast'); el.textContent=t; el.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>el.hidden=true,3200); }

/* ---------- branding (configurable in Settings) ---------- */
const DEF_BRAND={name:'IT ATLAS',logo:'',theme:'#0078d4'};
const THEME_RE=/^#[0-9a-fA-F]{6}$/;
const THEMES=[['#0078d4','Azure blue'],['#038387','Teal'],['#107c10','Green'],['#5c2d91','Purple'],['#a4262c','Crimson'],['#ca5010','Orange'],['#44546a','Slate']];
const LOGO_RE=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
const safeLogo=v=>(typeof v==='string'&&v.length<=400000&&LOGO_RE.test(v))?v:'';
const brand=()=>{ const b=Object.assign({},DEF_BRAND,(state&&state.settings)||{}); b.logo=safeLogo(b.logo); b.theme=THEME_RE.test(b.theme)?b.theme.toLowerCase():DEF_BRAND.theme; b.name=String(b.name==null?DEF_BRAND.name:b.name).slice(0,40); return b; };
const DEFAULT_LOGO='../images/logo.png';
function brandInner(b){ return '<span class="blogo"><img src="'+(b.logo?esc(safeLogo(b.logo)):DEFAULT_LOGO)+'" alt=""></span><b>'+esc(b.name)+'</b>'; }
function addAccess(x){
  const l=accessList(); if(l.some(y=>y.t===x.t&&y.k.toLowerCase()===x.k.toLowerCase())){ toast('Already on the list.'); return; } if(l.length>=50){ toast('The list is limited to 50 entries.'); return; }
  const u=window.VSS?me():null, add=[x]; if(!l.length&&u&&u[0]&&!(x.t==='u'&&u.includes(x.k.toLowerCase()))) add.unshift({t:'u',n:(ctx()&&ctx().user&&ctx().user.name)||u[0],k:u[0]});
  state.settings=Object.assign(brand(),{access:[...l,...add]}); accessState=null; render(); toast('Added.'); }
let accTimer=null;
async function accSearch(q){
  const box=$('#acc-res'); if(!box) return; q=q.trim(); if(q.length<2){ box.innerHTML=''; ui.accRes=[]; return; }
  box.innerHTML='<div class="muted hlp">Searching…</div>'; const out=[]; let err='';
  try{ if(!teamsCache) teamsCache=(await api('_apis/projects/'+ctx().project.id+'/teams?$top=200&api-version=6.0')).value||[];
    teamsCache.filter(t=>String(t.name).toLowerCase().includes(q.toLowerCase())).slice(0,8).forEach(t=>out.push({t:'t',n:String(t.name),k:String(t.id)})); }catch(e){ err='Could not load teams.'; }
  try{ const rs=await api('_apis/IdentityPicker/Identities?api-version=5.0-preview.1',{method:'POST',body:JSON.stringify({query:q,identityTypes:['user'],operationScopes:['ims','source'],options:{MinResults:5,MaxResults:12},properties:['DisplayName','Mail','SamAccountName']})});
    (((rs.results||[])[0]||{}).identities||[]).filter(i=>String(i.entityType||'user').toLowerCase()==='user').slice(0,10).forEach(i=>{ const k=String(i.mail||i.samAccountName||'').toLowerCase(); if(k) out.push({t:'u',n:String(i.displayName||i.mail||k),k}); }); }catch(e){ err=(err?err+' ':'')+'Could not search people.'; }
  if($('#acc-q')&&$('#acc-q').value.trim()!==q) return;
  ui.accRes=out; box.innerHTML=out.map((x,i)=>'<button class="accopt" data-act="acc-pick" data-v="'+i+'"><span class="pill">'+(x.t==='t'?'Team':'Person')+'</span> <b>'+esc(x.n)+'</b>'+(x.t==='u'?' <span class="muted">'+esc(x.k)+'</span>':'')+'</button>').join('')+(err?'<div class="muted hlp">'+esc(err)+' You can still add by email below.</div>':'')+(!out.length&&!err?'<div class="muted hlp">No match.</div>':''); }
function applyTheme(hex){ const c=[1,3,5].map(i=>parseInt(hex.substr(i,2),16)), mx=(v,t,k)=>Math.round(v+(t-v)*k), lum=(.299*c[0]+.587*c[1]+.114*c[2])/255, st=document.documentElement.style, ink=lum>.62?'#201f1e':'#ffffff';
  st.setProperty('--accent',hex); st.setProperty('--accent-soft','rgb('+c.map(v=>mx(v,255,.9)).join(',')+')'); st.setProperty('--accent-ink',ink); st.setProperty('--bar',hex); st.setProperty('--bar-ink',ink); }
function applyBrand(){ const b=brand(); applyTheme(b.theme); $$('#brand,#brand2').forEach(el=>{ el.innerHTML=brandInner(b); }); document.title=b.name; Store.touch(); $$('.bn').forEach(x=>x.textContent=b.name); const pv=$('#brand-prev'); if(pv) pv.innerHTML=brandInner(b); }
function viewSettings(){
  const b=brand(), tab=ui.setTab==='data'?'data':ui.setTab==='access'?'access':ui.setTab==='wi'?'wi':'brand';
  const tabs='<div class="stabs" role="tablist">'+[['brand','Branding'],['access','Access'],['wi','Work items'],['data','Data and backup']].map(x=>'<button role="tab" aria-selected="'+(tab===x[0])+'" class="'+(tab===x[0]?'on':'')+'" data-act="set-tab" data-v="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>';
  if(tab==='wi') return wiTab(tabs);
  if(tab==='access'){ const l=accessList(), u=window.VSS?me():null; return '<div class="ptitle"><h1>Settings</h1></div>'+tabs+'<p class="lead">Who can open IT ATLAS settings and Lansweeper import.</p>'+
    '<div class="setcard"><h2>Allowed people and teams</h2><p class="muted" style="margin:0 0 12px">These pages sit under Project settings, so project administrators already reach them. Add people or teams to limit access to those named below. Leave the list empty to allow everyone who can open Project settings.</p>'+
    (l.length?'<div class="list">'+l.map((x,i)=>'<div class="row"><span><span class="pill">'+(x.t==='t'?'Team':'Person')+'</span> <b>'+esc(x.n)+'</b>'+(x.t==='u'&&x.k!==x.n.toLowerCase()?' <span class="muted">'+esc(x.k)+'</span>':'')+'</span><button class="btn sm" data-act="acc-rm" data-v="'+i+'">Remove</button></div>').join('')+'</div>':'<div class="muted" style="margin:0 0 8px">No one is listed, so access is not limited.</div>')+
    '<h3 style="margin:16px 0 6px;font-size:14px">Search people and teams</h3><input class="inp" id="acc-q" maxlength="60" placeholder="Type a name or team (at least 2 letters)" autocomplete="off" aria-label="Search people and teams" style="width:340px"><div id="acc-res" class="accres"></div>'+
    '<h3 style="margin:16px 0 6px;font-size:14px">Or add by email</h3><div class="gap"><input class="inp" id="acc-new" maxlength="120" placeholder="name@company.com" autocomplete="off" aria-label="Email or sign-in name" style="width:340px"><button class="btn" data-act="acc-add">Add person</button></div>'+
    '<p class="muted hlp" style="margin-top:10px">Adding the first entry also adds you'+(u&&u[0]?' ('+esc(u[0])+')':'')+' so you are not locked out. This limits who can open these pages in IT ATLAS. It is not a server-side permission, so keep sensitive data out of the application.</p></div>'; }
  if(tab==='brand') return '<div class="ptitle"><h1>Settings</h1></div>'+tabs+'<p class="lead">Name and logo shown in the navigation, the browser tab title and the breadcrumbs.</p>'+
  '<div class="setcard"><h2>Application branding</h2>'+
  '<div class="setrow"><label for="set-name">Application name</label><div><input class="inp" id="set-name" maxlength="40" value="'+esc(b.name)+'" aria-label="Application name"><div class="muted hlp">Up to 40 characters. Changes apply immediately.</div></div></div>'+
  '<div class="setrow"><label for="set-map">Map screen name</label><div><input class="inp" id="set-map" maxlength="30" value="'+esc(nmName())+'" aria-label="Map screen name"><div class="muted hlp">Shown in the navigation and as the page title of the connected map. Default: IT NeuroMap.</div></div></div>'+
  '<div class="setrow"><label>Logo</label><div><div class="gap"><label class="btn" for="set-logo">Upload logo</label><input type="file" id="set-logo" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden>'+(b.logo?'<button class="btn" data-act="logo-clear">Remove logo</button>':'')+'</div><div class="muted hlp">PNG, JPG, SVG or WebP. It is scaled down to fit the navigation and shown directly in the navigation at 30 px high with no frame.</div></div></div>'+
  '<div class="setrow"><label>Preview</label><div><div class="brandprev"><div class="brand" id="brand-prev">'+brandInner(b)+'</div></div></div></div>'+
  '<div class="bar" style="margin:14px 0 0"><button class="btn" data-act="brand-reset">Reset to default</button></div></div>'+
  '<div class="setcard" style="margin-top:18px"><h2>Theme colour</h2><p class="muted" style="margin:0 0 12px">Changes the top bar, buttons and highlights. The default is the Azure DevOps blue.</p><div class="gap" style="margin-bottom:12px">'+THEMES.map(x=>'<button class="sw2'+(b.theme===x[0]?' on':'')+'" style="background:'+x[0]+'" data-act="theme-set" data-v="'+x[0]+'" title="'+x[1]+'" aria-label="'+x[1]+'"></button>').join('')+'</div><div class="gap"><label for="set-theme">Custom colour</label><input type="color" id="set-theme" value="'+b.theme+'" aria-label="Custom colour"><input class="inp" id="set-theme-hex" maxlength="7" style="width:110px" value="'+b.theme+'" aria-label="Hex colour"><button class="btn" data-act="theme-set" data-v="#0078d4">Reset to Azure blue</button></div></div>'+
  '';
  return '<div class="ptitle"><h1>Settings</h1></div>'+tabs+'<p class="lead">Where your data lives, backup and restore, and sample data.</p>'+
  '<div class="setcard"><h2>Data</h2><p class="muted" style="margin:0 0 12px">Everything is stored in this Azure DevOps collection (Extension Data Service) and shared with everyone who can open IT ATLAS. <span id="savestat" class="stbar"></span></p>'+
  '<div class="gap"><button class="btn" data-act="data-export">Download backup (JSON)</button><label class="btn" for="restore-file">Restore from backup</label><input type="file" id="restore-file" accept=".json,application/json" hidden>'+'</div></div>'+
  '<div class="setcard" style="margin-top:18px"><h2>Sample data</h2><p class="muted" style="margin:0 0 12px">'+(state.demo
    ?'You are looking at <b>sample data</b>. '+(state.stash?'Your own data is kept safe and comes back when you hide the sample data. Changes you make while sample data is shown are not kept.':'Clearing it starts you with an empty CMDB.')
    :'Show a ready-made example (servers, applications and flows) to explore the app. Your own data is kept aside and comes back when you hide the sample data. Changes you make while sample data is shown are not kept.')+'</p>'+
  '<div class="gap">'+(state.demo?'<button class="btn" data-act="demo-clear">'+(state.stash?'Hide sample data':'Clear sample data')+'</button>':'<button class="btn" data-act="demo-show">Show sample data</button>')+'</div></div>';
}
function setLogo(file){
  if(!file) return;
  if(!/^image\//.test(file.type)) return toast('Choose an image file.');
  if(file.size>2*1024*1024) return toast('That image is over 2 MB. Choose a smaller one.');
  const fr=new FileReader();
  fr.onload=()=>{ const img=new Image(); img.onload=()=>{
      const H=64, k=Math.min(1,H/img.height), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(img.width*k)); c.height=Math.max(1,Math.round(img.height*k));
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      state.settings=Object.assign(brand(),{logo:c.toDataURL('image/png')}); applyBrand(); render(); toast('Logo updated.'); };
    img.onerror=()=>toast('Could not read that image.'); img.src=String(fr.result); };
  fr.readAsDataURL(file);
}

/* ---------- routing and shell ---------- */
/* Settings and Lansweeper import live in Project settings (their own hub pages, data-page on <html>); the main hub shows everything else */
const PAGE=document.documentElement.dataset.page||'';
const ROUTES=PAGE?[PAGE]:['map','neuro','applications','inventory'];
const route=()=>{ if(PAGE) return PAGE; const h=location.hash.slice(1); return ROUTES.includes(h)?h:'map'; };
const me=()=>{ try{ const u=window.VSS&&VSS.getWebContext&&VSS.getWebContext().user; return u?[u.email,u.uniqueName].filter(x=>typeof x==='string'&&x).map(x=>x.toLowerCase()):null; }catch(e){ return null; } };
const normAcc=x=>{ if(typeof x==='string'&&x){ return {t:'u',n:x.slice(0,120),k:x.toLowerCase().slice(0,120)}; } if(x&&typeof x==='object'&&(x.t==='u'||x.t==='t')&&typeof x.n==='string'&&x.n&&typeof x.k==='string'&&x.k) return {t:x.t,n:x.n.slice(0,120),k:x.k.slice(0,120)}; return null; };
const accessList=()=>{ const a=state&&state.settings&&state.settings.access; return Array.isArray(a)?a.map(normAcc).filter(Boolean):[]; };
const ctx=()=>{ try{ return window.VSS&&VSS.getWebContext?VSS.getWebContext():null; }catch(e){ return null; } };
async function api(path,opts){ const c=ctx(); if(!c||!c.collection) throw new Error('no context'); const t=await VSS.getAccessToken(); const base=String(c.collection.uri).replace(/\/?$/,'/');
  const h=Object.assign({'Authorization':'Bearer '+t.token,'Content-Type':'application/json','Accept':'application/json'},(opts&&opts.headers)||{});
  const res=await fetch(base+path,Object.assign({},opts||{},{headers:h})); if(!res.ok){ let m=''; try{ m=String((await res.json()).message||''); }catch(e){} throw new Error('HTTP '+res.status+(m?': '+m.slice(0,160):'')); } return res.json(); }
let accessState=null, accessErr=false, teamsCache=null;
async function checkAccess(){
  const l=accessList(); accessErr=false; if(!l.length||!window.VSS){ accessState=true; return; }
  const u=me()||[], c=ctx(), uid=c&&c.user&&c.user.id;
  if(l.some(x=>x.t==='u'&&u.includes(x.k.toLowerCase()))){ accessState=true; return; }
  for(const t of l.filter(x=>x.t==='t')){
    try{ const rs=await api('_apis/projects/'+c.project.id+'/teams/'+encodeURIComponent(t.k)+'/members?$top=1000&api-version=6.0');
      if((rs.value||[]).some(m=>m.identity&&(m.identity.id===uid||u.includes(String(m.identity.uniqueName||'').toLowerCase())))){ accessState=true; return; } }catch(e){ accessErr=true; }
  }
  accessState=false; }
function rail(){
  if(PAGE){ document.body.classList.add('solo'); return; }
  const r=route(); setTimeout(applyBrand,0);
  const item=(id,label,ic,n)=>`<a href="#${id}" ${r===id?'aria-current="page"':''}>${ico(ic,19)}<span>${label}</span>${n!==undefined?`<span class="n">${n}</span>`:''}</a>`;
  $('#rail').innerHTML=
    `<div class="brand railbrand" id="brand2"></div><h3>Explore</h3>${item('map','Service map','graph')}${item('neuro','<span class="nm-navlab">'+esc(nmName())+'</span>','hyper')}${item('applications','Applications','grid',state.apps.length)}${item('inventory','CI inventory','server',state.cis.length)}`+
    wiBox()+(state.demo?'<div class="demobox">You are looking at <b>sample data</b>.<button class="btn" data-act="demo-clear">'+(state.stash?'Hide sample data':'Clear sample data')+'</button></div>':'');
}
const RLAB={inventory:['Explore','CI inventory'],appimport:['Maintain','Application import'],import:['Maintain','Lansweeper import'],mapping:['Maintain','Mapping'],settings:['Maintain','Settings']};
Object.defineProperty(RLAB,'neuro',{get:()=>['Explore',nmName()],enumerable:true});
const crumbHTML=r=>'<div class="crumb2"><span>'+RLAB[r][0]+'</span><i>/</i><span class="cur">'+RLAB[r][1]+'</span></div>';
function render(){
  applyBrand(); rail(); closeDrawer(); buildDatalists();
  const r=route(), m=$('#main');
  m.className=r==='map'?'mapmode':'ado'; if(r==='neuro') NM.anim=true; if(r!=='neuro') NM.fs=false; document.body.classList.toggle('nmfs',r==='neuro'&&NM.fs);
  if(PAGE&&accessState===null){ m.innerHTML='<p class="lead" style="margin-top:20px">Checking access…</p>'; checkAccess().then(()=>render()); return; }
  if(PAGE&&!accessState){ m.innerHTML='<div class="ptitle"><h1>No access</h1></div><p class="lead">You do not have access to this page. Ask a project administrator to add you (or your team) under IT ATLAS settings, Access.</p>'+(accessErr?'<p class="muted">Team membership could not be checked, so access was denied.</p>':''); return; }
  if((!PAGE||PAGE==='import')&&WILOAD){ m.className='ado'; m.innerHTML='<p class="lead" style="margin-top:20px">Loading work items…</p>'; return; }
  if(PAGE==='import'&&wiCfg().enabled&&!LIVE){ m.className='ado'; m.innerHTML='<div class="ptitle"><h1>Lansweeper import</h1></div><p class="lead">The work items could not be read, so the import is unavailable.</p>'+(WIERR?'<p class="muted">'+esc(WIERR)+'</p>':'')+'<div class="gap"><button class="btn" data-act="wi-reload">Try again</button></div>'; return; }
  if((PAGE==='appimport'||PAGE==='mapping')&&wiCfg().enabled){ m.className='ado'; m.innerHTML='<div class="ptitle"><h1>'+RLAB[PAGE][1]+'</h1></div><p class="lead">Not used while IT ATLAS reads applications, CIs and links from work items. Change them as work items, or use IT NeuroMap, then reload.</p>'; return; }
  if(LIVE&&(r==='mapping'||r==='appimport')){ m.className='ado'; m.innerHTML=crumbHTML(r)+'<div class="ptitle"><h1>'+RLAB[r][1]+'</h1></div><p class="lead">'+WI_LOCK+'</p>'; return; }
  const noApps=!state.apps.length&&(r==='map'||r==='mapping');
  if(noApps){ m.className='ado'; m.innerHTML=emptyHTML(r); return; }
  m.innerHTML=(r==='map'||r==='applications'||PAGE?'':crumbHTML(r))+({map:viewMap,applications:viewApplications,inventory:viewInventory,import:viewImport,appimport:viewAppImport,mapping:viewMapping,settings:viewSettings,neuro:viewNeuro})[r]();
  if(r==='map') afterMap();
  if(r==='neuro') afterNeuro();
  if(r==='inventory') renderInvTable();
  if(r==='applications') renderAppList();
  if(r==='import') renderImpOut();
  if(r==='appimport') renderAppImpOut();
  if(r==='mapping') renderPal();
  if(r!=='map') m.scrollTop=0;
  Store.touch();
}

/* ---------- icons ---------- */
const IC={
  user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7',
  edge:'M3 12h5l4-6h9M8 12l4 6h9M18 3l3 3-3 3M18 15l3 3-3 3',
  web:'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
  api:'M8 4c-2 0-3 1-3 3v2c0 1.5-1 3-2 3 1 0 2 1.5 2 3v2c0 2 1 3 3 3M16 4c2 0 3 1 3 3v2c0 1.5 1 3 2 3-1 0-2 1.5-2 3v2c0 2-1 3-3 3',
  app:'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5',
  mw:'M4 6h12M4 12h16M4 18h12M17 3l3 3-3 3',
  db:'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3',
  server:'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
  switch:'M3 7h18v10H3zM7 12h.01M11 12h.01M15 12h.01M19 12h.01',
  firewall:'M3 5h18v14H3zM3 10h18M3 15h18M9 5v5M15 10v5M9 15v4',
  hyper:'M12 3l9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
  gear:'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  chev:'M6 9l6 6 6-6',
  arrow:'M5 12h14M13 6l6 6-6 6',
  graph:'M6 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM18 14a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM6 21a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM8 7l8 4M8 17l8-4',
  upload:'M12 16V4M7 9l5-5 5 5M4 20h16',
  link:'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  board:'M4 4h5v16H4zM10.5 4h5v10h-5zM17 4h3v6h-3z',
  gate:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4'
};
const ico=(k,sz=18)=>'<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+IC[k]+'"/></svg>';
const TIER_ICON={client:'user',edge:'edge',web:'web',api:'api',app:'app',mw:'mw',db:'db'};
const TYPE_ICON={'Storage':'server','Other':'switch','Server':'server','Load balancer':'edge','Firewall':'firewall','Switch':'switch','Hypervisor':'hyper'};
const rowIcon=(x,tier)=>!x?'server':(x.type==='Server'?(tier==='db'?'db':tier==='mw'?'mw':'server'):(TYPE_ICON[x.type]||'server'));

function hbarHTML(ids){
  const c={ok:0,soon:0,seen:0,eol:0}; ids.forEach(n=>{const h=health(ci(n)); if(c[h]!==undefined)c[h]++;});
  const t=Math.max(1,ids.length);
  return '<div class="hbar">'+['ok','soon','seen','eol'].map(k=>c[k]?'<i class="s-'+k+'" style="width:'+(c[k]/t*100)+'%"></i>':'').join('')+'</div>';
}

/* ---------- search with type (used on the map, inventory and mapping) ---------- */
const STYPES=[['all','All types'],['app','Applications'],['tier','Tiers'],['Server','Servers'],['Network','Network devices'],['Hypervisor','Hypervisors']];
const CSTYPES=[['ci','All CIs'],['Server','Servers'],['Network','Network devices'],['Hypervisor','Hypervisors']];
const PH={all:'Search applications, tiers or CIs',app:'Application name',tier:'Tier name',Server:'Server name, IP, serial or OS',Network:'Switch, F5 or firewall name',Hypervisor:'Hypervisor host name',ci:'CI name, IP or serial'};
const ckind=c=>c.type==='Server'?'Server':c.type==='Hypervisor'?'Hypervisor':'Network';
function searchHTML(id,types,val){
  const cur=ui.stype[id]||types[0][0];
  return '<div class="sbox"><select data-stype="'+id+'" aria-label="Search type">'+types.map(t=>'<option value="'+t[0]+'"'+(t[0]===cur?' selected':'')+'>'+t[1]+'</option>').join('')+'</select><input id="'+id+'" type="search" list="dl-'+cur+'" placeholder="'+esc(PH[cur])+'" value="'+esc(val||'')+'" aria-label="Search"></div>';
}
function buildDatalists(){
  const el=$('#dls'); if(!el) return;
  const opts=a=>[...new Set(a)].map(n=>'<option value="'+esc(n)+'"></option>').join('');
  const apps=state.apps.map(a=>a.name), tiers=state.apps.flatMap(a=>a.comps.filter(c=>c.tier!=='client').map(c=>c.name)), by=k=>state.cis.filter(c=>ckind(c)===k).map(c=>c.name), all=state.cis.map(c=>c.name);
  el.innerHTML=[['all',[...apps,...tiers,...all]],['app',apps],['tier',tiers],['Server',by('Server')],['Network',by('Network')],['Hypervisor',by('Hypervisor')],['ci',all]].map(([k,l])=>'<datalist id="dl-'+k+'">'+opts(l)+'</datalist>').join('');
}

/* ---------- applications ---------- */
function appMatch(a,q,ty){
  if(!q) return {ok:true,hits:[]};
  const has=t=>t.toLowerCase().includes(q), tiers=a.comps.filter(c=>c.tier!=='client'), cis=appCIs(a).map(ci).filter(Boolean);
  const appHit=has(a.name+' '+a.code+' '+a.owner+' '+a.service);
  const th=tiers.filter(c=>has(c.name+' '+c.tech)).map(c=>c.name);
  const ch=cis.filter(c=>(ty==='all'||ckind(c)===ty)&&has([c.name,c.ip,c.serial,c.os,c.model].join(' '))).map(c=>c.name);
  if(ty==='app') return {ok:appHit,hits:[]};
  if(ty==='tier') return {ok:th.length>0,hits:th};
  if(ty==='all') return {ok:appHit||th.length>0||ch.length>0,hits:[...th,...ch]};
  return {ok:ch.length>0,hits:ch};
}
const cmp=(a,b)=>typeof a==='number'&&typeof b==='number'?a-b:String(a).localeCompare(String(b));
const hrs=t=>parseFloat(t)||0;
const APPF=[['crit','Critical',a=>a.crit==='Critical'],['high','High',a=>a.crit==='High'],['eol','Has EOL',a=>appStats(a).eol>0],['eos','EOS ≤ 90d',a=>appStats(a).soon>0],['seen','Not seen',a=>appStats(a).seen>0],['nodr','Missing DR',a=>{const s=appStats(a);return s.dr<s.total;}]];
const APPK={name:a=>a.name,service:a=>a.service,crit:a=>CRO[a.crit]??9,owner:a=>a.owner,rto:a=>hrs(a.rto),data:a=>a.dataClass,cis:a=>appStats(a).n,eol:a=>appStats(a).eol,eos:a=>appStats(a).soon,seen:a=>appStats(a).seen,dr:a=>{const s=appStats(a);return s.total?s.dr/s.total:1;},health:a=>{const s=appStats(a);return s.eol+s.seen+s.soon;}};
const CRO={Critical:0,High:1,Medium:2,Low:3};
function appCols(){ return [['Application','name'],...(ui.appGroup?[]:[['Business service','service']]),['Criticality','crit'],['Owner','owner'],['RTO','rto'],['Data class','data'],...appFields().map(f=>[f.label,'cf:'+f.key]),['CIs','cis','r'],['EOL','eol','r'],['EOS ≤ 90d','eos','r'],['Not seen','seen','r'],['With DR','dr'],['CI health','health']]; }
const SORTI='<svg class="sa" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v8M2.5 6.5L6 10l3.5-3.5"/></svg>';
function appHead(){ return '<tr>'+appCols().map(([l,k,r])=>'<th class="srt'+(r?' r':'')+(ui.appSort.k===k?' on '+(ui.appSort.d>0?'asc':'desc'):'')+'" data-act="app-sort" data-v="'+k+'" tabindex="0" role="button" aria-label="Sort by '+esc(l)+'"><span>'+esc(l)+'</span>'+SORTI+'</th>').join('')+'</tr>'; }
function appChips(){
  const on=ui.appF; 
  return '<span class="fl"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>Filters</span>'+
  APPF.map(([id,l,f])=>'<button class="fchip'+(on.has(id)?' on':'')+'" data-act="app-chip" data-v="'+id+'" aria-pressed="'+on.has(id)+'">'+l+'<i>'+state.apps.filter(f).length+'</i></button>').join('')+
  (on.size?'<button class="clr" data-act="app-clear">Clear filters</button>':'');
}
function viewApplications(){
  return '<div class="crumb2"><a href="#map" class="bn">'+esc(brand().name)+'</a><i>/</i><a href="#applications">Explore</a><i>/</i><span>Applications</span></div>'+
  '<div class="ptitle"><h1>Applications</h1><span class="sp"></span><button class="cbtn primary" data-act="app-new">New application</button><button class="cbtn" data-act="open-portfolio">'+ico('graph',16)+'Service map</button></div>'+
  '<div class="fbar">'+searchHTML('app-q',STYPES,ui.appq)+'<span class="sp"></span><span class="muted" id="app-count"></span></div>'+
  '<div class="fchips" id="app-chips">'+appChips()+'</div>'+
  '<div class="alist-wrap"><table class="alist compact"><thead id="app-head">'+appHead()+'</thead><tbody id="app-body"></tbody></table></div>';
}
function refreshApps(){ const h=$('#app-head'); if(h){ h.innerHTML=appHead(); $('#app-chips').innerHTML=appChips(); renderAppList(); } }
function renderAppList(){
  const body=$('#app-body'); if(!body) return;
  const q=ui.appq.trim().toLowerCase(), ty=ui.stype['app-q']||'all', nc=appCols().length;
  let found=state.apps.filter(a=>[...ui.appF].every(id=>APPF.find(f=>f[0]===id)[2](a))).map(a=>({a,m:appMatch(a,q,ty)})).filter(x=>x.m.ok);
  const sk=APPK[ui.appSort.k]||(String(ui.appSort.k).startsWith('cf:')?(a=>fieldVal(a,ui.appSort.k.slice(3))):APPK.name); found.sort((x,y)=>ui.appSort.d*cmp(sk(x.a),sk(y.a))||x.a.name.localeCompare(y.a.name));
  $('#app-count').textContent=found.length+' of '+state.apps.length+' applications';
  const cnt=(n,cls)=>n?'<b class="'+cls+'">'+n+'</b>':'<span class="dash">–</span>';
  const row=({a,m})=>{
    const s=appStats(a), need=s.eol+s.seen+s.soon, drc=s.dr===s.total?'okc':s.dr===0?'bad':'mid';
    const soonDates=appCIs(a).map(ci).filter(c=>c&&health(c)==='soon').map(c=>lifecycle(c.os).date).sort();
    return '<tr class="arow" data-act="open-app" data-app="'+a.id+'" tabindex="0"><td><b class="an">'+esc(a.name)+'</b>'+(m.hits.length?'<small class="hits">Matches: '+esc(m.hits.slice(0,3).join(', '))+(m.hits.length>3?' +'+(m.hits.length-3):'')+'</small>':'')+'</td>'+
    (ui.appGroup?'':'<td>'+esc(a.service)+'</td>')+
    '<td>'+critPill(a.crit)+'</td><td>'+esc(a.owner)+'</td><td>'+esc(a.rto)+'</td><td>'+esc(a.dataClass)+'</td>'+appFields().map(f=>'<td>'+esc(fieldVal(a,f.key))+'</td>').join('')+'<td class="r">'+s.n+'</td>'+
    '<td class="r">'+cnt(s.eol,'bad')+'</td><td class="r">'+(s.soon?'<b class="mid">'+s.soon+'</b><small class="inl">'+fd(soonDates[0])+'</small>':'<span class="dash">–</span>')+'</td><td class="r">'+cnt(s.seen,'mid')+'</td>'+
    '<td><span class="hcell '+drc+'">'+s.dr+' of '+s.total+'</span></td>'+
    '<td><div class="hcell">'+hbarHTML(appCIs(a))+'<span class="'+(s.eol?'bad':need?'mid':'okc')+'">'+(need?need+' to fix':'Healthy')+'</span></div></td></tr>';
  };
  if(!found.length){ body.innerHTML='<tr><td colspan="'+nc+'" class="empty">No applications match the current filters.</td></tr>'; return; }
  if(!ui.appGroup){ body.innerHTML=found.map(row).join(''); return; }
  const svcs=[...new Set(found.map(x=>x.a.service))];
  body.innerHTML=svcs.map(sv=>{ const list=found.filter(x=>x.a.service===sv), shut=ui.shut.has(sv);
    return '<tr class="grow'+(shut?' shut':'')+'" data-act="tgl-svc" data-v="'+esc(sv)+'"><td colspan="'+nc+'">'+ico('chev',16)+esc(sv)+'<span>'+list.length+'</span></td></tr>'+(shut?'':list.map(row).join('')); }).join('');
}

/* ---------- service map: scenes ---------- */
const NW=292;
let scene=null, drag=null, rafPaint=0;
const posKey=id=>ui.scope+'|'+(ui.scope==='portfolio'?'':ui.env)+'|'+id;
const applyPos=list=>list.forEach(n=>{const o=ui.pos[posKey(n.id)]; if(o){n.x=o.x;n.y=o.y;}});
const nodeLabel=n=>n.kind==='comp'?n.comp.name:n.kind==='app'?n.app.name:n.name;
const nodeSel=n=>(n.kind==='infra'||n.kind==='plat')?'ci:'+n.name:n.id;

function laneOf(c,env){
  if(c.tier==='client') return 'External';
  const first=ci(c.items[env][0]);
  if(first){ const z=zoneOf(first.ip); if(z==='DMZ'||z==='App'||z==='DB') return z; }
  return DEFLANE[c.tier];
}
const ZNAME={DMZ:'DMZ',App:'Application zone',DB:'Database zone'};
function finishScene(nodes,edges,zones){
  const xs=[],ys=[],xe=[],ye=[];
  nodes.forEach(n=>{xs.push(n.x);ys.push(n.y);xe.push(n.x+n.w);ye.push(n.y+n.h);});
  zones.forEach(z=>{xs.push(z.x);ys.push(z.y-16);xe.push(z.x+z.w);ye.push(z.y+z.h);});
  const x=Math.min(...xs),y=Math.min(...ys);
  return {nodes,edges,zones,bounds:{x,y,w:Math.max(...xe)-x,h:Math.max(...ye)-y}};
}
function sceneApp(){
  const app=curApp(), env=ui.env, nodes=[], edges=[], zones=[], by={};
  const ZC=['DMZ','App','DB'];
  app.comps.forEach(c=>{
    const key=app.id+':'+c.id, ex=c.tier!=='client'&&ui.exp.has(key), items=c.items[env], z=laneOf(c,env);
    const n={id:'c:'+c.id,kind:'comp',comp:c,app,key,zc:z==='External'?'DMZ':z,w:c.tier==='client'?250:NW,h:c.tier==='client'?86:118+(ex?items.length*36+14:0),ex,cis:items.slice(),zone:z};
    nodes.push(n); by[c.id]=n;
  });
  const used=ZC.filter(z=>nodes.some(n=>n.zc===z)), COLW=NW+120, colX=used.map((z,i)=>90+i*COLW);
  nodes.forEach(n=>{ n.col=used.indexOf(n.zc); n.x=colX[n.col]+(NW-n.w)/2; });
  const GY=66;
  used.forEach((z,ix)=>{
    const list=nodes.filter(n=>n.col===ix).sort((a,b)=>TIERS.indexOf(a.comp.tier)-TIERS.indexOf(b.comp.tier));
    let bottom=null;
    list.forEach(n=>{
      const ps=app.flows.filter(f=>f.to===n.comp.id&&by[f.from]&&by[f.from].col!==n.col&&by[f.from].cy!==undefined);
      const want=ps.length?ps.reduce((s,f)=>s+by[f.from].cy,0)/ps.length-n.h/2:null;
      const top=bottom===null?(want===null?0:want):Math.max(bottom+GY,want===null?-1e9:want);
      n.cy=top+n.h/2; bottom=top+n.h;
    });
  });
  const minTop=Math.min(...nodes.map(n=>n.cy-n.h/2));
  nodes.forEach(n=>{ n.y=n.cy-n.h/2-minTop+120; });
  applyPos(nodes);
  app.flows.forEach(f=>{ if(by[f.from]&&by[f.to]) edges.push({from:'c:'+f.from,to:'c:'+f.to,label:f.label,kind:'flow'}); });
  if(ui.infra){
    const inf=new Map();
    nodes.forEach(n=>n.cis.forEach(nm=>{ const q=ci(nm); if(!q) return; [q.host,q.switch].forEach(h=>{ if(!h) return; if(!inf.has(h)) inf.set(h,[]); if(!inf.get(h).includes(n)) inf.get(h).push(n); }); }));
    const baseY=Math.max(...nodes.map(n=>n.y+n.h))+120, inodes=[], cnt={};
    [...inf.entries()].forEach(([name,users])=>{
      const cx=users[0].col, k=cnt[cx]=(cnt[cx]||0)+1, q=ci(name);
      inodes.push({id:'i:'+name,kind:'infra',name,ci:q,x:colX[cx],y:baseY+(k-1)*98,w:NW,h:78,cis:[name]});
      users.forEach(u=>edges.push({from:u.id,to:'i:'+name,kind:'host'}));
    });
    applyPos(inodes); nodes.push(...inodes);
  }
  const zs={}; nodes.forEach(n=>{ const z=n.kind==='infra'?'Infra':n.zone; if(!z||z==='External') return; (zs[z]=zs[z]||[]).push(n); });
  Object.entries(zs).forEach(([z,list])=>{
    const l=Math.min(...list.map(n=>n.x))-30,t=Math.min(...list.map(n=>n.y))-54,r=Math.max(...list.map(n=>n.x+n.w))+30,b=Math.max(...list.map(n=>n.y+n.h))+30;
    zones.push({id:z,cls:z,label:z==='Infra'?'Shared platform':(env==='dr'?'DR · ':'')+ZNAME[z],sub:z==='Infra'?'hypervisors and switches':LCIDR[env][z],x:l,y:t,w:r-l,h:b-t});
  });
  return finishScene(nodes,edges,zones);
}
function scenePortfolio(){
  const nodes=[],edges=[],zones=[];
  const services=[...new Set(state.apps.map(a=>a.service))];
  const AW=320,AH=100,G=22; let y=100,maxR=0;
  services.forEach(sv=>{
    const apps=state.apps.filter(a=>a.service===sv), x0=90;
    apps.forEach((a,i)=>nodes.push({id:'a:'+a.id,kind:'app',app:a,x:x0+30+i*(AW+G),y:y+56,w:AW,h:AH,cis:appCIs(a)}));
    const w=60+apps.length*AW+(apps.length-1)*G, h=AH+56+26;
    zones.push({id:'s:'+sv,cls:'Svc',label:sv,sub:apps.length+(apps.length===1?' application':' applications'),x:x0,y,w,h});
    maxR=Math.max(maxR,x0+w); y+=h+54;
  });
  const use={};
  state.apps.forEach(a=>appCIs(a).forEach(n=>{ const c=ci(n); if(!c) return; [(c.type!=='Server'&&c.type!=='Switch')?c.name:null,c.host].forEach(nm=>{ if(!nm) return; (use[nm]=use[nm]||new Set()).add(a.id); }); }));
  const shared=Object.entries(use).filter(([,s])=>s.size>=2).sort((a,b)=>b[1].size-a[1].size||a[0].localeCompare(b[0]));
  const PH=96,PG=22, total=shared.length*(PH+PG)-PG, top=100+Math.max(0,((y-154)-total)/2);
  const px=maxR+150;
  shared.forEach(([name,set],i)=>{
    nodes.push({id:'p:'+name,kind:'plat',name,ci:ci(name),uses:[...set],x:px,y:top+i*(PH+PG),w:268,h:PH,cis:[name]});
    set.forEach(aid=>edges.push({from:'a:'+aid,to:'p:'+name,kind:'dep'}));
  });
  applyPos(nodes);
  if(shared.length){ const pl=nodes.filter(n=>n.kind==='plat'); const l=Math.min(...pl.map(n=>n.x))-30,t=Math.min(...pl.map(n=>n.y))-56,r=Math.max(...pl.map(n=>n.x+n.w))+30,b=Math.max(...pl.map(n=>n.y+n.h))+30; zones.push({id:'plat',cls:'Plat',label:'Shared platform',sub:'used by 2 or more applications',x:l,y:t,w:r-l,h:b-t}); }
  return finishScene(nodes,edges,zones);
}

/* ---------- service map: node markup ---------- */
function badgeFor(n){
  const c=n.comp, app=n.app, items=n.cis;
  if(ui.overlay==='owner') return pill('info',TEAM[c.tier]);
  if(ui.overlay==='change'){ const ch=app.changes[c.id]; return ch?pill('warn',ch.id):pill('mute','No open change'); }
  if(!items.length) return pill('warn',ui.env==='dr'?'No DR mapping':'Nothing mapped');
  const cnt={eol:0,seen:0,soon:0}; items.forEach(x=>{const h=health(ci(x)); if(cnt[h]!==undefined)cnt[h]++;});
  if(cnt.eol) return pill('crit',cnt.eol+' end of life');
  if(cnt.seen) return pill('warn',cnt.seen+' not seen');
  if(cnt.soon) return pill('warn',cnt.soon+' EOL soon');
  return pill('ok','Healthy');
}
function compHTML(n){
  const c=n.comp, st='left:'+n.x+'px;top:'+n.y+'px;width:'+n.w+'px;height:'+n.h+'px';
  const base='data-id="'+esc(n.id)+'" data-sel="'+esc(n.id)+'" tabindex="0" role="button" aria-label="'+esc(c.name)+'"';
  if(c.tier==='client') return '<div class="node n-client tier-client" '+base+' style="'+st+'"><div class="nh"><span class="ico">'+ico('user',20)+'</span><span><div class="nt">'+esc(c.name)+'</div><div class="ns">'+esc(c.tech)+'</div></span></div></div>';
  const dots=n.cis.map(nm=>'<i class="dot '+health(ci(nm))+'" title="'+esc(nm)+'"></i>').join('');
  const rows=n.ex?'<div class="rows">'+n.cis.map(nm=>{const x=ci(nm); return '<div class="crow'+(ui.sel==='ci:'+nm?' selrow':'')+'" data-ci="'+esc(nm)+'"'+'><span class="ci-i">'+ico(rowIcon(x,c.tier),15)+'</span><span class="cn">'+esc(nm)+'</span><span class="cip">'+esc(x?x.ip:'')+'</span><i class="dot '+health(x)+'"></i></div>';}).join('')+'</div>':'';
  return '<div class="node tier-'+c.tier+'" '+base+' style="'+st+'"><div class="nh"><span class="ico">'+ico(TIER_ICON[c.tier],20)+'</span><span><div class="nt">'+esc(c.name)+'</div><div class="ns">'+esc(c.tech)+'</div></span>'+
    (n.cis.length?'<button class="chev" data-toggle="'+esc(n.key)+'" aria-expanded="'+n.ex+'" aria-label="'+(n.ex?'Hide':'Show')+' servers">'+ico('chev',16)+'</button>':'')+'</div>'+
    '<div class="nb"><span class="dots">'+dots+'</span><span class="cnt">'+(n.cis.length?n.cis.length+' '+(c.tier==='edge'?(n.cis.length===1?'device':'devices'):(n.cis.length===1?'server':'servers')):'')+'</span>'+badgeFor(n)+'</div>'+rows+'</div>';
}
function appNodeHTML(n){
  const a=n.app, s=appStats(a), st='left:'+n.x+'px;top:'+n.y+'px;width:'+n.w+'px;height:'+n.h+'px', bad=s.eol+s.seen+s.soon;
  return '<div class="node n-app" data-id="'+esc(n.id)+'" data-sel="'+esc(n.id)+'" title="'+esc(a.name)+'" tabindex="0" role="button" aria-label="'+esc(a.name)+'" style="'+st+'"><div class="nh"><span class="ico">'+ico('grid',20)+'</span><span><div class="nt">'+esc(a.name)+'</div><div class="ns">'+esc(a.owner)+'</div></span>'+
    '<button class="chev" data-open="'+a.id+'" title="Open architecture" aria-label="Open architecture of '+esc(a.name)+'">'+ico('arrow',16)+'</button></div>'+
    '<div class="nb">'+critPill(a.crit)+'<span class="cnt">'+a.comps.filter(c=>c.tier!=='client').length+' tiers · '+s.n+' CIs</span>'+pill(bad?(s.eol?'crit':'warn'):'ok',bad?bad+' to fix':'Healthy')+'</div></div>';
}
function platHTML(n){
  const x=n.ci, h=health(x), st='left:'+n.x+'px;top:'+n.y+'px;width:'+n.w+'px;height:'+n.h+'px';
  const sub=n.kind==='plat'?(n.uses.length+' applications · '+(x?x.type:'')):((x?(x.type==='Switch'?'Switch · ':'Hypervisor · ')+(x.os||x.model):'Not in CMDB'));
  return '<div class="node n-plat" data-id="'+esc(n.id)+'" data-sel="ci:'+esc(n.name)+'" tabindex="0" role="button" aria-label="'+esc(n.name)+'" style="'+st+'"><div class="nh"><span class="ico">'+ico(x?(TYPE_ICON[x.type]||'server'):'server',17)+'</span><span><div class="nt">'+esc(n.name)+'</div><div class="ns">'+esc(sub)+'</div></span></div><div class="nb"><span class="pill '+HPILL[h]+'">'+HLABEL[h]+'</span></div></div>';
}
const nodeHTML=n=>n.kind==='comp'?compHTML(n):n.kind==='app'?appNodeHTML(n):platHTML(n);
const zoneHTML=z=>'<div class="zone z-'+z.cls+'" style="left:'+z.x+'px;top:'+z.y+'px;width:'+z.w+'px;height:'+z.h+'px"><span class="zl">'+esc(z.label)+(z.sub?'<small>'+esc(z.sub)+'</small>':'')+'</span></div>';

/* ---------- service map: paint, edges, highlight ---------- */
function paint(skipInsp){
  scene=ui.scope==='portfolio'?scenePortfolio():sceneApp();
  const w=$('#world'); if(!w) return;
  const b=scene.bounds;
  w.innerHTML=scene.zones.map(zoneHTML).join('')+'<svg id="edges" class="layer" width="'+(b.x+b.w+300)+'" height="'+(b.y+b.h+300)+'"></svg><div id="elabels"></div>'+scene.nodes.map(nodeHTML).join('');
  paintEdges(); applyHL(); if(!skipInsp) renderInspector();
}
function paintEdges(){
  const svg=$('#edges'), lab=$('#elabels'); if(!svg) return;
  const nm=Object.fromEntries(scene.nodes.map(n=>[n.id,n]));
  const outs={},ins={}; scene.edges.forEach((e,i)=>{ if(e.kind==='host') return; (outs[e.from]=outs[e.from]||[]).push(i); (ins[e.to]=ins[e.to]||[]).push(i); });
  let p='<defs><marker id="m-n" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z"/></marker><marker id="m-d" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z"/></marker><marker id="m-u" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z"/></marker></defs>', l='';
  scene.edges.forEach((e,i)=>{
    const a=nm[e.from], b=nm[e.to]; if(!a||!b) return; let d,mx,my;
    if(e.kind!=='host'&&b.x>a.x+a.w+14){
      const oi=outs[e.from].indexOf(i),on=outs[e.from].length,ii=ins[e.to].indexOf(i),inn=ins[e.to].length;
      const x1=a.x+a.w,y1=a.y+a.h/2+(oi-(on-1)/2)*10,x2=b.x,y2=b.y+b.h/2+(ii-(inn-1)/2)*10,dx=Math.max(44,(x2-x1)*.5);
      d='M'+x1+','+y1+' C'+(x1+dx)+','+y1+' '+(x2-dx)+','+y2+' '+x2+','+y2; mx=(x1+x2)/2; my=(y1+y2)/2;
    } else {
      const down=b.y>=a.y;
      const x1=a.x+a.w/2,y1=down?a.y+a.h:a.y,x2=b.x+b.w/2,y2=down?b.y:b.y+b.h,dy=Math.max(44,Math.abs(y2-y1)*.5)*(down?1:-1);
      d='M'+x1+','+y1+' C'+x1+','+(y1+dy)+' '+x2+','+(y2-dy)+' '+x2+','+y2; mx=(x1+x2)/2; my=(y1+y2)/2;
    }
    p+='<path class="edge '+e.kind+'" data-e="'+i+'" d="'+d+'" marker-end="url(#m-n)"/>';
    if(e.label) l+='<span class="elabel" data-e="'+i+'"'+' style="left:'+mx+'px;top:'+my+'px">'+esc(e.label)+'</span>';
  });
  svg.innerHTML=p; lab.innerHTML=l;
}
function closure(starts,dir){
  const out=new Set(), q=[...starts];
  while(q.length){ const x=q.shift(); scene.edges.forEach(e=>{ const a=dir==='down'?e.from:e.to, b=dir==='down'?e.to:e.from; if(a===x&&!out.has(b)&&!starts.includes(b)){out.add(b);q.push(b);} }); }
  return out;
}
function focusSets(selOnly){
  const f=selOnly?ui.sel:(ui.sel||ui.hover); if(!f||!scene) return null;
  let ids=[f];
  if(f.startsWith('ci:')){ const nmx=f.slice(3); ids=scene.nodes.filter(n=>(n.kind==='infra'||n.kind==='plat')?n.name===nmx:(n.cis&&n.cis.includes(nmx))).map(n=>n.id); }
  if(!ids.length||!scene.nodes.some(n=>n.id===ids[0])) return null;
  return {self:new Set(ids),up:closure(ids,'up'),down:closure(ids,'down')};
}
function applyHL(){
  const fs=focusSets(false);
  $$('#world .node').forEach(el=>{
    el.classList.remove('self','up','down','dim'); if(!fs) return;
    const id=el.dataset.id;
    el.classList.add(fs.self.has(id)?'self':fs.up.has(id)?'up':fs.down.has(id)?'down':'dim');
  });
  const dnS=fs?new Set([...fs.self,...fs.down]):null, upS=fs?new Set([...fs.self,...fs.up]):null;
  $$('#edges path.edge').forEach(p=>{
    const e=scene.edges[+p.dataset.e]; p.classList.remove('up','down','dim'); let m='m-n';
    if(fs){ if(dnS.has(e.from)&&dnS.has(e.to)){p.classList.add('down');m='m-d';} else if(upS.has(e.from)&&upS.has(e.to)){p.classList.add('up');m='m-u';} else p.classList.add('dim'); }
    p.setAttribute('marker-end','url(#'+m+')');
  });
  $$('#elabels .elabel').forEach(l=>{ const e=scene.edges[+l.dataset.e]; const on=!fs||(dnS.has(e.from)&&dnS.has(e.to))||(upS.has(e.from)&&upS.has(e.to)); l.classList.toggle('dim',!on); });
}

/* ---------- service map: view transform ---------- */
function applyView(smooth){ const w=$('#world'); if(!w) return; w.classList.toggle('smooth',!!smooth); w.style.transform='translate('+ui.view.x+'px,'+ui.view.y+'px) scale('+ui.view.k+')'; }
function fitView(smooth,all){
  const c=$('#mc'); if(!c||!scene) return; const r=c.getBoundingClientRect(), b=scene.bounds, pad=48;
  let k=Math.min(1.05,Math.min((r.width-pad*2)/b.w,(r.height-pad*2)/b.h)), x;
  if(all) k=Math.max(.3,k); else k=Math.max(ui.scope==='portfolio'?.55:.7,k);
  x=b.w*k+pad*2<=r.width?(r.width-b.w*k)/2-b.x*k:pad-b.x*k;
  const y=b.h*k+pad*2<=r.height?(r.height-b.h*k)/2-b.y*k:pad-b.y*k;
  ui.view={k,x,y}; applyView(smooth);
}
function zoomAt(px,py,k,smooth){ k=Math.max(.25,Math.min(2,k)); ui.view.x=px-(px-ui.view.x)*(k/ui.view.k); ui.view.y=py-(py-ui.view.y)*(k/ui.view.k); ui.view.k=k; applyView(smooth); }
function panTo(sel){
  const c=$('#mc'); if(!c||!sel||!scene) return;
  const n=scene.nodes.find(n=>n.id===sel||nodeSel(n)===sel||(sel.startsWith('ci:')&&n.cis&&n.cis.includes(sel.slice(3)))); if(!n) return;
  const r=c.getBoundingClientRect(), k=Math.max(ui.view.k,.85);
  ui.view={k,x:r.width/2-(n.x+n.w/2)*k,y:r.height/2-(n.y+n.h/2)*k}; applyView(true);
}

/* ---------- service map: page, toolbar, events ---------- */
function toolHTML(){
  const inApp=ui.scope!=='portfolio', opt=(v,l,cur)=>'<option value="'+v+'" '+(v===cur?'selected':'')+'>'+l+'</option>';
  const names=[...state.apps.map(a=>a.name),...state.cis.map(c=>c.name)];
  if(inApp) curApp().comps.forEach(c=>names.push(c.name));
  return '<nav class="crumb" aria-label="Map scope"><button class="'+(inApp?'':'cur')+'" data-act="open-portfolio">All applications</button>'+(inApp?'<span class="sep">/</span><span class="cur">'+esc(curApp().name)+'</span>':'')+'</nav>'+
  (inApp?'<div class="seg" role="group" aria-label="Environment"><button data-act="env" data-v="prod" aria-pressed="'+(ui.env==='prod')+'">Production</button><button data-act="env" data-v="dr" aria-pressed="'+(ui.env==='dr')+'">DR site</button></div>'+
  '<div class="seg" role="group" aria-label="Detail level"><button data-act="detail" data-v="comp" aria-pressed="'+(ui.detail==='comp')+'">Overview</button><button data-act="detail" data-v="ci" aria-pressed="'+(ui.detail==='ci')+'">Servers</button><button data-act="detail" data-v="infra" aria-pressed="'+(ui.detail==='infra')+'">Servers + hosts</button></div>'+
  '<label class="fld">Show <select class="inp" data-bind="overlay">'+opt('health','Health',ui.overlay)+opt('owner','Owning team',ui.overlay)+opt('change','Open changes',ui.overlay)+'</select></label>':'')+
  ''+
  '<span class="sp"></span>'+searchHTML('msearch',STYPES,'');
}
function viewMap(){
  return '<div class="mtool" id="mtool">'+toolHTML()+'</div><div class="mbody">'+'<div class="mcanvas" id="mc"><div id="world"></div>'+
  (ui.hintOff?'':'<div class="hint" id="mhint"><span>Drag to pan · scroll to zoom · click to trace impact</span><button data-act="hint-off">Got it</button></div>')+
  '<div class="mlegend"><span><i class="ln"></i>Depends on</span><span><i class="ln r"></i>Impacted if it fails</span><span><i class="ln g"></i>Hosted on or via</span><span><i class="dot ok"></i>Healthy</span><span><i class="dot soon"></i>EOL soon or not seen</span><span><i class="dot eol"></i>End of life</span></div>'+
  '<div class="zoomctl"><button class="zbtn" data-act="zoom" data-v="in" aria-label="Zoom in">+</button><button class="zbtn" data-act="zoom" data-v="out" aria-label="Zoom out">−</button><button class="zbtn" data-act="zoom" data-v="fit" aria-label="Fit to screen" style="font-size:13px">Fit</button></div></div>'+
  '<aside class="insp" id="insp" aria-live="polite"></aside></div>';
}
function afterMap(){
  setupMap(); ui.hover=null; paint(); fitView(false);
  if(ui.pendingPan){ const s=ui.pendingPan; ui.pendingPan=null; setTimeout(()=>panTo(s),60); }
}
function select(sel){ ui.sel=sel; paint(); }
function schedulePaint(){ if(rafPaint) return; rafPaint=requestAnimationFrame(()=>{rafPaint=0; paint(true); applyHL();}); }
function setupMap(){
  const c=$('#mc'); if(!c) return;
  c.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target.closest('.zoomctl,.hint,.mlegend,[data-toggle],[data-open]')) return;
    const el=e.target.closest('.node'), row=e.target.closest('.crow');
    drag={mode:el?'node':'pan',sx:e.clientX,sy:e.clientY,moved:false,el,ci:row?row.dataset.ci:null,ox:ui.view.x,oy:ui.view.y};
    if(el){ const n=scene.nodes.find(n=>n.id===el.dataset.id); drag.n=n; drag.nx=n.x; drag.ny=n.y; }
    c.setPointerCapture(e.pointerId);
  });
  c.addEventListener('pointermove',e=>{
    if(!drag) return; const dx=e.clientX-drag.sx, dy=e.clientY-drag.sy;
    if(!drag.moved&&Math.hypot(dx,dy)<5) return;
    drag.moved=true;
    if(drag.mode==='pan'){ ui.view.x=drag.ox+dx; ui.view.y=drag.oy+dy; applyView(false); c.classList.add('panning'); }
    else { ui.pos[posKey(drag.n.id)]={x:drag.nx+dx/ui.view.k,y:drag.ny+dy/ui.view.k}; schedulePaint(); }
  });
  const end=e=>{
    if(!drag) return; const d=drag; drag=null; c.classList.remove('panning');
    try{ c.releasePointerCapture(e.pointerId); }catch(_){}
    if(d.moved) return;
    if(d.el){ select(d.ci?'ci:'+d.ci:d.el.dataset.sel); }
    else if(ui.sel){ select(null); }
  };
  c.addEventListener('pointerup',end); c.addEventListener('pointercancel',end);
  c.addEventListener('click',e=>{
    const t=e.target.closest('[data-toggle]'), o=e.target.closest('[data-open]');
    if(t){ const k=t.dataset.toggle; if(ui.exp.has(k)) ui.exp.delete(k); else ui.exp.add(k); ui.detail='custom'; $('#mtool').innerHTML=toolHTML(); paint(); }
    else if(o){ openApp(o.dataset.open); }
  });
  c.addEventListener('dblclick',e=>{ const el=e.target.closest('.node[data-id^="a:"]'); if(el) openApp(el.dataset.id.slice(2)); });
  c.addEventListener('wheel',e=>{ e.preventDefault(); const r=c.getBoundingClientRect(); zoomAt(e.clientX-r.left,e.clientY-r.top,ui.view.k*Math.exp(-e.deltaY*.0016),false); },{passive:false});
  c.addEventListener('mouseover',e=>{ if(drag&&drag.moved) return; const n=e.target.closest('.node'), id=n?n.dataset.sel:null; if(id!==ui.hover){ ui.hover=id; applyHL(); } });
  c.addEventListener('mouseleave',()=>{ if(ui.hover){ ui.hover=null; applyHL(); } });
  c.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.matches('.node')){ select(e.target.dataset.sel); } });
}
function openApp(id){ ui.scope=id; ui.app=id; ui.sel=null; ui.pos={}; go('map'); }
function doSearch(v){
  const q=v.trim().toLowerCase(), ty=ui.stype.msearch||'all'; if(!q) return;
  if(ty==='all'||ty==='app'){
    const app=state.apps.find(a=>a.name.toLowerCase()===q);
    if(app){ ui.scope=app.id; ui.app=app.id; ui.sel=null; render(); return; }
    if(ty==='app'){ toast('No application called "'+v+'".'); return; }
  }
  if(ty==='all'||ty==='tier'){
    const here=ui.scope!=='portfolio'?curApp().comps.find(x=>x.name.toLowerCase()===q&&x.tier!=='client'):null;
    const other=here?null:state.apps.map(a=>({a,c:a.comps.find(x=>x.name.toLowerCase()===q&&x.tier!=='client')})).find(o=>o.c);
    if(here){ ui.sel='c:'+here.id; paint(); panTo(ui.sel); return; }
    if(other){ ui.scope=other.a.id; ui.app=other.a.id; ui.sel='c:'+other.c.id; ui.pendingPan=ui.sel; render(); return; }
    if(ty==='tier'){ toast('No tier called "'+v+'".'); return; }
  }
  const c=state.cis.find(x=>x.name.toLowerCase()===q&&(ty==='all'||ckind(x)===ty));
  if(c){
    const m=mappedTo(c.name), sel='ci:'+c.name;
    if(ui.scope==='portfolio'&&scene.nodes.some(n=>n.name===c.name)){ ui.sel=sel; paint(); panTo(sel); return; }
    const here=m.filter(x=>x.app.id===ui.scope), pick=here[0]||m[0];
    if(pick){ ui.scope=pick.app.id; ui.app=pick.app.id; ui.env=pick.env; ui.exp.add(pick.app.id+':'+pick.comp.id); ui.detail='custom'; ui.sel=sel; ui.pendingPan=sel; render(); return; }
    ui.sel=sel; if(ui.scope==='portfolio') toast(c.name+' is not mapped to any application yet.'); renderInspector(); return;
  }
  toast('Nothing called "'+v+'" in '+(STYPES.find(t=>t[0]===ty)||['','that type'])[1].toLowerCase()+'.');
}

/* ---------- service map: inspector ---------- */
const ihead=(icon,title,sub,cls)=>'<div class="ihead '+(cls||'')+'"><span class="ico big">'+ico(icon,22)+'</span><div><h2>'+esc(title)+'</h2><div class="ns">'+sub+'</div></div></div>';
const ih=t=>'<h4 class="ih">'+t+'</h4>';
const irow=(id,title,sub,right)=>'<button class="irow" data-act="sel" data-v="'+esc(id)+'"><span class="ir-t"><b>'+esc(title)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span>'+(right||'')+'</button>';
function impactBlock(){
  const fs=focusSets(true); if(!fs) return '';
  const by=Object.fromEntries(scene.nodes.map(n=>[n.id,n]));
  const mk=set=>[...set].map(i=>by[i]).filter(Boolean), up=mk(fs.up), dn=mk(fs.down);
  const cisOf=l=>{const s=new Set(); l.forEach(n=>(n.cis||[]).forEach(x=>s.add(x))); return s.size;};
  const chips=l=>l.map(n=>'<button class="ichip" data-act="sel" data-v="'+esc(nodeSel(n))+'">'+esc(nodeLabel(n))+'</button>').join('');
  const unit=ui.scope==='portfolio'?'application':'tier';
  return '<div class="impact"><div class="ib-h">If this fails</div>'+(up.length?'<div><b>'+up.length+'</b> '+unit+(up.length===1?'':'s')+' impacted'+(cisOf(up)?' · <b>'+cisOf(up)+'</b> CIs':'')+'</div><div class="ichips">'+chips(up)+'</div>':'<div class="muted">Nothing else depends on it.</div>')+'</div>'+
  '<div class="depends"><div class="ib-h">It depends on</div>'+(dn.length?'<div class="ichips">'+chips(dn)+'</div>':'<div class="muted">No dependencies mapped.</div>')+'</div>';
}
const tile=(k,v,cls)=>'<div class="tile2'+(cls?' '+cls:'')+'"><div class="tk">'+k+'</div><div class="tv">'+v+'</div></div>';
const tilesH=a=>'<div class="tiles2">'+a.join('')+'</div>';
const LVL={crit:['At risk','!'],warn:['Needs attention','!'],ok:['Healthy','✓']};
const chipH=l=>'<span class="schip '+l+'"><i>'+LVL[l][1]+'</i>'+LVL[l][0]+'</span>';
const whyH=r=>ih('Why this status')+'<div class="why">'+r.map(x=>'<div><i class="wd '+x[0]+'"></i><span>'+esc(x[1])+'</span></div>').join('')+'</div>';
const lvlOf=r=>r.some(x=>x[0]==='crit')?'crit':r.some(x=>x[0]==='warn')?'warn':'ok';
const topH=(meta,clear)=>'<div class="imeta"><span>'+meta+'</span>'+(clear?'<button class="xbtn" data-act="clear-sel" aria-label="Clear selection">×</button>':'')+'</div>';
function ciReasons(names){
  const r=[], list=names.map(ci).filter(Boolean), by=k=>list.filter(x=>health(x)===k);
  const eol=by('eol'), seen=by('seen'), soon=by('soon');
  const nm=l=>l.slice(0,3).map(x=>x.name).join(', ')+(l.length>3?' +'+(l.length-3):'');
  if(eol.length) r.push(['crit',eol.length+(eol.length===1?' CI is':' CIs are')+' past end of life ('+nm(eol)+')']);
  if(seen.length) r.push(['warn',seen.length+(seen.length===1?' CI has':' CIs have')+' not been seen for over 30 days ('+nm(seen)+')']);
  if(soon.length) r.push(['warn',soon.length+(soon.length===1?' CI reaches':' CIs reach')+' end of support within 90 days ('+nm(soon)+')']);
  return r;
}
function inspOverview(){
  if(ui.scope!=='portfolio') return inspApp(ui.scope,true);
  const plat=scene.nodes.filter(n=>n.kind==='plat');
  return '<h2 class="big">Service map</h2><p class="muted" style="margin:-6px 0 14px">How your business services, applications and shared platform fit together.</p>'+
  '<div class="tip">'+ico('graph',18)+'<span><b>Click an application</b> to see which shared infrastructure it relies on, or a shared CI to see everything it would take down.</span></div>'+
  '<div class="tip">'+ico('grid',18)+'<span><b>Use the arrow on an application</b> to open its tiers, flows and servers.</span></div>'+
  ih('Shared platform, highest risk first')+'<div class="ilist">'+plat.map(n=>irow('ci:'+n.name,n.name,n.uses.length+' applications depend on it · '+(n.ci?n.ci.type:''),pill(HPILL[health(n.ci)],HLABEL[health(n.ci)]))).join('')+'</div>';
}
function inspApp(id,overview){
  const a=state.apps.find(x=>x.id===id); if(!a) return '';
  const s=appStats(a), names=appCIs(a), r=ciReasons(names), env=ui.env;
  if(s.dr<s.total) r.push([s.dr===0?'crit':'warn',(s.total-s.dr)+' of '+s.total+' tiers have no DR mapping']);
  if(!r.length) r.push(['ok','Every mapped CI is supported and recently seen, and every tier has DR.']);
  const okN=names.filter(n=>health(ci(n))==='ok').length, pct=names.length?Math.round(okN/names.length*100):0;
  let go='';
  if(overview){
    const att=[];
    a.comps.filter(c=>c.tier!=='client').forEach(c=>{
      c.items[env].forEach(nm=>{ const h=health(ci(nm)); if(h==='eol'||h==='seen'||h==='soon') att.push(irow('ci:'+nm,nm,c.name+' · '+HLABEL[h],pill(HPILL[h],HLABEL[h]))); });
      if(env==='prod'&&!c.items.dr.length) att.push(irow('c:'+c.id,c.name,'No DR mapping',pill('warn','Gap')));
    });
    go=ih('Go to')+'<div class="ilist">'+(att.join('')||'<div class="muted">Nothing flagged.</div>')+'</div>'+
       '<div class="tip" style="margin-top:12px">'+ico('graph',18)+'<span><b>Click any box</b> to trace what it depends on and what breaks if it fails. The arrow on a box lists its servers.</span></div>';
  }
  return topH(esc(a.code)+' · '+esc(a.service),!overview)+chipH(lvlOf(r))+'<h2 class="big">'+esc(a.name)+'</h2>'+
  '<div class="prog"><span>CI health</span><b>'+pct+'% healthy</b></div>'+hbarHTML(names)+
  tilesH([tile('Criticality',critPill(a.crit)),tile('Tier',esc(a.tier)),tile('Owner',esc(a.owner)),tile('RTO',esc(a.rto)),tile('Data class',esc(a.dataClass)),tile('Mapped',a.comps.filter(c=>c.tier!=='client').length+' tiers · '+s.n+' CIs'),...appFields().filter(f=>fieldVal(a,f.key)).map(f=>tile(esc(f.label),esc(fieldVal(a,f.key))))])+
  whyH(r)+go+(overview?'':impactBlock())+
  '<div class="bigbtns">'+(overview?'':'<button class="bigbtn primary" data-act="open-app" data-app="'+a.id+'">Open architecture</button>')+'<button class="bigbtn '+(overview?'primary':'tint')+'" data-act="edit-map" data-app="'+a.id+'">Edit mapping</button><button class="bigbtn tint" data-act="app-edit" data-app="'+a.id+'">Edit details</button></div>';
}
function inspComp(id){
  const app=curApp(), c=app.comps.find(x=>x.id===id); if(!c) return inspOverview();
  const items=c.items[ui.env], ins=app.flows.filter(f=>f.to===id), outs=app.flows.filter(f=>f.from===id), ch=app.changes[id];
  const cn=i=>app.comps.find(x=>x.id===i).name;
  const r=ciReasons(items);
  if(c.tier!=='client'&&!items.length) r.push(['warn',ui.env==='dr'?'Nothing is mapped for the DR site':'No servers are mapped to this tier']);
  if(c.tier!=='client'&&ui.env==='prod'&&!c.items.dr.length) r.push(['warn','No DR mapping for this tier']);
  if(!r.length) r.push(['ok',c.tier==='client'?'Entry point of the application.':'All mapped CIs are supported and recently seen.']);
  return topH(esc(app.name)+' · '+TL[c.tier],true)+chipH(lvlOf(r))+'<h2 class="big">'+esc(c.name)+'</h2>'+
  tilesH([tile('Technology',esc(c.tech)),tile('Owning team',esc(TEAM[c.tier])),tile('Open change',ch?esc(ch.id):'None')])+
  whyH(r)+impactBlock()+
  (c.tier==='client'?'':ih(items.length+' '+(ui.env==='dr'?'DR':'production')+' CIs')+'<div class="ilist">'+(items.map(nm=>{const x=ci(nm),h=health(x); return irow('ci:'+nm,nm,x?x.ip+' · '+(x.os||x.model):'Not in CMDB',pill(HPILL[h],HLABEL[h]));}).join('')||'<div class="muted">Nothing mapped yet.</div>')+'</div>')+
  ih('Traffic')+'<div class="ilist">'+ins.map(f=>irow('c:'+f.from,cn(f.from),'sends '+f.label+' to this','')).join('')+outs.map(f=>irow('c:'+f.to,cn(f.to),'this sends '+f.label,'')).join('')+((ins.length+outs.length)?'':'<div class="muted">No flows drawn.</div>')+'</div>'+
  '';
}
function inspCI(name){
  const x=ci(name); if(!x) return topH('Not found',true)+'<h2 class="big">'+esc(name)+'</h2><p class="muted">Not in the CMDB.</p>';
  const h=health(x), maps=mappedTo(name), l=lifecycle(x.os), r=[];
  if(h==='eol') r.push(['crit',x.os+': '+lifeText(x.os)]);
  if(status(x)==='Not seen') r.push(['warn','Not seen for '+daysAgo(x.lastSeen)+' days'+(x.missing?' (missing from the latest export)':'')]);
  if(h==='soon') r.push(['warn',x.os+': '+lifeText(x.os)]);
  if(x.type==='Server'&&!maps.length) r.push(['warn','Not mapped to any application']);
  if(!r.length) r.push(['ok',(x.os?lifeText(x.os)+'. ':'')+'Last seen '+daysAgo(x.lastSeen)+' days ago.']);
  const link=n=>n?'<button class="linkbtn mono" data-act="sel" data-v="ci:'+esc(n)+'">'+esc(n)+'</button>':'—';
  return topH(esc(x.id)+' · '+esc(x.type)+(x.kind?' · '+esc(x.kind):''),true)+chipH(lvlOf(r))+'<h2 class="big mono">'+esc(x.name)+'</h2>'+
  tilesH([tile('IP address',esc(x.ip),'mono'),tile('Network zone',zoneOf(x.ip)),tile('Serial',esc(x.serial),'mono'),tile('Last seen',fd(x.lastSeen)),tile('OS / firmware',esc(x.os||'—'),'wide'),tile('Model',esc(x.model||'—'),'wide'),tile('Hosted on',link(x.host)),tile('Connected to',link(x.switch))])+
  whyH(r)+impactBlock()+
  ih('Used by')+'<div class="ilist">'+(maps.length?maps.map(m=>'<button class="irow" data-act="open-ci-in" data-app="'+m.app.id+'" data-comp="'+m.comp.id+'" data-env="'+esc(m.env)+'" data-v="'+esc(name)+'"><span class="ir-t"><b>'+esc(m.app.name)+'</b><small>'+esc(m.comp.name)+' · '+(m.env==='dr'?'DR':'Production')+'</small></span></button>').join(''):'<div class="muted">Not mapped to an application.</div>')+'</div>'+
  '<div class="bigbtns">'+'<button class="bigbtn '+(maps.length?'primary':'tint')+'" data-act="open-inv" data-v="'+esc(name)+'">Open in inventory</button></div>';
}
function renderInspector(){
  const el=$('#insp'); if(!el) return; const s=ui.sel;
  el.innerHTML=!s?inspOverview():s.startsWith('c:')?inspComp(s.slice(2)):s.startsWith('a:')?inspApp(s.slice(2)):inspCI(s.slice(3));
}

/* ---------- drawers (used by the inventory page) ---------- */
function openDrawer(html){ const d=$('#drawer'); d.innerHTML=html; d.hidden=false; d.scrollTop=0; }
function closeDrawer(){ const d=$('#drawer'); if(d) d.hidden=true; if(document.body.classList.contains('nm-open')){ document.body.classList.remove('nm-open'); if(route()==='neuro') requestAnimationFrame(nmPaint); } }
function drawerCI(name){
  const c=ci(name);
  if(!c){ openDrawer(`<div class="dr-top"><div><h2>${esc(name)}</h2>${pill('mute','Not in CMDB')}</div><button class="btn sm" data-act="close">Close</button></div><p class="muted">This name is referenced by a mapping but no CI with this name exists. Import it from Lansweeper first.</p>`); return; }
  const h=health(c), maps=mappedTo(name);
  const link=n=>n?(ci(n)?`<button class="linkbtn mono" data-act="ci" data-v="${esc(n)}">${esc(n)}</button>`:`<span class="mono">${esc(n)}</span>`):'<span class="muted">—</span>';
  const mapHtml=maps.length?`<div class="list">${maps.map(m=>`<div class="row"><span><b>${esc(m.app.name)}</b><br><span class="muted">${esc(m.comp.name)} · ${m.env==='dr'?'DR':'Production'}</span></span><button class="btn sm" data-act="open-arch" data-app="${m.app.id}" data-env="${m.env}">View</button></div>`).join('')}</div>`:`<div class="banner hint" style="margin:10px 0"><span>Not mapped to any application.</span><button class="btn sm" data-act="go-mapping">Map this CI</button></div>`;
  openDrawer(`<div class="dr-top"><div><h2 class="mono">${esc(c.name)}</h2><div class="gap">${pill('info',c.type+(c.kind?' · '+c.kind:''))}${pill(HPILL[h],HLABEL[h])}</div></div><button class="btn sm" data-act="close">Close</button></div>
  <dl class="kv"><dt>CMDB ID</dt><dd class="mono">${esc(c.id)}</dd><dt>IP address</dt><dd class="mono">${esc(c.ip)}</dd><dt>Network zone</dt><dd>${zoneOf(c.ip)} <span class="muted">(from subnet lookup)</span></dd>
  <dt>Serial (match key)</dt><dd class="mono">${esc(c.serial)}</dd><dt>OS / firmware</dt><dd>${esc(c.os||'—')}<br><span class="muted">${esc(c.os?lifeText(c.os):'')}</span></dd><dt>Model</dt><dd>${esc(c.model||'—')}</dd>
  <dt>Hosted on</dt><dd>${link(c.host)}</dd><dt>Connected to</dt><dd>${link(c.switch)}</dd><dt>Last seen</dt><dd>${esc(fd(c.lastSeen))} <span class="muted">(${daysAgo(c.lastSeen)} d ago)${c.missing?' · missing from latest export':''}</span></dd><dt>Source</dt><dd>Lansweeper export</dd></dl>
  <h2>Mapped to</h2>${mapHtml}`);
}

/* ---------- inventory ---------- */
const HORD={eol:0,seen:1,soon:2,ok:3,unk:4};
const INVK=['Server','Network','Hypervisor'];
const INVF=[['Server','Servers',c=>ckind(c)==='Server'],['Network','Network',c=>ckind(c)==='Network'],['Hypervisor','Hypervisors',c=>ckind(c)==='Hypervisor'],['eol','End of life',c=>health(c)==='eol'],['soon','EOL soon',c=>health(c)==='soon'],['seen','Not seen',c=>health(c)==='seen'],['unm','Unmapped',c=>c.type==='Server'&&!mappedTo(c.name).length]];
const INVC=[['CI','name'],['IP address','ip'],['Zone','zone'],['OS / model','os'],['Health','health'],['Mapped to','mapped'],['Last seen','seen','r']];
const INVKEY={name:c=>c.name,ip:c=>c.ip.split('.').map(n=>n.padStart(3,'0')).join('.'),zone:c=>zoneOf(c.ip),os:c=>c.os||'',health:c=>HORD[health(c)]??9,mapped:c=>[...new Set(mappedTo(c.name).map(x=>x.app.name))].join(', '),seen:c=>daysAgo(c.lastSeen)};
function invHead(){ return '<tr>'+INVC.map(([l,k,r])=>'<th class="srt'+(r?' r':'')+(ui.invSort.k===k?' on '+(ui.invSort.d>0?'asc':'desc'):'')+'" data-act="inv-sort" data-v="'+k+'" tabindex="0" role="button" aria-label="Sort by '+esc(l)+'"><span>'+esc(l)+'</span>'+SORTI+'</th>').join('')+'</tr>'; }
function invChips(){
  const on=ui.invF;
  return '<span class="fl"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>Filters</span>'+
  INVF.map(([id,l,f])=>'<button class="fchip'+(on.has(id)?' on':'')+'" data-act="inv-chip" data-v="'+id+'" aria-pressed="'+on.has(id)+'">'+l+'<i>'+state.cis.filter(f).length+'</i></button>').join('')+
  (on.size?'<button class="clr" data-act="inv-clear">Clear filters</button>':'');
}
function viewInventory(){
  return '<div class="ptitle"><h1>CI inventory</h1><span class="tot2">'+state.cis.length+' total</span><span class="sp"></span><a class="cbtn" href="#import" style="text-decoration:none">'+ico('upload',16)+'Import from Lansweeper</a></div>'+
  '<div class="fbar">'+searchHTML('inv-q',STYPES,ui.inv.q)+'<span class="sp"></span><span class="muted" id="inv-count"></span></div>'+
  '<div class="fchips" id="inv-chips">'+invChips()+'</div>'+
  '<div class="alist-wrap"><table class="alist compact"><thead id="inv-head">'+invHead()+'</thead><tbody id="inv-body"></tbody></table></div>';
}
function refreshInv(){ const h=$('#inv-head'); if(h){ h.innerHTML=invHead(); $('#inv-chips').innerHTML=invChips(); renderInvTable(); } }
function renderInvTable(){
  const i=ui.inv, q=i.q.trim().toLowerCase(), ty=ui.stype['inv-q']||'all';
  const kinds=INVF.filter(f=>INVK.includes(f[0])&&ui.invF.has(f[0])), others=INVF.filter(f=>!INVK.includes(f[0])&&ui.invF.has(f[0]));
  let rows=state.cis.filter(c=>{
    const m=mappedTo(c.name); let ok;
    if(ty==='app') ok=!q||m.some(x=>x.app.name.toLowerCase().includes(q));
    else if(ty==='tier') ok=!q||m.some(x=>x.comp.name.toLowerCase().includes(q));
    else ok=(ty==='all'||ckind(c)===ty)&&(!q||[c.name,c.ip,c.serial,c.os,c.model].join(' ').toLowerCase().includes(q)||(ty==='all'&&m.some(x=>(x.app.name+' '+x.comp.name).toLowerCase().includes(q))));
    return ok&&(!kinds.length||kinds.some(f=>f[2](c)))&&others.every(f=>f[2](c));
  });
  const sk=INVKEY[ui.invSort.k]||INVKEY.name; rows.sort((x,y)=>ui.invSort.d*cmp(sk(x),sk(y))||x.name.localeCompare(y.name));
  $('#inv-count').textContent=rows.length+' of '+state.cis.length+' CIs';
  $('#inv-body').innerHTML=rows.map(c=>{ const h=health(c), m=mappedTo(c.name), apps=[...new Set(m.map(x=>x.app.name))];
    return '<tr class="arow" data-act="ci" data-v="'+esc(c.name)+'" tabindex="0"><td><b class="an">'+esc(c.name)+'</b><small class="inl2">'+esc(c.type)+(c.kind?' · '+esc(c.kind):'')+'</small></td><td>'+esc(c.ip)+'</td><td>'+zoneOf(c.ip)+'</td><td>'+esc(c.os||'—')+'<small class="inl2">'+esc(c.model)+'</small></td><td>'+pill(HPILL[h],HLABEL[h])+'</td>'+
    '<td>'+(apps.length?esc(apps.join(', ')):(c.type==='Server'?pill('warn','Unmapped'):'<span class="muted">Infrastructure</span>'))+'</td><td class="r">'+daysAgo(c.lastSeen)+' d ago</td></tr>'; }).join('')||'<tr><td colspan="7" class="empty">No CIs match the current filters.</td></tr>';
}

/* ---------- import ---------- */
const HEAD='AssetName,IPAddress,SerialNumber,AssetType,OS,Model,HostedOn,Switch,LastSeen,StoredOn';
function buildSample(){
  const rows=[HEAD];
  const q=v=>/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;
  state.cis.filter(c=>c.name!=='TEST-APP-77').forEach(c=>{
    let ip=c.ip, os=c.os, seen=c.lastSeen;
    if(c.name==='APP-APP-01') ip='10.20.1.131';
    if(c.name==='API-APP-02') os='RHEL 8.9';
    if(c.name==='esx-app-02') os='VMware ESXi 8.0';
    if(status(c)==='Active') seen=TODAY_S;
    rows.push([c.name,ip,c.serial,c.type,os,c.model,c.host,c.switch,seen,c.storage||''].map(q).join(','));
  });
  rows.push('WEB-DMZ-03,10.10.0.13,SN-W003,Server,Windows Server 2019,VMware VM,esx-dmz-01,SW-DMZ-01,'+TODAY_S+',');
  rows.push('SQL-DB-03,10.30.0.53,SN-D003,Server,Windows Server 2019,Dell PowerEdge R750,,SW-DB-01,'+TODAY_S);
  rows.push('PRINT-LAB-02,10.20.3.40,,Server,Windows Server 2019,VMware VM,esx-app-01,SW-APP-01,'+TODAY_S);
  rows.push('APP-TMP-05,10.20.1.999,SN-T005,Server,RHEL 8.6,VMware VM,esx-app-01,SW-APP-01,'+TODAY_S);
  return rows.join('\n');
}
function parseCsv(t){
  const rows=[]; let r=[],f='',q=false;
  for(let i=0;i<t.length;i++){ const ch=t[i];
    if(q){ if(ch==='"'){ if(t[i+1]==='"'){f+='"';i++;} else q=false; } else f+=ch; }
    else if(ch==='"') q=true;
    else if(ch===','){ r.push(f); f=''; }
    else if(ch==='\n'||ch==='\r'){ if(ch==='\r'&&t[i+1]==='\n') i++; r.push(f); f=''; if(r.length>1||r[0]!=='') rows.push(r); r=[]; }
    else f+=ch; }
  if(f!==''||r.length){ r.push(f); rows.push(r); }
  return rows;
}
const validIp=ip=>/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)&&ip.split('.').every(o=>+o<=255);
function analyze(text){
  const rows=parseCsv(text.trim()); if(rows.length<2) return {error:'The file needs a header row and at least one data row.'};
  const H=rows[0].map(h=>h.trim().toLowerCase());
  const miss=['assetname','ipaddress','serialnumber','assettype'].filter(h=>!H.includes(h));
  if(miss.length) return {error:'Missing required columns: '+miss.join(', ')+'. Expected: '+HEAD};
  const get=(r,k)=>{const i=H.indexOf(k); return i<0?'':(r[i]||'').trim();};
  const seenSerial=new Set(), list=[];
  rows.slice(1).forEach((r,idx)=>{
    const row={name:get(r,'assetname'),ip:get(r,'ipaddress'),serial:get(r,'serialnumber'),type:get(r,'assettype')||'Server',os:get(r,'os'),model:get(r,'model'),host:get(r,'hostedon'),switch:get(r,'switch'),storage:get(r,'storedon'),lastSeen:toIso(get(r,'lastseen'))||TODAY_S};
    const e={line:idx+2,row};
    let why='';
    if(!row.name) why='Missing asset name'; else if(!row.serial) why='Missing serial number (match key)'; else if(!validIp(row.ip)) why='Invalid IP address'; else if(!CI_TYPES.includes(row.type)) why='Unknown asset type '+row.type; else if(!/^\d{4}-\d{2}-\d{2}$/.test(row.lastSeen)||isNaN(new Date(row.lastSeen))) why='LastSeen must be DD/MM/YYYY'; else if(seenSerial.has(row.serial)) why='Duplicate serial in file';
    if(why){ e.action='rejected'; e.note=why; list.push(e); return; }
    seenSerial.add(row.serial);
    const ex=state.cis.find(c=>c.serial===row.serial);
    if(!ex){ e.action='new'; e.note='New CI'; }
    else{
      const ch=[]; [['name','name'],['ip','IP'],['os','OS'],['model','model'],['host','host'],['switch','switch'],['storage','stored on']].forEach(([k,l])=>{ if((ex[k]||'')!==row[k]) ch.push(l+': '+(ex[k]||'—')+' → '+(row[k]||'—')); });
      if(ex.missing) ch.push('seen again');
      if(ch.length){ e.action='changed'; e.note=ch.join('; '); } else { e.action='unchanged'; e.note='No change'; }
    }
    list.push(e);
  });
  const missing=state.cis.filter(c=>!seenSerial.has(c.serial));
  return {list,missing};
}
const SQL=`-- Lansweeper to CMDB export. Template: check table and column names against your Lansweeper version.
SELECT
    a.AssetName                              AS AssetName,
    a.IPAddress                              AS IPAddress,
    ac.Serialnumber                          AS SerialNumber,
    CASE
      WHEN t.AssetTypeName LIKE '%ESX%' OR t.AssetTypeName LIKE '%Hyper-V%' THEN 'Hypervisor'
      WHEN t.AssetTypeName LIKE '%Switch%'                                  THEN 'Switch'
      WHEN t.AssetTypeName LIKE '%Firewall%'                                THEN 'Firewall'
      WHEN t.AssetTypeName LIKE '%F5%' OR t.AssetTypeName LIKE '%Load%'     THEN 'Load balancer'
      ELSE 'Server'
    END                                      AS AssetType,
    COALESCE(os.Caption, '')                 AS OS,
    COALESCE(ac.Model, '')                   AS Model,
    ''                                       AS HostedOn,   -- fill from your VM-to-host source
    ''                                       AS [Switch],   -- fill from your switch-port source
    CONVERT(varchar(10), a.Lastseen, 23)     AS LastSeen
FROM tblAssets a
JOIN tblAssetCustom ac           ON ac.AssetID = a.AssetID
LEFT JOIN tsysAssetTypes t       ON t.AssetType = a.Assettype
LEFT JOIN tblOperatingsystem os  ON os.AssetID = a.AssetID
WHERE ac.State = 1                                    -- active assets only
  AND a.Lastseen > DATEADD(day, -90, GETDATE())       -- seen in the last 90 days
  AND (t.AssetTypeName <> 'Windows' OR os.Caption LIKE '%Server%')  -- skip workstations
ORDER BY a.AssetName;`;
const PS=`# Scheduled on the self-hosted agent, read-only SQL login
Invoke-Sqlcmd -ServerInstance $env:LSWR_SQL -Database lansweeperdb -InputFile .\\lansweeper-export.sql |
  Export-Csv -Path .\\lansweeper-export.csv -NoTypeInformation -Encoding UTF8`;
function viewImport(){
  if(!ui.imp.csv) ui.imp.csv=buildSample();
  const zr=ZONES.map(z=>`<tr><td class="mono">${z[2]}</td><td>${z[1]}</td></tr>`).join('');
  const log=state.importLog.map(l=>`<li><span class="muted">${esc(l.when)}</span> · ${esc(l.text)}</li>`).join('');
  return `<div class="ptitle"><h1>Lansweeper import</h1><span class="sp"></span><a class="cbtn" href="#inventory">View CI inventory</a></div><p class="lead">Upload a Lansweeper report export (CSV). The hub validates every row, matches CIs on serial number, and shows exactly what will be created, updated or flagged before anything is written to the work item store.</p>
  <div class="drop"><label class="btn" for="imp-file">Choose CSV file</label><input type="file" id="imp-file" accept=".csv,.txt" hidden><button class="btn" data-act="imp-sample">Load sample export</button><span class="muted">Sample has two new servers, three changes, two bad rows and one server missing.</span></div>
  <details class="panel" style="margin:14px 0" ${ui.sqlOpen?'open':''} data-sqld><summary style="cursor:pointer;font-weight:800">Generate the export with SQL instead</summary>
    <p class="muted" style="margin:10px 0">Run this against the Lansweeper database to produce exactly the columns this page expects. Paste it into Lansweeper's report builder and export to CSV, or schedule it.</p>
    <textarea class="inp" id="sql-text" rows="14" readonly spellcheck="false" aria-label="Lansweeper export SQL">${esc(SQL)}</textarea>
    <div class="bar" style="margin:10px 0"><button class="btn primary" data-act="copy-sql">Copy SQL</button><span class="muted">Needs a read-only login. Nothing is written back to Lansweeper.</span></div>
    <h2 style="margin-top:14px">Run it on a schedule (PowerShell)</h2>
    <pre>${esc(PS)}</pre>
    <h2 style="margin-top:16px">Where each column comes from</h2>
    <div class="tblwrap"><table><thead><tr><th>CSV column</th><th>Lansweeper source</th><th>Note</th></tr></thead><tbody>
      <tr><td class="mono">AssetName</td><td class="mono">tblAssets.AssetName</td><td></td></tr>
      <tr><td class="mono">IPAddress</td><td class="mono">tblAssets.IPAddress</td><td>Used to work out the network zone</td></tr>
      <tr><td class="mono">SerialNumber</td><td class="mono">tblAssetCustom.Serialnumber</td><td>The match key between exports</td></tr>
      <tr><td class="mono">AssetType</td><td class="mono">tsysAssetTypes.AssetTypeName</td><td>Mapped to Server, Switch, Firewall, Load balancer or Hypervisor</td></tr>
      <tr><td class="mono">OS, Model</td><td class="mono">tblOperatingsystem.Caption, tblAssetCustom.Model</td><td>OS text is matched against the lifecycle table</td></tr>
      <tr><td class="mono">HostedOn, Switch</td><td class="muted">Site specific</td><td>Left blank until you choose a source, for example vCenter data or switch port discovery</td></tr>
      <tr><td class="mono">LastSeen</td><td class="mono">tblAssets.Lastseen</td><td>Drives the "Not seen" status</td></tr>
    </tbody></table></div></details>
  <div class="bar" style="margin-bottom:6px"><b>Export contents</b><span class="muted">Editable. Expected columns: <span class="mono">${HEAD}</span></span></div>
  <textarea class="inp" id="imp-csv" rows="8" spellcheck="false" aria-label="CSV contents">${esc(ui.imp.csv)}</textarea>
  <div class="bar"><button class="btn primary" data-act="imp-run">Validate and preview</button></div>
  <div id="imp-out"></div>
  <div class="two" style="margin-top:22px"><div><h2>Subnet to zone lookup</h2><div class="tblwrap"><table><thead><tr><th>Subnet</th><th>Zone</th></tr></thead><tbody>${zr}</tbody></table></div></div><div><h2>Import history</h2><ul class="muted" style="margin:0;padding-left:18px">${log}</ul></div></div>`;
}
function renderImpOut(){
  const o=$('#imp-out'); if(!o) return; const r=ui.imp.res;
  if(!r){ o.innerHTML=''; return; }
  if(r.error){ o.innerHTML=`<div class="banner" style="border-color:var(--crit);background:var(--crit-soft)"><div><b>Cannot read this file.</b> ${esc(r.error)}</div></div>`; return; }
  const n=a=>r.list.filter(x=>x.action===a).length;
  const shown=r.list.filter(x=>x.action!=='unchanged');
  const badge={new:'ok',changed:'info',rejected:'crit',unchanged:'mute'};
  o.innerHTML=`<div class="tiles" style="margin-top:6px"><div class="tile"><b>${n('new')}</b><span>New CIs</span></div><div class="tile"><b>${n('changed')}</b><span>Changed</span></div><div class="tile"><b>${n('unchanged')}</b><span>Unchanged (no write)</span></div><div class="tile ${n('rejected')?'c':''}"><b>${n('rejected')}</b><span>Rejected rows</span></div><div class="tile ${r.missing.length?'w':''}"><b>${r.missing.length}</b><span>In CMDB but not in file</span></div></div>
  <div class="tblwrap"><table><thead><tr><th>Line</th><th>Asset</th><th>Action</th><th>Detail</th></tr></thead><tbody>${shown.map(x=>`<tr><td class="num">${x.line}</td><td class="mono">${esc(x.row.name||'(blank)')}<small>${esc(x.row.serial||'no serial')}</small></td><td>${pill(badge[x.action],x.action[0].toUpperCase()+x.action.slice(1))}</td><td>${esc(x.note)}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">Nothing to change.</td></tr>'}</tbody></table></div>
  ${r.missing.length?`<p class="muted" style="margin-top:10px">Not in this file: <span class="mono">${r.missing.map(c=>esc(c.name)).join(', ')}</span></p>`:''}
  <div class="bar">${LIVE?'<span class="muted">Work items missing from the file are left unchanged. Close or retire them in the work item.</span>':'<label><input type="checkbox" id="imp-miss" '+(r.missing.length?'checked':'')+'> Flag CIs missing from the file as "Not seen" (never deleted)</label>'}<span class="sp"></span><button class="btn primary" data-act="imp-apply" ${n('new')+n('changed')+(!LIVE&&r.missing.length?1:0)===0?'disabled':''}>${LIVE?'Apply to work items':'Apply to CMDB'}</button></div>`;
}
function applyImport(){
  const r=ui.imp.res; if(!r||r.error) return;
  const flag=$('#imp-miss')&&$('#imp-miss').checked; let nn=0,nc=0;
  r.list.forEach(x=>{
    if(x.action==='new'){ const w=x.row; state.cis.push({id:'CI-'+(++state.nextId),type:w.type,name:w.name,ip:w.ip,serial:w.serial,os:w.os,model:w.model,kind:w.type==='Server'?(w.host?'VM':'Physical'):'',host:w.host,switch:w.switch,storage:w.storage||'',lastSeen:w.lastSeen,missing:false}); nn++; }
    else if(x.action==='changed'){ const c=state.cis.find(k=>k.serial===x.row.serial); Object.assign(c,{name:x.row.name,ip:x.row.ip,os:x.row.os,model:x.row.model,host:x.row.host,switch:x.row.switch,storage:x.row.storage||'',lastSeen:x.row.lastSeen,missing:false}); nc++; }
  });
  let nm=0; if(flag) r.missing.forEach(c=>{c.missing=true;nm++;});
  const t=new Date(); state.importLog.unshift({when:fd(TODAY_S)+' '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'),text:nn+' new, '+nc+' updated, '+nm+' flagged not seen, '+r.list.filter(x=>x.action==='rejected').length+' rejected'});
  ui.imp.res=analyze(ui.imp.csv); render(); toast('Import applied: '+nn+' new, '+nc+' updated, '+nm+' flagged not seen.');
}

/* ---------- mapping board (drag and drop) ---------- */
const MAPK=[['all','All'],['free','Unmapped here'],['Server','Servers'],['Network','Network'],['Hypervisor','Hypervisors']];
function inTier(app,env,name){ return app.comps.find(c=>c.tier!=='client'&&c.items[env].includes(name)); }
function palItems(){
  const app=curApp(), env=ui.env, q=ui.pal.q.trim().toLowerCase(), k=ui.pal.k;
  return state.cis.filter(c=>{
    const t=inTier(app,env,c.name);
    if(k==='free'&&t) return false;
    if(k!=='all'&&k!=='free'&&ckind(c)!==k) return false;
    return !q||[c.name,c.ip,c.type,c.os,c.model].join(' ').toLowerCase().includes(q);
  }).sort((x,y)=>(!!inTier(app,env,x.name)-!!inTier(app,env,y.name))||x.name.localeCompare(y.name));
}
function palList(){
  const app=curApp(), env=ui.env, rows=palItems();
  return rows.map(c=>{ const t=inTier(app,env,c.name), h=health(c);
    return '<div class="pci'+(ui.armed===c.name?' armed':'')+'" draggable="true" data-drag="ci" data-v="'+esc(c.name)+'" data-from="'+(t?t.id:'')+'" data-act="arm" tabindex="0" role="button" aria-label="'+esc(c.name)+'"><i class="dot '+h+'"></i><div class="pn"><b>'+esc(c.name)+'</b><small>'+esc(c.type)+' · '+esc(c.ip)+'</small></div>'+(t?'<span class="in" title="Mapped to '+esc(t.name)+'">'+esc(t.name)+'</span>':'<span class="in free">Unmapped</span>')+'</div>'; }).join('')||'<div class="empty2">No CIs match.</div>';
}
function renderPal(){ const el=$('#pal-list'); if(el) el.innerHTML=palList(); const c=$('#pal-count'); if(c) c.textContent=palItems().length+' of '+state.cis.length; }
function palAside(cls){
  return '<aside class="pal'+(cls?' '+cls:'')+'" data-drop="pal"><div class="pal-h"><b>Servers and devices</b><span class="muted" id="pal-count"></span></div>'+
    '<div class="sbox psb"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.3" d="M6.5 11a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10 10l4 4"/></svg><input id="pal-q" type="search" placeholder="Search name, IP or OS" value="'+esc(ui.pal.q)+'" aria-label="Search CIs"></div>'+
    '<div class="pk">'+MAPK.map(([id,l])=>'<button class="fchip'+(ui.pal.k===id?' on':'')+'" data-act="pal-k" data-v="'+id+'">'+l+'</button>').join('')+'</div>'+
    '<div class="pal-list" id="pal-list">'+palList()+'</div><div class="pal-hint">Drop a chip here to detach it</div></aside>';
}
function mapBoard(app,env){
  const tiers=app.comps.filter(c=>c.tier!=='client');
  const chip=(c,n)=>{ const x=ci(n), h=health(x); return '<span class="cchip" draggable="true" data-drag="ci" data-v="'+esc(n)+'" data-from="'+c.id+'" title="Drag to another tier or back to the list"><i class="dot '+h+'"></i>'+esc(n)+'<button class="x" aria-label="Detach '+esc(n)+'" data-act="rm-item" data-comp="'+c.id+'" data-v="'+esc(n)+'">×</button></span>'; };
  const card=c=>{ const outs=app.flows.filter(f=>f.from===c.id);
    return '<div class="tcard tier-'+c.tier+'" data-drop="comp" data-comp="'+c.id+'" data-act="drop-armed"><div class="th"><div class="tt"><b>'+esc(c.name)+'</b><small>'+TL[c.tier]+' · '+esc(c.tech)+'</small></div><button class="ib" title="Remove tier" aria-label="Remove tier '+esc(c.name)+'" data-act="rm-comp" data-comp="'+c.id+'">×</button></div>'+
      '<div class="tbody">'+(c.items[env].length?c.items[env].map(n=>chip(c,n)).join(''):'<div class="ph">Drop servers or devices here</div>')+'</div>'+
      '<div class="tfl">'+outs.map(f=>{const t=app.comps.find(x=>x.id===f.to); return t?'<span class="fchip2" title="Click to edit protocol" data-act="edit-flow" data-comp="'+c.id+'" data-v="'+f.to+'">→ '+esc(t.name)+' <em>'+esc(f.label)+'</em><button class="x" aria-label="Remove flow" data-act="rm-flow" data-comp="'+c.id+'" data-v="'+f.to+'">×</button></span>':'';}).join('')+
      '<span class="lh" draggable="true" data-drag="flow" data-comp="'+c.id+'" title="Drag onto another tier to draw a flow">⇢ Link</span></div></div>'; };
  const lanes=[['DMZ','DMZ'],['App','Application zone'],['DB','Database zone']];
  const cols=lanes.map(([z,l])=>{ const list=tiers.filter(c=>laneOf(c,env)===z);
    return '<div class="lane"><div class="lh2"><b>'+l+'</b><small>'+(LCIDR[env][z]||'')+'</small></div>'+(list.map(card).join('')||'<div class="ph lone">No tier in this zone</div>')+'</div>'; }).join('');
  return '<div class="mgrid">'+palAside('')+
    '<section class="lanes">'+cols+'</section></div>';
}
let dnd=null;
function afterMutate(){ keepScroll(render); }
function keepScroll(fn){ const m=$('#main'), y=m?m.scrollTop:0, pl=$('#pal-list'), py=pl?pl.scrollTop:0; fn(); const m2=$('#main'); if(m2) m2.scrollTop=y; const p2=$('#pal-list'); if(p2) p2.scrollTop=py; }
function attachCI(name,compId,from){
  const a=curApp(), env=ui.env, comp=a.comps.find(x=>x.id===compId); if(!comp) return;
  if(comp.items[env].includes(name)){ toast(name+' is already in '+comp.name+'.'); return; }
  if(from){ const f=a.comps.find(x=>x.id===from); if(f) f.items[env]=f.items[env].filter(n=>n!==name); }
  comp.items[env].push(name); ui.armed=null; afterMutate(); toast(name+(from?' moved to ':' attached to ')+comp.name+'.');
}
function linkTiers(from,to){
  const a=curApp(); if(from===to) return;
  if(a.flows.some(f=>f.from===from&&f.to===to)){ toast('That flow already exists.'); return; }
  const tc=a.comps.find(x=>x.id===to); a.flows.push({from,to,label:PROTO[tc.tier]||'TCP'}); afterMutate(); toast('Flow added to '+tc.name+'. Set its protocol.'); openFlowDialog(from,to);
}
document.addEventListener('dragstart',e=>{ const t=e.target.closest&&e.target.closest('[data-drag]'); if(!t) return;
  dnd={k:t.dataset.drag,v:t.dataset.v,from:t.dataset.from||'',comp:t.dataset.comp||''};
  e.dataTransfer.setData('text/plain',JSON.stringify(dnd)); e.dataTransfer.effectAllowed='move'; t.classList.add('dragging'); document.body.classList.add('dnd-'+dnd.k); });
document.addEventListener('dragend',()=>{ dnd=null; document.body.classList.remove('dnd-ci','dnd-flow'); $$('.dragging,.over').forEach(x=>x.classList.remove('dragging','over')); });
document.addEventListener('dragover',e=>{ if(!dnd) return; const d=e.target.closest&&e.target.closest('[data-drop]'); if(!d) return;
  const kind=d.dataset.drop; if(kind==='pal'&&!(dnd.k==='ci'&&dnd.from)) return; if(kind==='comp'&&dnd.k==='flow'&&dnd.comp===d.dataset.comp) return;
  e.preventDefault(); e.dataTransfer.dropEffect='move'; $$('.over').forEach(x=>{ if(x!==d) x.classList.remove('over'); }); d.classList.add('over'); });
document.addEventListener('dragleave',e=>{ const d=e.target.closest&&e.target.closest('[data-drop]'); if(d&&!d.contains(e.relatedTarget)) d.classList.remove('over'); });
document.addEventListener('drop',e=>{ if(!dnd) return; const d=e.target.closest&&e.target.closest('[data-drop]'); if(!d) return; e.preventDefault();
  const x=dnd; dnd=null; $$('.over').forEach(n=>n.classList.remove('over'));
  if(d.dataset.drop==='comp'){ if(x.k==='ci') attachCI(x.v,d.dataset.comp,x.from); else if(x.k==='flow') linkTiers(x.comp,d.dataset.comp); }
  else if(d.dataset.drop==='pal'&&x.k==='ci'&&x.from){ const a=curApp(), f=a.comps.find(c=>c.id===x.from); if(f){ f.items[ui.env]=f.items[ui.env].filter(n=>n!==x.v); afterMutate(); toast(x.v+' detached.'); } } });

/* ---------- flow editor dialog ---------- */
const PROTOS=['HTTPS','HTTP','TDS','SQLNet','AMQP','T3','TCP','UDP','gRPC','SSH','SFTP','LDAPS','SMTP','NFS','ICMP'];
const splitLabel=l=>{ const m=/^(\S+)\s*(.*)$/.exec((l||'').trim()); return m?[m[1],m[2]]:['','']; };
function openFlowDialog(from,to){
  const a=curApp(), f=a.flows.find(x=>x.from===from&&x.to===to); if(!f) return;
  const fc=a.comps.find(x=>x.id===from), tc=a.comps.find(x=>x.id===to), d=$('#dlg');
  d.dataset.from=from; d.dataset.to=to; d.hidden=false;
  d.innerHTML='<div class="dlg" role="dialog" aria-modal="true" aria-label="Edit flow"><h2>Edit flow</h2><p class="muted" style="margin:0 0 14px">'+esc(fc.name)+' → '+esc(tc.name)+'</p>'+
    '<div class="frow" style="grid-template-columns:1fr"><label>Protocol<input class="inp" id="fl-proto" list="dl-proto" value="'+esc(f.label||'')+'" placeholder="HTTPS" autocomplete="off"></label></div>'+
    '<datalist id="dl-proto">'+PROTOS.map(x=>'<option value="'+x+'"></option>').join('')+'</datalist>'+
    '<div class="muted" style="margin:12px 0 18px">Pick one from the list or type your own.</div>'+
    '<div class="dact"><button class="btn" data-act="flow-del">Delete flow</button><span class="sp"></span><button class="btn" data-act="dlg-close">Cancel</button><button class="btn primary" data-act="flow-save">Save</button></div></div>';
  setTimeout(()=>{ const i=$('#fl-proto'); if(i){ i.focus(); i.select(); } },30);
}
function closeDlg(){ pendingRestore=null; const d=$('#dlg'); if(d){ d.hidden=true; d.innerHTML=''; } }
function saveFlow(){
  const d=$('#dlg'), a=curApp(), f=a.flows.find(x=>x.from===d.dataset.from&&x.to===d.dataset.to); if(!f){ closeDlg(); return; }
  const pr=$('#fl-proto').value.trim();
  if(!pr){ toast('Enter a protocol, for example HTTPS.'); $('#fl-proto').focus(); return; }
  f.label=pr; closeDlg(); afterMutate(); toast('Flow updated: '+f.label);
}
function deleteFlow(){
  const d=$('#dlg'), a=curApp(); a.flows=a.flows.filter(x=>!(x.from===d.dataset.from&&x.to===d.dataset.to)); closeDlg(); afterMutate(); toast('Flow deleted.');
}
/* ---------- add and remove tiers (map edit mode) ---------- */
function openTierDialog(){
  const d=$('#dlg'); d.dataset.mode='tier'; d.hidden=false;
  d.innerHTML='<div class="dlg" role="dialog" aria-modal="true" aria-label="Add tier"><h2>Add tier</h2><p class="muted" style="margin:0 0 14px">Adds a box to '+esc(curApp().name)+'. Drag servers onto it and link it to other tiers afterwards.</p>'+
    '<div class="frow"><label>Tier type<select class="inp" id="nt-type">'+TIERS.filter(t=>t!=='client').map(t=>'<option value="'+t+'">'+TL[t]+'</option>').join('')+'</select></label><label>Name<input class="inp" id="nt-name" placeholder="e.g. Payments API" autocomplete="off"></label></div>'+
    '<div class="frow" style="margin-top:12px;grid-template-columns:1fr"><label>Technology<input class="inp" id="nt-tech" placeholder="e.g. Spring Boot 2.7" autocomplete="off"></label></div>'+
    '<div class="dact" style="margin-top:18px"><span class="sp"></span><button class="btn" data-act="dlg-close">Cancel</button><button class="btn primary" data-act="tier-save">Add tier</button></div></div>';
  setTimeout(()=>{ const i=$('#nt-name'); if(i) i.focus(); },30);
}
function saveTier(){
  const name=$('#nt-name').value.trim(); if(!name){ toast('Give the tier a name.'); $('#nt-name').focus(); return; }
  const a=curApp(), c={id:'n'+Math.random().toString(36).slice(2,6),tier:$('#nt-type').value,name,tech:$('#nt-tech').value.trim()||'To be confirmed',items:{prod:[],dr:[]}};
  a.comps.push(c); closeDlg(); afterMutate(); toast(name+' added. Drag servers onto it.');
}
function openRemoveTier(id){
  const a=curApp(), c=a.comps.find(x=>x.id===id); if(!c) return;
  const n=c.items.prod.length+c.items.dr.length, f=a.flows.filter(x=>x.from===id||x.to===id).length, d=$('#dlg'); d.dataset.mode='rm'; d.hidden=false;
  d.innerHTML='<div class="dlg" role="alertdialog" aria-modal="true" aria-label="Remove tier"><h2>Remove tier?</h2><p style="margin:8px 0 6px"><b>'+esc(c.name)+'</b> will be removed from '+esc(a.name)+'.</p><p class="muted" style="margin:0 0 18px">'+n+' server attachment'+(n===1?'':'s')+' and '+f+' flow'+(f===1?'':'s')+' will be unlinked. The servers themselves stay in the CMDB.</p>'+
    '<div class="dact"><span class="sp"></span><button class="btn" data-act="dlg-close">Cancel</button><button class="btn primary" data-act="tier-del" data-comp="'+id+'" style="background:#a4262c;border-color:#a4262c">Remove tier</button></div></div>';
}
function deleteTier(id){
  const a=curApp(), c=a.comps.find(x=>x.id===id); if(!c) return;
  a.comps=a.comps.filter(x=>x.id!==id); a.flows=a.flows.filter(f=>f.from!==id&&f.to!==id);
  if(ui.sel==='c:'+id) ui.sel=null; closeDlg(); afterMutate(); toast(c.name+' removed.');
}
/* ---------- mapping ---------- */
function viewMapping(){
  const app=curApp(), env=ui.env, opt=(v,l,cur)=>`<option value="${v}" ${v===cur?'selected':''}>${l}</option>`;
  const board=mapBoard(app,env);
  const bulk=ui.bulk;
  return `<div class="ptitle"><h1>Mapping</h1><span class="sp"></span><button class="cbtn" data-act="open-arch" data-app="${app.id}" data-env="${env}">View Service Mapping</button></div>
  <p class="lead">Drag a server or device from the list onto the tier it runs. Drag a chip to another tier to move it, or back onto the list to detach it. Drag a tier's <b>Link</b> handle onto another tier to draw the traffic flow between them.</p>
  <div class="bar"><label>Application <select class="inp" data-bind="app">${state.apps.map(a=>opt(a.id,esc(a.name),ui.app)).join('')}</select></label>
  <div class="seg" role="group" aria-label="Environment"><button data-act="env" data-v="prod" aria-pressed="${env==='prod'}">Production</button><button data-act="env" data-v="dr" aria-pressed="${env==='dr'}">DR site</button></div></div>
  ${board}
  <div class="panel" style="margin:16px 0"><h2>Add a tier</h2><div class="bar" style="margin:0"><select class="inp" id="nc-tier" aria-label="Tier">${TIERS.filter(t=>t!=='client').map(t=>`<option value="${t}">${TL[t]}</option>`).join('')}</select><input class="inp" id="nc-name" placeholder="Tier name, e.g. Payments API" style="flex:1;min-width:180px"><input class="inp" id="nc-tech" placeholder="Technology" style="flex:1;min-width:140px"><button class="btn primary" data-act="add-comp">Add tier</button></div></div>
  <div class="panel"><h2>Bulk mapping from CSV</h2><p class="muted" style="margin-bottom:8px">One row per attachment. Servers must already exist in the CMDB. Tier is one of ${TIERS.filter(t=>t!=='client').join(', ')}.</p>
  <textarea class="inp" id="bulk-csv" rows="6" spellcheck="false" aria-label="Bulk mapping CSV">application,tier,server,env
Customer Web Portal,web,WEB-DMZ-03,prod
Order Management Portal,web,UAT-WEB-09,dr
Payments Gateway,api,PAY-API-03,prod
Finance Reporting,db,BRN-DB-08,prod</textarea>
  <div class="bar"><button class="btn primary" data-act="bulk">Validate and apply</button></div>
  ${bulk?`<ul class="res">${bulk.map(b=>`<li>${pill(b.ok?'ok':'crit',b.ok?'Applied':'Skipped')} ${esc(b.text)}</li>`).join('')}</ul>`:''}</div>`;
}
function applyBulk(){
  const rows=parseCsv($('#bulk-csv').value.trim()).slice(1), res=[];
  rows.forEach(r=>{
    const [an,tier,srv,env]=r.map(x=>(x||'').trim()), a=state.apps.find(x=>x.name.toLowerCase()===an.toLowerCase()), c=ci(srv);
    if(!a) return res.push({ok:false,text:'Unknown application "'+an+'"'});
    if(!TIERS.includes(tier)||tier==='client') return res.push({ok:false,text:'Unknown tier "'+tier+'" for '+srv});
    if(!['prod','dr'].includes(env)) return res.push({ok:false,text:'Env must be prod or dr for '+srv});
    if(!c) return res.push({ok:false,text:srv+' is not in the CMDB. Import it from Lansweeper first.'});
    let comp=a.comps.find(x=>x.tier===tier);
    if(!comp){ comp={id:'n'+Math.random().toString(36).slice(2,6),tier,name:TL[tier]+' (new)',tech:'To be confirmed',items:{prod:[],dr:[]}}; a.comps.push(comp); }
    if(comp.items[env].includes(srv)) return res.push({ok:false,text:srv+' is already attached to '+a.name+' / '+comp.name});
    comp.items[env].push(srv); res.push({ok:true,text:srv+' attached to '+a.name+' / '+comp.name+' ('+env+')'});
  });
  ui.bulk=res.length?res:[{ok:false,text:'No data rows found.'}]; render();
}


/* ---------- applications: create, edit, delete ---------- */
const CRITS=['Critical','High','Medium','Low'], DCLS=['Public','Internal','Confidential','Restricted'], BTIERS=['Tier 1','Tier 2','Tier 3','Tier 4'];
function emptyHTML(r){
  const hasCI=state.cis.length>0;
  return '<div class="emptyst"><h2>'+(hasCI?'Create your first application':'Start by importing your servers')+'</h2>'+
   '<p>'+(hasCI?'An application groups the tiers (web, API, database, …) and servers that deliver one business service.':'Import a Lansweeper export (Project settings, IT ATLAS Lansweeper import) to fill the CI inventory, then create an application and map its tiers to those servers (Project settings, IT ATLAS mapping).')+'</p>'+
   '<div class="gap"><button class="btn primary" data-act="app-new">New application</button></div></div>';
}
function openAppDialog(id){
  const a=id?state.apps.find(x=>x.id===id):null, v=a||{name:'',service:'',owner:'',crit:'Medium',rto:'24 h',dataClass:'Internal',tier:'Tier 2'};
  const sel=(idn,list,cur)=>'<select class="inp" id="'+idn+'">'+(list.includes(cur)||!cur?list:[...list,cur]).map(x=>'<option'+(x===cur?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select>';
  const svcs=[...new Set(state.apps.map(x=>x.service).filter(Boolean))].sort();
  const d=$('#dlg'); d.dataset.mode='app'; d.dataset.app=a?a.id:''; d.hidden=false;
  d.innerHTML='<div class="dlg" role="dialog" aria-modal="true" aria-label="'+(a?'Edit application':'New application')+'"><h2>'+(a?'Edit application':'New application')+'</h2>'+
   '<div class="frow" style="margin-top:12px"><label>Name<input class="inp" id="ap-name" value="'+esc(v.name)+'" placeholder="e.g. Customer Web Portal" autocomplete="off"></label>'+
   '<label>Business service<input class="inp" id="ap-service" list="dl-svcs" value="'+esc(v.service)+'" placeholder="e.g. Customer Services" autocomplete="off"></label></div>'+
   '<datalist id="dl-svcs">'+svcs.map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist>'+
   '<div class="frow" style="margin-top:12px"><label>Owner<input class="inp" id="ap-owner" value="'+esc(v.owner)+'" placeholder="Team or person" autocomplete="off"></label><label>Recovery time objective<input class="inp" id="ap-rto" value="'+esc(v.rto)+'" placeholder="e.g. 4 h" autocomplete="off"></label></div>'+
   '<div class="frow" style="margin-top:12px"><label>Criticality'+sel('ap-crit',CRITS,v.crit)+'</label><label>Data classification'+sel('ap-dcls',DCLS,v.dataClass)+'</label></div>'+
   '<div class="frow" style="margin-top:12px;grid-template-columns:1fr 1fr"><label>Business tier'+sel('ap-tier',BTIERS,v.tier)+'</label><span></span></div>'+
   (appFields().length?'<div class="frow" style="margin-top:12px">'+appFields().map(f=>'<label>'+esc(f.label)+'<input class="inp" id="cf-'+f.key+'" maxlength="200" value="'+esc(fieldVal(v,f.key))+'" autocomplete="off"></label>').join('')+'</div>':'')+
   '<div class="dact" style="margin-top:18px">'+(a?'<button class="btn" data-act="app-del-ask" data-app="'+a.id+'" style="color:#a4262c;border-color:#a4262c">Delete…</button>':'')+'<span class="sp"></span><button class="btn" data-act="dlg-close">Cancel</button><button class="btn primary" data-act="app-save">'+(a?'Save':'Create application')+'</button></div></div>';
  setTimeout(()=>{ const i=$('#ap-name'); if(i){ i.focus(); i.select(); } },30);
}
function saveApp(){
  const d=$('#dlg'), name=$('#ap-name').value.trim(); if(!name){ toast('Give the application a name.'); $('#ap-name').focus(); return; }
  const dup=state.apps.find(x=>x.name.toLowerCase()===name.toLowerCase()&&x.id!==d.dataset.app); if(dup){ toast('An application called "'+name+'" already exists.'); return; }
  const f={name,service:$('#ap-service').value.trim()||'Other',owner:$('#ap-owner').value.trim()||'Unassigned',rto:$('#ap-rto').value.trim()||'—',crit:$('#ap-crit').value,dataClass:$('#ap-dcls').value,tier:$('#ap-tier').value};
  let a=d.dataset.app&&state.apps.find(x=>x.id===d.dataset.app);
  const custom=Object.assign({},a&&a.custom);
  appFields().forEach(fl=>{ const el=$('#cf-'+fl.key), v=el?el.value.trim().slice(0,200):''; if(v) custom[fl.key]=v; else delete custom[fl.key]; });
  f.custom=custom;
  if(a) Object.assign(a,f);
  else{ a=makeApp(f); state.apps.push(a); ui.app=a.id; }
  closeDlg(); render(); toast(d.dataset.app?'Application saved.':'Application created. Add tiers and servers on the Mapping page.');
}
function openDeleteApp(id){
  const a=state.apps.find(x=>x.id===id); if(!a) return; const d=$('#dlg'); d.dataset.mode='appdel'; d.hidden=false;
  d.innerHTML='<div class="dlg" role="alertdialog" aria-modal="true" aria-label="Delete application"><h2>Delete application?</h2><p style="margin:8px 0 6px"><b>'+esc(a.name)+'</b> and its tiers and flows will be removed.</p><p class="muted" style="margin:0 0 18px">The servers stay in the CI inventory.</p>'+
   '<div class="dact"><span class="sp"></span><button class="btn" data-act="dlg-close">Cancel</button><button class="btn primary" data-act="app-del" data-app="'+id+'" style="background:#a4262c;border-color:#a4262c">Delete application</button></div></div>';
}
function deleteApp(id){
  const a=state.apps.find(x=>x.id===id); if(!a) return;
  state.apps=state.apps.filter(x=>x.id!==id); if(ui.app===id) ui.app=(state.apps[0]||{}).id||''; if(ui.scope===id) ui.scope='portfolio'; ui.sel=null;
  closeDlg(); if(route()!=='applications'&&route()!=='settings') go('applications'); else render(); toast(a.name+' deleted.');
}
function resetUi(){ ui.app=(state.apps[0]||{}).id||''; ui.scope='portfolio'; ui.sel=null; ui.exp=new Set(); ui.pos={}; ui.bulk=null; ui.armed=null; }
function clearDemo(){
  if(state.stash){
    const k=state.stash; state={cis:k.cis,apps:k.apps,nextId:k.nextId,importLog:k.importLog,settings:state.settings,demo:false}; resetUi();
    go('applications'); render(); toast('Sample data hidden. Your data is back.'); return;
  }
  state={cis:[],apps:[],nextId:1000,importLog:[],settings:state.settings,demo:false}; resetUi();
  go('applications'); render(); toast('Sample data cleared. Import your servers from Lansweeper to begin.');
}
function showDemo(){
  if(state.demo) return;
  const keep={cis:state.cis,apps:state.apps,nextId:state.nextId,importLog:state.importLog};
  state=Object.assign(seed(),{settings:state.settings,demo:true,stash:keep}); resetUi();
  go('map'); render(); toast('Showing sample data. Your own data is kept aside.');
}
function exportJSON(){
  const out=LIVE?Object.assign({},state,{cis:LIVE.keep.cis,apps:LIVE.keep.apps,nextId:LIVE.keep.nextId,importLog:LIVE.keep.importLog,demo:LIVE.keep.demo,stash:LIVE.keep.stash}):state, blob=new Blob([JSON.stringify(out,null,1)],{type:'application/json'}), a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download='it-atlas-backup-'+new Date().toISOString().slice(0,10)+'.json'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
}
let pendingRestore=null;
function restoreJSON(file){
  if(LIVE){ toast('Turn off "Use work items" in Settings before restoring a backup.'); return; }
  const fr=new FileReader();
  fr.onerror=()=>toast('Could not read that file.');
  fr.onload=()=>{ let d; try{ d=JSON.parse(String(fr.result)); }catch(e){ toast('That file is not an IT ATLAS backup.'); return; }
    const bad=validateState(d); if(bad){ toast('Restore cancelled: '+bad); return; }
    pendingRestore={d,name:file.name};
    const dlg=$('#dlg'); dlg.dataset.mode='restore'; dlg.hidden=false;
    const row=(l,x,y)=>'<tr><td>'+l+'</td><td class="num">'+x+'</td><td class="num">'+y+'</td></tr>';
    dlg.innerHTML='<div class="dlg" role="alertdialog" aria-modal="true" aria-label="Restore backup"><h2>Replace all data with this backup?</h2>'+
      '<p style="margin:8px 0 10px">Restoring <b>'+esc(file.name)+'</b> replaces everything in IT ATLAS for <b>everyone</b> who uses it in this collection. This cannot be undone.</p>'+
      '<div class="tblwrap"><table><thead><tr><th></th><th>Current</th><th>Backup</th></tr></thead><tbody>'+row('Applications',state.apps.length,d.apps.length)+row('CIs',state.cis.length,d.cis.length)+'</tbody></table></div>'+
      '<p class="muted" style="margin:10px 0 18px">Tip: download a backup of the current data first.</p>'+
      '<div class="dact"><button class="btn" data-act="data-export">Download current backup</button><span class="sp"></span><button class="btn" data-act="restore-cancel">Cancel</button><button class="btn primary" data-act="restore-apply" style="background:#a4262c;border-color:#a4262c">Replace all data</button></div></div>';
  };
  fr.readAsText(file);
}
function applyRestore(){
  const p=pendingRestore; pendingRestore=null; closeDlg(); if(!p) return;
  const d=p.d; normalise(d); state=d; ui.app=(state.apps[0]||{}).id||''; ui.scope='portfolio'; ui.sel=null; ui.exp=new Set(); ui.pos={};
  render(); toast('Backup restored: '+d.cis.length+' CIs, '+d.apps.length+' applications.');
}
const ID_RE=/^[A-Za-z0-9_.-]{1,64}$/, DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
/* Strict shape check for data that comes from a backup file or the stored document. Returns an error string, or '' when valid. */
function validateState(d){
  const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x), str=x=>typeof x==='string', id=x=>str(x)&&ID_RE.test(x);
  if(!isObj(d)||!Array.isArray(d.cis)||!Array.isArray(d.apps)) return 'Not an IT ATLAS backup.';
  if(d.cis.length>50000||d.apps.length>5000) return 'File is too large.';
  if(d.settings!==undefined&&!isObj(d.settings)) return 'Invalid settings.';
  if(d.settings&&d.settings.appFields!==undefined){
    const af=d.settings.appFields;
    if(!Array.isArray(af)||af.length>MAX_FIELDS||!af.every(f=>isObj(f)&&str(f.key)&&KEY_RE.test(f.key)&&str(f.label)&&f.label.trim()&&f.label.length<=30)) return 'Invalid application fields.';
    if(new Set(af.map(f=>f.key)).size!==af.length) return 'Duplicate application field.';
  }
  if(d.settings){
    if(d.settings.name!==undefined&&!str(d.settings.name)) return 'Invalid application name.';
    if(d.settings.wi!==undefined&&!wiValid(d.settings.wi)) return 'Invalid work item settings.';
    if(d.settings.mapName!==undefined&&(typeof d.settings.mapName!=='string'||d.settings.mapName.length>30)) return 'Invalid map screen name.';
    if(d.settings.access!==undefined&&(!Array.isArray(d.settings.access)||d.settings.access.length>50||!d.settings.access.every(x=>normAcc(x)))) return 'Invalid access list.';
    if(d.settings.theme!==undefined&&!THEME_RE.test(String(d.settings.theme))) return 'Invalid theme colour.';
    if(d.settings.logo&&!safeLogo(d.settings.logo)) return 'Invalid logo (must be a PNG, JPEG or WebP data URL).';
  }
  if(d.stash!==undefined){
    if(!d.demo||!isObj(d.stash)) return 'Invalid saved data set.';
    const e=validateState({cis:d.stash.cis,apps:d.stash.apps}); if(e) return 'Saved data set: '+e;
  }
  const names=new Set();
  for(const c of d.cis){
    if(!isObj(c)) return 'Invalid CI entry.';
    if(!str(c.name)||!c.name) return 'A CI has no name.';
    if(!id(c.id)) return 'CI "'+String(c.name).slice(0,40)+'" has an invalid id.';
    if(!CI_TYPES.includes(c.type)) return 'CI "'+c.name+'" has an unknown type.';
    if(!DATE_RE.test(String(c.lastSeen))||isNaN(new Date(c.lastSeen+'T00:00:00Z'))) return 'CI "'+c.name+'" has an invalid last-seen date.';
    for(const k of ['ip','serial','os','model','kind','host','switch','storage']) if(c[k]!==undefined&&(!str(c[k])||c[k].length>200)) return 'CI "'+c.name+'" has an invalid '+k+'.';
    if(c.kind&&!['VM','Physical'].includes(c.kind)) return 'CI "'+c.name+'" has an unknown kind.';
    names.add(c.name);
  }
  const appIds=new Set();
  for(const a of d.apps){
    if(!isObj(a)||!id(a.id)||!str(a.name)) return 'An application has an invalid id or name.';
    if(appIds.has(a.id)) return 'Duplicate application id "'+a.id+'".'; appIds.add(a.id);
    if(a.custom!==undefined&&(!isObj(a.custom)||!Object.keys(a.custom).every(k=>KEY_RE.test(k))||!Object.values(a.custom).every(str))) return 'Application "'+a.name+'" has invalid custom fields.';
    if(a.comps!==undefined&&!Array.isArray(a.comps)) return 'Application "'+a.name+'" has invalid tiers.';
    if(a.flows!==undefined&&!Array.isArray(a.flows)) return 'Application "'+a.name+'" has invalid flows.';
    const cids=new Set();
    for(const c of (a.comps||[])){
      if(!isObj(c)||!id(c.id)||!TIERS.includes(c.tier)||!str(c.name)) return 'Application "'+a.name+'" has an invalid tier.';
      if(cids.has(c.id)) return 'Application "'+a.name+'" has a duplicate tier id.'; cids.add(c.id);
      if(c.items!==undefined){
        if(!isObj(c.items)) return 'Application "'+a.name+'" has invalid tier items.';
        for(const e of ['prod','dr']) if(c.items[e]!==undefined&&(!Array.isArray(c.items[e])||!c.items[e].every(str))) return 'Application "'+a.name+'" has invalid tier items.';
      }
    }
    for(const f of (a.flows||[])) if(!isObj(f)||!id(f.from)||!id(f.to)) return 'Application "'+a.name+'" has an invalid flow.';
  }
  return '';
}
function normalise(d){
  d.cis.forEach(c=>{ if(typeof c.storage!=='string') c.storage=''; });
  if(d.stash&&d.demo&&typeof d.stash==='object'){ const k=d.stash; d.stash={cis:k.cis,apps:k.apps,nextId:k.nextId,importLog:k.importLog}; normalise(d.stash); delete d.stash.settings; } else delete d.stash;
  d.apps.forEach(a=>{ if(!a.custom||typeof a.custom!=='object'||Array.isArray(a.custom)) a.custom={}; a.service=a.service||'Other'; a.comps=a.comps||[]; a.flows=a.flows||[]; a.comps.forEach(c=>{ delete c.port; c.items=c.items||{prod:[],dr:[]}; c.items.dr=c.items.dr||[]; }); a.flows.forEach(f=>{ f.label=String(f.label||'').trim().split(/\s+/)[0]||'TCP'; }); }); d.importLog=(Array.isArray(d.importLog)?d.importLog:[]).filter(l=>l&&typeof l==='object'); d.nextId=Number(d.nextId)||1000; d.settings=Object.assign({},DEF_BRAND,d.settings||{}); d.settings.logo=safeLogo(d.settings.logo); if(!Array.isArray(d.settings.appFields)) d.settings.appFields=[]; }

/* ---------- custom application fields and application import ---------- */
const MAX_APPS=5000, EXAMPLE_NAME='Example application', MAX_FIELDS=20, KEY_RE=/^[a-z0-9][a-z0-9_]{0,29}$/;
const STD_COLS=[ /* [field, template header, accepted headers (letters and digits only, lower case)] */
  ['name','Name',['name','application','applicationname']],
  ['service','BusinessService',['businessservice','service']],
  ['owner','Owner',['owner']],
  ['rto','RTO',['rto','recoverytimeobjective']],
  ['crit','Criticality',['criticality','crit']],
  ['dataClass','DataClassification',['dataclassification','dataclass']],
  ['tier','BusinessTier',['businesstier','tier']]];
const STD_HEADERS=new Set(STD_COLS.flatMap(c=>c[2]));
const normHeader=h=>String(h||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const appFields=()=>(state.settings&&Array.isArray(state.settings.appFields))?state.settings.appFields:[];
const fieldVal=(a,k)=>(a.custom&&typeof a.custom[k]==='string')?a.custom[k]:'';
function makeApp(f){
  const n=state.apps.reduce((m,x)=>Math.max(m,parseInt(String(x.code||'').replace(/\D/g,''))||0),0)+1; let id;
  do{ id='a'+Math.random().toString(36).slice(2,7); }while(state.apps.some(x=>x.id===id));
  return Object.assign({id,code:'APP-'+String(n).padStart(4,'0'),state:'Discovered',attested:'',changes:{},custom:{},
    comps:[{id:'cl',tier:'client',name:'Users',tech:'Internet and intranet users',items:{prod:[],dr:[]}}],flows:[]},f);
}
/* CSV helpers: cells that start with = + - @ are prefixed with ' on export so spreadsheets do not run them as formulas */
const csvCell=v=>{ v=String(v==null?'':v); if(/^[=+\-@\t\r]/.test(v)) v="'"+v; return (/[",\r\n]/.test(v)||v!==v.trim())?'"'+v.replace(/"/g,'""')+'"':v; };
const csvLine=a=>a.map(csvCell).join(',');
const unCsv=v=>/^'[=+\-@]/.test(v)?v.slice(1):v;
function downloadText(name,text){
  const blob=new Blob(['\ufeff'+text],{type:'text/csv'}), a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
}
const appHeaders=()=>[...STD_COLS.map(c=>c[1]),...appFields().map(f=>f.label)];
function appTemplate(){ return csvLine(appHeaders())+'\r\n'+csvLine([EXAMPLE_NAME,'Customer Services','Platform Team','4 h','High','Internal','Tier 2',...appFields().map(()=>'')])+'\r\n'; }
function appExportCsv(){ return csvLine(appHeaders())+'\r\n'+state.apps.map(a=>csvLine([a.name,a.service,a.owner,a.rto,a.crit,a.dataClass,a.tier,...appFields().map(f=>fieldVal(a,f.key))])).join('\r\n')+'\r\n'; }
function analyzeApps(text){
  const rows=parseCsv(text.replace(/^\ufeff/,'').trim()); if(rows.length<2) return {error:'The file needs a header row and at least one data row.'};
  if(rows.length>MAX_APPS+1) return {error:'The file has more than '+MAX_APPS+' rows.'};
  const H=rows[0].map(normHeader), col={}, cf={};
  for(const [f,,al] of STD_COLS){ const hit=H.map((h,i)=>al.includes(h)?i:-1).filter(i=>i>=0); if(hit.length>1) return {error:'Two columns both mean "'+f+'": '+hit.map(i=>'"'+rows[0][i].trim()+'"').join(' and ')+'. Keep only one.'}; if(hit.length) col[f]=hit[0]; }
  if(col.name===undefined) return {error:'Missing required column: Name. Download the template to see the expected columns.'};
  appFields().forEach(f=>{ const i=H.indexOf(normHeader(f.label)); if(i>=0) cf[f.key]=i; });
  const used=new Set([...Object.values(col),...Object.values(cf)]), extra=[];
  rows[0].forEach((h,i)=>{ const t=h.trim(); if(!used.has(i)&&!STD_HEADERS.has(normHeader(t))&&normHeader(t)&&!extra.some(e=>normHeader(e.label)===normHeader(t))) extra.push({label:t.slice(0,30)}); });
  const get=(r,i)=>unCsv(String(r[i]==null?'':r[i]).trim()), seen=new Set(), list=[];
  rows.slice(1).forEach((r,idx)=>{
    const f={}, custom={}; Object.keys(col).forEach(k=>{ f[k]=get(r,col[k]); }); Object.keys(cf).forEach(k=>{ custom[k]=get(r,cf[k]); });
    const e={line:idx+2,row:{f,custom}}; let why='';
    if(!f.name) why='Missing application name';
    else if(f.name.length>80) why='Name is over 80 characters';
    else if(seen.has(f.name.toLowerCase())) why='Duplicate name in this file';
    else if(f.name===EXAMPLE_NAME) why='This is the example row from the template. Delete it or rename it';
    if(!why&&f.crit){ const m=CRITS.find(c=>c.toLowerCase()===f.crit.toLowerCase()); if(m) f.crit=m; else why='Criticality must be '+CRITS.join(', '); }
    if(!why&&f.tier){ const m=BTIERS.find(t=>t.toLowerCase()===f.tier.toLowerCase()||t.slice(5)===f.tier); if(m) f.tier=m; else why='Business tier must be '+BTIERS.join(', '); }
    if(!why&&['service','owner','rto','dataClass'].some(k=>(f[k]||'').length>80)) why='A value is over 80 characters';
    if(!why&&Object.values(custom).some(v=>v.length>200)) why='A custom field value is over 200 characters';
    if(why){ e.action='rejected'; e.note=why; list.push(e); return; }
    seen.add(f.name.toLowerCase());
    const ex=state.apps.find(a=>a.name.toLowerCase()===f.name.toLowerCase());
    if(!ex){ e.action='new'; e.note='New application'; list.push(e); return; }
    e.exId=ex.id; const ch=[];
    ['service','owner','rto','crit','dataClass','tier'].forEach(k=>{ if(f[k]&&f[k]!==ex[k]) ch.push(k+': '+(ex[k]||'—')+' → '+f[k]); });
    appFields().forEach(fl=>{ const v=custom[fl.key]; if(v&&v!==fieldVal(ex,fl.key)) ch.push(fl.label+': '+(fieldVal(ex,fl.key)||'—')+' → '+v); });
    if(ch.length){ e.action='changed'; e.note=ch.join('; '); } else { e.action='unchanged'; e.note='No change'; }
    list.push(e);
  });
  const added=list.filter(x=>x.action==='new').length;
  if(state.apps.length+added>MAX_APPS) return {error:'This import would take you to '+(state.apps.length+added)+' applications. The limit is '+MAX_APPS+'.'};
  return {list,extra};
}
function viewAppImport(){
  const demoBanner=state.demo?`<div class="banner hint" style="margin:0 0 14px"><span>You are looking at <b>sample data</b>, so imported applications would not be kept.</span><button class="btn sm" data-act="demo-clear">${state.stash?'Hide sample data':'Clear sample data'}</button></div>`:'';
  return demoBanner+`<div class="ptitle"><h1>Application import</h1><span class="sp"></span><a class="cbtn" href="#applications">View applications</a></div>
  <p class="lead">Add or update many applications from a CSV file. Rows are matched on <b>Name</b>: a new name creates an application and an existing name updates it. Blank cells leave existing values unchanged, and nothing is ever deleted. Tiers and servers are mapped afterwards on the Mapping page.</p>
  <div class="drop"><button class="btn primary" data-act="aimp-template">Download template</button><button class="btn" data-act="aimp-export">Download current applications</button><label class="btn" for="aimp-file">Choose CSV file</label><input type="file" id="aimp-file" accept=".csv,.txt" hidden><span class="muted">The template has one example row: delete it before importing. Criticality is ${CRITS.join(', ')}. Business tier is ${BTIERS.join(', ')}.</span></div>
  <div class="bar" style="margin:14px 0 6px"><b>File contents</b><span class="muted">Editable. Columns: <span class="mono">${esc(appHeaders().join(', '))}</span></span></div>
  <textarea class="inp" id="aimp-csv" rows="8" spellcheck="false" aria-label="CSV contents">${esc(ui.aimp.csv)}</textarea>
  <div class="bar"><button class="btn primary" data-act="aimp-run">Validate and preview</button><span class="muted">Columns that are not recognised are ignored.</span></div>
  <div id="aimp-out"></div>`;
}
function renderAppImpOut(){
  const o=$('#aimp-out'); if(!o) return; const r=ui.aimp.res;
  if(!r){ o.innerHTML=''; return; }
  if(r.error){ o.innerHTML=`<div class="banner" style="border-color:var(--crit);background:var(--crit-soft)"><div><b>Cannot read this file.</b> ${esc(r.error)}</div></div>`; return; }
  const n=a=>r.list.filter(x=>x.action===a).length, shown=r.list.filter(x=>x.action!=='unchanged'), badge={new:'ok',changed:'info',rejected:'crit',unchanged:'mute'};
  const extra=r.extra.length?`<div class="panel" style="margin:12px 0"><b>Columns not recognised</b><p class="muted" style="margin:6px 0 0">These columns are ignored: ${r.extra.map(x=>esc(x.label)).join(', ')}.</p></div>`:'';
  o.innerHTML=`<div class="tiles" style="margin-top:6px"><div class="tile"><b>${n('new')}</b><span>New applications</span></div><div class="tile"><b>${n('changed')}</b><span>Changed</span></div><div class="tile"><b>${n('unchanged')}</b><span>Unchanged</span></div><div class="tile ${n('rejected')?'c':''}"><b>${n('rejected')}</b><span>Rejected rows</span></div></div>${extra}
  <div class="tblwrap"><table><thead><tr><th>Line</th><th>Application</th><th>Action</th><th>Detail</th></tr></thead><tbody>${shown.map(x=>`<tr><td class="num">${x.line}</td><td>${esc(x.row.f.name||'(blank)')}</td><td>${pill(badge[x.action],x.action[0].toUpperCase()+x.action.slice(1))}</td><td>${esc(x.note)}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">Nothing to change.</td></tr>'}</tbody></table></div>
  <div class="bar"><span class="sp"></span><button class="btn primary" data-act="aimp-apply" ${n('new')+n('changed')===0||state.demo?'disabled':''}>Apply to applications</button></div>`;
}
function applyAppImport(){
  const r=ui.aimp.res; if(!r||r.error) return;
  if(state.demo){ toast('Hide or clear the sample data first. Changes made to sample data are not kept.'); return; } let nn=0,nc=0;
  const clean=c=>{ const o={}; Object.keys(c).forEach(k=>{ if(c[k]) o[k]=c[k]; }); return o; };
  r.list.forEach(x=>{
    const f=x.row.f;
    if(x.action==='new'){ state.apps.push(makeApp({name:f.name,service:f.service||'Other',owner:f.owner||'Unassigned',rto:f.rto||'—',crit:f.crit||'Medium',dataClass:f.dataClass||'Internal',tier:f.tier||'Tier 2',custom:clean(x.row.custom)})); nn++; }
    else if(x.action==='changed'){ const a=state.apps.find(k=>k.id===x.exId); if(!a) return;
      ['service','owner','rto','crit','dataClass','tier'].forEach(k=>{ if(f[k]) a[k]=f[k]; });
      a.custom=Object.assign({},a.custom,clean(x.row.custom)); nc++; }
  });
  const nr=r.list.filter(x=>x.action==='rejected').length;
  state.importLog.unshift({when:fd(new Date().toISOString().slice(0,10))+' '+new Date().toISOString().slice(11,16),text:'Applications: '+nn+' new, '+nc+' updated, '+nr+' rejected'});
  if(!ui.app&&state.apps[0]) ui.app=state.apps[0].id;
  ui.aimp.res=analyzeApps(ui.aimp.csv); render(); toast('Import applied: '+nn+' new, '+nc+' updated.');
}

/* ---------- events ---------- */
function go(r){ if(location.hash==='#'+r) render(); else location.hash=r; }
const acts={
  'app-new':()=>openAppDialog(''), 'app-edit':t=>openAppDialog(t.dataset.app), 'app-save':saveApp, 'app-del-ask':t=>openDeleteApp(t.dataset.app), 'app-del':t=>deleteApp(t.dataset.app), 'demo-clear':clearDemo, 'demo-show':showDemo,
  'set-tab':t=>{ ui.setTab=t.dataset.v; render(); },
  'aimp-template':()=>downloadText('applications-template.csv',appTemplate()),
  'aimp-export':()=>downloadText('applications-'+new Date().toISOString().slice(0,10)+'.csv',appExportCsv()),
  'aimp-run':()=>{ ui.aimp.csv=$('#aimp-csv').value; ui.aimp.res=analyzeApps(ui.aimp.csv); renderAppImpOut(); },
  'aimp-apply':applyAppImport,
  'data-export':exportJSON, 'restore-apply':applyRestore, 'restore-cancel':()=>{ pendingRestore=null; closeDlg(); },
  'tier-add':openTierDialog, 'tier-save':saveTier,
  'tier-rm':t=>openRemoveTier(t.dataset.comp), 'tier-del':t=>deleteTier(t.dataset.comp),
  'edit-flow':t=>openFlowDialog(t.dataset.comp,t.dataset.v),
  'flow-save':saveFlow, 'flow-del':deleteFlow, 'dlg-close':closeDlg,
  'dlg-back':(t,e)=>{ if(e.target===t) closeDlg(); },
  'arm':t=>{ ui.armed=(ui.armed===t.dataset.v)?null:t.dataset.v; renderPal(); if(ui.armed) toast('Now click a tier to attach '+ui.armed+'.'); },
  'drop-armed':t=>{ if(ui.armed) attachCI(ui.armed,t.dataset.comp,(inTier(curApp(),ui.env,ui.armed)||{}).id); },
  'pal-k':t=>{ ui.pal.k=t.dataset.v; keepScroll(render); },
  'logo-clear':()=>{ state.settings=Object.assign(brand(),{logo:''}); applyBrand(); render(); toast('Logo removed.'); },
  'acc-add':()=>{ const i=$('#acc-new'), v=String(i&&i.value||'').trim().slice(0,120); if(!v){ toast('Enter an email or sign-in name.'); return; } addAccess({t:'u',n:v,k:v.toLowerCase()}); },
  'acc-pick':t=>{ const x=(ui.accRes||[])[+t.dataset.v]; if(x) addAccess(x); },
  'acc-rm':t=>{ const l=accessList().slice(); l.splice(+t.dataset.v,1); state.settings=Object.assign(brand(),{access:l}); accessState=null; render(); toast(l.length?'Removed.':'List is empty, so access is not limited.'); },
  'theme-set':t=>{ state.settings=Object.assign(brand(),{theme:t.dataset.v}); applyBrand(); render(); toast('Theme colour updated.'); },
  'brand-reset':()=>{ state.settings=Object.assign({},DEF_BRAND,{appFields:appFields(),access:accessList()}); applyBrand(); render(); toast('Branding reset.'); },
  'inv-chip':t=>{ const v=t.dataset.v; if(ui.invF.has(v)) ui.invF.delete(v); else ui.invF.add(v); refreshInv(); },
  'inv-clear':()=>{ ui.invF.clear(); refreshInv(); },
  'inv-sort':t=>{ const k=t.dataset.v, o=ui.invSort; if(o.k===k) o.d=-o.d; else{ o.k=k; o.d=1; } refreshInv(); },
  'app-chip':t=>{ const v=t.dataset.v; if(ui.appF.has(v)) ui.appF.delete(v); else ui.appF.add(v); refreshApps(); },
  'app-clear':()=>{ ui.appF.clear(); refreshApps(); },
  'app-sort':t=>{ const k=t.dataset.v, o=ui.appSort; if(o.k===k) o.d=-o.d; else{ o.k=k; o.d=1; } refreshApps(); },
  'open-app':t=>openApp(t.dataset.app),
  'tgl-svc':t=>{ const v=t.dataset.v; if(ui.shut.has(v)) ui.shut.delete(v); else ui.shut.add(v); renderAppList(); },
  'open-portfolio':()=>{ ui.scope='portfolio'; ui.sel=null; go('map'); },
  'open-arch':t=>{ ui.scope=t.dataset.app; ui.app=t.dataset.app; if(t.dataset.env) ui.env=t.dataset.env; ui.sel=null; go('map'); },
  'open-ci-in':t=>{ const a=state.apps.find(x=>x.id===t.dataset.app); ui.scope=a.id; ui.app=a.id; ui.env=t.dataset.env; ui.exp.add(a.id+':'+t.dataset.comp); ui.detail='custom'; ui.sel='ci:'+t.dataset.v; ui.pendingPan=ui.sel; render(); },
  'open-inv':t=>{ ui.inv.q=t.dataset.v; go('inventory'); },
  'env':t=>{ ui.env=t.dataset.v; ui.sel=null; render(); },
  'detail':t=>{ const app=curApp(), v=t.dataset.v; ui.detail=v; ui.exp=new Set(v==='comp'?[]:app.comps.filter(c=>c.tier!=='client').map(c=>app.id+':'+c.id)); ui.infra=v==='infra'; render(); },
  'sel':t=>{ ui.sel=t.dataset.v; paint(); panTo(ui.sel); },
  'zoom':t=>{ const c=$('#mc'), r=c.getBoundingClientRect(), v=t.dataset.v; if(v==='fit') fitView(true,true); else zoomAt(r.width/2,r.height/2,ui.view.k*(v==='in'?1.25:.8),true); },
  'hint-off':()=>{ ui.hintOff=true; const h=$('#mhint'); if(h) h.remove(); },
  'ci':t=>drawerCI(t.dataset.v),
  'close':closeDrawer,
  'clear-sel':()=>{ ui.sel=null; paint(); },
  'copy-sql':()=>{ const ta=$('#sql-text'); ta.select(); (navigator.clipboard?navigator.clipboard.writeText(SQL):Promise.reject()).then(()=>toast('SQL copied.')).catch(()=>toast('Press Ctrl+C to copy the selected SQL.')); },
  'edit-map':t=>{ ui.app=t.dataset.app; ui.bulk=null; go('mapping'); },
  'go-mapping':()=>{ ui.bulk=null; go('mapping'); },
  'imp-sample':()=>{ ui.imp.csv=buildSample(); ui.imp.res=null; render(); },
  'imp-run':()=>{ ui.imp.csv=$('#imp-csv').value; ui.imp.res=analyze(ui.imp.csv); renderImpOut(); },
  'imp-apply':applyImport,
  'add-item':t=>{ const inp=$('#add-'+t.dataset.comp), v=inp.value.trim(), c=ci(v)||state.cis.find(x=>x.name.toLowerCase()===v.toLowerCase());
    if(!c){ toast(v?'"'+v+'" is not in the CMDB. Import it from Lansweeper first.':'Type or pick a CI name first.'); return; }
    const comp=curApp().comps.find(x=>x.id===t.dataset.comp);
    if(comp.items[ui.env].includes(c.name)){ toast(c.name+' is already attached.'); return; }
    comp.items[ui.env].push(c.name); render(); toast(c.name+' attached.'); },
  'rm-item':t=>{ const comp=curApp().comps.find(x=>x.id===t.dataset.comp); comp.items[ui.env]=comp.items[ui.env].filter(n=>n!==t.dataset.v); render(); },
  'add-flow':t=>{ const to=$('#flow-'+t.dataset.comp).value; if(!to){ toast('Pick a target tier first.'); return; }
    const a=curApp(), tc=a.comps.find(x=>x.id===to); a.flows.push({from:t.dataset.comp,to,label:PROTO[tc.tier]||'TCP'}); render(); },
  'rm-flow':t=>{ const a=curApp(); a.flows=a.flows.filter(f=>!(f.from===t.dataset.comp&&f.to===t.dataset.v)); render(); },
  'add-comp':()=>{ const name=$('#nc-name').value.trim(); if(!name){ toast('Give the tier a name.'); return; }
    curApp().comps.push({id:'n'+Math.random().toString(36).slice(2,6),tier:$('#nc-tier').value,name,tech:$('#nc-tech').value.trim()||'To be confirmed',items:{prod:[],dr:[]}}); render(); },
  'rm-comp':t=>{ const a=curApp(); a.comps=a.comps.filter(c=>c.id!==t.dataset.comp); a.flows=a.flows.filter(f=>f.from!==t.dataset.comp&&f.to!==t.dataset.comp); render(); },
  'bulk':applyBulk,
};
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]'); if(!t) return;
  if(LIVE&&WI_BLOCK.test(t.dataset.act)){ e.stopPropagation(); toast(WI_LOCK); return; }
  const fn=acts[t.dataset.act]; if(fn) fn(t,e);
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){ closeDrawer(); closeDlg(); }
  if(e.key==='Enter'&&e.target.id==='acc-new'){ e.preventDefault(); acts['acc-add'](); }
  if(e.key==='Enter'&&/^ap-(name|service|owner|rto)$/.test(e.target.id||'')){ e.preventDefault(); saveApp(); }
  if(e.key==='Enter'&&(e.target.id==='fl-proto')){ e.preventDefault(); saveFlow(); }
  
  if(e.key==='Enter'&&/^nt-(name|tech)$/.test(e.target.id||'')){ e.preventDefault(); saveTier(); }
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role="button"][data-act],tr[data-act]')){ e.preventDefault(); e.target.click(); }
});
const binds={
  'app-group':t=>{ ui.appGroup=t.checked; render(); },
  'scope':t=>{ ui.scope=t.value; if(t.value!=='portfolio') ui.app=t.value; ui.sel=null; render(); },
  'app':t=>{ ui.app=t.value; ui.sel=null; ui.bulk=null; render(); },
  'overlay':t=>{ ui.overlay=t.value; paint(); },
  'inv-h':t=>{ ui.inv.h=t.value; renderInvTable(); },
  'inv-unm':t=>{ ui.inv.unm=t.checked; renderInvTable(); }
};
document.addEventListener('input',e=>{ if(e.target.id==='pal-q'){ ui.pal.q=e.target.value; renderPal(); return; }  if(e.target.id==='acc-q'){ clearTimeout(accTimer); const v=e.target.value; accTimer=setTimeout(()=>accSearch(v),300); return; }  if(e.target.id==='set-theme'){ state.settings=Object.assign(brand(),{theme:e.target.value}); applyBrand(); return; }  if(e.target.id==='set-name'){ state.settings=Object.assign(brand(),{name:e.target.value.trim()||DEF_BRAND.name}); applyBrand(); return; }  if(e.target.id==='inv-q'){ ui.inv.q=e.target.value; renderInvTable(); } if(e.target.id==='app-q'){ ui.appq=e.target.value; renderAppList(); } });
document.addEventListener('change',e=>{
  const t=e.target, b=t.dataset&&t.dataset.bind; if(b&&binds[b]) binds[b](t);
  if(t.dataset&&t.dataset.stype){ const id=t.dataset.stype, inp=$('#'+id); ui.stype[id]=t.value; inp.setAttribute('list','dl-'+t.value); inp.placeholder=PH[t.value]||'Search'; inp.focus(); if(id==='inv-q') renderInvTable(); if(id==='app-q') renderAppList(); return; }
  if(t.id==='restore-file'&&t.files[0]){ restoreJSON(t.files[0]); t.value=''; return; }
  if(t.id==='set-logo'){ setLogo(t.files[0]); t.value=''; return; }
  if(t.id==='msearch'){ doSearch(t.value); t.value=''; return; }
  if(t.id==='aimp-file'&&t.files[0]){ if(t.files[0].size>2*1024*1024){ toast('That file is over 2 MB.'); t.value=''; return; } const fr=new FileReader(); fr.onload=()=>{ ui.aimp.csv=String(fr.result); ui.aimp.res=analyzeApps(ui.aimp.csv); render(); }; fr.readAsText(t.files[0]); t.value=''; return; }
  if(t.id==='imp-file'&&t.files[0]){ const fr=new FileReader(); fr.onload=()=>{ ui.imp.csv=String(fr.result); ui.imp.res=analyze(ui.imp.csv); render(); }; fr.readAsText(t.files[0]); }
});

/* ---------- IT NeuroMap: applications, servers, hosts, storage and network on one connected canvas ---------- */
const NM={lens:'support',depth:2,env:'all',focus:'',sel:null,hov:null,edit:false,fs:false,more:{},tab:'d',anim:true,v:null};
const nmName=()=>{ const n=state&&state.settings&&state.settings.mapName; return (typeof n==='string'&&n.trim())?n.trim().slice(0,30):'IT NeuroMap'; };
const nmCol=c=>c.type==='Server'?1:c.type==='Hypervisor'?2:3;
const NM_COLS=['Applications','Servers','Hosts','Storage and network'];
const nmTone=h=>h==='ok'?'ok':h==='eol'?'crit':h==='unk'?'mute':'warn';
const nmCanEdit=()=>{ if(state.demo||(LIVE&&wiWriteIssue())) return false; const l=accessList(); if(!l.length||!window.VSS) return true; const u=me()||[]; return l.some(x=>x.t==='u'&&u.includes(x.k.toLowerCase())); };
function nmAppHealth(a){ const hs=appCIs(a).map(n=>health(state.cis.find(c=>c.name===n))); if(!hs.length) return 'unk'; if(hs.includes('eol')) return 'eol'; if(hs.includes('seen')||hs.includes('soon')) return 'soon'; return hs.includes('ok')?'ok':'unk'; }
function nmGraph(){
  const nodes=new Map(), edges=[], em=new Map(), byName=new Map(state.cis.map(c=>[c.name,c]));
  state.apps.forEach(a=>nodes.set('a:'+a.id,{k:'a:'+a.id,col:0,app:a,name:a.name}));
  state.cis.forEach(c=>nodes.set('c:'+c.id,{k:'c:'+c.id,col:nmCol(c),ci:c,name:c.name}));
  const add=(a,b,rel,env,tier)=>{ const key=a+'>'+b+'>'+rel; let e=em.get(key); if(!e){ e={a,b,rel,envs:new Set(),tiers:new Set()}; em.set(key,e); edges.push(e); } if(env) e.envs.add(env); if(tier) e.tiers.add(tier); };
  state.apps.forEach(a=>a.comps.forEach(cp=>['prod','dr'].forEach(env=>(cp.items[env]||[]).forEach(n=>{ const c=byName.get(n); if(c) add('a:'+a.id,'c:'+c.id,'app',env,cp.name); }))));
  state.cis.forEach(c=>[['host','Runs on'],['switch','Connected to'],['storage','Stored on']].forEach(([f,rel])=>{ const t=c[f]&&byName.get(c[f]); if(t&&t!==c) add('c:'+c.id,'c:'+t.id,rel); }));
  return {nodes,edges};
}
const nmLabel=e=>e.rel==='app'?([...e.tiers].slice(0,2).join(', ')+(e.tiers.size>2?'…':'')+' · '+[...e.envs].map(x=>x.toUpperCase()).join('/')):e.rel;
function nmView(){
  const g=nmGraph(), nodes=g.nodes;
  let edges=g.edges.filter(e=>NM.env==='all'||e.a[0]!=='a'||e.envs.has(NM.env));
  const direct=new Set(); edges.forEach(e=>{ if(e.a[0]==='a') direct.add(e.b); });
  const maxc=NM.depth===0?1:NM.depth===1?2:3;
  let vis=new Set([...nodes.values()].filter(n=>n.col===0||n.col<=maxc||direct.has(n.k)).map(n=>n.k));
  edges=edges.filter(e=>vis.has(e.a)&&vis.has(e.b));
  const focus=NM.focus&&nodes.has(NM.focus)?NM.focus:'';
  const adj=(f,t)=>{ const m=new Map(); edges.forEach(e=>{ const x=e[f],y=e[t]; if(!m.has(x)) m.set(x,[]); m.get(x).push(y); }); return m; };
  const walk=(m,s0)=>{ const s=new Set([s0]),q=[s0]; while(q.length){ (m.get(q.pop())||[]).forEach(x=>{ if(!s.has(x)){ s.add(x); q.push(x); } }); } return s; };
  if(focus){ const keep=new Set([...walk(adj('a','b'),focus),...walk(adj('b','a'),focus)]); vis=new Set([...vis].filter(k=>keep.has(k))); edges=edges.filter(e=>vis.has(e.a)&&vis.has(e.b)); }
  else { const used=new Set(); edges.forEach(e=>{ used.add(e.a); used.add(e.b); }); vis=new Set([...vis].filter(k=>used.has(k)||k[0]==='a')); }
  const rank={Critical:0,High:1,Medium:2,Low:3}, hidden=[0,0,0,0], lim=c=>(focus||NM.more[c])?80:9;
  const cols=[[],[],[],[]]; vis.forEach(k=>{ const n=nodes.get(k); cols[n.col].push(n); });
  cols[0].sort((x,y)=>(rank[x.app.crit]??4)-(rank[y.app.crit]??4)||x.name.localeCompare(y.name));
  hidden[0]=Math.max(0,cols[0].length-lim(0)); cols[0]=cols[0].slice(0,lim(0));
  const alive=()=>{ vis=new Set(); cols.forEach(c=>c.forEach(n=>vis.add(n.k))); edges=edges.filter(e=>vis.has(e.a)&&vis.has(e.b)); };
  alive();
  if(!focus){ const used=new Set(); edges.forEach(e=>{ used.add(e.a); used.add(e.b); }); for(let c=1;c<4;c++) cols[c]=cols[c].filter(n=>used.has(n.k)); alive(); }
  const nb=new Map(); edges.forEach(e=>{ if(!nb.has(e.a)) nb.set(e.a,[]); if(!nb.has(e.b)) nb.set(e.b,[]); nb.get(e.a).push(e.b); nb.get(e.b).push(e.a); });
  const idx=new Map(); cols[0].forEach((n,i)=>idx.set(n.k,i));
  for(let c=1;c<4;c++){
    cols[c].forEach(n=>{ const p=(nb.get(n.k)||[]).filter(x=>idx.has(x)).map(x=>idx.get(x)); n.bc=p.length?p.reduce((s,v)=>s+v,0)/p.length:999; });
    cols[c].sort((x,y)=>x.bc-y.bc||x.name.localeCompare(y.name));
    hidden[c]=Math.max(0,cols[c].length-lim(c)); cols[c]=cols[c].slice(0,lim(c)); cols[c].forEach((n,i)=>idx.set(n.k,i));
  }
  alive();
  let imp=null;
  if(NM.lens==='impact'&&NM.sel&&vis.has(NM.sel)) imp=walk(adj('b','a'),NM.sel);
  const shown=cols.map((c,i)=>i).filter(i=>cols[i].length||hidden[i]);
  return {nodes,all:g.edges,edges,cols,hidden,shown,imp,focus,vis,total:{cis:state.cis.length,apps:state.apps.length}};
}
function nmNode(n,i,v){
  const h=n.app?nmAppHealth(n.app):health(n.ci), tone=nmTone(h);
  let cls='nm-n'+(n.app?' app':'')+(NM.sel===n.k?' sel':'')+(NM.focus===n.k?' foc':'');
  if(v.imp) cls+=v.imp.has(n.k)?' imp':' dim';
  const sub=n.app?esc(n.app.service||''):esc(n.ci.type)+(n.ci.os?' · '+esc(n.ci.os):'');
  const dot=NM.lens==='support'?'<span class="nm-dot '+tone+'" title="'+esc(HLABEL[h])+'"></span>':'<span class="nm-dot imp"></span>';
  return '<button class="'+cls+'" data-act="nm-sel" data-k="'+esc(n.k)+'" style="--i:'+i+'">'+dot+'<span class="nm-t"><b>'+esc(n.name)+'</b><small>'+sub+'</small></span>'+(n.app?critPill(n.app.crit):'')+'</button>';
}
function viewNeuro(){
  const v=NM.v=nmView(), sel=(id,opts,cur,lab)=>'<label class="nm-f"><span>'+lab+'</span><select class="inp" id="'+id+'">'+opts.map(([k,l])=>'<option value="'+k+'"'+(String(cur)===String(k)?' selected':'')+'>'+l+'</option>').join('')+'</select></label>';
  const fname=v.focus?v.nodes.get(v.focus).name:'';
  const dl='<datalist id="nm-dl">'+[...v.nodes.values()].slice(0,6000).map(n=>'<option value="'+esc(n.name)+'">'+(n.app?'Application':esc(n.ci.type))+'</option>').join('')+'</datalist>';
  let msg='';
  if(NM.lens==='impact') msg=NM.sel&&v.imp?'<b>'+[...v.imp].filter(k=>k[0]==='a').length+'</b> application(s) depend on <b>'+esc(v.nodes.get(NM.sel).name)+'</b>, directly or through other items.':'Select any item to see every application that would be affected if it failed.';
  else msg='Dot colour shows support status: <span class="nm-dot ok"></span> supported, <span class="nm-dot warn"></span> ending soon or not seen, <span class="nm-dot crit"></span> end of life.';
  const hiddenCis=state.cis.length-[...v.vis].filter(k=>k[0]==='c').length;
  const colsHtml=v.shown.map(ci=>'<div class="nm-col"><h4>'+NM_COLS[ci]+'</h4>'+v.cols[ci].map((n,i)=>nmNode(n,i,v)).join('')+(v.hidden[ci]?'<button class="nm-more" data-act="nm-more" data-c="'+ci+'">+'+v.hidden[ci]+' more</button>':'')+'</div>').join('');
  const empty=!v.edges.length&&!v.focus?'<div class="nm-empty"><b>Nothing is connected yet</b><span>Map servers to applications on the Mapping page, and set Hosted on, Connected to or Stored on on each CI, then they appear here.</span></div>':'';
  return '<div id="nm-wrap" class="'+(NM.fs?'fs':'')+'"><div class="ptitle"><h1>'+esc(nmName())+'</h1></div>'+
   '<div class="nm-ctrl">'+
    '<label class="nm-f nm-focus"><span>Focus</span><input class="inp" id="nm-focus" list="nm-dl" placeholder="Type an application or CI" autocomplete="off" value="'+esc(fname)+'" aria-label="Focus on an application or CI"></label>'+dl+
    sel('nm-lens',[['support','Support status'],['impact','Impact']],NM.lens,'Lens')+
    sel('nm-depth',[[0,'Servers'],[1,'+ Hosts'],[2,'Full chain']],NM.depth,'Depth')+
    sel('nm-env',[['all','All'],['prod','Prod'],['dr','DR']],NM.env,'Env')+
    '<span class="nm-sp"></span><button class="btn" data-act="nm-reset">Reset</button><button class="btn" data-act="nm-fs">'+(NM.fs?'Exit full screen':'Full screen')+'</button></div>'+
   '<div class="nm-msg">'+msg+(hiddenCis>0&&!v.focus?' <span class="muted">'+hiddenCis+' CI(s) not connected to anything are hidden.</span>':'')+'</div>'+
   '<div class="nm-canvas" id="nm-cv"><div class="nm-in'+(NM.anim?' nm-anim':'')+'" id="nm-in"><svg class="nm-svg" id="nm-l1" aria-hidden="true"></svg><div class="nm-cols">'+colsHtml+'</div><svg class="nm-svg top" id="nm-l2" aria-hidden="true"></svg></div>'+empty+'</div></div>';
}
function nmElbow(x1,y1,x2,y2,xm){
  if(Math.abs(y2-y1)<1) return 'M'+x1+' '+y1+'H'+x2;
  const s=y2>y1?1:-1, r=Math.max(0,Math.min(7,Math.abs(y2-y1)/2,Math.abs(xm-x1),Math.abs(x2-xm)));
  return 'M'+x1+' '+y1+'H'+(xm-r)+'Q'+xm+' '+y1+' '+xm+' '+(y1+s*r)+'V'+(y2-s*r)+'Q'+xm+' '+y2+' '+(xm+r)+' '+y2+'H'+x2;
}
function nmPaint(){
  const inn=$('#nm-in'); if(!inn||!NM.v) return;
  const l1=$('#nm-l1'), l2=$('#nm-l2'), cr=inn.getBoundingClientRect(), W=Math.ceil(inn.scrollWidth), H=Math.ceil(inn.scrollHeight);
  [l1,l2].forEach(s=>{ s.setAttribute('width',W); s.setAttribute('height',H); s.setAttribute('viewBox','0 0 '+W+' '+H); });
  const pos=new Map(); $$('.nm-n',inn).forEach(el=>{ const r=el.getBoundingClientRect(); pos.set(el.dataset.k,{l:r.left-cr.left,r:r.right-cr.left,y:r.top-cr.top+r.height/2}); });
  const act=NM.hov||NM.sel, v=NM.v, lane=new Map(), lines=[], labels=[];
  v.edges.forEach(e=>{ const p=pos.get(e.a), q=pos.get(e.b); if(!p||!q||q.l<=p.r) return;
    const n=lane.get(e.a)||0; lane.set(e.a,n+1); const xm=Math.min(q.l-10,p.r+16+(n%6)*7);
    const hot=v.imp?(v.imp.has(e.a)&&v.imp.has(e.b)):(act&&(e.a===act||e.b===act));
    lines.push({d:nmElbow(Math.round(p.r),Math.round(p.y),Math.round(q.l-2),Math.round(q.y),Math.round(xm)),hot:!!hot,dim:!!(act||v.imp)&&!hot});
    if(hot&&(!v.imp||act&&(e.a===act||e.b===act))) labels.push({x:xm,y:(p.y+q.y)/2,t:nmLabel(e)}); });
  lines.sort((a,b)=>a.hot-b.hot);
  l1.innerHTML='<defs><marker id="nm-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" class="nm-arh"/></marker><marker id="nm-ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" class="nm-arh hot"/></marker></defs>'+
    lines.map(l=>'<path class="nm-e'+(l.hot?' hot':'')+(l.dim?' dim':'')+'" d="'+l.d+'" pathLength="1" marker-end="url(#'+(l.hot?'nm-ah':'nm-ar')+')"/>').join('');
  l2.innerHTML=labels.map(b=>{ const w=Math.round(b.t.length*6.3+16); return '<g class="nm-lb"><rect x="'+Math.round(b.x-w/2)+'" y="'+Math.round(b.y-10)+'" width="'+w+'" height="20" rx="10"/><text x="'+Math.round(b.x)+'" y="'+Math.round(b.y+4)+'" text-anchor="middle">'+esc(b.t)+'</text></g>'; }).join('');
}
function afterNeuro(){ document.body.classList.toggle('nmfs',NM.fs); requestAnimationFrame(()=>{ nmPaint(); NM.anim=false; }); }
function nmRefresh(anim){ NM.anim=!!anim; $('#main').innerHTML=crumbHTML('neuro')+viewNeuro(); afterNeuro(); }
/* drawer */
const nmKv=(k,v)=>'<div class="nm-kv"><span>'+k+'</span><b>'+v+'</b></div>';
function nmLinks(k){ const v=NM.v, out=[], inn=[]; v.all.forEach(e=>{ if(e.a===k) out.push({n:v.nodes.get(e.b),e}); if(e.b===k) inn.push({n:v.nodes.get(e.a),e}); }); return {out,inn}; }
const nmLi=(l,rel)=>'<button class="nm-li" data-act="nm-sel" data-k="'+esc(l.n.k)+'"><span>'+esc(l.n.name)+'</span><small>'+esc(rel)+'</small></button>';
function nmOptions(types,cur){ return '<option value="">None</option>'+state.cis.filter(c=>types.includes(c.type)).map(c=>'<option value="'+esc(c.name)+'"'+(c.name===cur?' selected':'')+'>'+esc(c.name)+'</option>').join(''); }
function nmDrawer(){
  const k=NM.sel, n=k&&NM.v&&NM.v.nodes.get(k); if(!n){ closeDrawer(); return; }
  const d=$('#drawer'), can=nmCanEdit(), L=nmLinks(k);
  let head, det, con='';
  if(n.app){ const a=n.app, h=nmAppHealth(a);
    head='<div class="nm-dk">Application</div><h2>'+esc(a.name)+'</h2>';
    det=nmKv('Business service',esc(a.service||'—'))+nmKv('Criticality',critPill(a.crit))+nmKv('Support status',pill(HPILL[h],HLABEL[h]))+nmKv('Owner',esc(a.owner||'—'))+nmKv('Tier',esc(a.tier||'—'))+nmKv('Data class',esc(a.dataClass||'—'))+nmKv('RTO',esc(a.rto||'—'))+nmKv('State',statePill(a.state))+nmKv('Last attested',/^\d{4}-\d{2}-\d{2}$/.test(a.attested||'')?fd(a.attested):esc(a.attested||'—'))+nmKv('Code',esc(a.code||'—'));
    if(NM.edit){ con='<h3>Servers and devices</h3>'+a.comps.map(cp=>['prod','dr'].map(env=>(cp.items[env]||[]).map(nm=>'<div class="nm-ed"><span>'+esc(nm)+'</span><small>'+esc(cp.name)+' · '+env.toUpperCase()+'</small><button class="btn" data-act="nm-unmap" data-app="'+esc(a.id)+'" data-comp="'+esc(cp.id)+'" data-env="'+env+'" data-ci="'+esc(nm)+'">Remove</button></div>').join('')).join('')).join('')+
      '<h3>Add a device</h3><div class="nm-add"><select class="inp" id="nm-m-comp">'+(LIVE?TIERS.map(k=>({id:k,name:TL[k]})):a.comps).map(cp=>'<option value="'+esc(a.id+'|'+cp.id)+'">'+esc(cp.name)+'</option>').join('')+'</select><select class="inp" id="nm-m-env"><option value="prod">Prod</option><option value="dr">DR</option></select><input class="inp" id="nm-m-ci" list="nm-dl" placeholder="Type a CI name" autocomplete="off"><button class="btn primary" data-act="nm-map">Add</button></div>'; }
    else con='<h3>Runs on</h3>'+(L.out.map(l=>nmLi(l,nmLabel(l.e))).join('')||'<p class="muted">No servers or devices mapped.</p>');
  } else { const c=n.ci, h=health(c), used=mappedTo(c.name);
    head='<div class="nm-dk">'+esc(c.type)+'</div><h2>'+esc(c.name)+'</h2>';
    det=nmKv('Support status',pill(HPILL[h],HLABEL[h]))+nmKv('Lifecycle',esc(lifeText(c.os)))+nmKv('IP address','<span class="mono">'+esc(c.ip||'—')+'</span>')+nmKv('Operating system',esc(c.os||'—'))+nmKv('Model',esc(c.model||'—'))+nmKv('Serial','<span class="mono">'+esc(c.serial||'—')+'</span>')+nmKv('Last seen',fd(c.lastSeen))+nmKv('Id','<span class="mono">'+esc(c.id)+'</span>');
    if(NM.edit){ con='<h3>Hosted on, connected to, stored on</h3>'+
      '<label class="nm-fl">Hosted on<select class="inp" id="nm-e-host">'+nmOptions(['Hypervisor'],c.host)+'</select></label>'+
      '<label class="nm-fl">Connected to<select class="inp" id="nm-e-switch">'+nmOptions(['Switch','Load balancer','Firewall','Other'],c.switch)+'</select></label>'+
      '<label class="nm-fl">Stored on<select class="inp" id="nm-e-storage">'+nmOptions(['Storage'],c.storage||'')+'</select></label>'+
      '<div class="gap" style="margin-top:8px"><button class="btn primary" data-act="nm-save">Save connections</button></div>'+
      '<h3>Applications using it</h3>'+(used.map(u=>'<div class="nm-ed"><span>'+esc(u.app.name)+'</span><small>'+esc(u.comp.name)+' · '+u.env.toUpperCase()+'</small><button class="btn" data-act="nm-unmap" data-app="'+esc(u.app.id)+'" data-comp="'+esc(u.comp.id)+'" data-env="'+u.env+'" data-ci="'+esc(c.name)+'">Remove</button></div>').join('')||'<p class="muted">None.</p>')+
      '<h3>Add to an application</h3><div class="nm-add">'+nmCiSel()+'<select class="inp" id="nm-m-env"><option value="prod">Prod</option><option value="dr">DR</option></select><input type="hidden" id="nm-m-ci" value="'+esc(c.name)+'"><button class="btn primary" data-act="nm-map">Add</button></div>'; }
    else con='<h3>Depends on</h3>'+(L.out.map(l=>nmLi(l,l.e.rel)).join('')||'<p class="muted">Nothing recorded.</p>')+'<h3>Used by</h3>'+(L.inn.map(l=>nmLi(l,l.e.rel==='app'?nmLabel(l.e):l.e.rel)).join('')||'<p class="muted">Nothing depends on this item.</p>'); }
  const tabs='<div class="nm-tabs"><button class="'+(NM.tab==='d'?'on':'')+'" data-act="nm-tab" data-v="d">Details</button><button class="'+(NM.tab==='c'?'on':'')+'" data-act="nm-tab" data-v="c">Connections</button></div>';
  const foot=NM.tab==='c'?(can?'<div class="gap" style="margin-top:14px"><button class="btn'+(NM.edit?'':' primary')+'" data-act="nm-edit">'+(NM.edit?'Done editing':'Edit connections')+'</button></div>':'<p class="muted hlp" style="margin-top:14px">'+(LIVE&&wiWriteIssue()?'Read-only: '+wiWriteIssue()+'.':state.demo?'Clear the sample data to edit connections.':'Editing is limited to people on the Access list.')+'</p>'):'';
  d.innerHTML='<div class="nm-dh"><div>'+head+'</div><button class="btn nm-x" data-act="nm-close" aria-label="Close">×</button></div>'+tabs+(NM.tab==='d'?'<div class="nm-body">'+det+'</div>':'<div class="nm-body">'+con+foot+'</div>');
  d.hidden=false; d.scrollTop=0; document.body.classList.add('nm-open'); requestAnimationFrame(nmPaint);
}
function nmSave(msg){ Store.touch(); nmRefresh(false); nmDrawer(); if(msg) toast(msg); }
Object.assign(acts,{
  'nm-sel':t=>{ NM.sel=t.dataset.k; NM.edit=false; NM.tab='d'; nmRefresh(false); nmDrawer(); },
  'nm-close':()=>{ closeDrawer(); NM.edit=false; },
  'nm-tab':t=>{ NM.tab=t.dataset.v; nmDrawer(); },
  'nm-edit':()=>{ if(!nmCanEdit()) return; NM.edit=!NM.edit; nmDrawer(); },
  'nm-more':t=>{ NM.more[t.dataset.c]=true; nmRefresh(false); },
  'nm-reset':()=>{ Object.assign(NM,{lens:'support',depth:2,env:'all',focus:'',sel:null,hov:null,edit:false,more:{}}); closeDrawer(); nmRefresh(true); },
  'nm-fs':()=>{ NM.fs=!NM.fs; const m=document.documentElement, open=!$('#drawer').hidden; try{ if(NM.fs){ if(m.requestFullscreen) m.requestFullscreen().catch(()=>{}); } else if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} nmRefresh(false); if(NM.sel&&open) nmDrawer(); },
  'nm-save':()=>{ if(!nmCanEdit()) return; const n=NM.v.nodes.get(NM.sel); if(!n||!n.ci) return; const c=n.ci;
    c.host=$('#nm-e-host').value; c.switch=$('#nm-e-switch').value; c.storage=$('#nm-e-storage').value; if(c.type==='Server') c.kind=c.host?'VM':'Physical'; nmSave('Connections saved.'); },
  'nm-unmap':t=>{ if(!nmCanEdit()) return; const a=state.apps.find(x=>x.id===t.dataset.app), cp=a&&a.comps.find(x=>x.id===t.dataset.comp), env=t.dataset.env; if(!cp||!['prod','dr'].includes(env)) return; cp.items[env]=cp.items[env].filter(x=>x!==t.dataset.ci); nmSave('Removed.'); },
  'nm-map':()=>{ if(!nmCanEdit()) return; const [aid,cid]=($('#nm-m-comp').value||'').split('|'), env=$('#nm-m-env').value, name=($('#nm-m-ci').value||'').trim();
    const a=state.apps.find(x=>x.id===aid), cp=a&&a.comps.find(x=>x.id===cid), ci=state.cis.find(c=>c.name===name);
    if(!cp||!['prod','dr'].includes(env)) return toast('Choose an application tier.'); if(!ci) return toast('No CI named "'+name+'". Pick one from the list.');
    if(cp.items[env].includes(ci.name)) return toast('Already mapped there.'); cp.items[env].push(ci.name); nmSave('Added.'); }
});
document.addEventListener('change',e=>{ const t=e.target, id=t.id; if(!id||id.indexOf('nm-')!==0||route()!=='neuro') return;
  if(id==='nm-lens'){ NM.lens=t.value==='impact'?'impact':'support'; nmRefresh(false); }
  else if(id==='nm-depth'){ NM.depth=Math.max(0,Math.min(2,+t.value||0)); nmRefresh(true); }
  else if(id==='nm-env'){ NM.env=['prod','dr'].includes(t.value)?t.value:'all'; nmRefresh(true); }
  else if(id==='nm-focus'){ const q=t.value.trim().toLowerCase(); if(!q){ NM.focus=''; nmRefresh(true); return; } const n=[...NM.v.nodes.values()].find(x=>x.name.toLowerCase()===q); if(!n){ toast('No application or CI named "'+t.value.trim()+'".'); return; } NM.focus=n.k; NM.sel=n.k; NM.tab='d'; NM.edit=false; nmRefresh(true); nmDrawer(); }
});
document.addEventListener('input',e=>{ if(e.target.id!=='set-map') return; const v=e.target.value.trim().slice(0,30); state.settings=Object.assign(brand(),{mapName:v}); $$('.nm-navlab').forEach(x=>x.textContent=nmName()); Store.touch(); });
document.addEventListener('mouseover',e=>{ if(route()!=='neuro'||!NM.v) return; const n=e.target.closest&&e.target.closest('.nm-n'), k=n?n.dataset.k:null; if(k!==NM.hov){ NM.hov=k; nmPaint(); } });
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&NM.fs){ NM.fs=false; if(route()==='neuro'){ nmRefresh(false); if(NM.sel&&!$('#drawer').hidden) nmDrawer(); } else document.body.classList.remove('nmfs'); } });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&NM.fs&&route()==='neuro'&&$('#drawer').hidden&&!document.fullscreenElement){ NM.fs=false; nmRefresh(false); } });
window.addEventListener('resize',()=>{ if(route()==='neuro') nmPaint(); });

/* ---------- work items as the data source (read-only load) ---------- */
const WI_TYPES=[['app','Application CI'],['ci','Infrastructure CI'],['rel','CI Relationship']];
/* [key, label, accepted names (letters and digits only, lower case), hint] */
const WI_FIELDS={
  app:[['service','Business service',['businessservice','service']],['code','Application code',['applicationcode','appcode','applicationid','code']],['tier','Business tier',['businesstier','tier']],['crit','Criticality',['criticality','businesscriticality','crit']],['owner','Owner',['applicationowner','businessowner','owner']],['dataClass','Data classification',['dataclassification','dataclass']],['rto','RTO',['recoverytimeobjective','rto']],['attested','Last attested',['lastattested','attestationdate','attested']]],
  ci:[['type','CI type',['citype','assettype','cikind','type','kind']],['ip','IP address',['ipaddress','ipaddr','ip']],['serial','Serial number',['serialnumber','serial','sn']],['os','Operating system',['operatingsystem','os']],['model','Model',['hardwaremodel','model']],['lastSeen','Last seen',['lastseen','lastseendate','lastdiscovered']]],
  rel:[['from','From CI',['fromci','from','source']],['to','To CI',['toci','to','target']],['relation','Relation type',['relationtype','relation','linktype']],['tier','Tier',['apptier','tier']],['env','Environment',['environment','env']]]
};
const WI_REQ={app:[],ci:[],rel:['from','to']};
const WI_GUIDE={
  app:[['Business Service','Text','Groups applications, for example Customer Services'],['Application Code','Text','Short id, for example APP-0001'],['Business Tier','Text or picklist','Tier 1, Tier 2 ...'],['Criticality','Picklist: Critical, High, Medium, Low','Drives the attestation period'],['Application Owner','Text or identity','Person or team'],['Data Classification','Text or picklist','Public, Internal, Confidential ...'],['RTO','Text','For example 4 h'],['Last Attested','Date','Optional']],
  ci:[['CI Type','Picklist: Server, Hypervisor, Switch, Load balancer, Firewall, Storage, Other','Decides which column of the map the CI appears in'],['IP Address','Text','Optional'],['Serial Number','Text','Optional here; the Lansweeper import will use it as the match key'],['Operating System','Text','Support status is worked out from this'],['Model','Text','Optional'],['Last Seen','Date','Optional. Falls back to the changed date']],
  rel:[['From CI','Text (required)','The work item ID or the exact title of the application or CI that depends on the other'],['To CI','Text (required)','The ID or exact title of the server, host, storage or network device'],['Relation Type','Picklist: Runs on, Connected to, Stored on, Depends on','Applications to servers can use any value; CI to CI links use Runs on, Connected to or Stored on'],['Tier','Picklist: Client, Edge, Web tier, API tier, Application tier, Middleware, Database','Application links only'],['Environment','Picklist: Prod, DR','Application links only. Blank means Prod']]
};
let LIVE=null, WIERR='', WILOAD=false, WS={projects:null,types:null,fields:{},init:false,err:'',out:''};
const wiNorm=s=>String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]/g,'');
const wiVal=v=>v==null?'':typeof v==='object'?String(v.displayName||v.uniqueName||''):String(v);
const REFN=/^[A-Za-z0-9_.]{1,120}$/;
function wiCfg(){
  const w=(state&&state.settings&&state.settings.wi)||{}, o={enabled:w.enabled===true,project:typeof w.project==='string'?w.project:'',types:{app:'',ci:'',rel:''},map:{app:{},ci:{},rel:{}}};
  WI_TYPES.forEach(([g])=>{ if(w.types&&typeof w.types[g]==='string') o.types[g]=w.types[g]; const m=w.map&&w.map[g]; if(m&&typeof m==='object') WI_FIELDS[g].forEach(([k])=>{ if(typeof m[k]==='string'&&REFN.test(m[k])) o.map[g][k]=m[k]; }); });
  return o;
}
function wiSet(mut){ const c=wiCfg(); mut(c); state.settings=Object.assign(brand(),{wi:c}); Store.touch(); }
function wiValid(w){
  if(!w||typeof w!=='object'||Array.isArray(w)) return false; const s=v=>typeof v==='string'&&v.length<=200;
  if(w.enabled!==undefined&&typeof w.enabled!=='boolean') return false; if(w.project!==undefined&&!s(w.project)) return false;
  if(w.types!==undefined){ if(!w.types||typeof w.types!=='object') return false; for(const k of Object.keys(w.types)) if(!['app','ci','rel'].includes(k)||!s(w.types[k])) return false; }
  if(w.map!==undefined){ if(!w.map||typeof w.map!=='object') return false; for(const g of Object.keys(w.map)){ const m=w.map[g]; if(!['app','ci','rel'].includes(g)||!m||typeof m!=='object') return false; for(const k of Object.keys(m)) if(!/^[A-Za-z0-9_]{1,40}$/.test(k)||typeof m[k]!=='string'||!REFN.test(m[k])) return false; } }
  return true;
}
function wiDetect(group,fields){
  const out={}; WI_FIELDS[group].forEach(([k,l,al])=>{ for(const a of al){ const f=fields.find(x=>wiNorm(x.name)===a||wiNorm(String(x.referenceName).split('.').pop())===a); if(f){ out[k]=f.referenceName; break; } } }); return out;
}
const wiType=s=>{ const n=wiNorm(s); const hit=CI_TYPES.find(t=>wiNorm(t)===n); if(hit) return hit; if(!n) return 'Server'; if(/hyper|esx|vsphere|vmhost/.test(n)) return 'Hypervisor'; if(/storage|san|nas|array/.test(n)) return 'Storage'; if(/balanc|^f5|^lb/.test(n)) return 'Load balancer'; if(/firewall|^fw/.test(n)) return 'Firewall'; if(/switch|router|network/.test(n)) return 'Switch'; if(/server|vm|virtual|physical|machine/.test(n)) return 'Server'; if(/host/.test(n)) return 'Hypervisor'; return 'Other'; };
const wiCrit=s=>{ const v=String(s||'').trim().toLowerCase(), hit=['Critical','High','Medium','Low'].find(x=>x.toLowerCase()===v); return hit||({'1':'Critical','2':'High','3':'Medium','4':'Low'})[v.charAt(0)]||'Medium'; };
const wiTier=s=>{ const n=wiNorm(s); if(!n) return 'app'; const hit=TIERS.find(k=>k===n||wiNorm(TL[k])===n||wiNorm(TL[k]).startsWith(n)); return hit||({database:'db',data:'db',middleware:'mw',application:'app',frontend:'web',loadbalancer:'edge',client:'client',clients:'client'})[n]||'app'; };
const wiIso=s=>{ const v=String(s||'').trim().slice(0,10); return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:(toIso(String(s||'').trim())||''); };
async function wiLoad(cfg){
  if(!cfg.project||!cfg.types.app||!cfg.types.ci) throw new Error('Choose a project and at least the Application CI and Infrastructure CI types.');
  const q=s=>String(s).replace(/'/g,"''"), P=encodeURIComponent(cfg.project), stats={truncated:false};
  const run=async g=>{
    const type=cfg.types[g]; if(!type) return [];
    const r=await api(P+'/_apis/wit/wiql?api-version=6.0&$top=20000',{method:'POST',body:JSON.stringify({query:"SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = '"+q(cfg.project)+"' AND [System.WorkItemType] = '"+q(type)+"' ORDER BY [System.Id]"})});
    const ids=(r.workItems||[]).map(w=>w.id); if(ids.length>=20000) stats.truncated=true;
    const refs=[...new Set(['System.Title','System.State','System.ChangedDate',...Object.values(cfg.map[g]||{})])], chunks=[]; for(let i=0;i<ids.length;i+=200) chunks.push(ids.slice(i,i+200));
    const items=[]; let n=0;
    await Promise.all(Array.from({length:4},async()=>{ while(n<chunks.length){ const c=chunks[n++]; const b=await api('_apis/wit/workitemsbatch?api-version=6.0',{method:'POST',body:JSON.stringify({ids:c,fields:refs,errorPolicy:'Omit'})}); (b.value||[]).forEach(w=>items.push(w)); } }));
    return items.sort((a,b)=>a.id-b.id);
  };
  const [A,C,R]=await Promise.all([run('app'),run('ci'),run('rel')]);
  const live=w=>!/^(removed|closed|retired|done)$/i.test(String((w.fields||{})['System.State']||'')), mv=(g,w,k)=>{ const ref=cfg.map[g][k]; return ref?wiVal((w.fields||{})[ref]).trim():''; };
  const title=w=>String((w.fields||{})['System.Title']||'').trim().slice(0,200);
  const usedC=new Set(), usedA=new Set(), uniq=(set,n,id)=>{ let x=n||('Item '+id); if(set.has(x.toLowerCase())) x+=' (#'+id+')'; set.add(x.toLowerCase()); return x; };
  const cis=C.filter(live).map(w=>({id:'WI-'+w.id,type:wiType(mv('ci',w,'type')),name:uniq(usedC,title(w),w.id),ip:mv('ci',w,'ip'),serial:mv('ci',w,'serial'),os:mv('ci',w,'os'),model:mv('ci',w,'model'),kind:'',host:'',switch:'',storage:'',lastSeen:wiIso(mv('ci',w,'lastSeen'))||wiIso((w.fields||{})['System.ChangedDate'])||TODAY_S,missing:false,wi:w.id}));
  const apps=A.filter(live).map(w=>({id:'WI-'+w.id,service:mv('app',w,'service')||'Other',name:uniq(usedA,title(w),w.id),code:mv('app',w,'code'),tier:mv('app',w,'tier'),crit:wiCrit(mv('app',w,'crit')),owner:mv('app',w,'owner'),dataClass:mv('app',w,'dataClass'),rto:mv('app',w,'rto'),state:'Discovered',attested:wiIso(mv('app',w,'attested')),changes:{},custom:{},comps:[],flows:[],wi:w.id}));
  const byId=new Map(), cName=new Map(), aName=new Map();
  cis.forEach(c=>{ byId.set(String(c.wi),{ci:c}); cName.set(c.name.toLowerCase(),{ci:c}); }); apps.forEach(a=>{ byId.set(String(a.wi),{app:a}); aName.set(a.name.toLowerCase(),{app:a}); });
  const find=s=>{ s=String(s||'').trim(); if(/^#?\d+$/.test(s)){ const r=byId.get(s.replace('#','')); if(r) return r; } const k=s.toLowerCase(); return cName.get(k)||aName.get(k)||null; };
  let links=0, skipped=0; const unresolved=[], rels=[];
  R.filter(live).forEach(w=>{
    const f=find(mv('rel',w,'from')), t=find(mv('rel',w,'to'));
    if(!f||!t){ unresolved.push('#'+w.id); return; }
    if(f.app&&t.ci){ const tier=wiTier(mv('rel',w,'tier')), env=/dr/i.test(mv('rel',w,'env'))?'dr':'prod'; let cp=f.app.comps.find(c=>c.tier===tier); if(!cp){ cp={id:tier,tier,name:TL[tier],tech:'',port:'',items:{prod:[],dr:[]}}; f.app.comps.push(cp); } if(!cp.items[env].includes(t.ci.name)) cp.items[env].push(t.ci.name); links++; rels.push({id:w.id,kind:'app',a:f.app.id,b:t.ci.id,tier,env}); }
    else if(f.ci&&t.ci){ const rel=wiNorm(mv('rel',w,'relation')), fld=rel==='runson'?'host':rel==='connectedto'?'switch':rel==='storedon'?'storage':''; if(fld){ f.ci[fld]=t.ci.name; links++; rels.push({id:w.id,kind:'ci',a:f.ci.id,b:t.ci.id,fld}); } else skipped++; }
    else skipped++;
  });
  apps.forEach(a=>a.comps.sort((x,y)=>TIERS.indexOf(x.tier)-TIERS.indexOf(y.tier)));
  cis.forEach(c=>{ if(c.type==='Server') c.kind=c.host?'VM':'Physical'; });
  return {cis,apps,rels,stats:Object.assign(stats,{apps:apps.length,cis:cis.length,rels:R.filter(live).length,links,skipped,unresolved})};
}
async function wiBoot(){
  WIERR='';
  try{
    const r=await wiLoad(wiCfg()), keep=LIVE?LIVE.keep:{cis:state.cis,apps:state.apps,nextId:state.nextId,importLog:state.importLog,demo:state.demo,stash:state.stash};
    LIVE={keep,stats:r.stats,rels:r.rels}; state.cis=r.cis; state.apps=r.apps; state.demo=false; delete state.stash; ui.app=(state.apps[0]||{}).id||'';
  }catch(e){ if(LIVE){ state.cis=LIVE.keep.cis; state.apps=LIVE.keep.apps; state.demo=LIVE.keep.demo; if(LIVE.keep.stash) state.stash=LIVE.keep.stash; LIVE=null; } WIERR=String((e&&e.message)||e).slice(0,160); }
  WILOAD=false; render();
}
function wiBox(){
  if(WIERR) return '<div class="demobox">Could not load work items ('+esc(WIERR)+'). Showing the saved data instead.<button class="btn" data-act="wi-reload">Try again</button></div>';
  if(LIVE){ const s=LIVE.stats; return '<div class="demobox wibox">Live from work items: <b>'+s.apps+'</b> applications, <b>'+s.cis+'</b> CIs, <b>'+s.links+'</b> links. '+(wiWriteIssue()?'Read-only for now.':'Edits in IT NeuroMap are saved to work items.')+'<button class="btn" data-act="wi-reload">Reload</button></div>'; }
  return '';
}
const WI_BLOCK=/^(app-(new|edit|save|del|del-ask)|aimp-apply|tier-add|tier-rm|edit-flow|flow-save|flow-del|drop-armed|arm|add-item|rm-item|add-flow|rm-flow|add-comp|rm-comp|bulk|edit-map|inv-unm|restore-apply|demo-show|demo-clear)$/;
const WI_LOCK='Read-only here while IT ATLAS reads from work items. Edit the work item, or use IT NeuroMap, then reload.';
/* settings tab */
async function wiProjects(){ const r=await api('_apis/projects?$top=500&api-version=6.0'); WS.projects=(r.value||[]).map(p=>p.name).sort((a,b)=>a.localeCompare(b)); }
async function wiTypeList(project){ const r=await api(encodeURIComponent(project)+'/_apis/wit/workitemtypes?api-version=6.0'); WS.types=(r.value||[]).filter(x=>!x.isDisabled).map(x=>x.name).sort((a,b)=>a.localeCompare(b));
  const c=wiCfg(), pick=(g,re)=>{ if(!c.types[g]){ const hit=WS.types.find(n=>re.test(n)); if(hit) c.types[g]=hit; } }; pick('app',/application/i); pick('ci',/infrastructure/i); pick('rel',/relationship/i);
  wiSet(x=>{ x.types=c.types; }); }
async function wiFieldList(g,redetect){ const c=wiCfg(), type=c.types[g]; if(!type){ delete WS.fields[g]; return; }
  const r=await api(encodeURIComponent(c.project)+'/_apis/wit/workitemtypes/'+encodeURIComponent(type)+'/fields?api-version=6.0');
  const list=(r.value||[]).filter(f=>f&&REFN.test(f.referenceName||'')).map(f=>({referenceName:f.referenceName,name:String(f.name||f.referenceName)})).sort((a,b)=>a.name.localeCompare(b.name)); WS.fields[g]=list;
  const det=wiDetect(g,list); wiSet(x=>{ const m=redetect?{}:x.map[g]; Object.keys(m).forEach(k=>{ if(!list.some(f=>f.referenceName===m[k])) delete m[k]; }); Object.keys(det).forEach(k=>{ if(!m[k]) m[k]=det[k]; }); x.map[g]=m; }); }
function wiRerender(){ if(route()==='settings'&&ui.setTab==='wi') render(); }
async function wiInit(){
  try{ await wiProjects(); const c=wiCfg(), cur=ctx()&&ctx().project&&ctx().project.name;
    if(!c.project&&cur&&WS.projects.includes(cur)) wiSet(x=>{ x.project=cur; });
    const p=wiCfg().project; if(p){ await wiTypeList(p); for(const [g] of WI_TYPES) await wiFieldList(g,false); } }
  catch(e){ WS.err='Could not read from Azure DevOps ('+String((e&&e.message)||e).slice(0,100)+').'; }
  wiRerender();
}
function wiTab(tabs){
  const c=wiCfg(); if(window.VSS&&!WS.init){ WS.init=true; setTimeout(wiInit,0); }
  const sel=(list,cur,ph,attr)=>'<select class="inp" '+attr+'><option value="">'+ph+'</option>'+list.map(x=>'<option value="'+esc(x)+'"'+(x===cur?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select>';
  const projs=(WS.projects||[]).slice(); if(c.project&&!projs.includes(c.project)) projs.unshift(c.project);
  const types=(WS.types||[]).slice(); WI_TYPES.forEach(([g])=>{ if(c.types[g]&&!types.includes(c.types[g])) types.push(c.types[g]); });
  const typeRows=WI_TYPES.map(([g,l])=>'<div class="setrow"><label for="wi-t-'+g+'">'+l+'</label><div>'+sel(types,c.types[g],g==='rel'?'None (links not loaded)':'Choose a work item type','id="wi-t-'+g+'" data-g="'+g+'"')+'</div></div>').join('');
  const fieldCard=WI_TYPES.map(([g,l])=>{
    if(!c.types[g]) return '';
    const fl=WS.fields[g];
    const rows=WI_FIELDS[g].map(([k,label])=>{ const cur=c.map[g][k]||'', opts=(fl||[]).map(f=>'<option value="'+esc(f.referenceName)+'"'+(f.referenceName===cur?' selected':'')+'>'+esc(f.name)+' ('+esc(f.referenceName)+')</option>').join('');
      return '<tr><td>'+esc(label)+(WI_REQ[g].includes(k)?' <span class="muted">(required)</span>':'')+'</td><td><select class="inp wi-f" data-g="'+g+'" data-k="'+k+'"><option value="">Not mapped</option>'+opts+(cur&&!(fl||[]).some(f=>f.referenceName===cur)?'<option value="'+esc(cur)+'" selected>'+esc(cur)+' (not found)</option>':'')+'</select></td></tr>'; }).join('');
    return '<h3 style="margin:14px 0 6px;font-size:14px">'+l+' <span class="muted" style="font-weight:400">· '+esc(c.types[g])+'</span></h3>'+(fl?'':'<p class="muted">Loading fields…</p>')+'<table class="alist compact"><tbody><tr><td>Name</td><td class="muted">Always the work item title</td></tr>'+rows+'</tbody></table>';
  }).join('');
  const guide=WI_TYPES.map(([g,l])=>'<h3 style="margin:14px 0 6px;font-size:14px">'+l+'</h3><table class="alist compact"><thead><tr><th>Field to add</th><th>Type</th><th>Notes</th></tr></thead><tbody>'+WI_GUIDE[g].map(r=>'<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td class="muted">'+esc(r[2])+'</td></tr>').join('')+'</tbody></table>').join('');
  return '<div class="ptitle"><h1>Settings</h1></div>'+tabs+'<p class="lead">Read applications, CIs and links from Azure DevOps work items instead of the data stored in IT ATLAS. Edits in IT NeuroMap and the Lansweeper import are written back to work items. Settings changes save automatically.</p>'+
   '<div class="setcard"><h2>Source</h2>'+
   '<div class="setrow"><label for="wi-on">Use work items</label><div><label><input type="checkbox" id="wi-on" '+(c.enabled?'checked':'')+'> Load applications, CIs and links from work items</label><div class="muted hlp">Applies the next time IT ATLAS is opened or reloaded. Turning it off brings back the data stored in IT ATLAS, which is never changed while this is on.</div></div></div>'+
   (window.VSS?'':'<p class="muted">Open this page inside Azure DevOps to pick a project and work item types.</p>')+
   '<div class="setrow"><label for="wi-proj">Project</label><div>'+sel(projs,c.project,'Choose the project that holds your CIs','id="wi-proj"')+'</div></div>'+typeRows+
   (WS.err?'<p style="color:var(--crit);margin:8px 0 0">'+esc(WS.err)+'</p>':'')+
   '<div class="gap" style="margin-top:12px"><button class="btn" data-act="wi-test">Test load</button><button class="btn" data-act="wi-redetect">Re-detect fields</button></div><div id="wi-out" class="muted" style="margin-top:10px">'+WS.out+'</div></div>'+
   (fieldCard?'<div class="setcard" style="margin-top:18px"><h2>Fields</h2><p class="muted" style="margin:0 0 6px">ATLAS matched fields by name. Change a match here, or choose Not mapped to skip it.</p>'+fieldCard+'</div>':'')+
   '<div class="setcard" style="margin-top:18px"><h2>Convert stored data</h2><p class="muted" style="margin:0 0 8px">One time: create work items from the applications, CIs and links already stored in IT ATLAS. Existing work items are matched on serial number or title and skipped, so it is safe to run again. Needs the fields above to be mapped. Owner is written as text, so an identity-type owner field may reject names.</p><div class="gap"><button class="btn" data-act="wi-conv-plan">Check what would be created</button></div><div id="wi-conv-out" style="margin-top:10px"></div></div>'+
   '<div class="setcard" style="margin-top:18px"><h2>Setup guide</h2><p class="muted" style="margin:0 0 6px">One-time setup by a collection administrator, in Collection settings, Process: make a copy of your process (inherit from Agile or Basic), add the three work item types below with these fields, and make sure the CMDB project uses that process. Use the state Closed or Removed to retire an item. Closed, Removed and Retired items are not loaded.</p>'+guide+'</div>';
}
Object.assign(acts,{
  'wi-reload':()=>{ if(!wiCfg().enabled){ if(LIVE){ const k=LIVE.keep; state.cis=k.cis; state.apps=k.apps; state.demo=k.demo; if(k.stash) state.stash=k.stash; LIVE=null; ui.app=(state.apps[0]||{}).id||''; } render(); toast('Work items are turned off. Showing the stored data.'); return; } WILOAD=true; render(); wiBoot(); },
  'wi-redetect':async()=>{ try{ for(const [g] of WI_TYPES) await wiFieldList(g,true); }catch(e){ WS.err='Could not read fields ('+String((e&&e.message)||e).slice(0,100)+').'; } wiRerender(); },
  'wi-test':async()=>{ const o=$('#wi-out'); if(o) o.textContent='Loading…';
    try{ const r=await wiLoad(wiCfg()), s=r.stats;
      WS.out='Read <b>'+s.apps+'</b> applications, <b>'+s.cis+'</b> CIs and <b>'+s.links+'</b> links ('+s.rels+' relationship items).'+(s.skipped?' '+s.skipped+' ignored (a relation type other than Runs on, Connected to or Stored on between CIs).':'')+(s.unresolved.length?' <span style="color:var(--warn)">'+s.unresolved.length+' relationship item(s) could not be matched to a CI or application (first: '+esc(s.unresolved.slice(0,5).join(', '))+'). Check the From CI and To CI values.</span>':'')+(s.truncated?' <span style="color:var(--warn)">Only the first 20,000 items of a type are read.</span>':''); }
    catch(e){ WS.out='<span style="color:var(--crit)">'+esc(String((e&&e.message)||e).slice(0,200))+'</span>'; }
    const o2=$('#wi-out'); if(o2) o2.innerHTML=WS.out; }
});
document.addEventListener('change',async e=>{
  const t=e.target; if(!t||!(t.id&&t.id.indexOf('wi-')===0||t.classList&&t.classList.contains('wi-f'))) return;
  try{
    if(t.id==='wi-on'){ wiSet(c=>{ c.enabled=t.checked; }); toast(t.checked?'Saved. Reload IT ATLAS to load from work items.':'Saved. IT ATLAS will use its stored data.'); }
    else if(t.id==='wi-proj'){ wiSet(c=>{ c.project=t.value; c.types={app:'',ci:'',rel:''}; c.map={app:{},ci:{},rel:{}}; }); WS.types=null; WS.fields={}; WS.err=''; if(t.value){ await wiTypeList(t.value); for(const [g] of WI_TYPES) await wiFieldList(g,false); } wiRerender(); }
    else if(t.id.indexOf('wi-t-')===0){ const g=t.dataset.g; wiSet(c=>{ c.types[g]=t.value; c.map[g]={}; }); WS.err=''; delete WS.fields[g]; wiRerender(); await wiFieldList(g,false); wiRerender(); }
    else if(t.classList.contains('wi-f')){ const g=t.dataset.g, k=t.dataset.k; wiSet(c=>{ if(t.value&&REFN.test(t.value)) c.map[g][k]=t.value; else delete c.map[g][k]; }); }
  }catch(err){ WS.err='Could not read from Azure DevOps ('+String((err&&err.message)||err).slice(0,100)+').'; wiRerender(); }
});


/* ---------- write-back to work items (IT NeuroMap edits) ---------- */
let WRITING=false;
const WI_REL={host:'Runs on',switch:'Connected to',storage:'Stored on'};
const WI_TIERLAB=k=>k==='client'?'Client':TL[k];
function wiWriteIssue(){ const c=wiCfg(); if(!c.types.rel) return 'choose the CI Relationship type on the Work items tab'; const m=c.map.rel, miss=[['from','From CI'],['to','To CI'],['relation','Relation type'],['tier','Tier'],['env','Environment']].filter(x=>!m[x[0]]).map(x=>x[1]); return miss.length?'map these CI Relationship fields on the Work items tab: '+miss.join(', '):''; }
function nmCiSel(){
  if(LIVE) return '<select class="inp" id="nm-m-app">'+state.apps.slice(0,2000).map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select><select class="inp" id="nm-m-tier">'+TIERS.map(k=>'<option value="'+k+'">'+esc(TL[k])+'</option>').join('')+'</select>';
  return '<select class="inp" id="nm-m-comp">'+state.apps.slice(0,2000).map(a=>'<optgroup label="'+esc(a.name)+'">'+a.comps.map(cp=>'<option value="'+esc(a.id+'|'+cp.id)+'">'+esc(a.name+' · '+cp.name)+'</option>').join('')+'</optgroup>').join('')+'</select>';
}
const wiPatchHdr={'Content-Type':'application/json-patch+json'};
async function wiCreateRel(o){
  const c=wiCfg(), m=c.map.rel, base=String(ctx().collection.uri).replace(/\/?$/,'/');
  const title=(o.from.name+' → '+o.to.name+(o.tier?' ('+TL[o.tier]+', '+o.env.toUpperCase()+')':' ('+o.relation+')')).slice(0,250);
  const ops=[{op:'add',path:'/fields/System.Title',value:title},{op:'add',path:'/fields/'+m.from,value:String(o.from.wi)},{op:'add',path:'/fields/'+m.to,value:String(o.to.wi)},{op:'add',path:'/fields/'+m.relation,value:o.relation}];
  if(o.tier){ ops.push({op:'add',path:'/fields/'+m.tier,value:WI_TIERLAB(o.tier)}); ops.push({op:'add',path:'/fields/'+m.env,value:o.env==='dr'?'DR':'Prod'}); }
  [o.from,o.to].forEach(x=>ops.push({op:'add',path:'/relations/-',value:{rel:'System.LinkTypes.Related',url:base+'_apis/wit/workItems/'+x.wi,attributes:{comment:'IT ATLAS'}}}));
  const r=await api(encodeURIComponent(c.project)+'/_apis/wit/workitems/$'+encodeURIComponent(c.types.rel)+'?api-version=6.0',{method:'POST',headers:wiPatchHdr,body:JSON.stringify(ops)});
  return r.id;
}
const WI_CLOSED={};
async function wiClosedState(type){
  if(WI_CLOSED[type]) return WI_CLOSED[type];
  let pick='Closed';
  try{ const st=(await api(encodeURIComponent(wiCfg().project)+'/_apis/wit/workitemtypes/'+encodeURIComponent(type)+'/states?api-version=6.0')).value||[], by=n=>st.find(x=>x.name&&x.name.toLowerCase()===n), cat=c=>st.find(x=>String(x.category||'').toLowerCase()===c);
    const hit=by('closed')||by('removed')||by('retired')||by('done')||cat('removed')||cat('completed'); if(hit&&hit.name) pick=hit.name; }catch(e){}
  return WI_CLOSED[type]=pick;
}
async function wiClose(id){ const state_=await wiClosedState(wiCfg().types.rel); await api('_apis/wit/workitems/'+id+'?api-version=6.0',{method:'PATCH',headers:wiPatchHdr,body:JSON.stringify([{op:'add',path:'/fields/System.State',value:state_}])}); }
const wiErr=e=>{ const m=String((e&&e.message)||e); return /HTTP 40[13]/.test(m)?m+'. You may need to allow IT ATLAS to change work items (re-consent) or you lack permission on this project.':m; };
const nmOrig={save:acts['nm-save'],unmap:acts['nm-unmap'],map:acts['nm-map']};
function nmLiveRun(fn,okMsg){
  if(WRITING) return; WRITING=true; toast('Saving to work items…');
  return fn().then(()=>nmSave(okMsg),e=>{ nmSave(); toast('Could not save: '+wiErr(e)); }).finally(()=>{ WRITING=false; });
}
acts['nm-save']=()=>{
  if(!LIVE) return nmOrig.save(); if(!nmCanEdit()) return;
  const n=NM.v.nodes.get(NM.sel); if(!n||!n.ci) return; const c=n.ci, want={host:$('#nm-e-host').value,switch:$('#nm-e-switch').value,storage:$('#nm-e-storage').value};
  const ch=['host','switch','storage'].filter(f=>(c[f]||'')!==want[f]); if(!ch.length){ toast('No changes.'); return; }
  return nmLiveRun(async()=>{
    for(const f of ch){
      const olds=LIVE.rels.filter(r=>r.kind==='ci'&&r.a===c.id&&r.fld===f);
      if(want[f]){ const t=state.cis.find(x=>x.name===want[f]); if(!t) throw new Error('No CI named '+want[f]); const id=await wiCreateRel({from:c,to:t,relation:WI_REL[f]}); LIVE.rels.push({id,kind:'ci',a:c.id,b:t.id,fld:f}); c[f]=t.name; } else c[f]='';
      for(const r of olds){ await wiClose(r.id); LIVE.rels.splice(LIVE.rels.indexOf(r),1); }
    }
    if(c.type==='Server') c.kind=c.host?'VM':'Physical';
  },'Saved to work items.');
};
acts['nm-unmap']=t=>{
  if(!LIVE) return nmOrig.unmap(t); if(!nmCanEdit()) return;
  const a=state.apps.find(x=>x.id===t.dataset.app), cp=a&&a.comps.find(x=>x.id===t.dataset.comp), env=t.dataset.env, ci=state.cis.find(x=>x.name===t.dataset.ci); if(!cp||!ci||!['prod','dr'].includes(env)) return;
  return nmLiveRun(async()=>{
    for(const r of LIVE.rels.filter(r=>r.kind==='app'&&r.a===a.id&&r.b===ci.id&&r.tier===cp.tier&&r.env===env)){ await wiClose(r.id); LIVE.rels.splice(LIVE.rels.indexOf(r),1); }
    cp.items[env]=cp.items[env].filter(x=>x!==ci.name);
  },'Removed. The relationship work item was closed.');
};
acts['nm-map']=()=>{
  if(!LIVE) return nmOrig.map(); if(!nmCanEdit()) return;
  let aid,tier; const cv=$('#nm-m-comp'); if(cv){ [aid,tier]=cv.value.split('|'); } else { aid=($('#nm-m-app')||{}).value; tier=($('#nm-m-tier')||{}).value; }
  const env=$('#nm-m-env').value, name=($('#nm-m-ci').value||'').trim(), a=state.apps.find(x=>x.id===aid), ci=state.cis.find(c=>c.name===name);
  if(!a||!TIERS.includes(tier)||!['prod','dr'].includes(env)) return toast('Choose an application and tier.'); if(!ci) return toast('No CI named "'+name+'". Pick one from the list.');
  let cp=a.comps.find(c=>c.tier===tier); if(cp&&cp.items[env].includes(ci.name)) return toast('Already mapped there.');
  return nmLiveRun(async()=>{
    const id=await wiCreateRel({from:a,to:ci,relation:'Runs on',tier,env});
    LIVE.rels.push({id,kind:'app',a:a.id,b:ci.id,tier,env});
    if(!cp){ cp={id:tier,tier,name:TL[tier],tech:'',port:'',items:{prod:[],dr:[]}}; a.comps.push(cp); a.comps.sort((x,y)=>TIERS.indexOf(x.tier)-TIERS.indexOf(y.tier)); }
    cp.items[env].push(ci.name);
  },'Saved to work items.');
};


/* ---------- step 4: import into work items, and convert stored data ---------- */
async function wiCreate(group,title,vals){
  const c=wiCfg(), m=c.map[group], ops=[{op:'add',path:'/fields/System.Title',value:String(title).slice(0,250)}];
  Object.keys(vals).forEach(k=>{ if(m[k]&&vals[k]!==''&&vals[k]!=null) ops.push({op:'add',path:'/fields/'+m[k],value:String(vals[k]).slice(0,250)}); });
  const r=await api(encodeURIComponent(c.project)+'/_apis/wit/workitems/$'+encodeURIComponent(c.types[group])+'?api-version=6.0',{method:'POST',headers:wiPatchHdr,body:JSON.stringify(ops)});
  return r.id;
}
async function wiUpdate(group,id,title,vals){
  const m=wiCfg().map[group], ops=[]; if(title) ops.push({op:'add',path:'/fields/System.Title',value:String(title).slice(0,250)});
  Object.keys(vals).forEach(k=>{ if(m[k]&&vals[k]!==''&&vals[k]!=null) ops.push({op:'add',path:'/fields/'+m[k],value:String(vals[k]).slice(0,250)}); });
  if(ops.length) await api('_apis/wit/workitems/'+id+'?api-version=6.0',{method:'PATCH',headers:wiPatchHdr,body:JSON.stringify(ops)});
}
async function wiPool(tasks,n,prog){ let i=0,done=0; const errs=[]; await Promise.all(Array.from({length:n},async()=>{ while(i<tasks.length){ const t=tasks[i++]; try{ await t(); }catch(e){ errs.push(wiErr(e)); } done++; if(prog) prog(done,tasks.length); } })); return errs; }
function wiLinkIssue(){ const c=wiCfg(), m=c.map.rel; if(!c.types.rel) return 'the CI Relationship type is not chosen'; const miss=[['from','From CI'],['to','To CI'],['relation','Relation type']].filter(x=>!m[x[0]]).map(x=>x[1]); return miss.length?'these CI Relationship fields are not mapped: '+miss.join(', '):''; }
function wiImportIssue(){ const c=wiCfg(); if(!c.map.ci.serial) return 'Map the Serial number field of the Infrastructure CI type on the Work items tab first. It is the match key.'; return ''; }
const impOrig=acts['imp-apply'];
acts['imp-apply']=()=>{
  if(!LIVE) return impOrig(); if(WRITING) return;
  const r=ui.imp.res; if(!r||r.error) return; const issue=wiImportIssue(); if(issue){ toast(issue); return; }
  const todo=r.list.filter(x=>x.action==='new'||x.action==='changed'); if(!todo.length){ toast('Nothing to apply.'); return; }
  WRITING=true; let nn=0,nc=0,nl=0,unres=0; const prog=(d,t)=>toast('Writing '+d+' of '+t+'…'), done=[];
  const tasks=todo.map(x=>async()=>{
    const w=x.row;
    if(x.action==='new'){ const id=await wiCreate('ci',w.name,{type:w.type,ip:w.ip,serial:w.serial,os:w.os,model:w.model,lastSeen:w.lastSeen});
      const ci={id:'WI-'+id,type:w.type,name:w.name,ip:w.ip,serial:w.serial,os:w.os,model:w.model,kind:w.type==='Server'?'Physical':'',host:'',switch:'',storage:'',lastSeen:w.lastSeen,missing:false,wi:id}; state.cis.push(ci); done.push([ci,w]); nn++; }
    else { const ci=state.cis.find(k=>k.serial===w.serial); if(!ci) return; await wiUpdate('ci',ci.wi,w.name,{ip:w.ip,os:w.os,model:w.model,lastSeen:w.lastSeen});
      Object.assign(ci,{name:w.name,ip:w.ip||ci.ip,os:w.os||ci.os,model:w.model||ci.model,lastSeen:w.lastSeen}); done.push([ci,w]); nc++; }
  });
  return wiPool(tasks,4,prog).then(async errs=>{
    const lissue=wiLinkIssue(); let skipped=0;
    if(!lissue){
      const lt=[];
      done.forEach(([ci,w])=>['host','switch','storage'].forEach(f=>{ if(!w[f]) return; const t=state.cis.find(k=>k.name===w[f]); if(!t){ unres++; return; }
        const old=LIVE.rels.filter(q=>q.kind==='ci'&&q.a===ci.id&&q.fld===f); if(old.some(q=>q.b===t.id)) return;
        lt.push(async()=>{ const id=await wiCreateRel({from:ci,to:t,relation:WI_REL[f]}); LIVE.rels.push({id,kind:'ci',a:ci.id,b:t.id,fld:f}); ci[f]=t.name; if(f==='host'&&ci.type==='Server') ci.kind='VM'; nl++; for(const q of old){ await wiClose(q.id); LIVE.rels.splice(LIVE.rels.indexOf(q),1); } }); }));
      errs=errs.concat(await wiPool(lt,4,prog));
    } else skipped=1;
    const t=new Date(); state.importLog.unshift({when:fd(TODAY_S)+' '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'),text:nn+' new, '+nc+' updated, '+nl+' links, '+errs.length+' failed (work items)'});
    ui.imp.res=analyze(ui.imp.csv); WRITING=false; render();
    toast('Work items: '+nn+' created, '+nc+' updated, '+nl+' links.'+(skipped?' Links skipped: '+lissue+'.':'')+(unres?' '+unres+' link target(s) not found.':'')+(errs.length?' '+errs.length+' failed: '+errs[0]:''));
  }).catch(e=>{ toast('Import failed: '+wiErr(e)); }).finally(()=>{ WRITING=false; });
};
/* convert the data stored in IT ATLAS into work items (settings page) */
function wiDesired(){
  const byName=new Map(state.cis.map(c=>[c.name,c])), out=[];
  state.cis.forEach(c=>['host','switch','storage'].forEach(f=>{ const t=c[f]&&byName.get(c[f]); if(t) out.push({kind:'ci',a:c,b:t,fld:f}); }));
  state.apps.forEach(a=>a.comps.forEach(cp=>['prod','dr'].forEach(env=>(cp.items[env]||[]).forEach(n=>{ const t=byName.get(n); if(t) out.push({kind:'app',a,b:t,tier:cp.tier,env}); }))));
  return out;
}
async function wiConvPlan(){
  const cfg=wiCfg(), ex=await wiLoad(cfg), lc=s=>String(s||'').toLowerCase();
  const wiOf=new Map(), newCis=[], newApps=[];
  state.cis.forEach(c=>{ const e=ex.cis.find(x=>(c.serial&&x.serial&&x.serial===c.serial)||lc(x.name)===lc(c.name)); if(e) wiOf.set(c,e.wi); else newCis.push(c); });
  state.apps.forEach(a=>{ const e=ex.apps.find(x=>lc(x.name)===lc(a.name)); if(e) wiOf.set(a,e.wi); else newApps.push(a); });
  const exKey=new Set(ex.rels.map(r=>r.kind==='ci'?'c|'+r.a+'|'+r.b+'|'+r.fld:'a|'+r.a+'|'+r.b+'|'+r.tier+'|'+r.env));
  const links=wiDesired().filter(l=>{ const a=wiOf.get(l.a), b=wiOf.get(l.b); if(!a||!b) return true; const k=l.kind==='ci'?'c|WI-'+a+'|WI-'+b+'|'+l.fld:'a|WI-'+a+'|WI-'+b+'|'+l.tier+'|'+l.env; return !exKey.has(k); });
  return {wiOf,newCis,newApps,links,existing:wiOf.size,totalLinks:wiDesired().length};
}
async function wiConvRun(plan,say){
  const errs=[], wiOf=plan.wiOf; let made=0,lk=0;
  const t1=[...plan.newCis.map(c=>async()=>{ const id=await wiCreate('ci',c.name,{type:c.type,ip:c.ip,serial:c.serial,os:c.os,model:c.model,lastSeen:c.lastSeen}); wiOf.set(c,id); made++; }),
    ...plan.newApps.map(a=>async()=>{ const id=await wiCreate('app',a.name,{service:a.service,code:a.code,tier:a.tier,crit:a.crit,owner:a.owner,dataClass:a.dataClass,rto:a.rto,attested:/^\d{4}-\d{2}-\d{2}$/.test(a.attested||'')?a.attested:''}); wiOf.set(a,id); made++; })];
  errs.push(...await wiPool(t1,4,(d,t)=>say('Creating items '+d+' of '+t+'…')));
  const t2=plan.links.filter(l=>wiOf.get(l.a)&&wiOf.get(l.b)).map(l=>async()=>{ await wiCreateRel({from:{name:l.a.name,wi:wiOf.get(l.a)},to:{name:l.b.name,wi:wiOf.get(l.b)},relation:l.kind==='ci'?WI_REL[l.fld]:'Runs on',tier:l.tier,env:l.env}); lk++; });
  errs.push(...await wiPool(t2,4,(d,t)=>say('Creating links '+d+' of '+t+'…')));
  return {made,lk,errs,skippedLinks:plan.links.length-t2.length};
}
let WCP=null;
Object.assign(acts,{
  'wi-conv-plan':async()=>{ const o=$('#wi-conv-out'); const say=h=>{ const e=$('#wi-conv-out'); if(e) e.innerHTML=h; }; WCP=null;
    const c=wiCfg(); if(state.demo||!(state.cis.length+state.apps.length)){ say('There is no stored data to convert.'); return; }
    if(!c.project||!c.types.app||!c.types.ci){ say('Choose the project and the Application CI and Infrastructure CI types first.'); return; }
    const wi=wiWriteIssue(); if(wi){ say('Not ready: '+esc(wi)+'.'); return; }
    say('Reading existing work items…');
    try{ const p=await wiConvPlan(); WCP=p; say('Will create <b>'+p.newCis.length+'</b> infrastructure CIs, <b>'+p.newApps.length+'</b> applications and <b>'+p.links.length+'</b> relationship items. <b>'+p.existing+'</b> items already exist and are skipped (matched on serial number or title).'+(p.newCis.length+p.newApps.length+p.links.length?' <div class="gap" style="margin-top:8px"><button class="btn primary" data-act="wi-conv-run">Convert now</button></div>':' Nothing to do.')); }
    catch(e){ say('<span style="color:var(--crit)">'+esc(wiErr(e))+'</span>'); } },
  'wi-conv-run':async()=>{ if(!WCP||WRITING) return; WRITING=true; const say=h=>{ const e=$('#wi-conv-out'); if(e) e.innerHTML=h; };
    try{ const r=await wiConvRun(WCP,say); say('Created <b>'+r.made+'</b> items and <b>'+r.lk+'</b> links.'+(r.skippedLinks?' '+r.skippedLinks+' link(s) skipped because an end could not be created.':'')+(r.errs.length?' <span style="color:var(--crit)">'+r.errs.length+' failed. First error: '+esc(r.errs[0])+'</span> Run Convert again to retry only what is missing.':' Now turn on Use work items above.'));
    }catch(e){ say('<span style="color:var(--crit)">'+esc(wiErr(e))+'</span>'); }
    WCP=null; WRITING=false; }
});

/* ---------- boot ---------- */
function boot(d){
  let bad=d?validateState(d):'';
  if(d&&!bad) state=d; else { state=seed(); state.demo=true; if(bad){ Store.blocked=true; setTimeout(()=>toast('Saved data failed validation ('+bad+'). Showing sample data; nothing will be saved.'),600); } }
  state.settings=Object.assign({},DEF_BRAND,state.settings||{});
  normalise(state);
  ui.app=(state.apps[0]||{}).id||'';
  Store.last=JSON.stringify(state);
  window.addEventListener('hashchange',render);
  if((!PAGE||PAGE==='import')&&window.VSS&&d&&!bad&&wiCfg().enabled) WILOAD=true;
  render();
  if(WILOAD) wiBoot();
  if(!d&&!Store.blocked) Store.touch();
}
Store.init(boot);
document.addEventListener('change',e=>{ const t=e.target; if(t.id==='set-theme'){ render(); toast('Theme colour updated.'); } else if(t.id==='set-theme-hex'){ const v=t.value.trim(); if(THEME_RE.test(v)){ state.settings=Object.assign(brand(),{theme:v.toLowerCase()}); applyBrand(); render(); toast('Theme colour updated.'); } else { toast('Use a hex colour such as #0078d4.'); t.value=brand().theme; } } });
