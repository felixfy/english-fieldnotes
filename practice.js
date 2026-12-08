const practice=(()=>{
  const modes=["听音辨义","语境选词","听写拼词","句子重组","阅读理解"];
  let parts=[],used=[],locked=false,voice=null;
  const levels=()=>globalThis.powerUnits || [];
  const key="fieldnotes-power-v1";
  // These glosses and their example sentences identify the reading in the exercise.
  const quizReadings=new Map([
    ["mouth|嘴巴","/maʊθ/"],["present|礼物","/ˈprez.ənt/"],
    ["invite|邀请","/ɪnˈvaɪt/"],["project|项目作业","/ˈprɒdʒ.ekt/"],
    ["entrance|入口","/ˈentrəns/"],["refill|重新装满","/ˌriːˈfɪl/"],
    ["refund|退款","/ˈriːfʌnd/"],["discount|折扣","/ˈdɪskaʊnt/"],
    ["transfer|换乘","/trænsˈfɜː/"]
  ]);
  function wordRecording([word,gloss]){
    return wordTree.recordedUrl(word,quizReadings.get(word+"|"+gloss));
  }
  function progress(){try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}}
  function saveAnswer(k,correct){
    const p=progress();if(p[k]==="done"||p[k]==="review"&&!correct)return;
    p[k]=correct?"done":"review";
    try{localStorage.setItem(key,JSON.stringify(p));}catch{storageError();}
  }
  function readRoute(){
    const [,lv,unit,question]=location.hash.slice(1).split("/");
    const selected=levels().find(l=>String(l.level)===lv);
    const u=Number(unit)-1,q=Number(question)-1;
    return {level:selected,unit:selected?.units[u],u,q:Number.isInteger(q)&&q>=0&&q<25?q:null};
  }
  const levelName=n=>n===0?"Start Smart":"Level "+n;
  const unitPath=(l,u)=>"#power/"+l.level+"/"+(u+1);
  const answerKey=(l,u,q)=>[l.level,u,q].join(".");
  const taskType=q=>(Math.floor(q/5)+q%5)%5;
  const rowIndex=q=>q%5;
  function shuffled(array,seed){
    const copy=[...array];
    for(let i=copy.length-1;i>0;i--){seed=(Math.imul(seed+37,1664525)+1013904223)>>>0;const j=seed%(i+1);[copy[i],copy[j]]=[copy[j],copy[i]];}
    return copy;
  }
  function compact(text){return text.toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:“”"]/g,"").replace(/\s+/g," ").trim();}
  function chunks(sentence){
    const words=sentence.split(/\s+/),n=Math.ceil(words.length/6);
    const result=[];
    for(let i=0;i<words.length;i+=n)result.push(words.slice(i,i+n).join(" "));
    return result;
  }
  function gap(row){
    const pos=row[2].toLowerCase().indexOf(row[0].toLowerCase());
    return row[2].slice(0,pos)+" _____ "+row[2].slice(pos+row[0].length);
  }
  function counters(l,u,p){
    return Array.from({length:25},(_,i)=>p[answerKey(l,u,i)]).filter(s=>s==="done").length;
  }
  function overview(l){
    const display=l||levels().find(g=>g.level===3)||levels()[0];
    if(!display)return heading("POWER UP","分级练习","正在读取单元题库。");
    const saved=progress();
    const tabs=levels().slice().sort((a,b)=>a.level-b.level).map(g=>'<a class="'+(g===display?'on':'')+'" href="#power/'+g.level+'">'+levelName(g.level)+'</a>').join("");
    return heading("POWER UP · PRACTICE","Power Up 分级练习","按第一版教材的单元主题练习。选你正在学的级别，也可以直接挑战更高一级。")+
      '<nav class="level-tabs" aria-label="教材级别">'+tabs+'</nav><div class="section-head"><div><h2>'+levelName(display.level)+'</h2><p class="sub">9 个单元 · 每单元 25 道原创练习</p></div></div><div class="unit-grid">'+display.units.map((u,i)=>{
        const done=counters(display,i,saved);
        return '<a class="unit-card" href="'+unitPath(display,i)+'"><span>UNIT '+String(i+1).padStart(2,"0")+'</span><h3>'+safeText(u.title)+'</h3><progress value="'+done+'" max="25"></progress><small>'+done+' / 25 题已答对</small></a>';
      }).join("")+'</div>';
  }
  function unitView(l,u,idx){
    const saved=progress(),base=unitPath(l,idx),done=counters(l,idx,saved);
    let first=Array.from({length:25},(_,q)=>q).find(q=>saved[answerKey(l,idx,q)]!=="done")??0;
    return '<a href="#power/'+l.level+'" class="return">'+icon("back",15)+' 返回级别目录</a>'+heading(levelName(l.level).toUpperCase()+" · UNIT "+(idx+1),safeText(u.title),"每组 5 题，包含听辨、选词、拼写、句子重组和理解。可点选任意一题。")+
      '<div class="unit-summary"><strong>已答对 '+done+' / 25 题</strong><a class="primary" href="'+base+'/'+(first+1)+'">'+(done===25?'重新练习':done?'继续练习':'开始练习')+'</a></div><div class="round-grid">'+Array.from({length:5},(_,g)=>'<section class="sheet"><h3>练习 '+(g+1)+'</h3>'+Array.from({length:5},(_,i)=>{
        const q=g*5+i,status=saved[answerKey(l,idx,q)];
        return '<a class="q-link" href="'+base+'/'+(q+1)+'"><span>'+String(q+1).padStart(2,"0")+' · '+modes[taskType(q)]+'</span><small>'+(status==="done"?"已答对":status==="review"?"待复习":"待练")+'</small></a>';
      }).join("")+'</section>').join("")+'</div>';
  }
  function question(l,u,idx,q){
    const r=rowIndex(q),row=u.rows[r],t=taskType(q),base=unitPath(l,idx),seed=11+l.level*503+idx*79+q*7;
    const lead=["听单词或短语，选出它的意思。","读句子，选出最合适的词或短语。","听英语，写出听到的单词或短语。","把词块排成一句完整的话。","阅读短文，回答问题。"][t];
    const cloze=t===1?gap(row):"";
    const prompt=t===4?'<blockquote>'+safeText(row[2])+'</blockquote><h3 lang="en">'+safeText(row[3])+'</h3>':t===1?'<blockquote>'+safeText(cloze)+'</blockquote>':"";
    const spoken=t===4?"朗读短文和问题":t===1?"朗读题目":t===3?"听句子提示":"播放题目";
    const human=(t===0||t===2)&&wordRecording(row);
    const audioLabel=human?"真人英音":"合成练习音";
    let controls="";
    if([0,1,4].includes(t)){
      let answers;
      if(t===4)answers=[row[4],row[5],row[6]];
      else{
        const field=t===0?1:0,others=shuffled(u.rows.filter((_,i)=>i!==r).map(other=>other[field]),seed);
        answers=[row[field],...others.slice(0,2)];
      }
      controls='<div class="choices">'+shuffled(answers.map((s,i)=>({s,correct:i===0})),seed+67).map((o,i)=>'<button data-answer="'+(o.correct?'yes':'no')+'"><b>'+String.fromCharCode(65+i)+'</b>'+safeText(o.s)+'</button>').join("")+'</div>';
    }else if(t===2){
      controls='<form id="spelling"><label for="typed-word">你的拼写</label><input id="typed-word" required autocomplete="off" autocapitalize="off" spellcheck="false"><button class="primary">检查答案</button></form>';
    }else{
      const original=chunks(row[2]);parts=shuffled(original,seed);
      if(parts.join(" ")===original.join(" "))parts.push(parts.shift());
      used=[];
      controls='<div class="sentence-builder"><div id="assembled" aria-label="已选词块"></div><div id="pieces" aria-label="可选词块"></div><button class="primary" id="check-order" disabled>检查顺序</button></div>';
    }
    locked=false;
    return '<a class="return" href="'+base+'">'+icon("back",15)+' '+levelName(l.level)+' · Unit '+(idx+1)+'</a><section class="sheet exercise-sheet"><div class="exercise-index"><span>'+modes[t]+'</span><span>第 '+(q+1)+' / 25 题</span></div><progress max="25" value="'+(q+1)+'"></progress><h1>'+lead+'</h1>'+prompt+
      '<button class="sound" id="question-speech">'+icon("sound")+' '+spoken+'</button> <small>'+audioLabel+'</small>'+controls+'<p id="practice-feedback" role="status"></p><div class="exercise-actions"><a class="text-btn" href="'+base+'">单元题目</a><a id="question-next" hidden class="primary" href="'+(q===24?base:base+"/"+(q+2))+'">'+(q===24?'查看单元进度':'下一题')+'</a></div></section>';
  }
  function drawPieces(){
    if(!document.getElementById("pieces"))return;
    document.getElementById("pieces").innerHTML=parts.map((s,i)=>'<button data-piece="'+i+'" '+(used.includes(i)?"disabled":"")+'>'+safeText(s)+'</button>').join("");
    document.getElementById("assembled").innerHTML=used.map(i=>'<button title="放回词块" data-remove-piece="'+i+'">'+safeText(parts[i])+'</button>').join("")||'<span class="sub">点击下方词块开始组句</span>';
    document.getElementById("check-order").disabled=used.length!==parts.length;
  }
  function respond(correct){
    const {level,unit,u,q}=readRoute();if(!unit||locked)return;
    saveAnswer(answerKey(level,u,q),correct);locked=correct;
    const row=unit.rows[rowIndex(q)],t=taskType(q);
    const hints=["再听一遍，留意词义。","留意空格前后的搭配。","再听一次，也可以先小声拼读。","可以点上方词块放回，再听完整句子。","回到短文，找出支持答案的细节。"];
    document.getElementById("practice-feedback").textContent=correct?"答对了！ "+(t===0||t===2?row[0]+" · "+row[1]:row[2]):"再试一次。"+hints[t];
    document.getElementById("question-next").hidden=!correct;
    if(correct&&t===1){
      stop();
      document.querySelector(".exercise-sheet blockquote").textContent=row[2];
      document.getElementById("question-speech").innerHTML=icon("sound")+" 朗读完整句";
      document.getElementById("practice-feedback").textContent="答对了！点「朗读完整句」，再跟读一遍。";
    }
    if(correct)document.querySelectorAll(".choices button,#spelling input,#spelling button,.sentence-builder button").forEach(b=>b.disabled=true);
  }
  function stop(){
    if(!voice)return;
    voice.pause();
    voice=null;
  }
  function speak(){
    stop();
    const {level,unit,u,q}=readRoute();
    if(!unit||q===null)return;
    const kind=taskType(q);
    const prompt=["word",locked?"sentence":"gap","word","sentence","reading"][kind];
    const native=prompt==="word"?wordRecording(unit.rows[rowIndex(q)]):"";
    const src=native||"assets/practice/"+level.level+"-"+u+"/"+rowIndex(q)+"-"+prompt+".mp3";
    const clip=playback.bind(new Audio(src));
    voice=clip;
    clip.onended=()=>{if(voice===clip)voice=null;};
    clip.play().catch(()=>{
      if(voice===clip){voice=null;tell("题目音频未能播放，请再点一次朗读。");}
    });
  }
  document.addEventListener("click",e=>{
    if(route().view!=="power")return;
    const b=e.target.closest("button");if(!b)return;
    if(b.id==="question-speech"){speak();return;}
    if(locked)return;
    if(b.hasAttribute("data-answer"))respond(b.dataset.answer==="yes");
    if(b.hasAttribute("data-piece")){used.push(Number(b.dataset.piece));drawPieces();}
    if(b.hasAttribute("data-remove-piece")){used=used.filter(i=>i!==Number(b.dataset.removePiece));drawPieces();}
    if(b.id==="check-order"){const {unit,q}=readRoute();respond(compact(used.map(i=>parts[i]).join(" "))===compact(unit.rows[rowIndex(q)][2]));}
  });
  document.addEventListener("submit",e=>{
    if(e.target.id!=="spelling")return;e.preventDefault();
    const {unit,q}=readRoute();respond(compact(document.getElementById("typed-word").value)===compact(unit.rows[rowIndex(q)][0]));
  });
  function page(){
    const {level,unit,u,q}=readRoute();
    if(!level||!unit)return overview(level);
    return q===null?unitView(level,unit,u):question(level,unit,u,q);
  }
  return {page,drawPieces,stop};
})();

