/* IT ATLAS data layer. Read-only: reads Application CI work items (scope vso.work) and never writes to them.
   Settings (project, work item type, field mapping, branding) are kept with the Extension Data Service. */
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const go=h=>{location.hash=h};
const DAY=864e5,TODAY=new Date(new Date().toISOString().slice(0,10)+'T00:00:00Z');
const days=d=>d?Math.round((new Date(d+'T00:00:00Z')-TODAY)/DAY):null;
const fd=d=>d?d.split('-').reverse().join('/'):'—';
let CURRENCY='';
const money=n=>(n===''||n==null?'—':(CURRENCY?esc(CURRENCY)+' ':'')+Number(n).toLocaleString('en-US'));

/* ---------- Azure DevOps access ---------- */
const ctx=()=>VSS.getWebContext();
async function api(path,opts){
  const c=ctx(),t=await VSS.getAccessToken(),base=String(c.collection.uri).replace(/\/?$/,'/');
  const h=Object.assign({'Authorization':'Bearer '+t.token,'Accept':'application/json'},opts&&opts.body?{'Content-Type':'application/json'}:{});
  const res=await fetch(base+path,Object.assign({},opts||{},{headers:h}));
  if(!res.ok){let m='';try{m=String((await res.json()).message||'')}catch(e){}throw new Error('HTTP '+res.status+(m?': '+m.slice(0,200):''))}
  return res.json();
}
/* ---------- settings ---------- */
const SKEY='it-atlas-settings';
/* Settings live in shared storage that any signed-in user could write to, so everything is checked again on load. */
const LOGO_RE=/^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+\/]+={0,2}$/;
const CUR_RE=/^[A-Za-z0-9$€£¥ .\-]{0,8}$/;
const DEFAULT_LOGO='../images/logo.png';
/* Connection modes: the middleware or route a dependency goes through, typed in the Predecessor link comment. */
const CONN_PAL={purple:['#5b3fb0','#efeafc','#cfc3f1','Purple'],green:['#0b6b52','#e3f6ef','#b6e3d3','Green'],blue:['#1f5fa8','#e6f0fb','#bcd6f2','Blue'],orange:['#9a4a08','#fdeedd','#f3cfa6','Orange'],pink:['#a1296b','#fbe7f2','#f0bfd9','Pink'],teal:['#0e6b73','#e0f4f6','#aee0e5','Teal']};
const DEF_CONN={modes:[{n:'ESB',a:'',c:'purple'},{n:'Kong',a:'',c:'green'},{n:'Kafka',a:'',c:'blue'}],style:'via',sep:'plus',direct:'combined'};
function cleanConn(c){
  c=c&&typeof c==='object'?c:{};const seen=new Set(),modes=[],keys=Object.keys(CONN_PAL);
  (Array.isArray(c.modes)?c.modes:DEF_CONN.modes).forEach((m,i)=>{if(!m||typeof m!=='object')return;
    const n=String(m.n||'').replace(/[,;+\/\\<>"'&]/g,'').trim().slice(0,30);
    if(!n||n.toLowerCase()==='direct'||seen.has(n.toLowerCase()))return;seen.add(n.toLowerCase());
    modes.push({n,a:String(m.a||'').replace(/[<>]/g,'').trim().slice(0,80),c:CONN_PAL[m.c]?m.c:keys[i%keys.length]})});
  return {modes:modes.slice(0,12),style:['via','plain','through'].includes(c.style)?c.style:'via',sep:c.sep==='comma'?'comma':'plus',direct:['combined','always','never'].includes(c.direct)?c.direct:'combined'};
}
function parseConn(txt,conn){
  const out={modes:[],direct:false,unknown:[]};
  String(txt||'').split(/[,;+\/]/).map(s=>s.trim()).filter(Boolean).forEach(t=>{const l=t.toLowerCase();
    if(l==='direct'){out.direct=true;return}
    const m=conn.modes.find(x=>x.n.toLowerCase()===l);if(m){if(!out.modes.includes(m))out.modes.push(m)}else if(out.unknown.length<3)out.unknown.push(t.slice(0,30))});
  return out;
}
function connText(p,conn){
  const sep=conn.sep==='comma'?', ':' + ',dir=conn.direct!=='never';
  if(p.modes.length){const nm=p.modes.map(m=>m.n).join(sep);return (conn.style==='via'?'via '+nm:conn.style==='through'?'Through '+nm:nm)+(p.direct&&dir?sep+'direct':'')}
  return conn.direct==='always'&&dir&&!p.unknown.length?'direct':'';
}
function connTag(p,conn){
  const t=connText(p,conn),pal=p.modes.length?CONN_PAL[p.modes[0].c]:null;
  return (t?'<span class="ctag" style="color:'+pal[0]+';background:'+pal[1]+';border-color:'+pal[2]+'">'+esc(t)+'</span>':'')+
    (p.unknown.length?'<span class="ctag cwarn" title="This link comment does not match a connection mode set in Settings">Not a known mode: '+esc(p.unknown.join(', '))+'</span>':'');
}
const DEF_SETTINGS={project:'',wit:'Application CI',map:{},currency:'',layout:'form',mapinfo:['std:crit'],conn:DEF_CONN,brand:{name:'IT ATLAS',logo:'',accent:'#0078d4'}};
async function loadSettings(){
  let s={};
  try{const svc=await VSS.getService(VSS.ServiceIds.ExtensionData);s=(await svc.getValue(SKEY,{scopeType:'Default'}))||{}}catch(e){s={}}
  const b=Object.assign({},DEF_SETTINGS.brand,s.brand||{});
  b.name=String(b.name||'IT ATLAS').slice(0,30);b.accent=/^#[0-9a-f]{6}$/i.test(b.accent)?b.accent:DEF_SETTINGS.brand.accent;
  b.logo=LOGO_RE.test(b.logo||'')?b.logo:'';
  return {project:String(s.project||''),wit:String(s.wit||DEF_SETTINGS.wit),map:(s.map&&typeof s.map==='object')?s.map:{},currency:CUR_RE.test(String(s.currency||''))?String(s.currency||''):'',layout:s.layout==='standard'?'standard':'form',conn:cleanConn(s.conn),mapinfo:Array.isArray(s.mapinfo)?s.mapinfo.map(String).filter(x=>/^(std:(crit|dev|unit|owner|vendor)|wi:[A-Za-z0-9_.]{1,120})$/.test(x)).filter((x,i,l)=>l.indexOf(x)===i).slice(0,2):DEF_SETTINGS.mapinfo.slice(),brand:b};
}
async function saveSettings(s){const svc=await VSS.getService(VSS.ServiceIds.ExtensionData);await svc.setValue(SKEY,s,{scopeType:'Default'})}
/* Only project administrators and members of administrator groups may change settings. Checks "Edit project-level information". */
async function isProjectAdmin(){
  const c=ctx();
  try{
    const r=await api('_apis/permissions/52d39943-cb85-4d7f-8fa8-c6baac873819/2?tokens='+encodeURIComponent('$PROJECT:vstfs:///Classification/TeamProject/'+c.project.id)+'&api-version=6.0');
    return r&&r.value&&r.value[0]===true?'yes':'no';
  }catch(e){return 'unknown'}
}
function applyBrand(b){
  const r=document.documentElement.style;r.setProperty('--blue',b.accent);r.setProperty('--blueT',b.accent);document.title=b.name;
}
/* ---------- fields the app looks for ---------- */
/* id | label | name patterns used to find the field on the form | required */
const FDEFS=[
 {id:'name',label:'Application name',ref:'System.Title',req:1},
 {id:'code',label:'Application code',m:[/^application code$/i]},
 {id:'env',label:'Environment',m:[/^(application )?environment$/i]},
 {id:'ver',label:'Application version',m:[/^application version$/i]},
 {id:'dev',label:'Development type (third-party or in-house)',m:[/^application development type$/i,/development type/i],req:1},
 {id:'vendor',label:'Application vendor',m:[/^application vendor$/i,/^vendor$/i]},
 {id:'unit',label:'IT Domain',m:[/^it domain$/i,/^business unit$/i,/^department$/i,/^division$/i,/line of business/i]},
 {id:'owner',label:'Application owner',m:[/^application owner$/i]},
 {id:'bowner',label:'Business owner',m:[/^business owner$/i]},
 {id:'sg',label:'Support group',m:[/^support group$/i]},
 {id:'l2',label:'L2 resolver group',m:[/^l2 resolver group$/i]},
 {id:'l3',label:'L3 resolver group',m:[/^l3 resolver group$/i]},
 {id:'cov',label:'Support coverage mode',m:[/^support coverage mode$/i]},
 {id:'crit',label:'Business criticality',m:[/^business criticality$/i],req:1},
 {id:'just',label:'Business criticality justification',m:[/^business criticality justification$/i]},
 {id:'life',label:'Lifecycle status',m:[/^lifecycle status$/i]},
 {id:'cur',label:'Current version',m:[/^current version/i]},
 {id:'latest',label:'Latest version (vendor)',m:[/^latest version/i]},
 {id:'behind',label:'Number of versions behind',m:[/versions? behind/i]},
 {id:'vs',label:'Vendor support status',m:[/^vendor support status$/i],req:1},
 {id:'eos',label:'End of support date',m:[/end of support/i,/\beos\b/i],req:1},
 {id:'eol',label:'End of life date',m:[/end of life/i,/\beol\b/i]},
 {id:'trl',label:'Technology risk level',m:[/^technology risk level$/i]},
 {id:'rt',label:'Risk treatment',m:[/^risk treatment$/i]},
 {id:'ra',label:'Risk acceptance status',m:[/^risk acceptance status$/i]},
 {id:'raExp',label:'Risk acceptance expiry',m:[/^risk acceptance expiry$/i]},
 {id:'infra',label:'Infrastructure risk (Yes or No)',m:[/^infrastructure risk$/i]},
 {id:'infraNote',label:'Infrastructure risk details',m:[/^infrastructure risk (details|notes?|description)/i]},
 {id:'opex',label:'Annual cost',m:[/^opex cost/i,/annual cost/i]},
 {id:'das',label:'Data acceptance status (CI)',m:[/^data acceptance status/i]},
 {id:'rf',label:'Recertification frequency',m:[/^recertification frequency$/i]},
 {id:'recert',label:'Next recertification',m:[/^next recertification$/i]},
 {id:'rs',label:'Recertification status',m:[/^recertification status$/i]},
 {id:'desc',label:'Description',ref:'System.Description'},
 {id:'stack',label:'Technology stack',m:[/^technology stack$/i]}
];
function autoMap(fields){
  const m={};
  FDEFS.forEach(d=>{
    if(d.ref){m[d.id]=d.ref;return}
    let f=null;for(const re of d.m){f=fields.find(x=>re.test(x.name));if(f)break}
    m[d.id]=f?f.referenceName:'';
  });
  return m;
}
/* ---------- value clean-up ---------- */
const plain=h=>{const s=String(h==null?'':h);if(!/[<&]/.test(s))return s.trim();try{return (new DOMParser().parseFromString(s,'text/html').body.textContent||'').replace(/\s+\n/g,'\n').trim()}catch(e){return s}};
const txt=v=>v==null?'':(typeof v==='object'?String(v.displayName||v.name||''):plain(v));
const dt=v=>{const s=String(v||'');return /^\d{4}-\d{2}-\d{2}/.test(s)?s.slice(0,10):''};
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/[^0-9.\-]/g,''));return isNaN(n)?'':n};
const yes=v=>/^(yes|true|y|1)$/i.test(String(v==null?'':v).trim());
const nDev=v=>{const s=txt(v);return /third|vendor|cots|package/i.test(s)?'Third-party':/house|internal|custom|bespoke/i.test(s)?'In-house':'Not classified'};
const nCrit=v=>{const s=txt(v);return /non[- ]?critical|not critical/i.test(s)?'':/critical|tier ?0|tier ?1|^1\b/i.test(s)?'Critical':/high|^2\b/i.test(s)?'High':/medium|moderate|^3\b/i.test(s)?'Medium':/low|^4\b/i.test(s)?'Low':''};
const nVS=v=>{const s=txt(v);return /out of|not support|unsupported|no longer|end of (life|support)|retired|\b(ended|expired|ceased|lapsed|discontinued)\b/i.test(s)?'Out of support':/extended/i.test(s)?'Extended support':/support|current/i.test(s)?'Supported':''};
const nRA=v=>{const s=txt(v);return /approved|accepted/i.test(s)&&!/not /i.test(s)?'Approved':/pending|submitted|review/i.test(s)?'Pending':/not required|n\/a|none required/i.test(s)?'Not required':/none|rejected|declined/i.test(s)?'None':''};
const slugOf=id=>String(id);
/* ---------- load the Application CIs ---------- */
let APPS=[],BYID=Object.create(null),LINKC=Object.create(null),FIELDS_FOUND=[],MAP={};
async function listFields(project,wit){
  const r=await api(encodeURIComponent(project)+'/_apis/wit/workitemtypes/'+encodeURIComponent(wit)+'/fields?api-version=6.0');
  return (r.value||[]).map(f=>({name:f.name,referenceName:f.referenceName})).sort((a,b)=>a.name.localeCompare(b.name));
}
/* Work item types that exist in a project (enabled ones), for error messages and the settings page. */
async function projectTypes(project){
  const r=await api(encodeURIComponent(project)+'/_apis/wit/workitemtypes?api-version=6.0');
  return (r.value||[]).filter(x=>!x.isDisabled).map(x=>x.name).sort((a,b)=>a.localeCompare(b));
}
/* ---------- the work item form: groups and fields, read from the type definition ---------- */
let FORM=null,FMETA={};
/* The type definition carries the form as XML (xmlForm): pages, sections, groups and controls in the order the form shows them.
   Fields come with their name, type and allowed values. Reading it means a new field or group appears here without a code change. */
async function loadForm(project,wit){
  const [t,f]=await Promise.all([
    api(encodeURIComponent(project)+'/_apis/wit/workitemtypes/'+encodeURIComponent(wit)+'?api-version=6.0'),
    api('_apis/wit/fields?api-version=6.0').catch(()=>({value:[]}))]);
  const meta={};
  (f.value||[]).forEach(x=>{meta[x.referenceName]={name:x.name,type:x.type}});
  (t.fields||t.fieldInstances||[]).forEach(x=>{const o=meta[x.referenceName]||{};meta[x.referenceName]={name:x.name||o.name,type:o.type,allowed:x.allowedValues,help:x.helpText,req:x.alwaysRequired}});
  FMETA=meta;
  return parseForm(t.xmlForm);
}
function parseForm(xml){
  if(!xml)return null;
  let doc;try{doc=new DOMParser().parseFromString(String(xml),'application/xml')}catch(e){return null}
  if(!doc||doc.getElementsByTagName('parsererror').length)return null;
  const groups=[],seen=new Set(),implicit={};
  const walk=(el,page,grp,sec)=>{
    let si=0;
    for(const c of Array.from(el.children)){
      const n=c.localName;
      if(n==='Page'||n==='Tab')walk(c,c.getAttribute('Label')||page,null,-1);
      else if(n==='Section')walk(c,page,grp,si++);
      else if(n==='Group'){const g={page,sec,label:c.getAttribute('Label')||'',controls:[]};groups.push(g);walk(c,page,g,sec)}
      else if(n==='Control'){
        const ref=c.getAttribute('FieldName');if(!ref||seen.has(ref))continue;seen.add(ref);
        let g=grp;if(!g){g=implicit[page+'|'+sec]||(implicit[page+'|'+sec]={page,sec,label:'',controls:[]});if(!groups.includes(g))groups.push(g)}
        g.controls.push({ref,label:c.getAttribute('Label')||'',type:c.getAttribute('Type')||''});
      }
      else walk(c,page,grp,sec);
    }
  };
  walk(doc.documentElement,'',null,-1);
  const out=groups.filter(g=>g.controls.length);
  return out.length?out:null;
}
function leaf(p){const s=String(p||'').split('\\');return s[s.length-1]||''}
async function loadApps(settings){
  const proj=settings.project||ctx().project.name;
  const formP=loadForm(proj,settings.wit).catch(()=>{FMETA={};return null});
  FIELDS_FOUND=await listFields(proj,settings.wit);
  const auto=autoMap(FIELDS_FOUND);MAP=Object.assign({},auto);
  Object.keys(settings.map||{}).forEach(k=>{if(k in MAP&&typeof settings.map[k]==='string')MAP[k]=settings.map[k]});
  const q=function(s){return String(s).replace(/'/g,"''")};
  const w=await api(encodeURIComponent(proj)+'/_apis/wit/wiql?api-version=6.0&$top=20000',{method:'POST',body:JSON.stringify({query:"SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = '"+q(proj)+"' AND [System.WorkItemType] = '"+q(settings.wit)+"' AND [System.State] <> 'Removed' ORDER BY [System.Id]"})});
  const ids=(w.workItems||[]).map(x=>x.id),items=[],chunks=[];
  for(let i=0;i<ids.length;i+=200)chunks.push(ids.slice(i,i+200));
  let n=0;
  await Promise.all(Array.from({length:Math.min(4,chunks.length)},async()=>{
    while(n<chunks.length){
      const c=chunks[n++],b=await api(encodeURIComponent(proj)+'/_apis/wit/workitemsbatch?api-version=6.0',{method:'POST',body:JSON.stringify({ids:c,$expand:'Relations',errorPolicy:'Omit'})});
      (b.value||[]).forEach(x=>x&&items.push(x));
    }
  }));
  const live=x=>!/^(removed|closed|retired|done|decommissioned)$/i.test(String((x.fields||{})['System.State']||''));
  const rows=items.filter(live).sort((a,b)=>a.id-b.id);
  const val=(x,id)=>{const ref=MAP[id];return ref?(x.fields||{})[ref]:undefined};
  APPS=rows.map(x=>{
    const g=id=>txt(val(x,id)),dev=nDev(val(x,'dev')),vs=nVS(val(x,'vs'));
    return {id:x.id,wi:x.id,slug:slugOf(x.id),name:g('name')||('Work item '+x.id),
      unit:g('unit')||leaf(x.fields['System.AreaPath'])||'Not set',dev,vendor:g('vendor'),crit:nCrit(val(x,'crit')),critRaw:g('crit'),owner:g('owner'),
      vs,eos:dt(val(x,'eos')),eol:dt(val(x,'eol')),cur:g('cur')||g('ver'),latest:g('latest'),behind:num(val(x,'behind')),
      ra:nRA(val(x,'ra')),raExp:dt(val(x,'raExp')),infra:yes(txt(val(x,'infra'))),infraNote:g('infraNote'),opex:num(val(x,'opex')),recert:dt(val(x,'recert')),
      code:g('code'),env:g('env'),ver:g('ver'),bowner:g('bowner'),sg:g('sg'),l2:g('l2'),l3:g('l3'),cov:g('cov'),just:g('just'),life:g('life'),
      trl:g('trl'),rt:g('rt'),das:g('das'),rf:g('rf'),rs:g('rs'),desc:g('desc'),stack:g('stack'),
      deps:[],used:[],raw:x.fields||{},_rel:x.relations||[]};
  });
  BYID=Object.create(null);LINKC=Object.create(null);APPS.forEach(a=>{BYID[a.id]=a});
  /* "A's Predecessor = B" means A depends on B. Azure DevOps stores the matching Successor link on B. */
  const idOf=u=>{const m=/workItems\/(\d+)$/i.exec(String(u||''));return m?+m[1]:0};
  APPS.forEach(a=>{
    a._rel.forEach(r=>{
      const t=BYID[idOf(r.url)];if(!t||t===a)return;
      const cm=String((r.attributes&&r.attributes.comment)||'').slice(0,200);
      if(r.rel==='System.LinkTypes.Dependency-Reverse'){if(cm)LINKC[a.id+'>'+t.id]=cm;if(!a.deps.includes(t.id))a.deps.push(t.id)}
      else if(r.rel==='System.LinkTypes.Dependency-Forward'){if(cm&&!LINKC[t.id+'>'+a.id])LINKC[t.id+'>'+a.id]=cm;if(!t.deps.includes(a.id))t.deps.push(a.id)}
    });
  });
  APPS.forEach(a=>{a.deps.forEach(i=>BYID[i].used.push(a.id))});
  APPS.forEach(a=>{delete a._rel});
  MEMO.clear();FORM=await formP;
  return {project:proj,total:ids.length,shown:APPS.length};
}
const MEMO=new Map();
const usedBy=a=>a.used.map(i=>BYID[i]);
const dependsOn=a=>a.deps.map(i=>BYID[i]);
const closureIds=a=>{const seen=new Set([a.id]),q=[a.id];while(q.length){BYID[q.pop()].used.forEach(i=>{if(!seen.has(i)){seen.add(i);q.push(i)}})}seen.delete(a.id);return [...seen]};
const affected=a=>{let r=MEMO.get(a.id);if(!r){const l=closureIds(a);r={n:l.length,c:l.filter(i=>BYID[i].crit==='Critical').length};MEMO.set(a.id,r)}return r};
/* ---------- rules (one place, easy to change) ---------- */
function support(a){
  if(a.infra) return 'Out of support';
  if(a.dev==='In-house') return 'Not applicable';
  if(a.dev!=='Third-party') return 'Not assessed';
  if(a.vs==='Out of support') return 'Out of support';
  if(a.vs==='Extended support') return 'Extended support';
  if(a.vs==='Supported'){const d=days(a.eos);return d!==null&&d<=365?'Ends within 12 months':'Vendor supported'}
  return 'Not assessed';
}
const rag=a=>({'Out of support':'r','Extended support':'a','Ends within 12 months':'a','Vendor supported':'g'}[support(a)]||'y');
const tagCls=a=>({r:'red',a:'amber',g:'green',y:''}[rag(a)]);
const isCrit=a=>a.crit==='Critical';
const exposed=a=>['Out of support','Extended support'].includes(support(a));
const hasRA=a=>a.ra==='Approved'&&!(a.raExp&&days(a.raExp)<0);
const raExpired=a=>a.ra==='Approved'&&a.raExp&&days(a.raExp)<0;
const raSoon=a=>a.ra==='Approved'&&a.raExp&&days(a.raExp)>=0&&days(a.raExp)<=90;
const recertLate=a=>a.recert&&days(a.recert)<0;
const noEnd=a=>a.dev==='Third-party'&&!a.eos&&support(a)!=='Out of support';
const depSys=a=>affected(a).n, depCrit=a=>affected(a).c;
const priority=a=>{let p=0;const s=support(a);if(s==='Out of support')p+=100;if(s==='Extended support')p+=60;if(s==='Ends within 12 months')p+=40;if(isCrit(a))p+=25;p+=Math.min(depCrit(a),10)*4+Math.min(depSys(a),10)*2;if(exposed(a)&&!hasRA(a))p+=15;return p};
function why(a){const r=[];
  if(a.infra)r.push('Infrastructure risk'+(a.infraNote?': '+a.infraNote:' flagged'));
  else if(support(a)==='Out of support')r.push('Vendor no longer supports it'+(a.eos?' (since '+fd(a.eos)+')':''));
  if(support(a)==='Extended support')r.push('On extended support until '+fd(a.eos));
  if(support(a)==='Ends within 12 months')r.push('Vendor support ends '+fd(a.eos));
  if(exposed(a)&&!hasRA(a))r.push(raExpired(a)?'Risk acceptance expired '+fd(a.raExp):'No approved risk acceptance');
  else if(raSoon(a))r.push('Risk acceptance expires '+fd(a.raExp));
  if(noEnd(a))r.push('Support end date not captured');
  if(recertLate(a))r.push('Recertification overdue since '+fd(a.recert));
  return r;}
/* ---------------- overview cards ---------------- */
const CARDS=[
 {g:'Portfolio',id:'all',cls:'',label:'Applications',note:'In scope',f:a=>true,mean:'Every Application CI work item that is not closed.'},
 {g:'Portfolio',id:'tp',cls:'',label:'Third-party',note:'Vendor lifecycle applies',f:a=>a.dev==='Third-party',mean:'Bought from a vendor, so vendor support dates matter.'},
 {g:'Portfolio',id:'ih',cls:'',label:'In-house',note:'Built by us',f:a=>a.dev==='In-house',mean:'Built and run by us. Their risk sits in the infrastructure underneath, captured in the Infrastructure Risk field.'},
 {g:'Portfolio',id:'crit',cls:'',label:'Critical',note:'Business criticality',f:isCrit,mean:'Applications rated critical to the business.'},
 {g:'Support exposure',id:'oos',cls:'risk',label:'Out of support',note:'No vendor fixes or patches',f:a=>support(a)==='Out of support',mean:'The vendor no longer fixes or patches it, or the infrastructure it runs on is flagged as a risk. We carry the whole risk ourselves.'},
 {g:'Support exposure',id:'ext',cls:'watch',label:'Extended support',note:'Paid and time limited',f:a=>support(a)==='Extended support',mean:'Still covered, but only on paid, limited cover. A decision is needed before it ends.'},
 {g:'Support exposure',id:'soon',cls:'watch',label:'Ends within 12 months',note:'Plan the upgrade',f:a=>support(a)==='Ends within 12 months',mean:'Supported today, but the vendor cover ends within a year.'},
 {g:'Support exposure',id:'cx',cls:'risk',label:'Critical and exposed',note:'Highest risk',f:a=>isCrit(a)&&exposed(a),mean:'Critical services running on unsupported or extended-support software.'},
 {g:'Governance',id:'nra',cls:'risk',label:'Exposed, no valid risk acceptance',note:'Nobody signed it off',f:a=>exposed(a)&&!hasRA(a),mean:'Unsupported or extended-support applications with no approved, unexpired risk acceptance.'},
 {g:'Governance',id:'rax',cls:'watch',label:'Risk acceptance expired or expiring',note:'Within 90 days',f:a=>raExpired(a)||raSoon(a),mean:'The sign-off has run out or will within 90 days.'},
 {g:'Governance',id:'rec',cls:'watch',label:'Recertification overdue',note:'Owner has not re-confirmed',f:recertLate,mean:'The owner has not re-confirmed this record by its due date.'},
 {g:'Governance',id:'nd',cls:'gap',label:'End date missing',note:'Cannot forecast',f:noEnd,mean:'Third-party applications with no vendor end-of-support date recorded.'},
 {g:'Governance',id:'inf',cls:'risk',label:'Infrastructure risk flagged',note:'Set on the work item',f:a=>a.infra,mean:'The Infrastructure Risk field is Yes. The application is treated as out of support, and the details explain why.'}
];
const ICO={all:'M4 5h16M4 12h16M4 19h16',tp:'M3 9l9-5 9 5v10H3zM9 19v-6h6v6',ih:'M8 7l-5 5 5 5M16 7l5 5-5 5',crit:'M12 3l9 16H3zM12 10v4M12 17v.5',oos:'M12 3a9 9 0 100 18 9 9 0 000-18zM8 8l8 8',ext:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',soon:'M7 3v3M17 3v3M4 8h16M5 5h14v15H5z',cx:'M12 3l9 16H3zM12 10v4M12 17v.5',nra:'M6 3h9l4 4v14H6zM9 12h7M9 16h7',rax:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',rec:'M20 12a8 8 0 11-3-6.2M20 4v5h-5',nd:'M7 3v3M17 3v3M4 8h16M5 5h14v15H5zM9 14h6',inf:'M4 14h16v6H4zM4 4h16v6H4zM8 7h.01M8 17h.01'};
