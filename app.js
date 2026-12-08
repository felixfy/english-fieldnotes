const main = document.getElementById("main");
const nav = document.getElementById("nav");
const notice = document.getElementById("notice");
const shapes = {
  music:'<path d="M8 17V5l12-2v12M8 8l12-2"/><ellipse cx="5" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
  home:'<path d="m3 10 9-7 9 7v10H15v-6H9v6H3z"/>',
  map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
  book:'<path d="M4 4h12a3 3 0 0 1 3 3v14H6a3 3 0 0 1-3-3V6a2 2 0 0 1 1-2zm-1 14a3 3 0 0 1 3-3h13M8 8h6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  flag:'<path d="M5 21V4c4-4 9 4 14-1v10c-5 5-10-3-14 1"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  stamp:'<path d="M5 16c0-3 4-2 5-5 0-2-2-2-2-5a4 4 0 0 1 8 0c0 3-2 3-2 5 1 3 5 2 5 5v2H5zM4 21h16"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>',
  binoculars:'<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="m2 15 3-10h4l1 11m4 0 1-11h4l3 10m-12-4h4"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 7-2 7-7 3 3-7z"/>',
  leaf:'<path d="M20 3C4 3 1 11 6 17s15 2 14-14zM3 21 15 9"/>',
  bus:'<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 11h16M8 6h8M7 19v2m10-2v2M7 15h1m8 0h1"/>',
  cup:'<path d="M3 9h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zm14 1h2a3 3 0 0 1 0 6h-2M7 2v3m5-3v3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',
  headphones:'<path d="M3 15v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="12" width="4" height="8" rx="2"/><rect x="17" y="12" width="4" height="8" rx="2"/>',
  ticket:'<path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 7v2m0 2v2m0 2v2"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>', back:'<path d="m15 5-7 7 7 7"/>', play:'<path fill="currentColor" stroke="none" d="M6 3v18l15-9z"/>',
  star:'<path d="m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/>'
};
function icon(name, size=19) {
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+shapes[name]+'</svg>';
}
const storageKey = "english-fieldnotes-v1";
function readState() {
  let raw;
  try { raw=JSON.parse(localStorage.getItem(storageKey)); } catch {}
  return { dates:Array.isArray(raw?.dates)?raw.dates:[], stamps:Array.isArray(raw?.stamps)?raw.stamps:[],
    words:Array.isArray(raw?.words)?raw.words:[], steps:raw?.steps || {} };
}
let state=readState(), filter="全部", audio=null, pendingAnswer=false;
function tell(message){notice.textContent=message;notice.classList.add("show");clearTimeout(tell.timer);tell.timer=setTimeout(()=>notice.classList.remove("show"),2800);}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{tell("当前浏览器无法保存进度，仍可继续本次学习。");}}
function dayKey(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function week(){
  const start=new Date();start.setDate(start.getDate()-(start.getDay()+6)%7);
  return Array.from("一二三四五六日",(label,i)=>{let d=new Date(start);d.setDate(d.getDate()+i);return {label,date:dayKey(d)};});
}
function currentLesson(){return lessons.find(l=>!state.stamps.includes(l.id)) || lessons[0];}
function stopAudio(){if(audio){audio.pause();audio=null;} document.querySelectorAll(".playing").forEach(el=>el.classList.remove("playing"));}
function soundButton(key,label){return '<button class="sound" data-sound="'+key+'">'+icon("sound")+' '+label+'</button>';}
function passportPanel(){
  const days=week(), done=days.filter(d=>state.dates.includes(d.date)).length;
  return '<aside class="passport-panel"><div class="passport-top"><div class="paper-code">EXPLORER PASSPORT</div><h2>我的探险护照</h2></div><div class="seal" aria-hidden="true"><span>FIELD NOTES</span>'+icon("compass",32)+'<small>EXPLORER</small></div><div class="stats"><div><b>'+state.stamps.length+'</b><span>探险印章</span></div><i></i><div><b>'+state.words.length+'</b><span>收藏单词</span></div></div><div class="week-label"><strong>本周足迹</strong><span>'+done+' / 7 天</span></div><div class="week">'+days.map(d=>'<div class="'+(d.date===dayKey()?'today ':'')+(state.dates.includes(d.date)?'visited':'')+'" aria-label="周'+d.label+(state.dates.includes(d.date)?' 已学习':'')+'"><span>'+d.label+'</span><i>'+(state.dates.includes(d.date)?icon("check",14):'')+'</i></div>').join("")+'</div><a class="passport-link" href="#passport">'+icon("book",17)+' 翻开我的护照 '+icon("chevron",14)+'</a></aside>';
}
function card(l){
  return '<a class="card" href="#lesson/'+l.id+'"><div class="card-art"><img src="assets/'+l.image+'.webp" alt="'+l.place+'场景插画"><span class="tag '+l.color+'">'+l.kind+'</span></div><div class="card-info"><div class="card-en">'+l.en+'</div><h3>'+l.title+'</h3><div class="card-meta"><span>'+icon("headphones",15)+' 听说练习</span><em></em><span>3 个单词</span>'+(state.stamps.includes(l.id)?'<span class="earned">'+icon("check",15)+' 已完成</span>':'')+'</div></div></a>';
}
function home(){
  const l=currentLesson();
  return '<div class="welcome"><div><h1>你好，小探险家！<span class="sunmark">'+icon("sun",32)+'</span></h1><p>翻开今天的手记，用英语探索世界。</p></div><span class="dateline">'+icon("calendar",16)+new Intl.DateTimeFormat("zh-CN",{month:"long",day:"numeric",weekday:"long"}).format(new Date())+'</span></div>'+homeActivities()+'<div class="feature-grid"><article class="hero '+(l.id==="rainforest"?"":"other")+'"><img class="hero-art" src="assets/'+l.image+'.webp" alt="'+l.place+'场景插画"><div class="hero-shade"></div><div class="hero-content"><span class="mission">'+icon("binoculars",16)+' 今日探险</span><div class="hero-name"><h2>'+l.title+'</h2><div>'+l.en+'</div></div><p>'+l.intro+'</p><a class="start" href="#lesson/'+l.id+'">'+icon("play",17)+(state.steps[l.id]?'继续探险':'开始探险')+'</a></div><span class="location">'+icon("pin",14)+l.place+'</span></article>'+passportPanel()+'</div><section class="destinations"><div class="section-head"><div><span class="eyebrow"><i></i> EXPLORATION ROUTES</span><h2>探索更多目的地</h2></div><a class="all" href="#map">全部路线 '+icon("chevron",15)+'</a></div><div class="cards">'+lessons.filter(x=>x.id!==l.id).map(card).join("")+'</div></section>';
}
function heading(en,title,desc){return '<div class="page-heading"><span class="eyebrow"><i></i>'+en+'</span><h1>'+title+'</h1><p>'+desc+'</p></div>';}
function mapView(){
  const filters=["全部","自然观察","城市漫游","生活对话"];
  return heading("EXPEDITION ATLAS","探险地图","选择一个目的地，练习在那里用得上的英语。")+'<div class="filters" aria-label="路线分类">'+filters.map(v=>'<button data-filter="'+v+'" aria-pressed="'+(filter===v)+'" class="'+(filter===v?'selected':'')+'">'+v+'</button>').join("")+'</div><div class="cards map-cards">'+lessons.filter(l=>filter==="全部"||l.kind===filter).map(card).join("")+'</div>';
}
function passportView(){
  return heading("EXPLORER PASSPORT","我的探险护照","完成一条路线，就能在护照上盖下目的地印章。")+'<div class="passport-layout">'+passportPanel()+'<section class="sheet"><h2>目的地印章</h2><div class="stamp-grid">'+lessons.map(l=>{const earned=state.stamps.includes(l.id);return '<a class="stamp-tile '+(earned?"unlocked":"")+'" href="#lesson/'+l.id+'"><div class="stamp-art">'+icon(l.stamp,31)+'</div><b>'+l.place+'</b><small>'+(earned?'已收集 · 再次探险':'前往收集')+'</small></a>';}).join("")+'</div></section></div><p class="local-note">学习进度保存在当前设备的浏览器中。</p>';
}
function notebook(){
  const items=lessons.flatMap(l=>l.words.map((w,i)=>({l,w,key:l.id+"-"+i}))).filter(item=>state.words.includes(item.key));
  return heading("WORD JOURNAL","我的单词本","把旅途中遇到的词收进来，回来再听一遍。")+(items.length?'<div class="word-grid">'+items.map(({l,w,key})=>'<article class="word-card"><small>'+l.title+'</small><h2 lang="en">'+w[0]+'</h2><p>'+w[1]+'</p><div>'+soundButton(key,"听发音")+'<button data-save="'+key+'" class="text-btn">移出单词本</button></div></article>').join("")+'</div>':'<div class="empty"><span>'+icon("book",38)+'</span><h2>单词本的第一页，等你来写</h2><p>探险时，点单词旁的书签就能收藏。</p><a class="primary" href="#lesson/'+currentLesson().id+'">去探险</a></div>');
}
const stages=["听一听","认单词","开口说","小挑战"];
function wordRows(l){
  return l.words.map(([en,zh],i)=>{const key=l.id+"-"+i, saved=state.words.includes(key);return '<div class="word-row"><div><strong lang="en">'+en+'</strong><span>'+zh+'</span></div><button class="round" data-sound="'+key+'" aria-label="听 '+en+' 发音">'+icon("sound")+'</button><button class="round '+(saved?'saved':'')+'" data-save="'+key+'" aria-pressed="'+saved+'" aria-label="收藏 '+en+'">'+icon("bookmark")+'</button></div>';}).join("");
}
function lessonView(l){
  const s=Number(state.steps[l.id])||0;
  const progress='<ol class="steps">'+stages.map((v,i)=>'<li class="'+(i===s?'active':i<s?'finished':'')+'"><i>'+(i<s?icon("check",14):i+1)+'</i>'+v+'</li>').join("")+'</ol>';
  let body="";
  if(s===0)body='<h2>听听现场的英语</h2><p>'+l.goal+'</p><blockquote lang="en">'+l.line+'</blockquote>'+soundButton(l.id+"-line","听示范")+'<details><summary>查看中文提示</summary><p>'+l.zh+'</p></details>';
  if(s===1)body='<h2>把新词装进行囊</h2><p>点喇叭听发音，点书签收藏想复习的词。</p><div class="word-list">'+wordRows(l)+'</div>';
  if(s===2)body='<h2>轮到你开口啦</h2><p>'+l.task+'</p><blockquote lang="en">'+l.model+'</blockquote>'+soundButton(l.id+"-model","听示范，跟着说")+'<details><summary>查看中文提示</summary><p>'+l.modelZh+'</p></details>';
  if(s===3)body='<h2>完成你的探险挑战</h2><p>'+l.question+'</p><div class="choices">'+l.options.map((o,i)=>'<button data-choice="'+i+'"><b>'+String.fromCharCode(65+i)+'</b>'+o+'</button>').join("")+'</div><div id="feedback" role="status"></div>';
  return '<a class="return" href="#map">'+icon("back",15)+' 探险地图</a><div class="lesson-layout"><aside class="lesson-cover"><img src="assets/'+l.image+'.webp" alt="'+l.place+'场景"><div><span class="eyebrow">'+l.region+'</span><h1>'+l.title+'</h1><i lang="en">'+l.en+'</i><p>'+icon("pin",16)+l.place+'</p></div></aside><section class="lesson-sheet">'+progress+'<div class="activity">'+body+'</div><div class="actions">'+(s?'<button class="text-btn" data-prev>上一步</button>':'<span></span>')+(s<3?'<button class="primary" data-next>'+(s===2?'我说好了，去挑战':'下一步')+'</button>':'<button class="primary" data-finish disabled>领取探险印章</button>')+'</div></section></div>';
}
function result(l){
  return '<section class="result sheet"><div class="stamp-art">'+icon(l.stamp,50)+'</div><span class="eyebrow">'+l.region+'</span><h1>获得'+l.place.split(" · ").pop()+'印章！</h1><p>你完成了《'+l.title+'》，现在试着把这句话说给家人听。</p><blockquote lang="en">'+l.model+'</blockquote>'+soundButton(l.id+"-model","再听一遍")+'<div class="result-actions"><a class="primary" href="#passport">查看我的护照</a><a class="text-btn" href="#map">探索下一站</a></div></section>';
}
function route(){
  const [view,id]=location.hash.slice(1).split("/");
  const l=lessons.find(item=>item.id===id);
  if(view==="lesson"&&l)return {view,l};
  if(view==="result"&&l&&state.stamps.includes(id))return {view,l};
  return {view:["map","book","passport","listen","power","pet","songs","tree"].includes(view)?view:"home"};
}
function render(moveFocus=false){
  const {view,l}=route();
  const selected=view==="lesson"?"map":view;
  nav.innerHTML=[["home","compass","营地"],["listen","headphones","熏听"],["power","book","Power Up 题库"],["songs","music","歌曲"],["tree","leaf","单词树"],["pet","leaf","伙伴"],["map","map","地图"],["book","bookmark","单词本"]].map(([url,ic,label])=>'<a href="#'+url+'" '+(selected===url?'aria-current="page"':'')+'>'+icon(ic,18)+label+'</a>').join("");
  main.innerHTML=view==="tree"?wordTree.page():view==="songs"?songs.page():view==="listen"?listening.page():view==="power"?practice.page():view==="pet"?petView():view==="home"?home():view==="map"?mapView():view==="book"?notebook():view==="passport"?passportView():view==="result"?result(l):lessonView(l);
  if(view==="power")practice.drawPieces();
  if(view==="tree")wordTree.draw();
  loadCampPage(view);
  if(view==="songs")songs.mount().catch(storageError);
  if(moveFocus){window.scrollTo(0,0);main.focus({preventScroll:true});}
}
main.addEventListener("click",async ev=>{
  const b=ev.target.closest("button");if(!b)return;
  const {view,l}=route();
  if(b.dataset.sound){stopAudio();const clip=playback.bind(new Audio("assets/audio/"+b.dataset.sound+".mp3"));audio=clip;b.classList.add("playing");clip.onended=()=>{if(audio===clip)stopAudio();};try{await clip.play();}catch{if(audio===clip){stopAudio();tell("音频暂时无法播放，请重试。");}}return;}
  if(b.dataset.filter){filter=b.dataset.filter;render();main.querySelector('[aria-pressed="true"]').focus();return;}
  if(b.dataset.save){
    const key=b.dataset.save,has=state.words.includes(key);
    state.words=has?state.words.filter(k=>k!==key):[...state.words,key];persist();tell(has?"已移出单词本":"已收藏到单词本");
    if(view==="book")render();else{b.classList.toggle("saved",!has);b.setAttribute("aria-pressed",!has);}return;
  }
  if(view!=="lesson")return;
  if(b.hasAttribute("data-next")||b.hasAttribute("data-prev")){
    state.steps[l.id]=(Number(state.steps[l.id])||0)+(b.hasAttribute("data-next")?1:-1);pendingAnswer=false;persist();stopAudio();render(true);return;
  }
  if(b.hasAttribute("data-choice")){
    const correct=Number(b.dataset.choice)===l.answer;
    main.querySelectorAll("[data-choice]").forEach(x=>x.classList.remove("right","wrong"));
    b.classList.add(correct?"right":"wrong");pendingAnswer=correct;
    document.getElementById("feedback").textContent=correct?"答对了！可以盖章啦。":"再试一次。"+l.hint;
    main.querySelector("[data-finish]").disabled=!correct;return;
  }
  if(b.hasAttribute("data-finish")&&pendingAnswer){
    if(!state.stamps.includes(l.id))state.stamps.push(l.id);
    if(!state.dates.includes(dayKey()))state.dates.push(dayKey());
    delete state.steps[l.id];persist();location.hash="result/"+l.id;
  }
});
window.addEventListener("hashchange",()=>{wordTree.stop();songs.leave();listening.leave();practice.stop();stopAudio();pendingAnswer=false;render(true);});
render();
