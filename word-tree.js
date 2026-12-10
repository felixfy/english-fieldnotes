const wordTree = (() => {
  const british=typeof ukSupplement==="undefined"?{ipa:{},audio:{},source:{},labelled:[],coverage:null}:ukSupplement;
  const words = new Map(), adjacent = new Map(), links = new Set(), familyInfo = new Map();
  const byText = new Map(), concepts = new Map();
  const storeKey = "fieldnotes-word-network-v1";
  const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const esc = text => safeText(String(text));
  const rootIds = ["one","port","spect","form","tele","graph","play"];
  let dictionary, dictionaryWords;
  function loadDictionary() {
    if(!dictionary) dictionary=fetch("assets/word-network/families.json").then(async r=>{
      if(!r.ok)throw Error("dictionary");
      const families=await r.json();dictionaryWords=new Map();
      for(const list of Object.values(families))for(const [,en,zh] of list){
        if(!dictionaryWords.has(en))dictionaryWords.set(en,zh);
      }
      return families;
    }).catch(e=>{dictionary=null;throw e;});
    return dictionary;
  }
  function saveDictionary(en,zh,from,type) {
    const custom=stored();merge(custom);
    const existing=byText.get(en),id=existing||"dict-"+encodeURIComponent(en);
    if(!existing){
      const hint=from ? "先想 "+words.get(from).en+"，再用“"+type+"”这条线索回想 "+en+"（"+zh+"）。" : "想象一个能表现“"+zh+"”的画面，遮住英文，试着说出 "+en+"。";
      custom.nodes.push([id,en,zh,hint]);
    }
    if(from && from!==id && !related(from).some(n=>n.id===id))custom.edges.push([from,type,id]);
    try{localStorage.setItem(storeKey,JSON.stringify(custom));}
    catch{tell("当前浏览器未能保存新分支。");return;}
    merge(custom);location.hash=href(id);
  }
  let mode = "tree", expanded = new Set(), limits = new Map(), lastId = "", graphPage = 0;
  let sound, soundTicket = 0, observer;
  function register(id,en,zh,hint,recorded) {
    words.set(id,{id,en,zh,hint,recorded});
    if (!byText.has(en.toLowerCase())) byText.set(en.toLowerCase(),id);
  }
  function connect(from,type,to) {
    const key = JSON.stringify([from,type,to]);
    if (from===to || !words.has(from) || !words.has(to) || links.has(key)) return;
    const edge={from,type,to};
    for(const id of [from,to]){
      if(!adjacent.has(id))adjacent.set(id,[]);
      adjacent.get(id).push(edge);
    }
    links.add(key);
  }
  for(const [en,zh,hint] of wordAtlas.nodes) register(slug(en),en,zh,hint,true);
  for(const [a,t,b] of wordAtlas.edges) connect(slug(a),t,slug(b));
  const joins = new Set(["bicycle","tricycle","unicycle","backpack"]);
  for(const [sense,en,zh,parent] of wordConcepts) {
    const id = joins.has(en) ? slug(en) : "wn-"+sense;
    concepts.set(sense,id);
    if (!words.has(id)) {
      const family=words.get(concepts.get(parent));
      const hint=family ? "把“"+zh+"”画在“"+family.zh+"”下面。遮住英文，从大类出发回想 "+en+"。" : "闭眼想一个属于“"+zh+"”的例子，再用英文 "+en+" 给这一组起名。";
      register(id,en,zh,hint,true);
    }
  }
  for(const [sense,,,parent] of wordConcepts) if(parent) connect(concepts.get(parent),"下位概念",concepts.get(sense));
  for(const [from,type,to] of [
    ["transport","意思相关","vehicle"],["play the piano","乐器联想","piano"],["play","活动联想","sport"],
    ["play","活动联想","game"],["unicorn","想象联想","animal"],["portable","物品联想","tool"],
    ["carry","物品联想","container"],["uniform","衣物联想","clothing"],["only","场景联想","food"],
    ["backpack","校园联想","school"],["school","教室联想","furniture"],["inspect","观察对象","plant"],
    ["playground","运动联想","body part"],["port","动作联想","carry"]
  ]) connect(byText.get(from),type,byText.get(to));
  const lexicalIds=wordLibrary.words.map(([en,zh])=>{
    const existing=byText.get(en);
    if(existing && !words.get(existing).zh.includes("拉丁词根"))return existing;
    const id="lex-"+en;
    register(id,en,zh,"",false);
    return id;
  });
  const sourcesByWord=new Map();
  for(const [key,label,meaning,hint,group,examples] of wordLibrary.roots){
    const base=words.get(key);
    const id=base?key:"root-"+key;
    if(!base)register(id,label,meaning,hint,false);
    familyInfo.set(id,{id,label,meaning,group,examples});
    const relation=group==="基础词缀"?"词缀构词":group==="基础词族"?"基础词族":"词根关联";
    for(const i of examples){
      const child=lexicalIds[i];
      if(id===child)continue;
      connect(id,relation,child);
      if(!sourcesByWord.has(child))sourcesByWord.set(child,label+"（"+meaning+"）");
    }
  }
  const relationNames=["派生关联","反义表达","词典近义","下位概念","相近性质"];
  for(const [a,b,t] of wordLibrary.edges)connect(lexicalIds[a],relationNames[t],lexicalIds[b]);
  for(const id of lexicalIds){
    const w=words.get(id);if(w.hint)continue;
    const source=sourcesByWord.get(id);
    const edge=adjacent.get(id)?.[0],peer=edge&&words.get(edge.from===id?edge.to:edge.from);
    w.hint=source?"用 "+source+" 作线索，把 "+w.en+" 和它的中文意思连起来。":
      peer?"先回想 "+peer.en+"，再沿“"+edge.type+"”这条线想起 "+w.en+" 的意思。":
      "想一个能用到 "+w.en+" 的场景，然后遮住英文试着回忆。";
  }
  function stored() {
    try {const r=JSON.parse(localStorage.getItem(storeKey)||"{}"); return {nodes:r.nodes||[],edges:r.edges||[]};}
    catch {return {nodes:[],edges:[]};}
  }
  function merge(record) {
    for(const [id,en,zh,hint] of record.nodes) if(!words.has(id)) register(id,en,zh,hint,false);
    for(const [a,t,b] of record.edges) connect(a,t,b);
  }
  merge(stored());
  function current() {const id=location.hash.split("/")[1]; return words.has(id)?id:"one";}
  function related(id) {
    const list=[],seen=new Set();
    for(const e of adjacent.get(id)||[]) {
      const out=e.from===id,other=out?e.to:e.from;
      if(seen.has(other))continue;
      seen.add(other);
      list.push({id:other,type:e.type==="下位概念"?(out?"具体种类":"所属大类"):e.type,out});
    }
    return list.sort((a,b)=>Number(b.out)-Number(a.out));
  }
  const href=id=>"#tree/"+id;
  const dictionaryUrl=en=>/^[a-z]+$/i.test(en)?"https://dictionary.cambridge.org/pronunciation/english/"+encodeURIComponent(en.toLowerCase()):"https://dictionary.cambridge.org/search/english/?q="+encodeURIComponent(en);
  function pronunciation(w){
    const group=familyInfo.get(w.id);
    const word=group&&
      (w.id.startsWith("root-")||/^-|-$/.test(w.en)||w.zh.includes("拉丁词根"))?
      wordLibrary.words[group.examples[0]][0]:w.en.toLowerCase();
    const ipa=Object.hasOwn(british.ipa,word)?british.ipa[word]:Object.hasOwn(wordSpeech.ipa,word)?wordSpeech.ipa[word]:[];
    return {word,example:word!==w.en.toLowerCase(),ipa};
  }
  function clipFor(word,reading="") {
    const extra=Object.hasOwn(british.audio,word)?british.audio[word]:null;
    const split=wordSpeech.multi.includes(word)||british.labelled.includes(word);
    const clip=extra?.[reading]||(!split&&extra?.["*"]);
    if(clip)return clip;
    if(!split&&Object.hasOwn(wordSpeech.voices,word))return [word,...wordSpeech.voices[word]];
    return null;
  }
  function playControl(w,word,reading,clip) {
    const [spoken,file,,source,author,license,licenseUrl]=clip;
    const text=spoken===word?(file?"真人英音":"在线真人英音"):"录音内容 · "+spoken;
    return '<div class="wt-sources"><button type="button" class="wt-say" data-wt-say="'+esc(w.id)+'" data-wt-term="'+esc(word)+'" data-wt-reading="'+esc(reading)+'" aria-label="播放 '+esc(spoken+' '+reading)+' 的真人英音">'+icon("sound",17)+'</button><small>'+esc(text)+'</small>'+
      '<details><summary>录音出处</summary><span>'+esc(author)+' · <a href="'+esc(source)+'" target="_blank" rel="noopener">原文件</a> · <a href="'+esc(licenseUrl||source)+'" target="_blank" rel="noopener">'+esc(license)+'</a></span></details></div>';
  }
  function lookupSound(word,sense,phones) {
    const query=encodeURIComponent(word);
    const label=esc([word,sense,phones].filter(Boolean).join(" "));
    return '<div class="wt-lookup"><a href="https://dict.youdao.com/result?lang=en&amp;word='+query+'" target="_blank" rel="noopener" aria-label="去有道查 '+label+' 的英音">有道查英音 ↗</a>'+
      '<a href="https://fanyi.baidu.com/mtpe-individual/multimodal?lang=en2zh&amp;query='+query+'" target="_blank" rel="noopener" aria-label="去百度查 '+label+' 的读音">百度查音 ↗</a></div>';
  }
  function soundTools(w) {
    const {word,ipa,example}=pronunciation(w),url=dictionaryUrl(word),ordinary=clipFor(word);
    const source=british.source[word];
    const ref=source==="britfone"?"https://github.com/JoseLlarena/Britfone":source==="editorial"||wordSpeech.cambridge.includes(word)?url:"https://en.wiktionary.org/wiki/"+encodeURIComponent(word.replace(/ /g,"_"))+"#English";
    const rows=ipa.map(([sense,phones])=>{
      const clip=ordinary?null:clipFor(word,phones);
      return '<div class="wt-reading"><div>'+ (sense?'<small>'+esc(sense)+'</small> ':"")+'<b lang="en">'+esc(phones)+'</b></div>'+
        (clip?playControl(w,word,phones,clip):!ordinary?lookupSound(word,sense,phones):'')+'</div>';
    }).join("");
    return '<div class="wt-pron">'+(example?'<small>用例词读音 · '+esc(word)+'</small>':'')+
      (rows?'<div class="wt-ipa"><small>英式音标</small>'+rows+'</div>':'<small>音标待补</small>')+
      (ordinary?playControl(w,word,"",ordinary):!rows?lookupSound(word):'')+
      '<div class="wt-sources"><a href="'+esc(ref)+'" target="_blank" rel="noopener">'+(source==="editorial"?'词典对照':rows?'音标出处':'词典查询')+' ↗</a>'+
      (rows&&ref!==url?'<a href="'+esc(url)+'" target="_blank" rel="noopener">剑桥对照 ↗</a>':'')+'</div></div>';
  }
  function card(w,small=false) {
    const hint=w.en==="eagle"?"听末尾轻轻收住的 /l/。一只鹰是 an eagle，多只鹰是 eagles，复数才加 /z/。":w.hint;
    return '<div class="wt-word'+(small?' compact':'')+'"><div><a lang="en" href="'+href(w.id)+'">'+esc(w.en)+'</a></div><p>'+esc(w.zh)+'</p>'+soundTools(w)+'<small>'+esc(hint)+'</small></div>';
  }
  function branch(id,path,ancestors) {
    const all=related(id).filter(n=>!ancestors.includes(n.id)),max=limits.get(path)||5;
    if(!all.length)return "";
    return '<ul class="wt-branches">'+all.slice(0,max).map(n=>{
      const sub=path+"/"+n.id,w=words.get(n.id),visited=[...ancestors,n.id];
      const has=related(n.id).some(x=>!visited.includes(x.id)),open=expanded.has(sub);
      return '<li><span class="wt-edge">'+esc(n.type)+'</span>'+card(w,true)+(has?'<button class="wt-expand" data-wt-expand="'+esc(sub)+'" aria-expanded="'+open+'">'+(open?'收起分支':'展开分支')+'</button>':'')+(open?branch(n.id,sub,visited):'')+'</li>';
    }).join("")+(all.length>max?'<li><button class="wt-expand" data-wt-more="'+esc(path)+'">再看 '+Math.min(5,all.length-max)+' 个关联</button></li>':'')+'</ul>';
  }
  function graph(id) {
    const list=related(id),per=6,pages=Math.max(1,Math.ceil(list.length/per));graphPage%=pages;
    const near=list.slice(graphPage*per,(graphPage+1)*per);
    const peer=n=>'<article class="wt-peer" data-wt-vertex="'+esc(n.id)+'"><span class="wt-edge">'+esc(n.type)+'</span>'+card(words.get(n.id),true)+'</article>';
    return '<div class="wt-graph" id="wt-graph"><svg aria-hidden="true"></svg><div class="wt-peers">'+near.filter((_,i)=>i%2===0).map(peer).join("")+'</div><article class="wt-centre" data-wt-vertex="'+esc(id)+'">'+card(words.get(id))+'</article><div class="wt-peers">'+near.filter((_,i)=>i%2===1).map(peer).join("")+'</div></div>'+
      (pages>1?'<button class="wt-expand" data-wt-page>换一组关联 · '+(graphPage+1)+' / '+pages+'</button>':'');
  }
  function lines() {
    const box=document.getElementById("wt-graph");if(!box)return;
    const bounds=box.getBoundingClientRect(), svg=box.querySelector("svg"),pos=new Map();
    for(const node of box.querySelectorAll("[data-wt-vertex]")){
      const r=node.getBoundingClientRect();pos.set(node.dataset.wtVertex,[r.left+r.width/2-bounds.left,r.top+r.height/2-bounds.top]);
    }
    const drawn=new Set();let markup="";
    for(const id of pos.keys())for(const {from,to} of adjacent.get(id)||[]) {
      if(!pos.has(from)||!pos.has(to))continue;
      const key=[from,to].sort().join("/");if(drawn.has(key))continue;drawn.add(key);
      const [x1,y1]=pos.get(from),[x2,y2]=pos.get(to);
      markup+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" class="'+(from===current()||to===current()?'direct':'cross')+'"/>';
    }
    svg.innerHTML=markup;
  }
  function draw() {
    const area=document.getElementById("wt-area");if(!area)return;
    observer?.disconnect();const id=current();
    area.innerHTML=mode==="web"?graph(id):'<article class="wt-root">'+card(words.get(id))+'</article>'+branch(id,id,[id]);
    const find=document.getElementById("wt-find");
    if(find)find.textContent="从 "+words.get(id).en+" 查找更多词典分支";
    for(const b of document.querySelectorAll("[data-wt-mode]"))b.setAttribute("aria-pressed",String(b.dataset.wtMode===mode));
    if(mode==="web"){lines();if(typeof ResizeObserver==="function"){observer=new ResizeObserver(lines);observer.observe(area);}}
  }
  function page() {
    const id=current();
    if(lastId!==id){expanded=new Set(id==="one"?["one/once"]:[]);limits.clear();graphPage=0;lastId=id;}
    return heading("WORD ATLAS","单词树","从一个词出发，顺着词根、短语和意思往外走。点英文，就能把那个词变成新的起点。")+
      '<div class="wt-controls"><nav aria-label="推荐起点">'+rootIds.map(k=>'<a href="'+href(k)+'" '+(k===id?'aria-current="page"':'')+'>'+esc(words.get(k).en)+'</a>').join("")+'</nav><label>找一个词<input id="wt-query" type="search" placeholder="输入英文或中文" autocomplete="off"></label><div id="wt-results"></div></div>'+
      familyPicker()+'<div class="wt-toolbar"><div class="wt-switch"><button data-wt-mode="tree">树形</button><button data-wt-mode="web">网状</button></div><small>'+(british.coverage?british.coverage.ipa.toLocaleString("en-US")+' 个词条有英式音标 · '+british.coverage.audible.toLocaleString("en-US")+' 个可听真人英音':'发音补充包未加载，刷新后可重试')+'</small></div><section class="sheet wt-canvas" id="wt-area"></section>'+
      '<section class="wt-lookup"><button class="wt-expand" id="wt-find">查找更多词典分支</button><div id="wt-options" aria-live="polite"></div></section>'+
      '<details class="sheet wt-add"><summary>给 '+esc(words.get(id).en)+' 添加关联</summary><form id="wt-form"><label>关联到哪个英文词或短语<input name="en" maxlength="70" required placeholder="输入已有词，或创建新词"></label><label>它们怎样相关<select name="type">'+["我的联想","同族词","短语","意思相关","对比联想","场景联想"].map(s=>'<option>'+s+'</option>').join("")+'</select></label><label>新词的中文意思<input name="zh" maxlength="100" placeholder="已有词会沿用原释义"></label><label>你打算怎样记住它<input name="hint" maxlength="200" placeholder="写一个画面、动作或小窍门"></label><button class="primary">保存关联</button><p id="wt-feedback" role="status"></p></form></details>'+
      '<details class="wt-credit"><summary>词义与英音来源</summary><p>喇叭播放有出处的英音录音。有道和百度的查音链接需要联网。打开词条后，按卡片上的词义和音标选择英式发音。<a href="assets/word-network/credits.html" target="_blank" rel="noopener">来源与许可</a></p></details>';
  }
  function familyPicker(){
    const groups=new Map();
    for(const f of familyInfo.values()){
      if(!groups.has(f.group))groups.set(f.group,[]);
      groups.get(f.group).push(f);
    }
    return '<details class="wt-family-catalog"><summary>按词根学 · '+familyInfo.size+' 组词根、词缀和基础词族</summary>'+[...groups].map(([title,items])=>
      '<section><h3>'+esc(title)+'</h3><div>'+items.map(f=>'<a href="'+href(f.id)+'"><strong lang="en">'+esc(f.label)+'</strong> '+esc(f.meaning)+'<small>'+f.examples.slice(0,3).map(i=>esc(wordLibrary.words[i][0])).join(' · ')+'</small></a>').join("")+'</div></section>').join("")+'</details>';
  }
  function stop() {
    soundTicket++;if(sound){sound.pause();sound=null;}
    observer?.disconnect();
  }
  function recordedUrl(en,reading="") {
    const key=en.toLowerCase(),clip=clipFor(key,reading);
    return clip&&clip[0]===key?(clip[1]?"assets/word-network/native/"+clip[1]:clip[2]):"";
  }
  async function say(word,reading) {
    const clip=clipFor(word,reading);
    const url=clip&&(clip[1]?"assets/word-network/native/"+clip[1]:clip[2]);
    if(!url)return;
    const ticket=++soundTicket;
    if(sound)sound.pause();
    const a=new Audio();sound=a;playback.bind(a);
    a.src=url;
    try{await a.play();}catch{if(ticket===soundTicket)tell("录音未能加载，请检查网络后再点小喇叭。");}
  }
  const dictionaryButton=(en,zh,type)=>'<button class="wt-expand" data-wt-dictionary="'+esc(en)+'" data-zh="'+esc(zh)+'" data-type="'+esc(type)+'">'+esc(en)+' · '+esc(zh)+(type?' · '+esc(type):'')+'</button>';
  document.addEventListener("input",async ev=>{
    if(ev.target.id!=="wt-query")return;
    const q=ev.target.value.trim().toLowerCase(),out=document.getElementById("wt-results");
    if(!q){out.replaceChildren();return;}
    const matches=[...words.values()].filter(w=>w.en.toLowerCase().includes(q)||w.zh.includes(q)).sort((a,b)=>Number(b.en.toLowerCase()===q)-Number(a.en.toLowerCase()===q)).slice(0,10);
    out.innerHTML=matches.map(w=>'<a href="'+href(w.id)+'">'+esc(w.en)+' · '+esc(w.zh)+'</a>').join("");
    if(q.length>=2 && matches.length<8){
      try{
        await loadDictionary();
        if(!out.isConnected||ev.target.value.trim().toLowerCase()!==q)return;
        const extra=[...dictionaryWords].filter(([en,zh])=>!byText.has(en)&&(en.startsWith(q)||zh===q)).sort(([a],[b])=>a.length-b.length).slice(0,6);
        out.insertAdjacentHTML("beforeend",extra.map(([en,zh])=>dictionaryButton(en,zh,"")).join(""));
      }catch{}
    }
    if(!out.childElementCount)out.textContent="暂未收录，可以在下方添加关联。";
  });
  document.addEventListener("click",async ev=>{
    const b=ev.target.closest("button");if(!b)return;
    const d=b.dataset;
    if(d.wtTerm){say(d.wtTerm,d.wtReading);return;}
    if(!document.getElementById("wt-area"))return;
    if(d.wtDictionary){saveDictionary(d.wtDictionary,d.zh,d.type?current():null,d.type);return;}
    if(b.id==="wt-find"){
      const id=current(),out=document.getElementById("wt-options");out.textContent="正在查找…";
      try{
        const families=await loadDictionary();if(!out.isConnected||current()!==id)return;
        const entries=families[words.get(id).en.toLowerCase()]||[];
        const linked=new Set(related(id).map(n=>words.get(n.id).en.toLowerCase()));
        const options=Array.isArray(entries)?entries.filter(([,en])=>!linked.has(en)):[];
        out.innerHTML=options.map(([t,en,zh])=>dictionaryButton(en,zh,t)).join("")||"这个词暂时没有更多词典分支。可以沿已有连线探索，也可以自己添加。";
      }catch{out.textContent="词典暂时无法读取，请再试一次。";}return;
    }
    if(d.wtMode)mode=d.wtMode;
    else if(d.wtExpand){if(expanded.has(d.wtExpand))expanded.delete(d.wtExpand);else expanded.add(d.wtExpand);}
    else if(d.wtMore)limits.set(d.wtMore,(limits.get(d.wtMore)||5)+5);
    else if("wtPage" in d)graphPage++;
    else return;
    draw();
    if(d.wtExpand)document.querySelector('[data-wt-expand="'+d.wtExpand+'"]')?.focus({preventScroll:true});
  });
  document.addEventListener("submit",e=>{
    if(e.target.id!=="wt-form")return;e.preventDefault();
    const fields=new FormData(e.target),value=k=>String(fields.get(k)||"").trim(),en=value("en").replace(/\s+/g," "),type=value("type");
    const note=document.getElementById("wt-feedback");
    if(!/^[a-zA-Z][a-zA-Z '-]*$/.test(en)){note.textContent="请填写英文词或短语。";return;}
    const custom=stored();merge(custom);
    const existing=byText.get(en.toLowerCase()),id=existing||"my-"+slug(en),from=current();
    if(id===from){note.textContent="选一个不同的词来连接。";return;}
    if(related(from).some(n=>n.id===id)){note.textContent="这两个词已经连在一起了。";return;}
    if(!existing){
      if(!value("zh")||!value("hint")){note.textContent="给新词写上中文意思和记忆提示吧。";return;}
      if(words.has(id)){note.textContent="请换一个更明确的英文词条名。";return;}
      custom.nodes.push([id,en,value("zh"),value("hint")]);
    }
    custom.edges.push([from,type,id]);
    try{localStorage.setItem(storeKey,JSON.stringify(custom));}
    catch{note.textContent="保存失败，请检查当前浏览器的存储空间。";return;}
    merge(custom);e.target.reset();draw();note.innerHTML='已经连上了。<a href="'+href(id)+'">从 '+esc(words.get(id).en)+' 继续探索 →</a>';
  });
  window.addEventListener("storage",e=>{if(e.key===storeKey){merge(stored());draw();}});
  function termTools(en){return soundTools({id:"term-"+slug(en),en});}
  return {page,draw,stop,termTools,recordedUrl};
})();
