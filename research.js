(function(){
'use strict';
const $=id=>document.getElementById(id),cfg=window.TYPEDESK_SUPABASE_CONFIG;
const grid=$('paperGrid'),status=$('libraryStatus'),search=$('paperSearch');
if(!cfg||!cfg.url||!cfg.publishableKey||!window.supabase){status.textContent='TypeDesk could not load its research library configuration. Refresh and try again.';return;}
const db=window.supabase.createClient(cfg.url,cfg.publishableKey);let papers=[],selected=null;
const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function render(){
 const q=search.value.trim().toLowerCase(),rows=papers.filter(p=>(p.title+' '+p.category+' '+p.passage_text).toLowerCase().includes(q));
 grid.replaceChildren();$('paperCount').textContent=rows.length+' '+(rows.length===1?'PAPER':'PAPERS');
 if(!rows.length){status.textContent=q?'No papers match your search.':'No company research papers have been published yet. Please check back later.';return;}
 status.textContent='';
 rows.forEach(p=>{
  const card=node('article','paper-card'),top=node('div','paper-card-top'),company=node('span','paper-company',p.category||'Company Research'),level=node('span','paper-level',p.difficulty||'Intermediate');
  top.append(company,level);const title=node('h3','',p.title),excerpt=node('p','',p.passage_text.slice(0,260)+(p.passage_text.length>260?'…':'')),foot=node('div','paper-card-footer'),date=node('small','',p.created_at?new Date(p.created_at).toLocaleDateString():'Research Library'),btn=node('button','read-paper','Read paper →');
  btn.type='button';btn.addEventListener('click',()=>openPaper(p));foot.append(date,btn);card.append(top,title,excerpt,foot);grid.append(card);
 });
}
function openPaper(p){
 selected=p;$('readerTitle').textContent=p.title;$('readerCategory').textContent=p.category||'Company Research';$('readerDifficulty').textContent=p.difficulty||'Intermediate';$('readerText').textContent=p.passage_text;
 $('practicePaper').href='typing.html?passage='+encodeURIComponent(p.id);$('reader').hidden=false;$('reader').scrollIntoView({behavior:'smooth',block:'start'});
}
$('closeReader').addEventListener('click',()=>{$('reader').hidden=true;selected=null;});
search.addEventListener('input',render);
(async()=>{
 const {data:sessionData,error:sessionError}=await db.auth.getSession();
 if(sessionError||!sessionData.session){location.replace('login.html');return;}
 const {data,error}=await db.from('typing_passages').select('id,title,category,difficulty,passage_text,created_at').ilike('category','Company Research').eq('is_active',true).order('created_at',{ascending:false});
 if(error){console.error(error);status.textContent='Research papers could not be loaded. Please refresh the page.';$('paperCount').textContent='Unavailable';return;}
 papers=data||[];render();
})();
})();