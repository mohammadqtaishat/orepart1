'use strict';
function delay(i,g){
 const days=S.days[i]||0;
 return g===1?0:Math.min(365,g===2?Math.max(1,Math.ceil(days*1.2)):g===3?Math.max(2,days*2):Math.max(4,days*3))
}
function review(keep=false){
 const i=queue[at],c=F[i];
 let h='<div class="stack narrow"><div class="spread"><strong>Card '+(at+1)+' of '+queue.length+'</strong>'+button('End review','cards')+'</div>'+bar(at,queue.length);
 h+='<article class="box"><div class="spread"><span class="kicker">'+esc(c.kind)+' · '+esc(c.code)+'</span>'+button(S.fav[i]?'★ Saved':'☆ Save','fav',S.fav[i]?'gold':'')+'</div><p class="note">'+esc(c.topic)+'</p><h1 class="case">'+esc(c.front)+'</h1>';
 if(shown){
  h+='<div class="actions"><div class="kicker">Answer</div><p class="answer">'+esc(c.back)+'</p><div class="source">'+link(c.ref,c.label)+'</div>'+(c.support?'<div class="source">'+link(c.support,c.supportLabel)+'</div>':'')+readingLabel(c)+'</div>';
  h+='<div class="actions stack"><h3>Review again in</h3><div class="grades">';
  for(let g=1;g<=4;g++){
   const days=delay(i,g);
   h+=button(['','Again','Hard','Good','Easy'][g]+'<small>'+(!days?'10 min':days===1?'1 day':days+' days')+'</small>','rate',g===3?'primary':g===1?'bad':'',g)
  }
  h+='</div></div>'
 }else h+=button('Show answer','flip','primary begin');
 page('cards',h+'</article></div>',keep)
}
function rate(g){
 if(view!=='review'||!shown||g<1||g>4)return;
 const i=queue[at],d=delay(i,g);
 S.days[i]=d;S.due[i]=Date.now()+(d?d*86400000:600000);
 save();at++;shown=false;
 if(at<queue.length)review();
 else{
  view='complete';
  page('cards','<div class="stack narrow"><section class="box stack"><p class="kicker">Session complete</p><h1>'+n(at)+' cards reviewed</h1><p>Review dates have been saved on this device. Choose New and due to continue with the next set.</p>'+button('Back to cards','cards','primary')+'</section></div>')
 }
}
function resources(about){
 let h=hero('Study library',about?'About this bank':'Resources',about?['Independent revision','UK dental ORE']:['Official guidance','Practice sets','Study groups']);
 h+='<div class="stack library">';
 if(about){
  h+='<section class="box stack"><h2>Using this edition</h2><p>Papers A and B are original AI-written practice questions. The cards use the GDC’s Preparing for Practice outcomes mapped to Part 1 and Standards for the Dental Team. The applied cards cite separate clinical or scientific references. Pink and Blue Book filters match the latest additions to handbook topics using the published outlines. They do not imply that all textbook pages were reviewed. The link on each answer gives the subject reference. This project is independent of the GDC and includes no confidential exam content.</p><p>SBA means single best answer. EMQ stands for extended matching question. Several cases share a list of options. Each option can be used once, more than once or left unused.</p><p>Timing allows 54 seconds per question. A 200-question session takes three hours. Scores and topic weights are for practice. The full material has not been independently reviewed by a clinician. Verify important details against current UK guidance.</p><h2>Progress and privacy</h2><p>This app stores responses, bookmarks, the current quiz and local card review dates in this browser. Clearing site data removes progress. Progress does not sync with the portable app, another device or Anki. This site uses GitHub Pages hosting and has no account, tracking scripts or app server.</p><h2>Extra drills</h2><p>The supplementary questions are from MedMCQA, an Indian dataset. Keys can include errors or dated material. These questions are excluded from the UK practice deck. Pal, Umapathi and Sankarasubbu (2022), MedMCQA, Open Life Science AI. Training subset filtered, deduplicated, retagged and edited for presentation. AI-written explanations were added. The original IDs and answer keys are retained.</p><p>'+link('https://huggingface.co/datasets/openlifescienceai/medmcqa','MedMCQA dataset')+' · <a href="LICENSE.txt">Apache License 2.0</a></p></section>'
 }else{
  h+='<section class="box"><p>Use the official specification to plan revision and check clinical answers against current UK guidance. Third-party sets are linked separately. Avoid purported leaks and requests for personal documents or login details.</p></section>';
  for(const section of R){
   h+='<section class="box"><h2>'+esc(section.name)+'</h2>';
   if(section.name.includes('WhatsApp'))h+='<p class="note">Public listings only. Group availability and moderation can change. Protect your phone number and personal information.</p>';
   for(const entry of section.items)h+='<div class="detail"><strong>'+link(entry.url,entry.title)+'</strong><p>'+esc(entry.description)+'</p></div>';
   h+='</section>'
  }
 }
 page('resources',h+'</div>')
}
app.addEventListener('input',e=>{
 const f=e.target.dataset.field;if(!f)return;
 settings[view][f]=e.target.type==='checkbox'?e.target.checked:e.target.value;
 if(f==='book'||f==='chapter'){
  const c=settings[view];c.topic='All topics';c.added=false;
  if(f==='book')c.chapter='All chapters';
  const scroll=window.scrollY;home(view==='cards');window.scrollTo(0,scroll);
  const field=app.querySelector('[data-field="'+f+'"]');if(field)field.focus({preventScroll:true});return
 }
 filter()
});
app.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');if(!b||b.disabled)return;
 const action=b.dataset.do,arg=b.dataset.arg,r=S.run;
 switch(action){
  case 'group':Object.assign(settings[view],{group:arg,topic:'All topics',added:false,book:'All sources',chapter:'All chapters',format:'All formats'});home(view==='cards');break;
  case 'start':start();break;
  case 'star':{const i=r.ids[r.pos];S.star[i]=!S.star[i];save();quiz(true);break}
  case 'fav':{const i=queue[at];S.fav[i]=!S.fav[i];save();review(true);break}
  case 'flip':shown=true;review(true);break;
  case 'rate':rate(Number(arg));break;
  case 'answer':answer(Number(arg));break;
  case 'jump':jump(Number(arg));break;
  case 'move':jump(r.pos+Number(arg));break;
  case 'finish':finish();break;
  case 'retry':begin(missed(),false);break;
  default:visit(action)
 }
});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
 if(view==='review'){
  if(e.code==='Space'&&!shown&&e.target.tagName!=='BUTTON'){e.preventDefault();shown=true;review(true)}
  else if(/^[1-4]$/.test(e.key))rate(Number(e.key));
 }else if(view==='quiz'){
  const r=S.run;
  if(e.key==='ArrowRight')jump(r.pos+1);
  else if(e.key==='ArrowLeft')jump(r.pos-1);
  else if(/^[a-z]$/i.test(e.key)){
   const k=e.key.toUpperCase().charCodeAt(0)-65;
   if(k<Q[r.ids[r.pos]].options.length)answer(k)
  }
 }
});
window.addEventListener('hashchange',route);
async function load(){
 try{
  [Q,F,R]=await Promise.all(['questions','cards','resources'].map(async file=>{const r=await fetch(file+'.json?v=3');if(!r.ok)throw Error(file);return r.json()}));
  try{const previous=JSON.parse(localStorage.getItem(storeKey));if(previous)Object.assign(S,previous)}catch{privateMode()}
  loaded=true;route();tick();setInterval(tick,1000)
 }catch(err){
  console.error(err);app.innerHTML='<section class="box stack"><h2>Could not load the study materials</h2><p>Check your connection and try again.</p></section>';
  const b=document.createElement('button');b.textContent='Reload';b.onclick=()=>location.reload();app.firstChild.append(b)
 }
}
load();
