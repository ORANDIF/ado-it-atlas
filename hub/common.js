/* shared by the hub and the settings page */
const IC={
 house:'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
 graph:'M6 8a2.2 2.2 0 100-.01M18 6a2.2 2.2 0 100-.01M12 19a2.2 2.2 0 100-.01M7.8 9.6l3 7.4M16.6 8l-3.6 9',
 gear:'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
 chev:'M9 6l6 6-6 6',back:'M15 5l-7 7 7 7',
 warn:'M12 3.5l9.5 16.5h-19zM12 10v4.5M12 17.5h.01',
 xmark:'M12 21a9 9 0 100-18 9 9 0 000 18zM9 9l6 6M15 9l-6 6',
 clock:'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
 cal:'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v14H4V6a1 1 0 011-1z',
 check:'M12 21a9 9 0 100-18 9 9 0 000 18zM8 12.5l3 3 5-6',
 minus:'M12 21a9 9 0 100-18 9 9 0 000 18zM8 12h8',
 doc:'M7 3h8l4 4v14H7zM10 13l2 2 4-4',
 redo:'M20 12a8 8 0 11-3-6.2M20 4v5h-5',
 srv:'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
 shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
 link:'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
 search:'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5',
 bldg:'M4 21V5l8-2v18M12 9h8v12M7 9h2M7 13h2M7 17h2',
 chart:'M4 20V10M10 20V4M16 20v-8M22 20H2',
 bolt:'M13 3L5 14h6l-1 7 8-11h-6z'
};
const ic=(n,c)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'+(c?' class="'+c+'"':'')+' aria-hidden="true"><path d="'+IC[n]+'"/></svg>';
const STC={'Out of support':'var(--red)','Extended support':'var(--orange)','Ends within 12 months':'var(--yellow)','Vendor supported':'var(--green)','Not applicable':'var(--gray)','Not assessed':'var(--gray)'};
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
const pageHead=(t,sub,right,crumb)=>(crumb||'')+'<div class="top"><div><h1 class="large" id="lt">'+t+'</h1>'+(sub?'<p class="subt" style="margin:2px 0 0">'+sub+'</p>':'')+'</div><span class="spacer"></span>'+(right||'')+'</div>';
const panel=(title,sub,body,cls,extra)=>'<section class="bp'+(cls?' '+cls:'')+'"><div class="bph"><b>'+title+'</b>'+(sub?'<span>'+sub+'</span>':'')+(extra?'<span class="spacer"></span>'+extra:'')+'</div>'+body+'</section>';
