/* IT ATLAS user interface. Read only. */
/* ================= Apple HIG style UI layer ================= */
/* tiny observable store: views subscribe, actions only call set() */
const Store=(()=>{let s={q:'',type:'',mdir:'both',mdepth:3,mlinks:null,zoom:'fit'},subs=new Set();return {get:()=>s,set:p=>{s=Object.assign({},s,p);subs.forEach(f=>f(s))},sub:f=>subs.add(f)}})();
let FILTER=null;
const gl=(n,col)=>'<span class="g" style="background:'+col+'">'+ic(n)+'</span>';
const STP={'Out of support':'r','Extended support':'o','Ends within 12 months':'y','Vendor supported':'g','Not applicable':'n','Not assessed':'n'};
const STI={'Out of support':'xmark','Extended support':'clock','Ends within 12 months':'cal','Vendor supported':'check','Not applicable':'minus','Not assessed':'minus'};
const pillS=a=>'<span class="pill '+STP[support(a)]+'">'+esc(support(a))+'</span>';
const pillC=a=>'<span class="pill '+(isCrit(a)?'r':'n')+'">'+esc(a.crit||'Not set')+'</span>';
const pillT=a=>'<span class="pill n">'+esc(a.dev)+'</span>';
const SUPS=['Out of support','Extended support','Ends within 12 months','Vendor supported'];
const countBy=f=>APPS.filter(f).length;
const supCount=s=>countBy(a=>support(a)===s);
function row(o){return '<button class="row tap'+(o.glyph?'':' ng')+'" data-do="'+esc(o.d)+'">'+(o.glyph||'')+'<span class="t"><b>'+esc(o.t)+'</b>'+(o.s?'<small>'+esc(o.s)+'</small>':'')+'</span>'+(o.r||'')+ic('chev','ch')+'</button>'}
/* ---------- EOS buckets: ended, the next four quarters, later, no date (relative to today) ---------- */
const TQ=Math.floor(TODAY.getUTCMonth()/3),TY=TODAY.getUTCFullYear();
const QLAB=i=>'Q'+(((TQ+i)%4)+1)+' '+(TY+Math.floor((TQ+i)/4));
const BUCK=[['ended','Already ended','var(--red)'],['q0',QLAB(0),'var(--orange)'],['q1',QLAB(1),'var(--orange)'],['q2',QLAB(2),'var(--orange)'],['q3',QLAB(3),'var(--orange)'],['later','Later','var(--green)'],['none','No date','var(--purple)']];
function bucket(a){if(a.dev!=='Third-party')return null;if(!a.eos)return 'none';const d=days(a.eos);if(d<0)return 'ended';const y=+a.eos.slice(0,4),m=+a.eos.slice(5,7),k=(y-TY)*4+Math.floor((m-1)/3)-TQ;return k<=3?'q'+k:'later'}
/* ---------- Overview ---------- */
const cell=a=>'<td>'+pillS(a)+'</td>';
/* ---------- Applications ---------- */
const LV=['Critical','High','Medium','Low'];
const MXC=[['Out of support','var(--red)',a=>support(a)==='Out of support'],['Extended support','var(--orange)',a=>support(a)==='Extended support'],['Ends within 12 months','var(--yellow)',a=>support(a)==='Ends within 12 months'],['Vendor supported','var(--green)',a=>support(a)==='Vendor supported'],['In-house','var(--gray)',a=>support(a)==='Not applicable'],['Not assessed','var(--silver)',a=>support(a)==='Not assessed']];
const lvOf=a=>a.crit||'Not rated';
const lvRows=()=>LV.concat(APPS.some(a=>!a.crit)?['Not rated']:[]);
function mxPanelHTML(){
  const sel=(Store.get().mxSel||'').split(':').map(Number),cells=[];
  lvRows().forEach((lv,ri)=>MXC.forEach((c,ci)=>cells.push({ri,ci,l:APPS.filter(a=>lvOf(a)===lv&&c[2](a))})));
  const mx=Math.max(...cells.map(c=>c.l.length),1);
  let cur=cells.find(c=>c.ri===sel[0]&&c.ci===sel[1]);if(!cur)cur=cells.find(c=>c.l.length&&c.ci<3)||cells[0];
  const colT=MXC.map((c,ci)=>cells.filter(x=>x.ci===ci).reduce((s,x)=>s+x.l.length,0));
  const m='<div class="mx2"><div></div>'+MXC.map((c,ci)=>'<div class="mh2"><span class="d" style="background:'+c[1]+'"></span>'+c[0]+'<b>'+colT[ci]+'</b></div>').join('')+
    lvRows().map((lv,ri)=>{const rt=cells.filter(x=>x.ri===ri).reduce((s,x)=>s+x.l.length,0);return '<div class="mr2"><b>'+lv+'</b><span>'+rt+' apps</span></div>'+cells.filter(x=>x.ri===ri).map(x=>{const col=MXC[x.ci][1],t=x.l.length?Math.round(10+55*x.l.length/mx):0,on=x===cur;return '<button class="mc2'+(on?' on':'')+(x.l.length?'':' z')+'" data-do="mxs:'+x.ri+':'+x.ci+'" style="background:'+(x.l.length?'color-mix(in srgb,'+col+' '+t+'%,var(--card))':'transparent')+'" aria-pressed="'+on+'" aria-label="'+lv+', '+MXC[x.ci][0]+': '+x.l.length+'">'+x.l.length+'</button>'}).join('')}).join('')+'</div>';
  const list=cur.l.slice().sort((a,b)=>priority(b)-priority(a)),sh=list.slice(0,6);
  const d='<div class="mdet"><div class="mdh"><span class="d" style="background:'+MXC[cur.ci][1]+'"></span><b>'+lvRows()[cur.ri]+' · '+MXC[cur.ci][0]+'</b><span>'+list.length+(list.length===1?' application':' applications')+'</span><span class="spacer"></span>'+(list.length?'<button class="lnk" data-do="mxl:'+cur.ri+':'+cur.ci+'">Open all '+list.length+'</button>':'')+'</div>'+(sh.length?'<div class="mdl">'+sh.map(a=>'<button class="mdi" data-do="app:'+a.slug+'"><b>'+esc(a.name)+'</b><small>'+esc(a.unit)+' · '+esc(why(a)[0]||support(a))+'</small></button>').join('')+(list.length>6?'<button class="mdi more" data-do="mxl:'+cur.ri+':'+cur.ci+'"><b>+'+(list.length-6)+' more</b><small>Open the full list</small></button>':'')+'</div>':'<p class="bnote" style="padding:12px 0 0">Nothing in this cell.</p>')+'</div>';
  return m+d;
}
function drawMx(){const e=$('#mxpanel');if(e)e.innerHTML=mxPanelHTML()}
/* ---------- columns: pick standard columns and any work item field (saved in this browser, per project) ---------- */
const STDCOLS=[['unit','IT Domain'],['owner','Owner'],['crit','Criticality'],['dev','Type'],['used','Used by']];
const colKey=()=>{try{return 'it-atlas-columns-'+ctx().project.id}catch(e){return 'it-atlas-columns'}};
function loadCols(){const d={std:STDCOLS.map(c=>c[0]),wi:[]};try{const v=JSON.parse(localStorage.getItem(colKey())||'null');if(v&&Array.isArray(v.std)&&Array.isArray(v.wi))return {std:v.std.filter(k=>STDCOLS.some(c=>c[0]===k)),wi:v.wi.filter(x=>typeof x==='string').slice(0,12)}}catch(e){}return d}
let COLS=null,COLQ='',COLOPEN=false;
const saveCols=()=>{try{localStorage.setItem(colKey(),JSON.stringify(COLS))}catch(e){}};
const NOISE=/^(System\.(Rev|Watermark|AuthorizedDate|RevisedDate|PersonId|AuthorizedAs|NodeName|AreaId|IterationId|TeamProject|CommentCount|BoardColumnDone|IsDeleted|ExternalLinkCount|HyperLinkCount|AttachedFileCount|RelatedLinkCount|RemoteLinkCount|History|Links|AreaLevel\d|IterationLevel\d|WorkItemType)|Kanban|WEF_)/;
function catalogMap(){const m=new Map();FIELDS_FOUND.forEach(f=>m.set(f.referenceName,f.name));APPS.forEach(a=>Object.keys(a.raw||{}).forEach(k=>{if(!m.has(k))m.set(k,k.split('.').pop())}));return m}
function catalog(){return [...catalogMap().entries()].filter(([r])=>!NOISE.test(r)&&!/^WEF_/.test(r.split('.').pop())).map(([ref,name])=>({ref,name})).sort((a,b)=>a.name.localeCompare(b.name))}
function rawCell(a,ref){
  const v=(a.raw||{})[ref];if(v==null||v==='')return '';
  if(typeof v==='boolean')return v?'Yes':'No';
  if(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(v))return fd(dt(v));
  if(typeof v==='number')return String(v);
  return txt(v);
}
const colButton=()=>{if(!COLS)COLS=loadCols();return '<span class="colwrap"><button class="cbtn" type="button" data-colbtn="toggle" aria-haspopup="dialog" aria-expanded="'+COLOPEN+'">Columns'+(COLS.wi.length?' ('+COLS.wi.length+' added)':'')+'</button><div class="colpop" id="colpop" role="dialog" aria-label="Choose columns"'+(COLOPEN?'':' hidden')+'>'+colPanel()+'</div></span>'};
function colPanel(){
  if(!COLS)COLS=loadCols();
  const q=COLQ.trim().toLowerCase(),box=(k,label,on,sub)=>'<label class="colrow"><input type="checkbox" data-col="'+esc(k)+'"'+(on?' checked':'')+'><span>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></label>';
  const std=STDCOLS.filter(c=>!q||c[1].toLowerCase().includes(q)).map(c=>box('std:'+c[0],c[1],COLS.std.includes(c[0]))).join('');
  const fl=catalog().filter(f=>!q||f.name.toLowerCase().includes(q)||f.ref.toLowerCase().includes(q)),shown=fl.slice(0,80);
  return '<div class="colh"><input type="search" id="colq" placeholder="Search work item fields" value="'+esc(COLQ)+'" aria-label="Search fields"></div><div class="colbody">'+(std?'<div class="colg">Standard</div>'+std:'')+'<div class="colg">Work item fields</div>'+(shown.map(f=>box('wi:'+f.ref,f.name,COLS.wi.includes(f.ref),f.ref)).join('')||'<p class="colnone">No field matches.</p>')+(fl.length>80?'<p class="colnone">'+(fl.length-80)+' more. Keep typing to narrow the list.</p>':'')+'</div><div class="colf"><button class="lnk" type="button" data-colbtn="reset">Reset to default</button><button class="cbtn fill" type="button" data-colbtn="close">Done</button></div>';
}
function listRows(){
  const s=Store.get(),sf=scopeFn();
  const rows=APPS.filter(sf).filter(FILTER?FILTER.fn:()=>true).filter(a=>(!s.type||a.dev===s.type)&&(!s.q||[a.name,a.vendor,a.owner,a.unit].join(' ').toLowerCase().includes(s.q.toLowerCase()))).sort((a,b)=>priority(b)-priority(a));
  const cat=catalogMap(),std=STDCOLS.filter(c=>COLS.std.includes(c[0])),wi=COLS.wi;
  const stdCell={unit:a=>'<td>'+esc(a.unit)+'</td>',owner:a=>'<td class="m">'+esc(a.owner)+'</td>',crit:a=>'<td>'+pillC(a)+'</td>',dev:a=>'<td class="m">'+esc(a.dev||'—')+'</td>',used:a=>'<td class="num">'+(usedBy(a).length?'<span class="up">'+usedBy(a).length+'</span>':'<span class="m">—</span>')+'</td>'};
  const head='<th>Support</th><th>Application</th>'+std.map(c=>'<th'+(c[0]==='used'?' class="num"':'')+'>'+c[1]+'</th>').join('')+wi.map(r=>'<th>'+esc(cat.get(r)||r.split('.').pop())+'</th>').join('')+'<th></th>';
  return {rows,html:rows.length?'<div class="tablewrap"><table class="bt"><thead><tr>'+head+'</tr></thead><tbody>'+rows.map(a=>'<tr class="clk" data-do="app:'+a.slug+'" tabindex="0"><td>'+RPILL(a)+'</td><td><b>'+esc(a.name)+'</b>'+(FILTER&&why(a)[0]?'<small class="sb">'+esc(why(a)[0])+'</small>':a.vendor?'<small class="sb">'+esc(a.vendor)+'</small>':'')+'</td>'+std.map(c=>stdCell[c[0]](a)).join('')+wi.map(r=>'<td class="m">'+esc(rawCell(a,r)||'—')+'</td>').join('')+'<td class="chc">'+ic('chev','ch')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="bnote" style="padding:24px 18px">Nothing matches.</p>'};
}
function drawList(){const r=listRows(),tot=APPS.filter(scopeFn()).filter(FILTER?FILTER.fn:()=>true).length;$('#lcount').textContent=r.rows.length+' of '+tot;$('#list').innerHTML=r.html}
function vApps(){
  const s=Store.get();
  return pageHead(esc(FILTER?FILTER.title:'Applications'),esc(FILTER?FILTER.sub:'Every application, worst first. Select one to open it.'),colButton()+'<button class="cbtn" data-do="csv:list">Export CSV</button>',FILTER?'<button class="crumbs" data-do="go:#overview">'+ic('back')+'Overview</button>':'')+filterBar()+
  '<section class="bp"><div class="bph"><label class="search">'+ic('search')+'<input id="q" type="search" placeholder="Search name, vendor, owner" value="'+esc(s.q)+'" aria-label="Search"></label><div class="seg" role="group" aria-label="Type">'+[['','All'],['Third-party','Third-party'],['In-house','In-house']].map(([v,l])=>'<button data-do="type:'+v+'" class="'+(s.type===v?'on':'')+'">'+l+'</button>').join('')+'</div><span class="spacer"></span><span id="lcount" style="color:var(--label2);font-size:13px"></span></div><div id="list"></div></section>';
}
const kvr=(k,v)=>'<div class="kvr"><span>'+k+'</span><b>'+v+'</b></div>';
/* ---------- Application page driven by the work item form ---------- */
const FORM_SKIP=new Set(['System.AssignedTo','System.Title','System.State','System.Reason','System.AreaPath','System.IterationPath','System.History','System.Id','System.WorkItemType','System.Rev','System.CreatedDate','System.ChangedDate','System.CreatedBy','System.ChangedBy','System.CommentCount','System.BoardColumn','System.BoardColumnDone','System.Watermark']);
const LONGT=new Set(['html','plainText','history']);
function ftypeOf(ref,v){const m=FMETA[ref]&&FMETA[ref].type;if(m)return m;if(typeof v==='boolean')return 'boolean';if(typeof v==='number')return Number.isInteger(v)?'integer':'double';if(v&&typeof v==='object')return 'identity';if(typeof v==='string'){if(/^\d{4}-\d{2}-\d{2}T/.test(v))return 'dateTime';if(/<[a-z][\s\S]*>/i.test(v))return 'html'}return 'string'}
function fieldValueHTML(a,ref){
  const v=(a.raw||{})[ref],nv='<span class="nv">Not set</span>';
  if(v==null||v==='')return nv;
  const t=ftypeOf(ref,v);
  if(ref===MAP.opex){const n=num(v);return n===''?nv:money(n)}
  if(ref===MAP.crit){const c=nCrit(v);return '<span class="pill '+(c==='Critical'?'r':'n')+'">'+esc(txt(v))+'</span>'}
  if(ref===MAP.infra){return yes(txt(v))?'<span class="pill r">Yes</span>':'No'}
  if(t==='dateTime'){const d=dt(v);if(!d)return esc(txt(v));return esc(fd(d))+(ref===MAP.eos&&days(d)<0?' · '+Math.abs(days(d))+' days ago':'')+(ref===MAP.recert&&days(d)<0?' · overdue':'')}
  if(t==='boolean')return v?'Yes':'No';
  if(t==='integer'||t==='double'||typeof v==='number')return esc(Number(v).toLocaleString('en-US'));
  if(t==='identity')return esc(typeof v==='object'?txt(v):String(v).replace(/\s*<[^>]*>\s*$/,''));
  if(LONGT.has(t))return '<span class="lt">'+esc(plain(v))+'</span>';
  return esc(txt(v));
}
function formGroupsHTML(a){
  const label=(c)=>c.label||(FMETA[c.ref]&&FMETA[c.ref].name)||c.ref.split('.').pop();
  const isLong=c=>LONGT.has((FMETA[c.ref]||{}).type)||/Html/i.test(c.type)||LONGT.has(ftypeOf(c.ref,(a.raw||{})[c.ref]));
  const gs=FORM.map(g=>({g,rows:g.controls.filter(c=>!FORM_SKIP.has(c.ref)&&!/^WEF_/.test(c.ref.split('.').pop()))})).filter(x=>x.rows.length);
  const pages=[...new Set(gs.map(x=>x.g.page))];
  const render=(x,cls)=>panel(esc(x.g.label||x.g.page||'Details'),pages.length>1&&x.g.label&&x.g.page&&x.g.page!==pages[0]?esc(x.g.page):'',x.rows.map(c=>kvr(esc(label(c)),fieldValueHTML(a,c.ref))).join(''),cls||'');
  const flow=[],wide=[];
  gs.forEach(x=>{if(x.rows.every(isLong))wide.push(x);else flow.push(x)});
  /* Keep the form's order and cut it into 3, 2 or 1 columns of near equal height, so cards line up with no empty space inside them.
     Three columns are used only when no card would need to stretch by more than half a row. */
  const wt=x=>1.2+x.rows.reduce((q,c)=>q+(isLong(c)?3:1),0),n=flow.length,pre=[0];
  flow.forEach(x=>pre.push(pre[pre.length-1]+wt(x)));
  const split=cuts=>{const b=[0].concat(cuts,[n]),h=[];for(let k=0;k<b.length-1;k++)h.push(pre[b[k+1]]-pre[b[k]]);const mx=Math.max(...h);return {b,mx,stretch:mx/Math.min(...h)}};
  const tryK=K=>{let best=null;const take=c=>{const r=split(c);if(!best||r.stretch<best.stretch-1e-9||(Math.abs(r.stretch-best.stretch)<1e-9&&r.mx<best.mx))best=r};
    if(K===1)take([]);else if(K===2)for(let a=1;a<n;a++)take([a]);else for(let a=1;a<n-1;a++)for(let c=a+1;c<n;c++)take([a,c]);return best};
  let pick=null;for(const K of [3,2,1]){if(K>n)continue;const r=tryK(K);if(r&&(r.stretch<=1.5||K===1)){pick=r;break}}
  const cols=[];if(pick)for(let k=0;k<pick.b.length-1;k++)cols.push(flow.slice(pick.b[k],pick.b[k+1]));
  const K=cols.length;
  const span=K===3?'b4':K===2?'b6':'b12';
  const card=x=>render(x,'').replace('<section class="bp','<section style="flex-grow:'+x.rows.length+'" class="bp');
  return cols.filter(c=>c.length).map(c=>'<div class="'+span+' acol">'+c.map(card).join('')+'</div>').join('')+wide.map(x=>render(x,'b12 txt')).join('');
}
function vApp(a){
  const ub=usedBy(a),dp=dependsOn(a),wr=why(a);
  const tbl=(l,dir)=>l.length?'<table class="bt lk"><tbody>'+l.map(b=>'<tr class="clk" data-do="app:'+b.slug+'" tabindex="0"><td>'+RPILL(b)+'</td><td><b>'+esc(b.name)+'</b>'+(dir==='dep'?linkTag(a.id,b.id):linkTag(b.id,a.id))+'<small class="sb">'+esc(b.unit)+'</small></td><td>'+pillC(b)+'</td><td class="chc">'+ic('chev','ch')+'</td></tr>').join('')+'</tbody></table>':null;
  let h=pageHead(esc(a.name),esc(a.unit)+(a.owner?' · Owner '+esc(a.owner):'')+(a.vendor?' · '+esc(a.vendor):''),'<button class="cbtn fill" data-do="map:'+a.slug+'">'+ic('graph')+'Dependencies</button>','<button class="crumbs" data-do="back">'+ic('back')+'Applications</button>');
  const cmode=connMode(a);
  h+='<div class="chipsrow">'+RPILL(a)+pillC(a)+pillT(a)+(cmode?'<span class="ctag" style="margin:0;color:'+CONN_PAL[cmode.c][0]+';background:'+CONN_PAL[cmode.c][1]+';border-color:'+CONN_PAL[cmode.c][2]+'" title="Connections through this application are listed below">Connection mode: '+esc(cmode.n)+'</span>':'')+'</div>';
  h+=wr.length?'<div class="banner"><span class="tint-r">'+ic('warn')+'</span><div><b>Needs attention</b>'+wr.map(x=>'<div>'+esc(x)+'</div>').join('')+'</div></div>':'<div class="banner ok"><span class="tint-g">'+ic('check')+'</span><div><b>No issues found</b><div>Support, risk acceptance and recertification all look fine.</div></div></div>';
  h+='<div class="bk">'+[[dp.length,'Depends on','Applications it needs'],[ub.length,'Used by','Applications that need it'],[depSys(a),'Affected if it fails','Direct and indirect'],[depCrit(a),'Critical among them','Rated Critical']].map(([n,l,s])=>'<div class="bkc"><b>'+n+'</b><span>'+l+'</span><small>'+s+'</small></div>').join('')+'</div>';
  const x=a,nv='<span class="nv">Not set</span>',V=(v)=>v||v===0?esc(String(v)):nv,dyn=!!(FORM&&SET&&SET.layout!=='standard');
  const grp=(t,rows,cls)=>panel(t,'',rows.map(([k,v,raw])=>kvr(k,raw?v:V(v))).join(''),'');
  const cur=
   '<div class="b4 acol">'+grp('Application identification',[['Application code',x.code],['Environment',x.env],['Application version',a.ver],['Development type',a.dev==='Not classified'?'':a.dev],['Application vendor',a.vendor]])+grp('Application lifecycle and supportability',[['Lifecycle status',x.life],['Current version',a.cur],['Latest version (vendor)',a.latest],['No. of versions behind',a.dev==='Third-party'?a.behind:''],['Vendor support status',a.vs],['End of support (EOS) date',a.eos?fd(a.eos)+(days(a.eos)<0?' · '+Math.abs(days(a.eos))+' days ago':''):''],['End of life (EOL) date',a.eol?fd(a.eol):'']])+'</div>'+
   '<div class="b4 acol">'+grp('Ownership and support',[['Application owner',a.owner],['Business owner',x.bowner],['Support group',x.sg],['L2 resolver group',x.l2],['L3 resolver group',x.l3],['Support coverage mode',x.cov]])+grp('Technology risk',[['Technology risk level',x.trl],['Risk treatment',x.rt],['Risk acceptance status',raExpired(a)?'Expired':a.ra],['Risk acceptance expiry',a.raExp?fd(a.raExp):''],['Infrastructure risk',a.infra?'<span class="pill r">Yes</span>':'No',1]].concat(a.infra?[['Infrastructure risk notes',a.infraNote]]:[]))+'</div>'+
   '<div class="b4 acol">'+grp('Business criticality and resilience',[['Business criticality',a.crit||a.critRaw],['Justification',x.just]])+grp('Financial management',[['Opex cost',a.opex===''?'':money(a.opex)]])+grp('Governance and data quality',[['Data acceptance status (CI)',x.das],['Recertification frequency',x.rf],['Next recertification',a.recert?fd(a.recert)+(recertLate(a)?' · overdue':''):''],['Recertification status',recertLate(a)?'Overdue':x.rs]],'')+'</div>'+
   panel('Description and technology stack','',kvr('Description',x.desc?esc(x.desc):nv)+kvr('Technology stack',x.stack?esc(x.stack):nv),'b12 txt');
  h+='<div class="bgrid">'+(dyn?formGroupsHTML(a):cur)+
   connPanel(a)+panel('Depends on',dp.length+(dp.length===1?' application':' applications'),tbl(dp,'dep')||'<p class="bnote" style="padding:16px 18px">Does not depend on another application.</p>','b12')+
   panel('Used by',ub.length+(ub.length===1?' application':' applications'),tbl(ub,'used')||'<p class="bnote" style="padding:16px 18px">No other application depends on it.</p>','b12')+'</div>';
  return h;
}

const SCOPE0={st:'',ty:'',un:'',cr:''};
const scope=()=>Object.assign({},SCOPE0,Store.get().sc||{});
const scopeOn=()=>Object.values(scope()).some(Boolean);
const scopeFn=()=>{const s=scope();return a=>(!s.st||support(a)===s.st)&&(!s.ty||a.dev===s.ty)&&(!s.un||a.unit===s.un)&&(!s.cr||a.crit===s.cr)};
function openList(title,sub,fn){const sf=scopeFn();FILTER={title,sub,fn:a=>sf(a)&&fn(a)};Store.set({q:'',type:''});if(location.hash==='#apps')route();else go('#apps')}
const sel=(id,label,opts,val)=>'<label class="fchip'+(val?' on':'')+'"><span>'+label+'</span><select id="'+id+'" aria-label="'+label+'"><option value="">All</option>'+opts.map(o=>'<option'+(o===val?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>'+ic('chev','cv')+'</label>';
function filterBar(){
  const s=scope(),all=window.__ALL||APPS;
  return '<div class="fbar"><span class="fl">Filters</span>'+sel('sc-st','Support',['Out of support','Extended support','Ends within 12 months','Vendor supported','Not applicable','Not assessed'],s.st)+sel('sc-ty','Type',['Third-party','In-house','Not classified'],s.ty)+sel('sc-un','IT Domain',[...new Set(all.map(a=>a.unit))].sort(),s.un)+sel('sc-cr','Criticality',LV,s.cr)+(scopeOn()?'<button class="fclear" data-do="scclear">Clear filters</button>':'')+'</div>';
}
/* run a view on the filtered set of applications, then put the full set back */
function withScope(fn){
  const base=APPS.slice();window.__ALL=base;
  if(scopeOn()){const f=scopeFn(),k=base.filter(f);APPS.length=0;k.forEach(a=>APPS.push(a))}
  try{return fn()}finally{APPS.length=0;base.forEach(a=>APPS.push(a));window.__ALL=null}
}
const kcard=(s,label,col,n,tot,cap)=>'<button class="kc" data-do="sup:'+s+'"><div class="kt"><span class="ki" style="background:'+col+'">'+ic(STI[s])+'</span><b>'+n+'</b></div><span class="kl">'+label+'</span><small>'+(tot?Math.round(n/tot*100):0)+'% of '+cap+' · '+countBy(a=>support(a)===s&&isCrit(a))+' critical</small><i class="kbar"><u style="width:'+(tot?n/tot*100:0)+'%;background:'+col+'"></u></i></button>';
const RPILL=a=>{const r=rag(a),m={r:['r','xmark','At risk'],a:['o','clock','Watch'],g:['g','check','OK'],y:['n','minus','n/a']}[r];return '<span class="sp '+m[0]+'">'+ic(m[1])+(support(a)==='Not applicable'?'In-house':support(a))+'</span>'};
function vOverview(){return '<div class="rag">'+'<div class="top"><div><h1 class="large" id="lt">Executive overview</h1><p class="subt" style="margin:2px 0 0">Where the portfolio stands today and where you need to step in</p></div></div>'+withScope(overviewBody)+'</div>'}
function overviewBody(){
  const all=window.__ALL||APPS,n=APPS.length,N=n||1;
  const need=countBy(a=>['Out of support','Extended support','Ends within 12 months'].includes(support(a))),health=Math.round((n-need)/N*100),crit=countBy(isCrit);
  const R=78,C=2*Math.PI*R,segs=SUPS.concat(['Not applicable','Not assessed']).map(s=>({s,n:supCount(s),c:s==='Not assessed'?'var(--silver)':STC[s]}));
  const SW=24,GP=3;let off=0;const arcs=segs.filter(g=>g.n>0).map(g=>{const len=g.n/N*C,o=off;off+=len;return '<circle r="'+R+'" cx="100" cy="100" fill="none" stroke="'+g.c+'" stroke-width="'+SW+'" stroke-dasharray="0 '+C+'" data-d="'+Math.max(len-GP,1)+' '+C+'" stroke-dashoffset="'+(-(o+GP/2))+'"/>'}).join('');
  const top=APPS.filter(a=>priority(a)>=60).sort((a,b)=>priority(b)-priority(a)),dep=APPS.filter(a=>depSys(a)>0).sort((a,b)=>depSys(b)-depSys(a)).slice(0,5),mxd=Math.max(...dep.map(depSys),1);
  const bs=BUCK.map(([id,l,c])=>({id,l,n:countBy(a=>bucket(a)===id),c:id==='none'?'var(--gray)':c})),mx=Math.max(...bs.map(b=>b.n),1);
  const ex=APPS.filter(exposed),valid=ex.filter(hasRA).length,soon=ex.filter(raSoon).length,exp=ex.filter(raExpired).length,none=ex.filter(a=>a.ra!=='Approved').length,cov=ex.length?Math.round(valid/ex.length*100):100;
  const gb=Store.get().grpBy||'unit',gkey={unit:a=>a.unit,owner:a=>a.owner,dev:a=>a.dev||'Not classified'}[gb];
  const groups=[...new Set(APPS.map(gkey))].map(k=>{const l=APPS.filter(a=>gkey(a)===k),c={r:0,a:0,g:0,y:0};l.forEach(a=>c[rag(a)]++);return {k,l,c}}).sort((x,y)=>(y.c.r/y.l.length)-(x.c.r/x.l.length)||y.l.length-x.l.length).slice(0,8);
  const gov=[['rec','Recertification overdue'],['nd','End date missing'],['inf','Infrastructure risk flagged']].filter(g=>CARDS.find(c=>c.id===g[0]));
  const orph=APPS.filter(a=>!a.deps.length&&!a.used.length);
  let h=filterBar();
  h+='<div class="kgrid"><section class="hero3"><div class="h3t">Application governance score</div><div class="h3n"><b data-count="'+health+'">0</b><span>%</span></div><div class="h3s">'+(n-need)+' of '+n+' Application CIs compliant with lifecycle policy</div><div class="h3m">'+[['Lifecycle compliance',health],['Risk acceptance coverage',cov],['Recertification current',Math.round((n-APPS.filter(recertLate).length)/N*100)]].map(m=>'<div><span>'+m[0]+'</span><em>'+m[1]+'%</em><i><u style="width:'+m[1]+'%"></u></i></div>').join('')+'</div><div class="h3f"><div><b>'+n+'</b><span>Total CIs</span></div><div><b>'+APPS.filter(a=>a.dev==='Third-party').length+'</b><span>Vendor</span></div><div><b>'+APPS.filter(a=>a.dev==='In-house').length+'</b><span>In-house</span></div><div><b>'+need+'</b><span>Actions due</span></div></div></section>'+
    kcard('Out of support','Out of support','var(--red)',supCount('Out of support'),n,'applications')+kcard('Extended support','Extended support','var(--orange)',supCount('Extended support'),n,'applications')+kcard('Ends within 12 months','Ends within 12 months','var(--yellow)',supCount('Ends within 12 months'),n,'applications')+kcard('Vendor supported','Vendor supported','var(--green)',supCount('Vendor supported'),n,'applications')+kcard('Not applicable','In-house','var(--gray)',supCount('Not applicable'),n,'applications')+kcard('Not assessed','Not assessed','var(--silver)',supCount('Not assessed'),n,'applications')+'</div>';
  h+='<div class="bgrid x1"><section class="bp b8"><div class="bph"><b>Needs your attention</b><span>highest priority first</span><span class="spacer"></span><button class="lnk" data-do="card:oos">View all '+top.length+'</button></div><table class="bt"><thead><tr><th>Support</th><th>Application</th><th>Criticality</th><th>Why</th><th class="num">Used by</th></tr></thead><tbody>'+(top.slice(0,8).map(a=>'<tr class="clk" data-do="app:'+a.slug+'" tabindex="0"><td>'+RPILL(a)+'</td><td><b>'+esc(a.name)+'</b><small class="sb">'+esc(a.unit)+'</small></td><td>'+pillC(a)+'</td><td class="m why">'+esc(why(a)[0]||'')+'</td><td class="num">'+(depSys(a)?'<span class="up">'+depSys(a)+'</span>':'<span class="m">—</span>')+'</td></tr>').join('')||'<tr><td colspan="5" class="m" style="padding:22px">Nothing needs a decision in this view.</td></tr>')+'</tbody></table></section>';
  h+='<div class="b4 stk"><section class="bp"><div class="bph"><b>Blast radius</b><span>applications affected if it fails</span><span class="spacer"></span><button class="lnk" data-do="go:#map">Open map</button></div><div class="hb">'+(dep.map(a=>'<button class="hrow br" data-do="app:'+a.slug+'"><span>'+esc(a.name)+'</span><span class="trk"><i style="width:'+(depSys(a)/mxd*100)+'%;background:'+STC[support(a)]+'"></i></span><b>'+depSys(a)+'</b><small>'+depCrit(a)+' critical</small></button>').join('')||'<p class="bnote" style="padding:12px 0">No recorded dependencies in this view.</p>')+'</div></section>';
  h+='<section class="bp"><div class="bph"><b>Governance</b><span>things to tidy up</span></div><div class="lst fill" style="padding:4px 10px">'+gov.map(([id,l])=>row({d:'card:'+id,t:l,r:'<span class="v">'+countBy(CARDS.find(c=>c.id===id).f)+'</span>'})).join('')+'<button class="row tap ng" data-do="orph"><span class="t"><b>No dependencies recorded</b><small>Neither depends on nor used by</small></span><span class="v">'+orph.length+'</span>'+ic('chev','ch')+'</button></div></section></div></div>';
  h+='<div class="bgrid x2"><section class="bp b7"><div class="bph"><b>Risk matrix</b><span>criticality by support status · select a cell to see what is in it</span></div><div id="mxpanel" class="mxp">'+mxPanelHTML()+'</div></section><section class="bp b5"><div class="bph"><b>When vendor support ends</b><span>third-party applications</span></div><div class="bcols">'+bs.map(b=>'<button class="bc" data-do="eos:'+b.id+'" aria-label="'+b.l+': '+b.n+'"><b>'+b.n+'</b><span class="bw"><i class="bar" style="background:'+b.c+'" data-h="'+Math.round(b.n/mx*100)+'"></i></span><span class="bl">'+b.l+'</span></button>').join('')+'</div></section></div>';
  return h;
}

const RAGC={r:'var(--red)',a:'var(--orange)',g:'var(--green)',y:'var(--gray)'},RAGN={r:'Red',a:'Amber',g:'Green',y:'Grey'};
/* ---------- Portfolio view (same structure as the Excel-driven dashboard) ---------- */
function vPortfolio(){
  const s=Store.get(),by=s.pvBy||'unit',so=s.pvSort||'risk',sc=s.pvScope||'all';
  return '<div class="top"><div><h1 class="large" id="lt">Portfolio view</h1><p class="subt" style="margin:2px 0 0">Red / Amber / Green / Grey position of every application, grouped by IT Domain or owner. Select a group to see its applications.</p></div><span class="spacer"></span><button class="cbtn" data-do="csv:pv">Export CSV</button></div><section class="bp pvp"><div class="pv-top"><div class="seg" role="group" aria-label="Group by"><button data-do="pvby:unit" class="'+(by==='unit'?'on':'')+'">By IT Domain</button><button data-do="pvby:owner" class="'+(by==='owner'?'on':'')+'">By owner</button></div><label class="fchip"><span>Sort</span><select id="pv-sort" aria-label="Sort groups">'+[['risk','Highest risk first'],['total','Most applications'],['name','A–Z']].map(([k,l])=>'<option value="'+k+'"'+(so===k?' selected':'')+'>'+l+'</option>').join('')+'</select>'+ic('chev','cv')+'</label><label class="fchip"><span>Scope</span><select id="pv-scope" aria-label="Scope">'+[['all','All applications'],['tp','Third-party only'],['crit','Critical only']].map(([k,l])=>'<option value="'+k+'"'+(sc===k?' selected':'')+'>'+l+'</option>').join('')+'</select>'+ic('chev','cv')+'</label><div class="legend"><span><i class="r"></i>Red · Out of support</span><span><i class="a"></i>Amber · Extended / ending ≤12 months</span><span><i class="g"></i>Green · Vendor supported</span><span><i class="y"></i>Grey · Not assessed / in-house</span></div></div><div id="pvbody">'+pvBody()+'</div></section>';
}
function pvRows(){const sc=Store.get().pvScope||'all';return APPS.filter(a=>sc==='tp'?a.dev==='Third-party':sc==='crit'?isCrit(a):true)}
function pvBody(){
  const s=Store.get(),by=s.pvBy||'unit',so=s.pvSort||'risk',sc=s.pvScope||'all',open=s.pvOpen||[];
  const key=a=>by==='unit'?a.unit:a.owner,rows=pvRows(),tot={r:0,a:0,g:0,y:0};rows.forEach(a=>tot[rag(a)]++);
  const kp=[['r1','Red',tot.r],['a1','Amber',tot.a],['g1','Green',tot.g],['y1','Grey',tot.y]].map(([c,l,n])=>'<div class="pk '+c+'"><small>'+l+'</small><strong>'+n+'</strong></div>').join('');
  const m=new Map();rows.forEach(a=>{const k=key(a)||'Not assigned';if(!m.has(k))m.set(k,[]);m.get(k).push(a)});
  const groups=[...m.entries()].map(([k,l])=>{const c={r:0,a:0,g:0,y:0};l.forEach(a=>c[rag(a)]++);return {k,l,c,crit:l.filter(isCrit).length,op:l.reduce((x,a)=>x+(+a.opex||0),0),units:new Set(l.map(a=>a.unit)).size,owners:new Set(l.map(a=>a.owner)).size}});
  groups.sort(so==='name'?(a,b)=>a.k.localeCompare(b.k):so==='total'?(a,b)=>b.l.length-a.l.length:(a,b)=>(b.c.r*100+b.c.a*10)-(a.c.r*100+a.c.a*10)||b.l.length-a.l.length);
  if(!groups.length)return '<div class="pv-kpis">'+kp+'</div><p class="bnote" style="padding:20px">No applications in this scope.</p>';
  return '<div class="pv-kpis">'+kp+'</div><div class="ghead"><span>'+(by==='unit'?'IT Domain':'Owner')+'</span><span>RAG mix</span><span>Red</span><span>Amber</span><span>Green</span><span>Grey</span><span>Critical</span><span>Annual cost</span><span></span></div>'+groups.map(g=>{const n=g.l.length,o=open.includes(by+'|'+g.k),sub=by==='unit'?n+' apps · '+g.owners+' owner'+(g.owners!==1?'s':''):n+' apps · '+g.units+' unit'+(g.units!==1?'s':'');
    const list=g.l.slice().sort((a,b)=>'ragy'.indexOf(rag(a))-'ragy'.indexOf(rag(b))||priority(b)-priority(a));
    return '<div class="grp'+(o?' open':'')+'"><button data-do="pvopen:'+esc(g.k)+'" aria-expanded="'+o+'"><span class="gname"><b>'+esc(g.k)+'</b><span>'+sub+'</span></span><span class="stack" aria-hidden="true">'+['r','a','g','y'].map(c=>g.c[c]?'<span style="width:'+g.c[c]/n*100+'%;background:'+RAGC[c]+'" title="'+RAGN[c]+': '+g.c[c]+'"></span>':'').join('')+'</span>'+['r','a','g','y'].map(c=>'<span class="cnt '+c+(g.c[c]?'':' z')+'" aria-label="'+RAGN[c]+' '+g.c[c]+'">'+g.c[c]+'</span>').join('')+'<span class="gx">'+g.crit+' crit.</span><span class="gx">'+(g.op?money(g.op):'—')+'</span>'+ic('chev','chev')+'</button>'+(o?'<div class="gbody"><div class="tablewrap"><table class="bt"><thead><tr><th>Application</th><th>'+(by==='unit'?'Owner':'IT Domain')+'</th><th>Type</th><th>Criticality</th><th>Support status</th><th class="num">Versions behind</th><th class="num">Dependents (critical)</th><th></th></tr></thead><tbody>'+list.map(a=>'<tr class="clk" data-do="app:'+a.slug+'" tabindex="0"><td><span class="rg" style="background:'+RAGC[rag(a)]+'"></span><b>'+esc(a.name)+'</b></td><td>'+esc((by==='unit'?a.owner:a.unit)||'—')+'</td><td>'+esc(a.dev||'—')+'</td><td>'+pillC(a)+'</td><td>'+pillS(a)+'</td><td class="num">'+(a.behind||'—')+'</td><td class="num">'+(depSys(a)?depSys(a)+' ('+depCrit(a)+')':'—')+'</td><td class="num"><span class="dtl">Details</span></td></tr>').join('')+'</tbody></table></div></div>':'')+'</div>'}).join('');
}
function drawPv(){const e=$('#pvbody');if(e)e.innerHTML=pvBody()}

/* ---------- CSV export (opens in Excel; cells that could run as formulas are neutralised) ---------- */
const CSVCOLS=[['Work item ID',a=>a.id],['Application',a=>a.name],['IT Domain',a=>a.unit],['Owner',a=>a.owner],['Type',a=>a.dev],['Vendor',a=>a.vendor],['Criticality',a=>a.crit||a.critRaw],['Status',a=>support(a)==='Not applicable'?'In-house':support(a)],['RAG',a=>RAGN[rag(a)]],['Vendor support status',a=>a.vs],['End of support',a=>a.eos],['End of life',a=>a.eol],['Current version',a=>a.cur],['Latest version',a=>a.latest],['Versions behind',a=>a.behind],['Risk acceptance',a=>a.ra],['Risk acceptance expiry',a=>a.raExp],['Infrastructure risk',a=>a.infra?'Yes':'No'],['Next recertification',a=>a.recert],['Annual cost',a=>a.opex],['Depends on',a=>dependsOn(a).map(x=>x.name).join('; ')],['Used by (count)',a=>a.used.length],['Affected if it fails',a=>depSys(a)],['Why',a=>why(a).join('; ')]];
const csvCell=v=>{let s=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(s)&&isNaN(Number(s)))s="'"+s;return /[",\r\n;]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function downloadCsv(rows,name,extra){
  const cols=CSVCOLS.concat(extra||[]);
  const body=[cols.map(c=>csvCell(c[0])).join(',')].concat(rows.map(a=>cols.map(c=>csvCell(c[1](a))).join(','))).join('\r\n');
  const blob=new Blob(['\ufeff'+body],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),l=document.createElement('a');
  l.href=url;l.download=name+'-'+TODAY.toISOString().slice(0,10)+'.csv';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
  toast(rows.length+' applications exported.');
}
/* ---------- Dependencies map ---------- */
function rounded(pts,r){let d='M'+pts[0][0]+' '+pts[0][1];for(let i=1;i<pts.length-1;i++){const p=pts[i-1],c=pts[i],n=pts[i+1],l1=Math.hypot(c[0]-p[0],c[1]-p[1]),l2=Math.hypot(n[0]-c[0],n[1]-c[1]),rr=Math.min(r,l1/2,l2/2);if(rr<1){d+='L'+c[0]+' '+c[1];continue}const a=[c[0]+(p[0]-c[0])/l1*rr,c[1]+(p[1]-c[1])/l1*rr],z=[c[0]+(n[0]-c[0])/l2*rr,c[1]+(n[1]-c[1])/l2*rr];d+='L'+a[0]+' '+a[1]+'Q'+c[0]+' '+c[1]+' '+z[0]+' '+z[1]}const l=pts[pts.length-1];return d+'L'+l[0]+' '+l[1]}
/* Connection tag for "f depends on t", from the link comment */
const CN=()=>(SET&&SET.conn)||DEF_CONN;
const linkTag=(f,t)=>{const c=LINKC[f+'>'+t];return c?connTag(parseConn(c,CN()),CN()):connTag({modes:[],direct:false,unknown:[]},CN())};
const connMode=a=>CN().modes.find(m=>{const k=String(m.a||m.n).trim();return /^\d+$/.test(k)?String(a.id)===k:k.toLowerCase()===String(a.name).toLowerCase()});
function connPanel(a){
  const m=connMode(a);if(!m)return '';const cn=CN(),rows=[];
  Object.keys(LINKC).forEach(k=>{const [f,t]=k.split('>'),p=parseConn(LINKC[k],cn);if(p.modes.includes(m)&&BYID[f]&&BYID[t])rows.push({f:BYID[f],t:BYID[t],alt:p.direct})});
  rows.sort((x,y)=>x.f.name.localeCompare(y.f.name)||x.t.name.localeCompare(y.t.name));
  const broken=rows.filter(r=>!r.alt).length,pal=CONN_PAL[m.c];
  return panel('Connections through '+esc(m.n),rows.length+(rows.length===1?' connection':' connections')+', read from the links that say '+esc(m.n),
    rows.length?'<table class="bt"><thead><tr><th>Application</th><th></th><th>Connects to</th><th>Criticality</th><th>Route</th></tr></thead><tbody>'+rows.map(r=>'<tr class="clk" data-do="app:'+r.f.slug+'" tabindex="0"><td><b>'+esc(r.f.name)+'</b></td><td class="m">&rarr;</td><td><b>'+esc(r.t.name)+'</b></td><td>'+pillC(r.t)+'</td><td>'+(r.alt?'<span class="ctag" style="margin:0;color:'+pal[0]+';background:'+pal[1]+';border-color:'+pal[2]+'">also direct</span>':'<span class="m">only via '+esc(m.n)+'</span>')+'</td></tr>').join('')+'</tbody></table><p class="bnote" style="padding:10px 18px 14px">If '+esc(a.name)+' fails, '+broken+(broken===1?' connection is':' connections are')+' broken'+(rows.length-broken?' and '+(rows.length-broken)+' keep'+(rows.length-broken===1?'s':'')+' a direct route':'')+'.</p>':'<p class="bnote" style="padding:16px 18px">No link has the comment '+esc(m.n)+' yet.</p>','b12');
}
const MAPSTD={crit:a=>a.crit||'',dev:a=>a.dev||'',unit:a=>a.unit||'',owner:a=>a.owner||'',vendor:a=>a.vendor||''};
function mapInfo(a,r){const m=/^std:(\w+)$/.exec(r);if(m)return MAPSTD[m[1]]?String(MAPSTD[m[1]](a)).replace(/^Not set$/,''):'';return /^wi:/.test(r)?String(rawCell(a,r.slice(3))||''):''}
/* On the map an in-house application is green and says "In-house"; grey means only "Not assessed". */
const mapSup=n=>support(n)==='Not applicable'?'In-house':support(n),mapCol=n=>support(n)==='Not applicable'?'var(--green)':STC[support(n)];
const MAPLEG=[['var(--red)','Out of support'],['var(--orange)','Extended support'],['var(--yellow)','Ends within 12 months'],['var(--green)','Supported'],['var(--gray)','Not assessed (type or status missing)']];
const mapLegend=on=>'<div class="mleg" role="group" aria-label="Colour key for the support status"><label class="mtog"><input type="checkbox" data-do="mlinks"'+(on?' checked':'')+'> Show links between boxes in the same column</label><span><svg width="24" height="8" aria-hidden="true"><path d="M0 4H24" stroke="#8e8e93" stroke-opacity=".6" stroke-width="1.5" stroke-dasharray="4 3"/></svg>Link between two boxes in the same column</span>'+MAPLEG.map(([c,t])=>'<span><i style="background:'+c+'"></i>'+esc(t)+'</span>').join('')+'</div>';
function mapTotals(a,up,dn){
  const cnt=l=>new Set(l.flat().map(i=>i.n.id)).size,d=cnt(dn),u=cnt(up),parts=[];
  if(d)parts.push('depends on '+d+' application'+(d>1?'s':'')+' in '+dn.length+' step'+(dn.length>1?'s':''));
  if(u)parts.push('is used by '+u+' application'+(u>1?'s':'')+(up.length>1?' in '+up.length+' steps':''));
  if(!parts.length)return '';
  return '<p class="subt" id="mtot"><b>'+esc(a.name)+'</b> '+parts.join(' and ')+'.'+(d+u>40?' This is a large map. Try fewer steps.':'')+'</p>';
}
function vMap(a){
  const s=Store.get(),mdir=s.mdir,mdepth=s.mdepth;
  const lv=f=>{const seen=new Set([a.id]),out=[];let cur=[a];for(let d=0;d<mdepth;d++){const nx=[];cur.forEach(x=>f(x).forEach(b=>{if(!seen.has(b.id)){seen.add(b.id);nx.push(b)}}));if(!nx.length)break;nx.sort((p,q)=>p.name.localeCompare(q.name));out.push(nx);cur=nx}return out};
  let up=mdir==='down'?[]:lv(usedBy),dn=mdir==='up'?[]:lv(dependsOn);
  /* In a circular dependency an application is on both sides. Show it once, on the side where it is nearer. */
  const dU=new Map(),dD=new Map();up.forEach((l,i)=>l.forEach(n=>dU.set(n.id,i)));dn.forEach((l,i)=>l.forEach(n=>dD.set(n.id,i)));
  /* The farther copy is kept as a dashed "circular" copy, so every column is a true distance and no column is left empty. */
  const mk=(n,g)=>({key:g?'g:'+n.id:n.id,n,ghost:g,loop:dU.has(n.id)&&dD.has(n.id)});
  up=up.map((l,i)=>l.map(n=>mk(n,dD.has(n.id)&&dU.get(n.id)>=dD.get(n.id))));dn=dn.map((l,i)=>l.map(n=>mk(n,dU.has(n.id)&&dD.get(n.id)>dU.get(n.id))));
  const cols=[],labels=[];
  up.slice().reverse().forEach((l,i)=>{cols.push(l);labels.push(up.length-i===1?'Used by':'Used by · step '+(up.length-i))});cols.push([mk(a,false)]);labels.push('Selected');dn.forEach((l,i)=>{cols.push(l);labels.push(i===0?'Depends on':'Depends on · step '+(i+1))});
  const ids=new Set(cols.flat().map(i=>i.n.id)),hasTag=Object.keys(LINKC).some(k=>{const [f,t]=k.split('>');if(!ids.has(+f)&&!ids.has(f)||!ids.has(+t)&&!ids.has(t))return false;const p=parseConn(LINKC[k],CN());p.unknown=[];return !!connText(p,CN())});
  const xs=(SET&&SET.mapinfo)||[],xl=Math.min(2,xs.length),W=hasTag?300:240,H=58+(xl>1?18:0),GX=150,GY=18,PX=28,PY=56,pos={},colOf={},INS={},selC=up.length;
  cols.forEach((l,c)=>l.forEach((n,r)=>{pos[n.key]={x:PX+c*(W+GX),y:PY+r*(H+GY)};colOf[n.key]=c;(INS[n.n.id]=INS[n.n.id]||[]).push(n)}));
  /* Links between boxes of the same column: on for small maps, off by default for big ones (hover still shows them). */
  const showL=s.mlinks==null?Math.max(...cols.map(c=>c.length))<=12:s.mlinks;
  const side=x=>colOf[x.key]<selC?'u':colOf[x.key]>selC?'d':'s';
  const boxBottom=PY+Math.max(...cols.map(c=>c.length))*(H+GY),edges=[];
  /* fwd: next column. skip: further right, routed along the bottom. back and same: loop back to an earlier or the same column, drawn dashed. */
  const seenE=new Set();
  Object.keys(INS).forEach(n=>BYID[n].deps.forEach(m=>{if(!INS[m])return;let best=null;
    INS[n].forEach(x=>INS[m].forEach(y=>{const sx=side(x),sy=side(y),sc=((sx==='s'||sy==='s'||sx===sy)?0:10)+(colOf[x.key]<colOf[y.key]?0:2)+(sx==='d'||sy==='d'?0:.1);if(!best||sc<best.sc)best={sc,x,y}}));
    const f=best.x.key,t=best.y.key,key=f+'>'+t;if(seenE.has(key))return;seenE.add(key);const c1=colOf[f],c2=colOf[t];edges.push({f,t,c1,c2,k:c1<c2?(c2-c1>1?'skip':'fwd'):(c1===c2?'same':'back')})}));
  /* each gutter gets its own vertical lane per edge, so lines never share a track or cross a box */
  const gA=e=>e.k==='back'?e.c1-1:e.c1,gB=e=>e.k==='fwd'||e.k==='skip'?e.c2-1:e.c2;
  const lanes={},ka=e=>'f:'+e.f,kb=e=>'t:'+e.t;
  const gs1=e=>e.k==='same'||(e.k==='back'&&e.c1-e.c2===1)?e.c1-(e.k==='back'?1:0):gA(e);
  const add=(g,k,id)=>{const l=lanes[g]=lanes[g]||[];if(!l.some(x=>x.k===k))l.push({k,y:pos[id].y})};
  edges.forEach(e=>{e.adj=e.k==='same'||(e.k==='back'&&e.c1-e.c2===1);add(gs1(e),ka(e),e.f);if(!e.adj&&e.k!=='fwd')add(gB(e),kb(e),e.t)});
  Object.keys(lanes).forEach(g=>lanes[g].sort((p,q)=>p.y-q.y));
  const lx=(g,k)=>{const l=lanes[g];return PX+g*(W+GX)+W+22+l.findIndex(x=>x.k===k)*Math.min(14,(GX-44)/Math.max(l.length,1))};
  edges.forEach(e=>{e.xa=lx(gs1(e),ka(e));e.xb=e.adj||e.k==='fwd'?e.xa:lx(gB(e),kb(e))});
  const lower=edges.filter(e=>e.k==='skip'||(e.k==='back'&&!e.adj));lower.forEach((e,i)=>{e.ly=boxBottom+10+i*10});
  const lastGutter=cols.length-1,padR=edges.some(e=>(e.k==='same'||e.k==='back')&&(gB(e)===lastGutter))?(showL?230:44):0;
  const width=PX*2+cols.length*W+(cols.length-1)*GX+padR,height=boxBottom+(lower.length?lower.length*10+22:12),loops=edges.filter(e=>e.k==='back'||e.k==='same').length;
  const paths=edges.map(e=>{const x1=pos[e.f].x+W,y1=pos[e.f].y+H/2,x2=pos[e.t].x,y2=pos[e.t].y+H/2;let pts;
    if(e.k==='fwd'){pts=Math.abs(y1-y2)<1?[[x1,y1],[x2-3,y2]]:[[x1,y1],[e.xa,y1],[e.xa,y2],[x2-3,y2]]}
    else if(e.k==='skip')pts=[[x1,y1],[e.xa,y1],[e.xa,e.ly],[e.xb,e.ly],[e.xb,y2],[x2-3,y2]];
    else if(e.k==='same'){const sx=pos[e.f].x+W,ex=pos[e.t].x+W+3;pts=[[sx,y1+16],[e.xa,y1+16],[e.xa,y2+16],[ex,y2+16]]}
    else if(e.adj){const sx=pos[e.f].x,ex=pos[e.t].x+W+3;pts=Math.abs(y1-y2)<1?[[sx,y1+16],[ex,y2+16]]:[[sx,y1+16],[e.xa,y1+16],[e.xa,y2+16],[ex,y2+16]]}
    else{const sx=pos[e.f].x,ex=pos[e.t].x+W+3;pts=[[sx,y1+16],[e.xa,y1+16],[e.xa,e.ly],[e.xb,e.ly],[e.xb,y2+16],[ex,y2+16]]}
    const nm=k=>BYID[String(k).replace(/^g:/,'')].name;return '<path class="e'+(e.k==='same'||e.k==='back'?' dim'+(showL?'':' off'):'')+'" data-f="'+esc(e.f)+'" data-t="'+esc(e.t)+'" d="'+rounded(pts,9)+'" fill="none" stroke="var(--blue)" stroke-opacity=".5" stroke-width="1.8" stroke-linejoin="round"'+(e.k==='back'||e.k==='same'?' stroke-dasharray="5 4"':'')+' marker-end="url(#ar)"><title>'+esc(nm(e.f)+' depends on '+nm(e.t))+'</title></path>'}).join('');
  /* A tag sits inside the box of the application that is farther from the selected one: it says how that box connects toward the selected application. */
  const real=k=>String(k).replace(/^g:/,''),chips={};
  edges.forEach(e=>{if(e.k!=='fwd'&&e.k!=='skip')return;const cf=colOf[e.f]-selC,ct=colOf[e.t]-selC,df=Math.abs(cf),dt=Math.abs(ct);if(df===dt||cf*ct<0)return;
    const p=parseConn(LINKC[real(e.f)+'>'+real(e.t)],CN());p.unknown=[];const txt=connText(p,CN());if(!txt)return;(chips[df>dt?e.f:e.t]=chips[df>dt?e.f:e.t]||[]).push({txt,html:connTag(p,CN())})});
  const chipOf=k=>{const l=chips[k];if(!l)return null;const u=[...new Set(l.map(x=>x.txt))];return u.length===1?{html:l[0].html,w:u[0].length}:{html:'<span class="ctag" title="'+esc(u.join(' | '))+'">multiple routes</span>',w:15}};
  const z=s.zoom;
  return '<button class="crumbs" data-do="app:'+a.slug+'">'+ic('back')+esc(a.name)+'</button><div class="top"><h1 class="large" id="lt">Dependencies</h1></div><p class="subt">Arrows point from an application to the one it depends on. Hover a box to follow its lines, select it to re-centre.</p>'+mapTotals(a,up,dn)+'<div class="fbar"><div class="cbx" id="cbx"><span class="cbi">'+ic('search')+'</span><input id="mpick" type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="cbl" autocomplete="off" spellcheck="false" placeholder="Type to find an application" value="'+esc(a.name)+'" data-cur="'+esc(a.name)+'"><span class="cbn">'+APPS.length+' apps</span><div class="cbl" id="cbl" role="listbox" hidden></div></div><div class="seg" role="group" aria-label="Direction">'+[['both','Both'],['up','Used by'],['down','Depends on']].map(([k,l])=>'<button data-do="mdir:'+k+'" class="'+(mdir===k?'on':'')+'">'+l+'</button>').join('')+'</div><div class="seg" role="group" aria-label="Steps">'+[1,2,3,4,5].map(n=>'<button data-do="mdepth:'+n+'" class="'+(mdepth===n?'on':'')+'">'+n+(n===1?' step':' steps')+'</button>').join('')+'</div><button class="cbtn rf" data-do="refresh" aria-label="Refresh dependency data" title="Refresh">'+ic('redo')+'</button><span class="spacer"></span><div class="zoom" role="group" aria-label="Zoom"><button data-do="zoom:out" aria-label="Zoom out">−</button><button data-do="zoom:fit" aria-label="Fit to width">Fit</button><button data-do="zoom:in" aria-label="Zoom in">+</button></div></div>'+
  '<div class="mapwrap" id="mapwrap"><div class="mapz" id="mapz" data-w="'+width+'" data-h="'+height+'"><div class="mapin" id="mapin" style="width:'+width+'px;height:'+height+'px"><svg width="'+width+'" height="'+height+'" aria-hidden="true"><defs><marker id="ar" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0L8 4.5L0 9z" fill="var(--blue)" fill-opacity=".8"/></marker></defs>'+paths+'</svg>'+cols.map((c,i)=>'<div class="mh" style="left:'+(PX+i*(W+GX))+'px">'+labels[i]+(i===selC?'':' ('+cols[i].length+')')+'</div>').join('')+cols.map(c=>c.map(i=>{const n=i.n,ex=xs.slice(0,2).map(r=>mapInfo(n,r)).filter(v=>v&&v!==mapSup(n)),l1=(i.loop?'↻ ':'')+mapSup(n)+(ex[0]?' · '+ex[0]:'');
    const ch=chipOf(i.key);
    return '<button class="mn'+(n===a?' foc':'')+(i.loop?' cyc':'')+(ch?' hasc':'')+'" '+(i.loop?'title="Both upstream and downstream (circular)" ':'')+'data-n="'+esc(i.key)+'" style="'+(ch?'--cw:'+Math.round(ch.w*6.4+24)+'px;':'')+'width:'+W+'px;left:'+pos[i.key].x+'px;top:'+pos[i.key].y+'px;height:'+H+'px;--c:'+mapCol(n)+'" data-do="mapc:'+n.slug+'"><b>'+esc(n.name)+'</b><small>'+esc(l1)+'</small>'+(ex[1]?'<small>'+esc(ex[1])+'</small>':'')+(ch?ch.html:'')+'</button>'}).join('')).join('')+'</div></div></div>'+(cols.length===1?'<p class="subt" style="margin-top:12px">No recorded dependencies in this direction.</p>':'')+mapLegend(showL)+(INS&&Object.values(INS).some(l=>l.length>1)?'<p class="subt" style="margin-top:12px">A dashed box is an application that is both upstream and downstream (a loop). It appears on both sides so each path reads from left to right. Select either copy to open the same application.</p>':'')+(loops?'<p class="subt" style="margin-top:12px">Dashed lines go back to an application shown further left or in the same column, for example when two applications depend on each other.</p>':'');
}
function applyZoom(){
  const z=$('#mapz'),w=$('#mapwrap');if(!z||!w)return;const W=+z.dataset.w,H=+z.dataset.h;let k=Store.get().zoom;
  const raw=(w.clientWidth-2)/W,fit=Math.max(.4,Math.min(1.25,raw));window.__fitz=fit;if(k==='fit')k=fit;
  w.classList.toggle('isfit',Store.get().zoom==='fit'&&raw>=.4);document.querySelectorAll('.zoom [data-do="zoom:fit"]').forEach(b=>b.classList.toggle('on',Store.get().zoom==='fit'));
  $('#mapin').style.transform='scale('+k+')';z.style.width=(W*k)+'px';z.style.height=(H*k)+'px';
}
addEventListener('resize',applyZoom);if(window.ResizeObserver)new ResizeObserver(()=>applyZoom()).observe(document.body);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(applyZoom);

/* ---------- branding, shell and routing ---------- */
let BR=Object.assign({},DEF_SETTINGS.brand);
const brandMark=()=>'<span class="logo"'+' style="background:none;box-shadow:none"><img src="'+(BR.logo||DEFAULT_LOGO)+'" alt="">'+'</span>';
const defaultMapApp=()=>APPS.slice().sort((a,b)=>affected(b).n-affected(a).n||a.name.localeCompare(b.name))[0];
const NV=[['overview','Overview','house'],['portfolio','Portfolio','chart'],['apps','Applications','list'],['map','Dependencies','graph']];
function shell(r){
  $('#side').innerHTML='<div class="brand">'+brandMark()+'<b id="bname">'+esc(BR.name)+'</b></div><div class="seg2" role="navigation">'+NV.map(([k,l,i])=>'<a class="nav press'+(r===k?' on':'')+'" href="#'+k+'" data-nav="'+k+'">'+ic(i)+l+'</a>').join('')+'</div><span class="spacer"></span><label class="search tb">'+ic('search')+'<input id="gq" type="search" placeholder="Search applications" aria-label="Search applications"></label><button class="cbtn" data-do="refresh" aria-label="Refresh">'+ic('redo')+'</button>';
  $('#tabs').innerHTML=NV.map(([k,l,i])=>'<a href="#'+k+'" class="'+(r===k?'on':'')+'">'+ic(i)+l+'</a>').join('');
}
function route(){
  const h=location.hash.slice(1)||'overview';let r=h,html;
  COLOPEN=false;saveView();
  if(LOADERR){shell(h==='portfolio'||h==='apps'||h==='map'?h:'overview');showMsg(LOADERR.t,LOADERR.b,LOADERR.retry);return}
  if(/^app-\d+$/.test(h)&&BYID[h.slice(4)]){r='apps';html=vApp(BYID[h.slice(4)])}
  else if(/^map-\d+$/.test(h)&&BYID[h.slice(4)]){r='map';html=vMap(BYID[h.slice(4)])}
  else if(h==='map'){r='map';html=vMap(defaultMapApp())}
  else if(h==='portfolio'){html=vPortfolio()}
  else if(h==='apps'){html=vApps()}
  else{r='overview';html=vOverview()}
  shell(r);
  const old=$('#page'),np=document.createElement('div');np.className='page';np.id='page';np.innerHTML=html;
  const swap=()=>{old.replaceWith(np);post(h)};
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const t=document.startViewTransition(swap);['ready','finished','updateCallbackDone'].forEach(k=>t[k]&&t[k].catch(()=>{}))}else swap();
}
function post(h){
  window.scrollTo(0,0);applyZoom();
  if(h==='apps')drawList();
  requestAnimationFrame(()=>setTimeout(()=>{
    document.querySelectorAll('.bc .bar').forEach(b=>b.style.height=b.dataset.h+'%');
    document.querySelectorAll('[data-count]').forEach(e=>{const to=+e.dataset.count,t0=performance.now();(function f(t){const p=Math.min((t-t0)/700,1);e.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)})(t0)});
  },30));
}
async function refresh(btn){
  if(btn)btn.classList.add('spin');
  try{const r=await loadApps(SET);toast('Up to date. '+r.shown+' applications read from work items.');route()}
  catch(e){toast('Could not refresh: '+e.message)}
  finally{if(btn)btn.classList.remove('spin')}
}
function act(d,el){
  const [k,...rest]=d.split(':'),v=rest.join(':');
  if(k==='go')go(v);
  else if(k==='app')go('#app-'+v);
  else if(k==='back'){history.length>1?history.back():go('#apps')}
  else if(k==='card'){const c=CARDS.find(x=>x.id===v);openList(c.label,c.mean,c.f)}
  else if(k==='sup'){openList(v==='Not applicable'?'In-house':v,v==='Out of support'?'No vendor fixes or patches, or infrastructure flagged as a risk.':'Applications with this support status.',a=>support(a)===v)}
  else if(k==='eos'){const b=BUCK.find(x=>x[0]===v);openList(b[1],'Third-party applications by when vendor support ends.',a=>bucket(a)===v)}
  else if(k==='type'){Store.set({type:v});route()}
  else if(k==='pvby'){Store.set({pvBy:v,pvOpen:[]});route()}
  else if(k==='pvopen'){const by=Store.get().pvBy||'unit',id=by+'|'+v,o=(Store.get().pvOpen||[]).slice(),i=o.indexOf(id);i<0?o.push(id):o.splice(i,1);Store.set({pvOpen:o});drawPv()}
  else if(k==='csv'){downloadCsv(v==='pv'?pvRows():listRows().rows,v==='pv'?'portfolio':'applications',v==='pv'?[]:((COLS||(COLS=loadCols())).wi.map(r=>[(catalogMap().get(r)||r)+' (field)',a=>rawCell(a,r)])))}
  else if(k==='map'||k==='mapc'){go('#map-'+v)}
  else if(k==='mdir'){Store.set({mdir:v});route()}
  else if(k==='mlinks'){const c=document.querySelector('input[data-do="mlinks"]');Store.set({mlinks:c?c.checked:true});route()}
  else if(k==='mdepth'){Store.set({mdepth:Math.max(1,Math.min(5,Math.round(+v)||3))});route()}
  else if(k==='zoom'){const z=Store.get().zoom;const cur=z==='fit'?(window.__fitz||1):z;Store.set({zoom:v==='fit'?'fit':Math.max(.4,Math.min(1.6,+(cur+(v==='in'?.15:-.15)).toFixed(2)))});applyZoom()}
  else if(k==="refresh"){refresh(el)}
  else if(k==="reload"){location.reload()}
  else if(k==='mxl'){const [ri,ci]=v.split(':').map(Number);openList(lvRows()[ri]+' · '+MXC[ci][0],'Applications in this cell of the risk matrix.',a=>lvOf(a)===lvRows()[ri]&&MXC[ci][2](a))}
  else if(k==='mxs'){Store.set({mxSel:v});drawMx()}
  else if(k==='orph'){openList('No dependencies recorded','Applications with no recorded Depends on or Used by links.',a=>!a.deps.length&&!a.used.length)}
  else if(k==='scclear'){Store.set({sc:{}});route()}
}
document.addEventListener('click',e=>{
  const x=e.target.closest('[data-do]');if(x){e.preventDefault();act(x.dataset.do,x.closest('.cbtn'));return}
  const n=e.target.closest('[data-nav]');if(n&&n.dataset.nav==='apps'){FILTER=null;Store.set({q:'',type:''});if(location.hash==='#apps'){e.preventDefault();route()}}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='gq'){FILTER=null;Store.set({q:e.target.value,type:''});if(location.hash==='#apps')route();else go('#apps')}
  else if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('tr.clk[data-do]')){e.preventDefault();act(e.target.dataset.do)}
});
document.addEventListener('input',e=>{if(e.target.id==='q'){Store.set({q:e.target.value});drawList()}});
document.addEventListener('change',e=>{
  if(e.target.id==='pv-sort'){Store.set({pvSort:e.target.value});drawPv()}
  else if(e.target.id==='pv-scope'){Store.set({pvScope:e.target.value,pvOpen:[]});drawPv()}
  else if(e.target.id&&e.target.id.startsWith('sc-')){const mm={'sc-st':'st','sc-ty':'ty','sc-un':'un','sc-cr':'cr'}[e.target.id];if(mm){Store.set({sc:Object.assign({},Store.get().sc||{},{[mm]:e.target.value})});route()}}
});
document.addEventListener('mouseover',e=>{const n=e.target.closest&&e.target.closest('.mn'),m=$('.mapin');if(!m)return;m.querySelectorAll('.elab').forEach(x=>x.remove());
  if(n)m.querySelectorAll('path.e.dim').forEach(p=>{if(p.dataset.f===n.dataset.n||p.dataset.t===n.dataset.n){const b=p.getBBox(),d=document.createElement('div');d.className='elab';d.textContent=p.querySelector('title').textContent;d.style.left=(b.x+b.width+8)+'px';d.style.top=(b.y+b.height/2-11)+'px';m.appendChild(d)}});m.classList.toggle('hov',!!n);m.querySelectorAll('path.e').forEach(p=>p.classList.toggle('hl',!!n&&(p.dataset.f===n.dataset.n||p.dataset.t===n.dataset.n)))});
Store.sub(()=>saveView());
addEventListener('hashchange',()=>{if(location.hash==='#apps'&&!FILTER)Store.set({q:'',type:''});route()});
/* ---------- start ---------- */
let SET=null,LOADERR=null;
function showMsg(title,body,retry){
  $('#page').innerHTML='<section class="bp"><div class="denied">'+ic('warn')+'<b>'+esc(title)+'</b><p>'+esc(body)+'</p>'+(retry?'<button class="cbtn fill" data-do="reload">Try again</button>':'')+'</div></section>';
}
/* ---------- keep the page and view settings across a browser refresh ----------
   Azure DevOps rebuilds this frame from its start address on F5, so the frame's own #hash is lost.
   The current page and view settings are kept in sessionStorage (this tab only) and put back on load. */
const stKey=()=>{try{return 'it-atlas-view-'+ctx().project.id}catch(e){return 'it-atlas-view'}};
function saveView(){
  try{
    if(LOADERR)return;
    const s=Store.get(),o={};['q','type','mdir','mdepth','zoom','pvBy','pvSort','pvScope','pvOpen','sc','mxSel'].forEach(k=>{if(s[k]!==undefined)o[k]=s[k]});
    sessionStorage.setItem(stKey(),JSON.stringify({h:location.hash.slice(1)||'overview',s:o}));
  }catch(e){}
}
const validRoute=h=>/^(overview|portfolio|apps|map)$/.test(h)||(/^(app|map)-\d+$/.test(h)&&!!BYID[h.split('-')[1]]);
function restoreView(){
  let v=null;try{v=JSON.parse(sessionStorage.getItem(stKey())||'null')}catch(e){}
  if(!v||typeof v!=='object')return;
  const cur=location.hash.slice(1);
  if(cur&&cur!==v.h)return;
  const s=v.s&&typeof v.s==='object'?v.s:{},p={},str=x=>typeof x==='string'?x.slice(0,200):undefined;
  if(str(s.q)!==undefined)p.q=s.q.slice(0,200);
  if(['','Third-party','In-house'].includes(s.type))p.type=s.type;
  if(['both','up','down'].includes(s.mdir))p.mdir=s.mdir;
  if(Number.isInteger(s.mdepth)&&s.mdepth>=1&&s.mdepth<=5)p.mdepth=s.mdepth;
  if(typeof s.mlinks==='boolean')p.mlinks=s.mlinks;
  if(s.zoom==='fit'||(typeof s.zoom==='number'&&s.zoom>=.4&&s.zoom<=1.6))p.zoom=s.zoom;
  if(['unit','owner'].includes(s.pvBy))p.pvBy=s.pvBy;
  if(['risk','total','name'].includes(s.pvSort))p.pvSort=s.pvSort;
  if(['all','tp','crit'].includes(s.pvScope))p.pvScope=s.pvScope;
  if(Array.isArray(s.pvOpen))p.pvOpen=s.pvOpen.filter(x=>typeof x==='string').slice(0,200).map(x=>x.slice(0,200));
  if(s.sc&&typeof s.sc==='object'){const c={};['st','ty','un','cr'].forEach(k=>{if(typeof s.sc[k]==='string')c[k]=s.sc[k].slice(0,200)});p.sc=c}
  if(str(s.mxSel)!==undefined)p.mxSel=s.mxSel.slice(0,40);
  Store.set(p);
  if(!cur&&v.h&&v.h!=='overview'&&validRoute(v.h))history.replaceState(null,'','#'+v.h);
}
async function boot(){
  LOADERR=null;SET=await loadSettings();BR=SET.brand;CURRENCY=SET.currency;applyBrand(BR);
  shell('overview');
  let r;
  try{r=await loadApps(SET)}
  catch(e){
    const nf=/HTTP (404|400)/.test(e.message),proj=SET.project||ctx().project.name;
    let body=e.message;
    if(nf){
      let list='';try{const t=await projectTypes(proj);list=t.length?' Work item types in this project: '+t.join(', ')+'.':''}catch(x){}
      body='The work item type "'+SET.wit+'" was not found in '+proj+'. Choose the right project and type in Project settings > IT ATLAS settings.'+list+' ('+e.message+')';
    }
    LOADERR={t:nf?'Could not find the '+SET.wit+' work items':'Could not read the work items',b:body,retry:1};
    shell('overview');showMsg(LOADERR.t,LOADERR.b,1);return;
  }
  if(!r.shown){LOADERR={t:'No '+SET.wit+' work items yet',b:'There are no open "'+SET.wit+'" work items in '+r.project+'. Create some, or choose another project or work item type in Project settings > IT ATLAS settings.',retry:1};shell('overview');showMsg(LOADERR.t,LOADERR.b,1);return}
  restoreView();route();
}
/* ---------- type-to-find application picker ---------- */
(function(){
  let idx=0,list=[];
  const box=()=>$('#cbl'),inp=()=>$('#mpick');
  function render(q){
    const t=(q||'').trim().toLowerCase();
    list=APPS.filter(a=>!t||a.name.toLowerCase().includes(t)||(a.vendor||'').toLowerCase().includes(t)||(a.unit||'').toLowerCase().includes(t)).sort((x,y)=>{const sx=x.name.toLowerCase().startsWith(t)?0:1,sy=y.name.toLowerCase().startsWith(t)?0:1;return sx-sy||x.name.localeCompare(y.name)});
    idx=0;const b=box();if(!b)return;
    b.innerHTML=list.length?list.slice(0,60).map((a,i)=>'<div class="cbo'+(i===0?' on':'')+'" role="option" data-slug="'+a.slug+'"><b>'+esc(a.name)+'</b><small>'+esc(a.unit)+(a.vendor?' · '+esc(a.vendor):'')+'</small></div>').join('')+(list.length>60?'<div class="cbm">'+(list.length-60)+' more. Keep typing to narrow down.</div>':''):'<div class="cbm">No application matches “'+esc(q)+'”.</div>';
    b.hidden=false;inp().setAttribute('aria-expanded','true');
  }
  function close(reset){const b=box(),i=inp();if(b)b.hidden=true;if(i){i.setAttribute('aria-expanded','false');if(reset)i.value=i.dataset.cur}}
  function mark(){const o=[...box().querySelectorAll('.cbo')];o.forEach((e,i)=>e.classList.toggle('on',i===idx));o[idx]&&o[idx].scrollIntoView({block:'nearest'})}
  document.addEventListener('focusin',e=>{if(e.target.id==='mpick'){e.target.select();render('')}});
  document.addEventListener('input',e=>{if(e.target.id==='mpick')render(e.target.value)});
  document.addEventListener('keydown',e=>{if(e.target.id!=='mpick')return;
    if(e.key==='ArrowDown'){e.preventDefault();if(box().hidden)render('');else{idx=Math.min(idx+1,Math.min(list.length,60)-1);mark()}}
    else if(e.key==='ArrowUp'){e.preventDefault();idx=Math.max(idx-1,0);mark()}
    else if(e.key==='Enter'){e.preventDefault();const a=list[idx];if(a)go('#map-'+a.slug)}
    else if(e.key==='Escape'){close(true);e.target.blur()}});
  document.addEventListener('mousedown',e=>{const o=e.target.closest('.cbo');if(o){e.preventDefault();go('#map-'+o.dataset.slug);return}if(!e.target.closest('#cbx'))close(true)});
  document.addEventListener('focusout',e=>{if(e.target.id==='mpick')setTimeout(()=>close(true),120)});
})();
/* ---------- column picker events ---------- */
(function(){
  const pop=()=>$('#colpop'),btn=()=>document.querySelector('[data-colbtn="toggle"]');
  const open=o=>{COLOPEN=o;const p=pop();if(p)p.hidden=!o;const b=btn();if(b)b.setAttribute('aria-expanded',String(o));if(o){const q=$('#colq');if(q)q.focus()}};
  const redrawPanel=()=>{const p=pop();if(p)p.innerHTML=colPanel()};
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-colbtn]');
    if(b){e.preventDefault();const k=b.dataset.colbtn;
      if(k==='toggle')open(!COLOPEN);
      else if(k==='close')open(false);
      else if(k==='reset'){COLS={std:STDCOLS.map(c=>c[0]),wi:[]};saveCols();COLQ='';redrawPanel();route();open(true)}
      return}
    if(COLOPEN&&!e.target.closest('.colwrap'))open(false);
  });
  document.addEventListener('change',e=>{
    const k=e.target.dataset&&e.target.dataset.col;if(!k)return;
    const [t,...r]=k.split(':'),ref=r.join(':');if(!COLS)COLS=loadCols();
    const list=t==='std'?COLS.std:COLS.wi,i=list.indexOf(ref);
    if(e.target.checked&&i<0){if(t==='wi'&&list.length>=12){e.target.checked=false;toast('You can add up to 12 fields.');return}list.push(ref)}
    else if(!e.target.checked&&i>=0)list.splice(i,1);
    if(t==='std')COLS.std=STDCOLS.map(c=>c[0]).filter(x=>COLS.std.includes(x));
    saveCols();drawList();const b=btn();if(b)b.firstChild.nodeValue='Columns'+(COLS.wi.length?' ('+COLS.wi.length+' added)':'');
  });
  document.addEventListener('input',e=>{if(e.target.id==='colq'){COLQ=e.target.value;const p=pop(),pos=e.target.selectionStart;redrawPanel();const q=$('#colq');if(q){q.focus();q.setSelectionRange(pos,pos)}}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&COLOPEN){open(false);const b=btn();if(b)b.focus()}});
})();
