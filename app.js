'use strict';
const app=document.querySelector('#app'), $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=i=>i.toLocaleString('en-GB'), key=i=>String.fromCharCode(65+i), kind=q=>q.theme?'EMQ':'SBA', paper=q=>q.paper==='X'?'Extra drills':'Paper '+q.paper;
const button=(name,id,cls='',args='',disabled=false)=>'<button type="button" class="'+cls+'" data-do="'+id+'" data-arg="'+esc(args)+'" '+(disabled?'disabled':'')+'>'+name+'</button>';
const link=(url,txt)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(txt)+'</a>';
const storeKey='ore.part1.2026.v2';
let Q=[],F=[],R=[],S={result:{},star:{},due:{},days:{},fav:{},run:null},loaded=false,view='',list=[],queue=[],at=0,shown=false;
function privateMode(){
 $('#alert').textContent='Storage unavailable. Progress will last until this tab closes.';
 $('.local').textContent='Temporary session';
}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(S))}catch{privateMode()}}
const setText=(selector,text)=>{let target=$(selector);if(target)target.textContent=text};
function page(active,html,keep=false){
 document.querySelectorAll('nav a').forEach(a=>{a.classList.toggle('active',a.hash==='#'+active);if(a.hash==='#'+active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 app.innerHTML=html;
 if(!keep){app.focus({preventScroll:true});window.scrollTo(0,0)}
}
function visit(where){if(location.hash==='#'+where)route();else location.hash=where}
function route(){
 if(!loaded)return;
 view=location.hash.slice(1)||'practice';
 if(!S.run&&['quiz','results','navigator'].includes(view))view='practice';
 if(view==='results'&&!S.run.done)view='quiz';
 if(view==='review'&&(!queue.length||at>=queue.length))view='cards';
 if(view==='practice')home(false);
 else if(view==='cards')home(true);
 else if(view==='review')review();
 else if(view==='quiz')quiz();
 else if(view==='results')results();
 else if(view==='navigator')navigatorPage();
 else if(view==='resources'||view==='about')resources(view==='about');
 else{view='practice';home(false)}
}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function clock(t){return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':')}
const hero=(eyebrow,title,items)=>'<section class="hero"><img src="anatomy.svg" alt=""><div class="kicker">'+eyebrow+'</div><h1>'+title+'</h1><div class="metrics">'+items.map(x=>'<span>'+x+'</span>').join('')+'</div></section>';
const bar=(current,total)=>'<div class="bar"><div style="width:'+current*100/total+'%"></div></div>';
const stat=(name,count,style)=>'<div class="stat spread"><span><i class="'+style+'"></i>'+name+'</span><b>'+n(count)+'</b></div>';
const settings={practice:{group:'Both',topic:'All topics',book:'All sources',chapter:'All chapters',format:'All formats',status:'All questions',mode:'Study',size:'20',search:'',added:false},
 cards:{group:'All cards',topic:'All topics',book:'All sources',chapter:'All chapters',status:'New and due',size:'20',search:''}};
function select(id,name,values){
 const pick=settings[view][id];
 return '<label>'+name+'<select data-field="'+id+'">'+values.map(s=>'<option '+(pick===s?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'
}
function bank(flash,g){
 const data=flash?F:Q;
 return data.map((_,i)=>i).filter(i=>flash?g==='All cards'||F[i].kind===g:g==='Both'?Q[i].paper!=='X':paper(Q[i])===g)
}
function size(){
 const count=settings[view].size;
 return count==='All'?list.length:Math.min(list.length,Number(count))
}
function bookMatch(d,i,c){
 return c.book==='All sources'||c.book==='Latest additions'&&!!d.book||c.book==='Earlier additions'&&i>=1271&&i<2231||c.book===d.book+' Book'
}
function readingLabel(item){return item.reading?'<p class="note reading">Revision topic · '+esc(item.reading)+'</p>':''}
function filter(){
 const c=settings[view],flash=view==='cards',find=c.search.toLowerCase().trim(),now=Date.now();
 list=bank(flash,c.group).filter(i=>{
  const item=flash?F[i]:Q[i];
  if(!bookMatch(item,i,c)||c.chapter!=='All chapters'&&item.reading!==c.chapter)return false;
  if(c.topic!=='All topics'&&c.topic!==item.topic)return false;
  if(flash){
   const d=S.due[i]||0;
   if(!({'New and due':d<=now,'All cards':true,New:!d,Due:d&&d<=now,Bookmarked:S.fav[i]}[c.status]))return false;
   return (item.front+' '+item.back+' '+item.topic+' '+item.code).toLowerCase().includes(find)
  }
  if(c.added&&i<2231||c.format!=='All formats'&&kind(item)!==c.format)return false;
  if(!({'All questions':true,Unanswered:!S.result[i],Mistakes:S.result[i]<0,Bookmarked:S.star[i],Correct:S.result[i]===1}[c.status]))return false;
  return (item.stem+' '+item.topic+' '+item.options.join(' ')).toLowerCase().includes(find)
 });
 const count=size();
 setText('#matches',n(list.length)+' available'+(c.mode==='Timed exam'?' · '+clock(count*54):''));
 $('#start').disabled=!count;
 setText('#start',count?(flash?'Review '+n(count)+(count===1?' card':' cards'):'Start '+n(count)+(count===1?' question':' questions')):'No matches');
 setText('#hint',flash?'Due cards come first. Ratings set your next review on this device.':c.mode==='Timed exam'?'54 seconds per question. The timer continues if you leave. Explanations appear after submission.':'Study mode shows explanations after each answer. A timed set of 200 questions gives you three hours.')
}
function home(flash){
 const c=settings[view],extra=c.group==='Extra drills',members=bank(flash,c.group),now=Date.now(),r=S.run;
 const groups=flash?['All cards','Outcomes','Standards','Applied']:['Both','Paper A','Paper B','Extra drills'];
 const info=flash?{'All cards':'Original recall prompts linked to GDC outcomes, standards and clinical sources.',Outcomes:'One prompt per Preparing for Practice outcome mapped to Part 1.',Standards:'Scenarios for all nine principles in Standards for the Dental Team.',Applied:'Clinical recall linked to a reference and the related GDC outcome.'}:
 {Both:'Mixed UK practice across both papers.', 'Paper A':'Applied dental science and human disease.', 'Paper B':'Clinical dentistry, ethics, law, safety and communication.', 'Extra drills':'Supplementary MedMCQA questions from India. Keys can be dated or incorrect. Check current UK guidance.'};
 const intro=flash?hero('Active recall','Anki study cards',[n(F.length)+' cards','128 outcomes','9 principles']):hero('UK dentistry · ORE Part 1','Question bank',[n(bank(false,'Both').length)+' UK questions',n(F.length)+' study cards']);
 let html=intro;
 if(!flash&&r&&!r.done)html+='<div class="spread resume"><div><strong>Continue '+(r.timed?'timed exam':'studying')+'</strong><div class="sub">'+r.choice.filter(x=>x>=0).length+' of '+r.ids.length+' answered'+(r.timed?' · Timer running':'')+'</div></div>'+button('Resume','quiz','primary')+'</div>';
 const data=flash?F:Q;
 const editions=['All sources'];
 const added=members.filter(i=>data[i].book);
 if(added.length)editions.push('Latest additions',...['Pink Book','Blue Book'].filter(b=>added.some(i=>b===data[i].book+' Book')));
 if(!flash&&members.some(i=>i>=1271&&i<2231))editions.push('Earlier additions');
 const pool=members.filter(i=>bookMatch(data[i],i,c));
 const chapters=[...new Set(pool.map(i=>data[i].reading).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 const topics=[...new Set(pool.filter(i=>c.chapter==='All chapters'||data[i].reading===c.chapter).map(i=>data[i].topic))].sort();
 const seen=members.filter(i=>flash?S.due[i]:S.result[i]).length;
 const right=members.filter(i=>S.result[i]===1).length,due=members.filter(i=>S.due[i]&&S.due[i]<=now).length;
 const pc=Math.round(100*seen/(members.length||1));
 html+='<div class="layout"><section class="box"><h2>'+(flash?'Choose a deck':'Build a session')+'</h2><div class="strip">'+groups.map(g=>button((g==='Both'?'Both papers':g)+'<small>'+n(bank(flash,g).length)+'</small>','group',c.group===g?'chosen':'',g)).join('')+'</div><p class="note '+(extra?'warn':'')+'">'+info[c.group]+'</p>';
 if(editions.length>1)html+='<div class="bookgrid">'+select('book','Reading list',editions)+(chapters.length?select('chapter','Handbook chapter',['All chapters',...chapters]):'')+'</div>';
 if(c.chapter!=='All chapters')html+='<p class="note reading">'+esc(c.chapter)+'</p>';
 html+='<div class="grid">'+select('topic','Topic',['All topics',...topics])+
 select('status','Review',flash?['New and due','All cards','New','Due','Bookmarked']:['All questions','Unanswered','Mistakes','Bookmarked','Correct'])+
 (flash?'':select('mode','Mode',['Study','Timed exam'])+select('format','Format',['All formats','SBA','EMQ']))+
 select('size',flash?'Cards':'Questions',['10','20','50','100',...(flash?[]:['200']),'All'])+
 '<label class="search">Search<input type="search" data-field="search" placeholder="'+(flash?'Keyword or GDC code':'Keyword')+'" value="'+esc(c.search)+'"></label></div>';
 if(!flash&&!extra&&c.book==='All sources'&&c.chapter==='All chapters')html+='<label class="check"><input data-field="added" type="checkbox" '+(c.added?'checked':'')+'>Only newly added questions ('+n(members.filter(i=>i>=2231).length)+')</label>';
 html+='<div class="actions spread"><strong id="matches" class="good" aria-live="polite"></strong><button id="start" class="primary begin" data-do="start"></button></div><p class="note" id="hint"></p></section>';
 html+='<aside class="stack"><section class="box"><h2>Your progress</h2><div class="ringrow"><div class="ring" style="--pc:'+pc+'"><strong>'+pc+'%</strong></div><div><b>'+n(seen)+' / '+n(members.length)+'</b><p class="sub">'+(flash?'Cards studied':'Questions tried')+'</p></div></div>';
 html+=(flash?stat('New',members.length-seen,'')+stat('Due now',due,'bad'):stat('Correct',right,'')+stat('To revisit',seen-right,'bad'))+stat('Bookmarked',members.filter(i=>flash?S.fav[i]:S.star[i]).length,'gold');
 if(!flash&&r?.done)html+='<div class="actions">'+button('See last result','results','secondary')+'</div>';
 html+='</section>';
 if(flash)html+=downloads();
 else html+='<section class="box helper"><h2>Revise with Anki</h2><p>Practise recall here or download the cards and UK questions for your Anki app.</p>'+button('Open study cards','cards')+'</section>';
 html+='</aside></div>';
 page(view,html);filter()
}
function downloads(){
 return '<section class="box"><h2>Download for Anki</h2><p class="note" style="margin-bottom:14px">If you already have the earlier decks, use Latest additions. Otherwise, download Study cards and UK questions. Your Anki schedule stays separate.</p>'+
 [['study','Study cards',F.length],['practice','UK questions',bank(false,'Both').length],['latest','Latest additions',Q.length-2231+F.length-1063]].map(([f,name,count])=>'<div class="download"><div><b>'+name+'</b><p>'+n(count)+' cards</p></div><a class="btn secondary" download="ORE - '+name+'.apkg" href="'+f+'.apkg?v=3" aria-label="Download '+name+'">Download</a></div>').join('')+'</section>'
}
function begin(ids,timed){
 S.run={ids,choice:ids.map(()=>-1),pos:0,timed,done:false,until:Date.now()+54000*ids.length};
 save();visit('quiz')
}
function start(){
 filter();if(!list.length)return;
 if(view==='cards'){
  const now=Date.now(),rank=i=>S.due[i]&&S.due[i]<=now?0:1;
  queue=shuffle(list.slice()).sort((a,b)=>rank(a)-rank(b)).slice(0,size());at=0;shown=false;visit('review');return
 }
 if(S.run&&!S.run.done&&!confirm('Replace the unfinished session? Saved study answers and bookmarks remain. Unsubmitted timed answers will be lost.'))return;
 const chosen=shuffle(list.slice()).slice(0,size()),groups=new Map();
 for(const i of chosen){const g=Q[i].theme?Q[i].paper+Q[i].theme:i;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(i)}
 begin([...groups.values()].flat(),settings.practice.mode==='Timed exam')
}
function timeLeft(){return Math.max(0,Math.ceil((S.run.until-Date.now())/1000))}
function tick(){
 const r=S.run;if(!r||r.done||!r.timed)return;
 if(!timeLeft()){finish(true);return}
 setText('#timer',clock(timeLeft()))
}
function finish(auto=false){
 const r=S.run;if(r.done)return visit('results');
 const skipped=r.choice.filter(k=>k<0).length;
 if(!auto&&(skipped||r.timed)&&!confirm('Finish this session with '+skipped+' unanswered? You can then review all explanations.'))return;
 r.ids.forEach((i,j)=>{if(r.choice[j]>=0)S.result[i]=r.choice[j]===Q[i].correct?1:-1});
 r.done=true;save();if(!auto||['quiz','navigator'].includes(view))visit('results');else if(view==='practice')home(false)
}
function answer(k){
 const r=S.run,i=r.ids[r.pos],q=Q[i];
 if(r.done||(!r.timed&&r.choice[r.pos]>=0)||k>=q.options.length&&r.timed)return;
 if(r.timed&&!timeLeft())return finish(true);
 r.choice[r.pos]=k;
 if(!r.timed)S.result[i]=k===q.correct?1:-1;
 save();quiz(true);
 if(!r.timed)$('#why').scrollIntoView({block:'start'})
}
function quiz(keep=false){
 const r=S.run,i=r.ids[r.pos],q=Q[i],picked=r.choice[r.pos],last=r.pos===r.ids.length-1;
 if(r.timed&&!r.done&&!timeLeft())return finish(true);
 const show=r.done||(!r.timed&&picked>=0),count=r.choice.filter(x=>x>=0).length;
 let h='<div class="stack narrow"><div class="spread"><b>Question '+(r.pos+1)+' of '+r.ids.length+'</b><b class="good">'+(r.done?'Review':r.timed?'<span id="timer">'+clock(timeLeft())+'</span>':count+' answered')+'</b></div>'+bar(count,r.ids.length);
 h+='<div class="spread"><div class="row">'+button(S.star[i]?'★ Saved':'☆ Save','star',S.star[i]?'gold':'')+button('Navigator','navigator')+'</div>'+button(r.done?'Results':'Finish','finish')+'</div>';
 h+='<article class="box"><div class="kicker">'+paper(q)+' · '+kind(q)+' · '+esc(q.topic)+'</div>'+(q.theme?'<p class="note">'+esc(q.theme)+'</p>':'')+'<h1 class="case">'+esc(q.stem)+'</h1><div class="answers">';
 q.options.forEach((v,k)=>{
  const cls=show?k===q.correct?'right':picked===k?'wrong':'':picked===k?'pick':'';
  h+=button('<b>'+key(k)+'</b><span>'+esc(v)+(cls==='right'?' ✓':cls==='wrong'?' ✕':'')+'</span>','answer',cls,k,show)
 });
 h+='</div>';
 if(show){
  const reason=(j,title,cls)=>'<div class="explain '+cls+'"><b>'+title+' · '+key(j)+'. '+esc(q.options[j])+'</b><p>'+esc(j===q.correct?q.why:q.wrong[j])+'</p></div>';
  h+='<div id="why" style="scroll-margin-top:16px">';
  if(picked!==q.correct&&picked>=0&&picked<q.options.length)h+=reason(picked,'Your choice','wrong');
  h+=reason(q.correct,picked===q.correct?'Correct':picked<0?'Skipped · answer':picked===q.options.length?'Revealed':'Correct answer','right')+'<details><summary>Why the other options don’t fit</summary>';
  q.options.forEach((v,k)=>{if(k!==q.correct&&k!==picked)h+='<div class="detail"><b>'+key(k)+'. '+esc(v)+'</b><p>'+esc(q.wrong[k])+'</p></div>'});
  h+='</details><div class="source">'+link(q.ref,q.label)+'</div>'+readingLabel(q)+(q.paper==='X'?'<p class="note warn">Supplementary non-UK material. Check the source key before relying on it.</p>':'')+'</div>'
 }
 h+='<div class="spread actions">'+button('Back','move','',-1,r.pos===0)+(!show&&!r.timed?button('Show answer','answer','',q.options.length):!show&&picked>=0?button('Clear','answer','',-1):'')+button(last?r.done?'Results':'Finish':'Next',last?'finish':'move','primary',1)+'</div></article></div>';
 page('practice',h,keep)
}
function jump(p){if(p<0||p>=S.run.ids.length)return;S.run.pos=p;save();visit('quiz')}
function missed(){return S.run.ids.filter((i,j)=>S.run.choice[j]!==Q[i].correct)}
function results(){
 const r=S.run,bad=missed(),total=r.ids.length,score=total-bad.length,skip=r.choice.filter(v=>v<0).length,revealed=r.ids.filter((i,j)=>r.choice[j]===Q[i].options.length).length;
 let h=hero('Session review',score+' of '+total+' correct',[Math.round(100*score/total)+'%',bad.length-skip-revealed+' incorrect',revealed+' revealed',skip+' skipped']);
 h+='<div class="stack narrow"><div class="row">'+button('Review answers','jump','primary',0)+(bad.length?button('Retry missed','retry'):'')+button('Navigator','navigator')+button('New session','practice')+'</div><section class="box"><h2>By topic</h2><p class="note">Select a topic to open its first question.</p>';
 const stats=new Map();
 r.ids.forEach((i,j)=>{const q=Q[i],topic=paper(q)+' · '+q.topic;if(!stats.has(topic))stats.set(topic,{first:j,right:0,count:0});const s=stats.get(topic);s.count++;if(r.choice[j]===q.correct)s.right++});
 for(const [topic,s] of stats)h+='<div class="spread detail">'+button(esc(topic),'jump','',s.first)+'<b>'+s.right+' / '+s.count+'</b></div>';
 page('practice',h+'</section></div>')
}
function navigatorPage(){
 const r=S.run;
 let h='<section class="box stack narrow"><div class="spread"><h2>Question navigator</h2>'+button('Return','quiz')+'</div><p class="sub">'+(r.done?'Green is correct. Red marks mistakes.':'Blue marks answered questions.')+' A star marks a bookmark.</p><div class="nums">';
 r.ids.forEach((i,j)=>{h+=button(String(j+1)+(S.star[i]?'★':''),'jump','number '+(j===r.pos?'current ':'')+(r.choice[j]===-1?'':!r.done?'filled':r.choice[j]===Q[i].correct?'good':'bad'),j)});
 page('practice',h+'</div>'+button(r.done?'Results':'Finish session','finish','primary')+'</section>')
}

