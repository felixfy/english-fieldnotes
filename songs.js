const songs=(()=>{
  const heart={id:"heart",title:"Take Me to Your Heart",lines:[],guide:true};
  const demo={id:"light",title:"Follow the Morning Light",url:"assets/audio/morning-light.mp3",lines:[
    {at:2,en:"Follow the morning light.",zh:"跟着晨光出发。"},
    {at:6,en:"Walk where the green leaves grow.",zh:"走向绿叶生长的地方。"},
    {at:10,en:"Carry a song in your heart.",zh:"把一首歌装进心里。"},
    {at:14,en:"Sing to the river below.",zh:"唱给下方的小河听。"},
    {at:18,en:"When the grey clouds roll in,",zh:"当灰色的云层涌来，"},
    {at:22,en:"we keep our footsteps slow.",zh:"我们放慢脚步。"},
    {at:26,en:"Follow the morning light.",zh:"跟着晨光出发。"},
    {at:30,en:"Together, off we go.",zh:"我们一起出发。"}
  ]};
  let song,media,blobURL,lifetime=0,translation,trackLoad,focusLine=-1,loopLine=-1;
  const $=id=>document.getElementById(id);
  const builtins=[...globalThis.folkSongs,heart,demo];
  const routeId=()=>location.hash.split("/")[1]||builtins[0].id;
  function parseLyrics(input){
    const source=input.replace(/^\uFEFF/,"").replace(/\r/g,"");
    const offset=Number(source.match(/\[offset:\s*([+-]?\d+)\s*\]/i)?.[1]||0)/1000;
    const rows=[],timed=new Map();
    for(const raw of source.split("\n")){
      const stamps=[...raw.matchAll(/\[(\d+):([0-5]\d)(?:[.:](\d{1,3}))?\]/g)];
      const rest=raw.replace(/\[[^\]]*\]/g,"").trim();
      if(!rest)continue;
      const [text,...translated]=rest.split(/\s*(?:\||\t)\s*/);
      const hasEnglish=/[a-z]/i.test(text);
      const chineseOnly=!hasEnglish&&/[\u3400-\u9fff]/.test(text);
      if(!stamps.length){
        if(chineseOnly&&rows.length&&!rows.at(-1).zh){rows.at(-1).zh=text;continue;}
        if(hasEnglish)rows.push({at:null,en:text,zh:translated.join(" ").trim()});
        continue;
      }
      for(const match of stamps){
        const at=Math.max(0,Math.round((Number(match[1])*60+Number(match[2])+Number("0."+(match[3]||0))-offset)*1000)/1000);
        const row=timed.get(at)||{at,en:"",zh:""};
        if(chineseOnly)row.zh=text;
        else if(hasEnglish){row.en=row.en?row.en+" "+text:text;if(translated.length)row.zh=translated.join(" ");}
        if(!timed.has(at))rows.push(row);
        timed.set(at,row);
      }
    }
    const result=rows.filter(r=>r.en);
    if(result.every(r=>r.at!==null))result.sort((a,b)=>a.at-b.at);
    return result;
  }
  function page(){
    return heading("MUSIC NOTEBOOK","歌曲学英语","跟着旋律听，逐句读懂英文，再一起唱。")+
      '<div class="music-layout"><aside class="sheet music-library"><h2>我的歌单</h2><div id="song-list"></div><a class="sound" href="#songs/new">＋ 添加歌曲</a></aside><section class="song-body" id="song-body" aria-live="off">正在打开歌曲…</section></div>';
  }
  function drawList(saved,id){
    const catalog=new Map([...builtins,...saved].map(s=>[s.id,s]));
    $("song-list").innerHTML=[...catalog.values()].map(item=>'<a href="#songs/'+safeText(item.id)+'" '+(item.id===id?'aria-current="page"':'')+'>'+icon("music",16)+'<span>'+safeText(item.title)+'</span></a>').join("");
  }
  function form(isNew){
    return '<form class="song-form"><label>歌曲名称<input name="title" required value="'+safeText(isNew?"":song.title)+'" placeholder="输入歌曲名"></label><label>歌曲音频<input type="file" name="audio" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"></label><label>歌词文件<input type="file" name="lyrics" accept=".lrc,.txt,text/plain"></label><label>或粘贴歌词<textarea name="text" rows="4" placeholder="每行一句英文，可在下一行附上中文。LRC 时间标签可同步播放。"></textarea></label><button class="primary" type="submit">'+(isNew?"添加到我的歌单":"保存歌曲资料")+'</button><p class="import-feedback" role="status"></p></form>';
  }
  function guide(){
    return '<section class="sheet heart-guide"><div class="eyebrow">SONG STUDY</div><h2>听懂歌名里的邀请</h2><p><b lang="en">Take me to your heart</b> 可以理解为「让我走进你的心里」。这里的 <i>heart</i> 表达内心与感情。</p><details><summary>试试这个表达</summary><p lang="en">This little town has a place in my heart.</p><p>这座小镇在我心里有一个位置。</p></details></section>';
  }
  // The CN storefront's published preview for track 696742761 is streamed by Apple.
  const previewURL="https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ed/cb/d7/edcbd733-f920-d5e3-8cde-2c87f08c3bb3/mzaf_5035748634033169058.plus.aac.p.m4a";
  const appleSong="https://music.apple.com/cn/song/take-me-to-your-heart/696742761";
  const musicVideo="https://www.youtube.com/watch?v=TbLT12eg-lw";
  function officialPlayer(){
    const controls='<div class="official-controls"><button type="button" class="primary" id="preview-toggle">'+icon("play",16)+' 播放原唱试听</button><a class="sound" id="official-video" href="'+musicVideo+'" target="_blank" rel="noopener noreferrer">观看官方完整 MV</a></div>';
    return controls+'<audio controls preload="none" playsinline id="official-preview" aria-label="Take Me to Your Heart 原唱试听"></audio><div class="preview-credit"><small>试听由 Apple Music 提供 · Michael Learns to Rock</small><a href="'+appleSong+'" target="_blank" rel="noopener noreferrer">在 Apple Music 收听完整歌曲</a></div><p id="preview-status" role="status"></p>';
  }
  function bindPreview(){
    const clip=$("official-preview");
    if(!clip)return;
    playback.bind(clip);
    clip.src=previewURL;
    $("official-video").addEventListener("click",()=>clip.pause());
    const toggle=$("preview-toggle"),status=$("preview-status");
    const label=()=>{toggle.textContent=clip.paused?(clip.currentTime>0&&!clip.ended?"继续试听":"播放原唱试听"):"暂停试听";};
    for(const ev of ["playing","pause","ended"])clip.addEventListener(ev,label);
    clip.addEventListener("playing",()=>{status.textContent="";});
    clip.addEventListener("error",()=>{label();status.textContent="试听暂时无法加载，可重试或在 Apple Music 收听。";});
  }
  function stopPreview(){
    const clip=$("official-preview");
    if(clip){clip.pause();clip.removeAttribute("src");clip.load();}
  }
  function drawSong(){
    const official=song.id===heart.id&&!song.hasAudio;
    const needAudio=!song.hasAudio&&!song.url;
    const folk=globalThis.folkSongs.find(item=>item.id===song.id);
    const credit=folk&&!song.hasAudio?'<p class="sub">整首人声 · Liam Robinson 演唱 · <a href="'+folk.source+'" target="_blank" rel="noopener noreferrer">英国民间舞蹈与歌曲协会教学录音</a></p>':'';
    const lyricPage=folk?.lyricsLink.split("page=")[1];
    const lyricSource=folk?'<div class="song-source-links"><a class="sound" href="'+folk.lyricsLink+'" target="_blank" rel="noopener noreferrer">打开歌词原版 PDF · 第 '+lyricPage+' 页 ↗</a></div>':song.id===heart.id?'<div class="song-source-links"><a class="sound" href="'+musicVideo+'" target="_blank" rel="noopener noreferrer">看完整官方 MV，开启英文字幕 ↗</a></div>':'';
    const printedLyrics=folk&&!song.lines.length?'<figure class="printed-lyrics"><img src="assets/folk/lyrics-'+lyricPage+'.webp" alt="'+safeText(folk.title)+' 英文歌词原页"><figcaption>© EFDSS 与 Liam Robinson，2014 · 小学教学用歌词页</figcaption></figure>':'';
    $("song-body").innerHTML='<div class="song-cover"><img src="assets/song-studio.webp" alt="夕阳窗前的黑胶唱机"><div><span class="eyebrow">SONG STUDIO</span><h2 lang="en">'+safeText(song.title)+'</h2></div></div>'+
      '<section class="sheet song-player">'+credit+(song.id==="light"&&!song.hasAudio?'<p class="sub">原创旋律伴奏 · 看歌词跟唱</p>':'')+(official?'<div id="official-source">'+officialPlayer()+'</div>':needAudio?'<p>导入这首歌的音频，就能在这里播放和跟唱。</p>':'<audio controls preload="metadata" playsinline id="song-player" aria-label="歌曲播放器"></audio>')+
      '<details class="song-import"><summary>导入或更新歌曲、歌词</summary>'+form(false)+'</details></section>'+
      '<section class="sheet lyrics-sheet"><div class="lyrics-head"><h2>'+(song.lines.length?'歌词对照':'英文歌词')+'</h2>'+(song.lines.length?'<label><input type="checkbox" id="show-translation" checked> 显示中文</label>':'')+'</div>'+lyricSource+(folk?'<p class="song-goal"><b>听一听</b>　'+safeText(folk.goal)+'</p>':'')+printedLyrics+'<div id="lyric-tools"></div><ol id="lyric-list"></ol></section>'+(song.guide?guide():"");
    drawLyrics();
    if(!song.lines.length&&(folk||song.id===heart.id))$("lyric-list").replaceChildren();
  }
  function drawLyrics(){
    const available=song.lines.some(l=>!l.zh);
    const timed=song.lines.some(l=>l.at!==null);
    $("lyric-tools").innerHTML=(timed&&mediaAvailable()?'<label class="line-loop"><input type="checkbox" id="line-loop"> 循环当前句</label>':'')+
      (available?'<div class="translate-help"><button id="translate-missing" class="sound">翻译缺少中文的歌词</button><p>优先在设备上翻译。设备不支持时，点击翻译会将对应英文逐行发送给 MyMemory。</p></div>':'')+'<div id="translation-status" role="status"></div>';
    $("lyric-list").innerHTML=song.lines.map((l,i)=>'<li data-line="'+i+'"><div class="lyric-line">'+(l.at!==null&&mediaAvailable()?'<button class="lyric-time" data-jump="'+i+'" aria-label="跳到 '+formatTime(l.at)+'">'+formatTime(l.at)+'</button>':'')+'<div><p lang="en">'+safeText(l.en)+'</p><p class="lyric-zh">'+(l.zh?safeText(l.zh):'<button class="text-btn" data-translate="'+i+'">翻译此句</button>')+'</p></div></div></li>').join("")||'<li>导入 TXT 或 LRC 歌词后，在这里逐句学习。</li>';
  }
  function mediaAvailable(){return song.hasAudio||song.url;}
  function paintPosition(){
    if(!media||!song)return;
    const lines=song.lines;
    if(loopLine>=0&&!media.paused&&!media.seeking){
      const end=lines.slice(loopLine+1).find(l=>l.at!==null)?.at??media.duration;
      if(media.currentTime>=end-.04||media.currentTime<lines[loopLine].at-.1){media.currentTime=lines[loopLine].at;return;}
    }
    let index=-1;
    for(let i=0;i<lines.length;i++)if(lines[i].at!==null&&lines[i].at<=media.currentTime)index=i;
    if(index!==focusLine){
      $("lyric-list")?.querySelector(".current")?.classList.remove("current");
      $("lyric-list")?.querySelector('[data-line="'+index+'"]')?.classList.add("current");
      focusLine=index;
    }
  }
  async function mount(){
    const id=routeId(),ticket=++lifetime;
    const saved=await campDB.all("songs");
    if(ticket!==lifetime||!$("song-body"))return;
    drawList(saved,id);
    if(id==="new"){$("song-body").innerHTML='<section class="sheet"><h2>添加英文歌曲</h2>'+form(true)+'</section>';return;}
    song=saved.find(item=>item.id===id)||builtins.find(item=>item.id===id);
    if(!song){$("song-body").innerHTML='<div class="sheet">这首歌不在当前设备的歌单中。</div>';return;}
    drawSong();bindPreview();media=$("song-player");
    if(!media)return;
    playback.bind(media);
    if(song.hasAudio){
      const file=await campDB.get("songFiles",id);
      if(ticket!==lifetime)return;
      if(!file){tell("未找到歌曲音频，请重新导入。");return;}
      blobURL=URL.createObjectURL(file);media.src=blobURL;
    }else if(globalThis.folkSongs.some(item=>item.id===id)){
      // A complete local recording stays seekable even on hosts without byte-range responses.
      trackLoad=new AbortController();
      media.setAttribute("aria-busy","true");
      try{
        const res=await fetch(song.url,{signal:trackLoad.signal});
        if(!res.ok)throw Error("audio");
        const file=await res.blob();
        if(ticket!==lifetime)return;
        blobURL=URL.createObjectURL(file);media.src=blobURL;
      }catch{
        if(ticket!==lifetime)return;
        media.src=song.url;
      }
      media.removeAttribute("aria-busy");
    }else media.src=song.url;
    media.addEventListener("timeupdate",paintPosition);
    media.addEventListener("ended",()=>{if(loopLine>=0){media.currentTime=song.lines[loopLine].at;media.play().catch(()=>tell("请点击播放继续。"));}});
    media.addEventListener("error",()=>{if(media?.getAttribute("src"))tell(song?.source&&!song.hasAudio?"教学录音暂时无法加载，可重试或打开教学录音来源。":"音频无法播放，请检查文件格式。");});
  }
  async function saveForm(formEl){
    const button=formEl.querySelector('button[type="submit"]'),note=formEl.querySelector(".import-feedback"),data=new FormData(formEl);
    const title=String(data.get("title")||"").trim(), audio=data.get("audio"),lyrics=data.get("lyrics");
    if(!title){note.textContent="请填写歌曲名称。";return;}
    if(audio.size&&!audio.type.startsWith("audio/")&&!/\.(mp3|m4a|wav|aac|ogg|flac|opus)$/i.test(audio.name)){note.textContent="请选择可播放的音频文件。";return;}
    const creating=routeId()==="new",id=creating?"song-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)):song.id;
    const ticket=lifetime;
    button.disabled=true;
    try{
      const text=String(data.get("text")||"").trim()||(lyrics.size?await lyrics.text():"");
      const rows=text?parseLyrics(text):null;
      if(rows&&!rows.length)throw Error("没有读到英文歌词，请检查 TXT 或 LRC 内容。");
      if(creating&&!audio.size&&!rows)throw Error("请至少导入一份音频或歌词。");
      const seed=creating?{id,title,lines:[]}:song;
      await campDB.transact(["songs","songFiles"],"readwrite",(store)=>{
        const table=store("songs"),req=table.get(id);
        req.onsuccess=()=>{
          const record={...(req.result||seed),title};
          if(rows)record.lines=rows;
          if(audio.size){store("songFiles").put(audio,id);record.hasAudio=true;}
          table.put(record,id);
        };
      });
      if(ticket!==lifetime)return;
      if(creating)location.hash="songs/"+id;
      else{leave();await mount();}
      tell("歌曲资料已保存到当前设备。");
    }catch(e){note.textContent=e.name==="QuotaExceededError"?"存储空间不足，请释放空间后重试。":e.message||"保存失败，请重试。";}
    finally{button.disabled=false;}
  }
  async function translate(index){
    if(translation)return;
    const entry=song,ticket=lifetime,controller=new AbortController();
    translation=controller;
    const texts=[...new Set((index===null?entry.lines:[entry.lines[index]]).filter(l=>l&&!l.zh).map(l=>l.en))];
    const status=$("translation-status");
    let completed=0;
    try{
      for(const en of texts){
        status.textContent="正在翻译 "+(completed+1)+" / "+texts.length+"…";
        const zh=await globalThis.lyricTranslator.translateLine(en,{signal:controller.signal});
        if(ticket!==lifetime||controller.signal.aborted)return;
        const update=await campDB.change("songs",entry.id,current=>{
          const record=current||entry;
          return {...record,lines:record.lines.map(l=>l.en===en&&!l.zh?{...l,zh}:l)};
        });
        if(ticket!==lifetime)return;
        song=update;completed++;
        song.lines.forEach((l,i)=>{if(l.en===en){const cell=$("lyric-list").querySelector('[data-line="'+i+'"] .lyric-zh');if(cell)cell.textContent=l.zh;}});
      }
      if(!song.lines.some(l=>!l.zh))$("lyric-tools").querySelector(".translate-help")?.remove();
      status.textContent="已保存译文。";
    }catch(e){if(ticket===lifetime)status.textContent="已完成 "+completed+" 行。"+(e.message||"翻译未完成，请重试。");}
    finally{if(translation===controller)translation=null;}
  }
  document.addEventListener("submit",e=>{if(e.target.matches(".song-form")){e.preventDefault();saveForm(e.target);}});
  document.addEventListener("click",e=>{
    if(route().view!=="songs"||!song)return;
    const b=e.target.closest("button");if(!b)return;
    if(b.id==="preview-toggle"){
      const clip=$("official-preview");
      if(!clip.paused){clip.pause();return;}
      if(clip.error)clip.load();
      $("preview-status").textContent="正在连接原唱试听…";
      clip.play().catch(()=>{if(clip.isConnected)$("preview-status").textContent="播放未开始，请重试或在 Apple Music 收听。";});
      return;
    }
    if(b.hasAttribute("data-jump")&&media){
      const i=Number(b.dataset.jump);if($("line-loop")?.checked)loopLine=i;
      media.currentTime=song.lines[i].at;media.play().catch(()=>tell("点击播放器继续。"));
    }
    if(b.id==="translate-missing")translate(null);
    if(b.hasAttribute("data-translate"))translate(Number(b.dataset.translate));
  });
  document.addEventListener("change",e=>{
    if(e.target.id==="show-translation")$("lyric-list").classList.toggle("hide-zh",!e.target.checked);
    if(e.target.id==="line-loop")loopLine=e.target.checked?(focusLine>=0?focusLine:song.lines.findIndex(l=>l.at!==null)):-1;
  });
  function leave(){
    stopPreview();lifetime++;translation?.abort();translation=null;trackLoad?.abort();trackLoad=null;
    if(media){media.pause();media.removeAttribute("src");media.load();media=null;}
    if(blobURL){URL.revokeObjectURL(blobURL);blobURL=null;}
    song=null;focusLine=-1;loopLine=-1;
  }
  return {page,mount,leave,parseLyrics};
})();

