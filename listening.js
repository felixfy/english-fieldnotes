function formatTime(s){
  const n=Math.max(0,Math.floor(s||0));
  return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
}
const listening=(()=>{
  const defaults={goal:15,mode:"sequence",excluded:[],selected:"story-rainforest"};
  const builtin=lessons.map(l=>({id:"story-"+l.id,title:l.title+" · 英文故事",url:"assets/audio/story-"+l.id+".mp3",source:"营地原创"}));
  let settings,tracks=[],records=[],player,active,objectURL,version=0,lastSample,deltaByDay={},inFlight=Promise.resolve();
  const $=id=>document.getElementById(id);
  function page(){
    return heading("LISTENING CAMP","每日熏听","选好今天的听单，按自己的节奏听。")+
      '<div class="camp-columns listening-columns"><section class="sheet player-sheet"><div class="eyebrow">NOW PLAYING</div><h2 id="track-title">正在打开听单…</h2><audio id="daily-player" controls preload="metadata" playsinline aria-label="熏听播放器"></audio>'+
      '<div class="playback-controls"><label>播放模式<select id="loop-mode"><option value="sequence">顺序播放</option><option value="one">单曲循环</option><option value="all">听单循环</option></select></label><button class="sound" id="next-track">下一首</button></div>'+
      '<div class="daily-meter"><div class="meter-label"><strong>今日实际熏听</strong><span id="listen-total">0:00</span></div><progress id="listen-meter" max="900" value="0"></progress><div class="goal-form"><label for="listen-goal">每日目标（分钟）</label><input id="listen-goal" type="number" min="1" max="480" inputmode="numeric"><button class="sound" id="save-goal">保存目标</button></div></div>'+
      '<div id="story-script"></div><details class="history"><summary>每日时长记录</summary><div id="listen-history"></div></details></section>'+
      '<section class="sheet playlist"><div class="eyebrow">DAILY PLAYLIST</div><h2>我的熏听任务</h2><p class="sub">勾选要练的音频，播放时将按听单顺序切换。</p><div id="track-list"></div>'+
      '<details class="import-panel" open><summary>导入音频</summary><p>在百度网盘将音频下载到电脑，或在 iPad 上保存到「文件」，然后选择音频。可一次选择多首。</p><label class="file-label">'+icon("book")+' 选择音频文件<input id="track-files" type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac" multiple></label><span id="import-status" role="status"></span></details>'+netdisk.panel()+'</section></div>';
  }
  function queue(){return tracks.filter(t=>!settings.excluded.includes(t.id));}
  function paintTotals(){
    if(!$("listen-total"))return;
    const today=records.find(d=>d.date===dayKey());
    const seconds=(today?.seconds||0)+(deltaByDay[dayKey()]||0);
    $("listen-total").textContent=formatTime(seconds)+" / "+settings.goal+" 分钟"+(seconds>=settings.goal*60?" · 已完成":"");
    $("listen-meter").max=settings.goal*60;$("listen-meter").value=seconds;
    $("listen-history").innerHTML=records.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(d=>'<p>'+safeText(d.date)+'<b>'+formatTime(d.seconds)+' / '+Number(d.goal)+' 分钟</b></p>').join("")||"<p>播放后会在这里记录每日时长。</p>";
  }
  function paintTracks(){
    if(!$("track-list"))return;
    $("track-list").innerHTML=tracks.map(t=>{
      const checked=!settings.excluded.includes(t.id);
      return '<div class="track-row '+(active?.id===t.id?'current':'')+'"><label><input type="checkbox" data-include="'+safeText(t.id)+'" '+(checked?'checked':'')+' aria-label="加入听单：'+safeText(t.title)+'"></label><button data-track="'+safeText(t.id)+'" '+(checked?'':'disabled')+'><b>'+safeText(t.title)+'</b><small>'+safeText(t.source)+'</small></button>'+icon("headphones",17)+'</div>';
    }).join("");
    $("next-track").disabled=!queue().length;
  }
  function flush(){
    const batch=deltaByDay;deltaByDay={};
    const goal=settings.goal;
    inFlight=inFlight.then(async()=>{
      for(const [date,seconds] of Object.entries(batch)){
        const record=await campDB.change("daily",date,old=>({date,seconds:(old?.seconds||0)+seconds,goal}));
        records=records.filter(d=>d.date!==date).concat(record);
      }
      paintTotals();
    }).catch(storageError);
    return inFlight;
  }
  function sample(){
    if(!player || !lastSample)return;
    const now=performance.now(), wall=Date.now(),media=player.currentTime;
    const elapsed=(now-lastSample.now)/1000, advanced=media-lastSample.media;
    // Seeking and buffering do not earn time. Playback speed affects media time only.
    if(!player.seeking && !player.muted && player.volume>0 && advanced>0 && advanced<=elapsed*player.playbackRate+.35){
      const listened=Math.min(elapsed,advanced/player.playbackRate);
      const from=wall-listened*1000,midnight=new Date(wall).setHours(0,0,0,0);
      const prior=Math.max(0,(midnight-from)/1000);
      if(prior){const key=dayKey(new Date(from));deltaByDay[key]=(deltaByDay[key]||0)+prior;}
      const key=dayKey(new Date(wall));deltaByDay[key]=(deltaByDay[key]||0)+listened-prior;
    }
    lastSample={now,media};
    if(Object.values(deltaByDay).reduce((a,b)=>a+b,0)>=1)flush();
  }
  function begin(){lastSample=player?{now:performance.now(),media:player.currentTime}:null;}
  function end(){sample();lastSample=null;if(settings)flush();}
  async function updateSetting(patch){
    const fresh=await campDB.change("settings","listen",old=>({...defaults,...old,...patch}));
    Object.assign(settings,fresh);
  }
  async function select(t,autoplay){
    const token=++version;
    if(!player)return;
    end();player.pause();player.removeAttribute("src");player.load();
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
    active=t;
    $("track-title").textContent=t?.title||"请先勾选一首音频";
    const script=globalThis.storyTexts?.[t?.id.replace(/^story-/,"")];
    $("story-script").innerHTML=script?'<details class="story-transcript" open><summary>故事原文与中文对照</summary>'+script.map(([en,zh])=>'<div><p lang="en">'+safeText(en)+'</p><p>'+safeText(zh)+'</p></div>').join("")+'</details>':"";
    paintTracks();
    if(!t)return;
    let src=t.url;
    if(!src){
      const blob=await campDB.get("files",t.id);
      if(token!==version)return;
      if(!blob){tell("未找到音频文件，请重新导入。");return;}
      objectURL=URL.createObjectURL(blob);src=objectURL;
    }
    if(token!==version)return;
    player.src=src;
    if(autoplay)player.play().catch(e=>{if(token===version&&e.name!=="AbortError")tell("请点播放器上的播放键继续，或检查音频格式。");});
    await updateSetting({selected:t.id});
  }
  async function advance(manual){
    const list=queue();if(!list.length)return;
    if(!manual&&settings.mode==="one"){player.currentTime=0;await player.play();return;}
    const index=list.findIndex(t=>t.id===active?.id);
    if(!manual&&index===list.length-1&&settings.mode!=="all")return;
    await select(list[(index+1)%list.length],true);
  }
  async function addTrack(item,blob){
    const inserted=await campDB.transact(["files","tracks"],"readwrite",(store,done)=>{
      const table=store("tracks"),request=table.get(item.id);
      request.onsuccess=()=>{if(request.result){done(false);return;}store("files").put(blob,item.id);table.put(item,item.id);done(true);};
    });
    if(inserted)tracks.push(item);
    paintTracks();
    return inserted;
  }
  async function importFiles(files){
    const status=$("import-status");let added=0,skipped=0;
    for(const file of files){
      if(!file.size||(!file.type.startsWith("audio/")&&!/\.(mp3|wav|m4a|aac|ogg|opus|flac)$/i.test(file.name))){skipped++;continue;}
      const id="file:"+file.name+":"+file.size+":"+file.lastModified;
      const item={id,title:file.name,source:"本机导入"};
      if(await addTrack(item,file))added++;else skipped++;
    }
    status.textContent="已导入 "+added+" 首"+(skipped?"，跳过重复或无效文件 "+skipped+" 个":"");
    paintTracks();if(!active&&queue().length)await select(queue()[0],false);
  }
  async function mount(){
    const el=$("daily-player");if(!el)return;
    const [saved,imported,sessions]=await Promise.all([campDB.get("settings","listen"),campDB.all("tracks"),campDB.all("daily")]);
    if(el!==$("daily-player"))return;
    player=playback.bind(el);tracks=[...builtin,...imported];settings={...defaults,...saved};records=sessions;
    $("listen-goal").value=settings.goal;$("loop-mode").value=settings.mode;paintTotals();
    player.addEventListener("camp-rate-changing",sample);
    player.addEventListener("playing",begin);player.addEventListener("timeupdate",sample);
    for(const name of ["waiting","pause","ended"])player.addEventListener(name,end);
    player.addEventListener("seeking",()=>{lastSample=null;});
    player.addEventListener("seeked",()=>{if(!player.paused)begin();});
    player.addEventListener("ended",()=>advance(false).catch(()=>tell("请点播放键继续。")));
    player.addEventListener("error",()=>{if(player?.getAttribute("src"))tell("该音频无法播放，请检查文件格式。");});
    $("save-goal").onclick=async()=>{
      const value=Number($("listen-goal").value);
      if(!Number.isInteger(value)||value<1||value>480){tell("请输入 1 到 480 之间的整分钟数。");return;}
      try{await updateSetting({goal:value});const today=dayKey();if(records.some(r=>r.date===today)){const entry=await campDB.change("daily",today,old=>({...old,goal:value}));records=records.filter(r=>r.date!==today).concat(entry);}paintTotals();tell("每日目标已保存。");}catch{storageError();}
    };
    $("loop-mode").onchange=e=>updateSetting({mode:e.target.value}).catch(storageError);
    $("next-track").onclick=()=>advance(true).catch(storageError);
    $("track-list").onclick=e=>{const b=e.target.closest("[data-track]");if(b)select(tracks.find(t=>t.id===b.dataset.track),true).catch(storageError);};
    $("track-list").onchange=async e=>{
      const id=e.target.dataset.include;if(!id)return;
      try{await updateSetting({excluded:e.target.checked?settings.excluded.filter(v=>v!==id):[...new Set([...settings.excluded,id])]});
        if(!queue().some(t=>t.id===active?.id))await select(queue()[0],false);else paintTracks();
      }catch{storageError();}
    };
    $("track-files").onchange=async e=>{const input=e.target;try{await importFiles(Array.from(input.files));}catch{storageError();paintTracks();}input.value="";};
    await netdisk.mount(addTrack);
    await select(queue().find(t=>t.id===settings.selected)||queue()[0],false);
  }
  function leave(){
    if(!player)return;
    end();version++;player.pause();player.removeAttribute("src");player.load();player=null;active=null;
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
  }
  window.addEventListener("pagehide",end);
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&player){sample();flush();}});
  return {page,mount,leave};
})();

