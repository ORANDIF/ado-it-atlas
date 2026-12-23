/* IT ATLAS settings. Project administrators only. Stored with the Extension Data Service; nothing is written to work items. */
const SWATCH=[['#7b1e3a','Maroon'],['#0078d4','Azure blue'],['#5856d6','Indigo'],['#30b0c7','Teal'],['#3a3a3c','Graphite'],['#bf5af2','Violet']];
let S=null,PROJECTS=[],TYPES=[],FIELDS_LIST=[],AUTO={},DRAFT=null,SAVED=false;
const brandMarkS=b=>'<span class="logo"'+' style="background:none;box-shadow:none"><img src="'+(b.logo||DEFAULT_LOGO)+'" alt="">'+'</span>';
const fr=(t,s,ctl)=>'<div class="sr"><span class="t"><b>'+t+'</b>'+(s?'<small>'+s+'</small>':'')+'</span>'+ctl+'</div>';
const opts=(list,cur)=>list.map(x=>'<option'+(x===cur?' selected':'')+'>'+esc(x)+'</option>').join('');
function curMap(){return Object.assign({},AUTO,DRAFT.map)}
function view(){
  const D=DRAFT,m=curMap(),req=FDEFS.filter(f=>f.req&&!m[f.id]).length,miss=FDEFS.filter(f=>!m[f.id]).length;
  let h=pageHead('IT ATLAS settings','IT ATLAS reads your work items. It changes nothing in them.','<span class="pill b">Administrators only</span>','<span class="crumbs static">Project settings · Extensions · IT ATLAS</span>');
  const proj0=D.project||ctx().project.name,missing=TYPES.length&&!TYPES.includes(D.wit);
  if(missing||TYPES_ERR||(FIELDS_ERR&&!missing))h+='<div class="banner"><span class="tint-r">'+ic('warn')+'</span><div><b>'+(missing?'The work item type "'+esc(D.wit)+'" does not exist in '+esc(proj0):'Could not read the form fields')+'</b><div>'+(missing?'Choose the type your Application CIs use in Work item type below. Types in this project: '+esc(TYPES.join(', '))+'.':esc(TYPES_ERR||FIELDS_ERR))+'</div></div></div>';
  h+='<div class="bgrid">'+panel('Branding','name, logo and colour',
    fr('App name','Shown in the top bar of IT ATLAS. The menu entry in Azure DevOps keeps the name IT ATLAS.','<input class="tf" id="bn" maxlength="30" value="'+esc(D.brand.name)+'" aria-label="App name">')+
    fr('Logo','PNG, JPEG, WebP or SVG, up to 300 KB','<span class="sctl">'+brandMarkS(D.brand)+'<label class="cbtn" style="cursor:pointer">Choose…<input type="file" id="blogo" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden></label>'+(D.brand.logo?'<button class="cbtn" data-do="blogo-rm">Remove</button>':'')+'</span>')+
    fr('Accent colour','Links and selection. Red, amber and green keep their status meaning.','<span class="swatches">'+SWATCH.map(([c,n])=>'<button class="sw'+(D.brand.accent.toLowerCase()===c?' on':'')+'" style="background:'+c+'" data-do="accent:'+c+'" aria-label="'+n+'" title="'+n+'"></button>').join('')+'<input type="color" id="bcol" value="'+D.brand.accent+'" aria-label="Custom colour" style="width:32px;height:30px;border:0;background:none;padding:0"></span>')+
    fr('Currency label','Shown before annual cost, for example USD or QAR. Optional.','<input class="tf" id="bcur" maxlength="8" value="'+esc(D.currency)+'" aria-label="Currency label" style="width:90px">')+
    '<div class="sfoot"><button class="cbtn" data-do="brand-reset">Reset to default</button></div>','b7')+
  panel('Source','where the applications live',
    fr('Project','','<select class="sel" id="sproj" aria-label="Project">'+opts(PROJECTS,D.project||ctx().project.name)+'</select>')+
    fr('Work item type','','<select class="sel" id="swit" aria-label="Work item type">'+opts(TYPES.includes(D.wit)?TYPES:TYPES.concat([D.wit]),D.wit).replace('<option selected>'+esc(D.wit)+'</option>',TYPES.includes(D.wit)?'<option selected>'+esc(D.wit)+'</option>':'<option selected value="'+esc(D.wit)+'">'+esc(D.wit)+' (not found)</option>')+'</select>')+
    fr('Application page','Groups and fields follow the work item form, so new fields and groups appear on their own. Standard shows the fixed IT ATLAS groups.','<select class="sel" id="slay" aria-label="Application page layout"><option value="form"'+(D.layout!=='standard'?' selected':'')+'>Follow the work item form</option><option value="standard"'+(D.layout==='standard'?' selected':'')+'>Standard IT ATLAS groups</option></select>')+
    fr('Dependencies map','Extra details shown inside each box, under the application name. The support status and its coloured dot are always shown.',miSel('mi0',0)+' '+miSel('mi1',1))+
    fr('Permissions','Read only (vso.work). People see the same work items they can already see in Azure DevOps.',''),'b5')+'</div>';
  h+='<div class="bgrid" style="margin-top:14px">'+panel('Fields on your form',req?req+' required field'+(req>1?'s':'')+' need a choice':miss?'every required field is set · '+miss+' optional not mapped':'every field is mapped',
    '<div class="fgrid">'+FDEFS.map(f=>{const c=m[f.id],isAuto=c&&c===AUTO[f.id]&&!(f.id in D.map),st=c?(isAuto?'Matched automatically':'Mapped by you'):(f.req?'Choose a field':'Not mapped');
      const sel=FIELDS_LIST.some(x=>x.referenceName===c)||!c?FIELDS_LIST:FIELDS_LIST.concat([{name:c,referenceName:c}]);
      return '<div class="fr'+(!c&&f.req?' need':'')+'"><span class="t"><b>'+esc(f.label)+(f.req?' <span class="pill n" style="height:18px;font-size:10.5px;padding:0 7px">Required</span>':'')+'</b><small>'+st+'</small></span><select class="sel" data-map="'+f.id+'" aria-label="Field for '+esc(f.label)+'"><option value="">Not mapped</option>'+sel.map(x=>'<option value="'+esc(x.referenceName)+'"'+(x.referenceName===c?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></div>'}).join('')+'</div>'+
    '<div class="sfoot"><button class="cbtn fill" data-do="save">Save</button><button class="cbtn" data-do="redetect">Match by name again</button><span id="savemsg" role="status"></span></div>','b12')+'</div>';
  h+='<div class="bgrid" style="margin-top:14px">'+connPanel()+'</div>';
  h+='<div class="bgrid" style="margin-top:14px">'+panel('Saying “this application needs that one”','',
    '<div class="sbody"><ol class="steps"><li><span>Open the application that <b>needs</b> something, for example <b>Customer Portal</b>.</span></li><li><span>Under <b>Related Work</b>, choose <b>Add link</b> and the link type <b>Predecessor</b>.</span></li><li><span>Pick the application it needs, for example <b>API Gateway</b>, and save.</span></li></ol><div class="diag"><div class="bx">Customer Portal</div><div class="ar"><b>Predecessor</b>“I need this one”</div><div class="bx">API Gateway</div></div><p style="margin:10px 0 0;color:var(--label2);font-size:13.5px">Predecessor means the one I need. IT ATLAS then shows <b style="color:var(--label)">Depends on: API Gateway</b> on Customer Portal and <b style="color:var(--label)">Used by: Customer Portal</b> on API Gateway. Azure DevOps adds the matching Successor itself.</p></div>','b7')+
    panel('Status colours','how each application is rated','<div class="sbody">'+[['Out of support','Vendor status is Out of support, or Infrastructure Risk is Yes'],['Extended support','Vendor status is Extended support'],['Ends within 12 months','Supported, but support ends within 365 days'],['Vendor supported','Third-party, supported, more than 12 months left'],['Not applicable','Developed in-house'],['Not assessed','Type or status is empty']].map(([k,v])=>'<div class="cl"><i style="background:'+(k==='Not assessed'?'var(--silver)':STC[k])+'"></i><span><b>'+(k==='Not applicable'?'In-house':k)+'</b><small>'+v+'</small></span></div>').join('')+'</div>','b5')+'</div>';
  return h;
}
function draw(keepScroll){const y=scrollY;$('#page').innerHTML=view();if(keepScroll)scrollTo(0,y)}
let TYPES_ERR='',FIELDS_ERR='';
async function loadTypes(){
  const proj=DRAFT.project||ctx().project.name;
  TYPES_ERR='';
  try{TYPES=await projectTypes(proj)}catch(e){TYPES=[];TYPES_ERR=e.message}
}
async function loadFields(){
  const proj=DRAFT.project||ctx().project.name;
  FIELDS_ERR='';
  try{FIELDS_LIST=await listFields(proj,DRAFT.wit);AUTO=autoMap(FIELDS_LIST)}catch(e){FIELDS_LIST=[];AUTO={};FIELDS_ERR=e.message}
}
const MISTD=[['std:crit','Criticality'],['std:dev','Development type'],['std:unit','IT Domain'],['std:owner','Owner'],['std:vendor','Vendor']];
function miSel(id,i){
  const cur=(DRAFT.mapinfo||[])[i]||'',known=MISTD.map(x=>x[0]),wi=FIELDS_LIST.filter(f=>!/^(System\.(Title|State|Id|Rev|Watermark|AreaId|NodeName|AreaLevel\d|IterationLevel\d|TeamProject|WorkItemType)|WEF_)/.test(f.referenceName)).map(f=>['wi:'+f.referenceName,f.name]);
  const extra=cur&&!known.includes(cur)&&!wi.some(x=>x[0]===cur)?[[cur,cur.slice(3)]]:[];
  return '<select class="sel" id="'+id+'" aria-label="Box detail '+(i+1)+'"><option value="">'+(i?'Second detail: none':'First detail: none')+'</option>'+MISTD.concat(wi,extra).map(([v,n])=>'<option value="'+esc(v)+'"'+(v===cur?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>';
}
function connPrev(){
  const el=$('#cprev');if(!el)return;const cn=cleanConn(DRAFT.conn),ms=cn.modes,a=ms[0]||{n:'ESB',c:'purple'},b=ms[1]||{n:'Kafka',c:'blue'};
  const ex=[['Comment: '+a.n,{modes:[a],direct:false,unknown:[]}],['Comment: '+a.n+', Direct',{modes:[a],direct:true,unknown:[]}],['Comment: '+a.n+', '+b.n,{modes:[a,b],direct:false,unknown:[]}],['No comment',{modes:[],direct:false,unknown:[]}],['Comment: Unknown',{modes:[],direct:false,unknown:['Unknown']}]];
  el.innerHTML=ex.map(([l,p])=>'<div class="cpr"><span>'+esc(l)+'</span><span>'+(connTag(p,cn)||'<span class="m">no tag</span>')+'</span></div>').join('');
}
function connPanel(){
  const c=DRAFT.conn,sel=(id,v,o)=>'<select class="sel" id="'+id+'" aria-label="'+id+'">'+o.map(([k,t])=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
  const rows=c.modes.map((m,i)=>'<div class="cmr"><input class="tf" data-cm="n:'+i+'" value="'+esc(m.n)+'" maxlength="30" placeholder="Mode, for example ESB" aria-label="Mode name"><input class="tf" data-cm="a:'+i+'" value="'+esc(m.a)+'" maxlength="80" placeholder="Work item ID, for example 1234" aria-label="Application work item ID or name"><select class="sel" data-cm="c:'+i+'" aria-label="Colour">'+Object.entries(CONN_PAL).map(([k,p])=>'<option value="'+k+'"'+(k===m.c?' selected':'')+'>'+p[3]+'</option>').join('')+'</select><button class="cbtn" data-do="cm-rm:'+i+'" aria-label="Remove mode">Remove</button></div>').join('');
  setTimeout(connPrev,0);
  return panel('Connection modes','how a dependency is routed, shown as a tag on the map and lists',
    '<div class="sbody"><p class="bnote">On the application that <b>depends</b> on another, open Related Work, edit the Predecessor link, and type only the mode in its comment, for example <b>ESB</b>. Use a comma for several, for example <b>ESB, Direct</b>. A link with no comment is treated as direct. On the map the tag sits inside the box of the connected application. In the Depends on and Used by lists it follows the name. Text that matches no mode here shows only in those lists, as a warning.</p>'+
    '<div class="cmh"><span>Mode</span><span>Application (work item ID or name, optional)</span><span>Colour</span><span></span></div>'+(rows||'<p class="bnote">No modes yet. Links keep working and show no tag.</p>')+
    '<div class="sfoot" style="border:0;padding:8px 0 0"><button class="cbtn" data-do="cm-add"'+(c.modes.length>=12?' disabled':'')+'>Add mode</button></div></div>'+
    fr('Tag wording','“via ESB”, “ESB” or “Through ESB”.',sel('cstyle',c.style,[['via','via ESB'],['plain','ESB'],['through','Through ESB']]))+
    fr('When there are several','Separator between modes.',sel('csep',c.sep,[['plus','via ESB + Kafka'],['comma','via ESB, Kafka']]))+
    fr('Direct links','When to show “direct” as a tag. Direct is understood when the comment is empty or says Direct.',sel('cdir',c.direct,[['combined','Next to a mode only'],['always','Always'],['never','Never']]))+
    '<div class="sbody"><div class="cmh"><span>Preview</span></div><div id="cprev"></div><p class="bnote">If a mode has an application, that application’s page lists every connection through it and shows a “Connection mode” tag, so you can see the match worked. A work item ID matches exactly; a name matches the application title.</p></div>','b12');
}
async function loadLists(){await loadTypes();await loadFields()}
async function save(){
  const msg=$('#savemsg');msg.textContent='Saving…';
  try{
    const out={project:DRAFT.project,wit:DRAFT.wit,layout:DRAFT.layout,mapinfo:DRAFT.mapinfo,conn:cleanConn(DRAFT.conn),map:DRAFT.map,currency:DRAFT.currency,brand:DRAFT.brand};
    await saveSettings(out);applyBrand(DRAFT.brand);msg.textContent='Saved. Open IT ATLAS again to see the change.';toast('Settings saved.');
  }catch(e){msg.textContent='Could not save: '+e.message}
}
document.addEventListener('click',async e=>{
  const x=e.target.closest('[data-do]');if(!x)return;e.preventDefault();
  const [k,...r]=x.dataset.do.split(':'),v=r.join(':');
  if(k==='accent'){DRAFT.brand.accent=v;applyBrand(DRAFT.brand);draw(1)}
  else if(k==='blogo-rm'){DRAFT.brand.logo='';draw(1)}
  else if(k==='brand-reset'){DRAFT.brand=Object.assign({},DEF_SETTINGS.brand);DRAFT.currency='';applyBrand(DRAFT.brand);draw(1)}
  else if(k==='cm-add'){if(DRAFT.conn.modes.length<12){DRAFT.conn.modes.push({n:'',a:'',c:Object.keys(CONN_PAL)[DRAFT.conn.modes.length%6]});draw(1)}}
  else if(k==='cm-rm'){DRAFT.conn.modes.splice(+v,1);draw(1)}
  else if(k==='redetect'){DRAFT.map={};draw(1)}
  else if(k==='save')save();
});
document.addEventListener('input',e=>{
  if(e.target.id==='bn'){DRAFT.brand.name=e.target.value.slice(0,30)||DEF_SETTINGS.brand.name}
  else if(e.target.id==='bcur'){e.target.value=e.target.value.replace(/[^A-Za-z0-9$€£¥ .\-]/g,'').slice(0,8);DRAFT.currency=e.target.value}
  else if(e.target.id==='bcol'){DRAFT.brand.accent=e.target.value;applyBrand(DRAFT.brand)}
});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.id==='bcol'){draw(1)}
  else if(t.id==='blogo'){const f=t.files[0];if(!f)return;if(f.size>300*1024){toast('That file is over 300 KB.');return}const fr=new FileReader();fr.onload=()=>{const d=String(fr.result);if(!LOGO_RE.test(d)){toast('Use a PNG, JPEG, WebP or SVG file.');return}DRAFT.brand.logo=d;draw(1)};fr.readAsDataURL(f)}
  else if(t.id==='sproj'){DRAFT.project=t.value;DRAFT.map={};await loadTypes();if(TYPES.length&&!TYPES.includes(DRAFT.wit))DRAFT.wit=TYPES.includes('Application CI')?'Application CI':TYPES[0];await loadFields();draw(1)}
  else if(t.id==='mi0'||t.id==='mi1'){const a=[$('#mi0').value,$('#mi1').value].filter(Boolean);DRAFT.mapinfo=a.filter((x,i)=>a.indexOf(x)===i)}
  else if(t.dataset&&t.dataset.cm){const [f,i]=t.dataset.cm.split(':'),m=DRAFT.conn.modes[+i];if(m){if(f==='n')m.n=t.value.replace(/[,;+\/\\<>"'&]/g,'').slice(0,30);else if(f==='a')m.a=t.value.slice(0,80);else if(f==='c'&&CONN_PAL[t.value])m.c=t.value}connPrev()}
  else if(t.id==='cstyle'||t.id==='csep'||t.id==='cdir'){DRAFT.conn[t.id==='cstyle'?'style':t.id==='csep'?'sep':'direct']=t.value;connPrev()}
  else if(t.id==='slay'){DRAFT.layout=t.value==='standard'?'standard':'form'}
  else if(t.id==='swit'){DRAFT.wit=t.value;DRAFT.map={};await loadFields();draw(1)}
  else if(t.dataset.map){DRAFT.map[t.dataset.map]=t.value;draw(1)}
});
async function bootSettings(){
  S=await loadSettings();CURRENCY=S.currency;applyBrand(S.brand);
  const perm=await isProjectAdmin();
  if(perm==='no'){
    $('#page').innerHTML=pageHead('Project settings','IT ATLAS')+'<section class="bp"><div class="denied">'+ic('gear')+'<b>You need administrator access</b><p>IT ATLAS settings are available to Project Administrators and members of the Project Administrators or Project Collection Administrators groups. Ask a project administrator to change them.</p></div></section>';
    return;
  }
  DRAFT=JSON.parse(JSON.stringify(S));
  const [pl]=await Promise.all([api('_apis/projects?$top=500&api-version=6.0').catch(()=>({value:[]}))]);
  PROJECTS=(pl.value||[]).map(p=>p.name).sort((a,b)=>a.localeCompare(b));if(!PROJECTS.length)PROJECTS=[ctx().project.name];
  await loadLists();
  draw();
  if(perm==='unknown')toast('Could not confirm your permissions. Changes are still limited to what your account can do.');
}
VSS.init({explicitNotifyLoaded:true,usePlatformStyles:false,applyTheme:false});
VSS.ready(()=>{bootSettings().then(()=>VSS.notifyLoadSucceeded()).catch(e=>{$('#page').innerHTML='<section class="bp"><div class="denied"><b>Could not open settings</b><p>'+esc(e.message)+'</p></div></section>';VSS.notifyLoadFailed(e)})});
