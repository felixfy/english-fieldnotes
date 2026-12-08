const netdisk=(()=>{
  function panel(){
    return '<details class="import-panel netdisk"><summary>百度网盘音频库</summary><p>连接家长配置的网盘服务，选择要加入听单的音频。</p><label>音频服务地址<input id="pan-url" type="url" placeholder="https://你的网盘音频服务"></label><label>连接密钥<input id="pan-key" type="password" autocomplete="off" placeholder="家长设置的连接密钥"></label><div class="pan-actions"><button class="sound" id="pan-save">保存配置</button><button class="primary" id="pan-open">浏览音频库</button></div><div id="pan-message" role="status"></div><div id="pan-items"></div></details>';
  }
  async function mount(importTrack){
    const el=document.getElementById("pan-url");if(!el)return;
    const box=document.getElementById("pan-items"),message=document.getElementById("pan-message"),key=document.getElementById("pan-key");
    const config=await campDB.get("settings","netdisk");
    if(!el.isConnected)return;
    el.value=config?.url||"";
    let session={};try{session=JSON.parse(sessionStorage.getItem("fieldnotes-pan")||"{}");}catch{}
    if(session.url===el.value)key.value=session.key||"";
    let dir="",items=[],next=null,requestNo=0,busy=false;
    function endpoint(){
      let value;
      try{value=new URL(el.value);}catch{throw Error("请输入完整的音频服务地址。");}
      if(value.username||value.password||value.search||value.hash)throw Error("请只填写服务地址。");
      if(value.protocol!=="https:"&&!(value.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(value.hostname)))throw Error("远程服务请使用 HTTPS。");
      if(/(^|\.)baidu\.com$/.test(value.hostname))throw Error("这里填写已配置的音频服务地址，分享链接中的文件可下载后从本机导入。");
      return value.href.replace(/\/+$/,"");
    }
    async function save(){
      const url=endpoint();await campDB.change("settings","netdisk",()=>({url}));
      try{sessionStorage.setItem("fieldnotes-pan",JSON.stringify({url,key:key.value}));}catch{}
      return url;
    }
    async function call(path){
      if(!key.value)throw Error("请填写家长设置的连接密钥。");
      const response=await fetch(endpoint()+path,{headers:{Authorization:"Bearer "+key.value},cache:"no-store"});
      if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.error||"连接失败，请检查服务地址和密钥。");}
      return response;
    }
    function paint(){
      box.innerHTML='<div class="directory"><b>'+safeText(dir||"音频根目录")+'</b>'+(dir?'<button class="text-btn" data-parent>上一级</button>':'')+'</div>'+
        items.map((f,i)=>'<div class="cloud-item"><span>'+safeText(f.name)+'</span><button class="sound" data-cloud="'+i+'">'+(f.folder?"打开":"导入")+'</button></div>').join("")+
        (next!==null?'<button class="sound" data-more>加载更多</button>':'');
    }
    async function browse(folder="",offset=0){
      const ticket=++requestNo;
      message.textContent="正在读取目录…";
      const response=await call("/library?dir="+encodeURIComponent(folder)+"&start="+offset);
      const data=await response.json();
      if(ticket!==requestNo||!el.isConnected)return;
      if(!Array.isArray(data.items))throw Error("服务没有返回音频目录。");
      dir=folder;items=offset?[...items,...data.items]:data.items;next=data.next??null;
      message.textContent=items.length?"":"此页没有音频文件。";paint();
    }
    async function action(job){
      if(busy)return;busy=true;
      try{await job();}catch(e){message.textContent=e instanceof TypeError?"连接失败，请检查地址、服务可用性和允许的站点来源。":e.message;}
      finally{busy=false;}
    }
    el.oninput=()=>{box.replaceChildren();message.textContent="";};
    document.getElementById("pan-save").onclick=()=>action(async()=>{await save();message.textContent="连接配置已保存。密钥仅保存在本次浏览会话。";});
    document.getElementById("pan-open").onclick=()=>action(async()=>{await save();await browse();});
    box.onclick=e=>action(async()=>{
      const b=e.target.closest("button");if(!b)return;
      if(b.hasAttribute("data-more"))return browse(dir,next);
      if(b.hasAttribute("data-parent"))return browse(dir.split("/").slice(0,-1).join("/"));
      const f=items[Number(b.dataset.cloud)];if(!f)return;
      if(f.folder)return browse(f.relative);
      message.textContent="正在导入 "+f.name+"…";
      const response=await call("/audio?id="+encodeURIComponent(f.id)),blob=await response.blob();
      if(!blob.size||f.bytes&&blob.size!==f.bytes)throw Error("音频下载不完整，请重试。");
      const added=await importTrack({id:"baidu:"+endpoint()+":"+f.id+":"+f.mtime,title:f.name,source:"百度网盘"},blob);
      message.textContent=added?"已加入熏听任务："+f.name:"这首音频已经在听单里。";
    });
  }
  return {panel,mount};
})();

