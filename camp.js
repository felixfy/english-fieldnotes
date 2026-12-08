// Browser-local records for the listening library, daily totals and pet.
const campDB = (() => {
  let pending;
  function open() {
    if (!pending) pending = new Promise((resolve, reject) => {
      const request = indexedDB.open("fieldnotes-camp", 2);
      request.onupgradeneeded = () => {
        for (const name of ["tracks","files","daily","settings","pet","songs","songFiles"]) {
          if(!request.result.objectStoreNames.contains(name))request.result.createObjectStore(name);
        }
      };
      request.onsuccess = () => {request.result.onversionchange=()=>{request.result.close();pending=null;};resolve(request.result);};
      request.onerror = () => {pending=null;reject(request.error);};
    });
    return pending;
  }
  async function transact(stores, mode, action) {
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(stores,mode);
      let result;
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(tx.error || new Error("记录未保存"));
      tx.onerror=()=>{};
      action(name=>tx.objectStore(name),value=>{result=value;},tx);
    });
  }
  function get(store,key) {
    return transact([store],"readonly",(s,done)=>{const r=s(store).get(key);r.onsuccess=()=>done(r.result);});
  }
  function all(store){
    return transact([store],"readonly",(s,done)=>{const r=s(store).getAll();r.onsuccess=()=>done(r.result);});
  }
  function change(store,key,mutate){
    return transact([store],"readwrite",(s,done)=>{
      const table=s(store), read=table.get(key);
      read.onsuccess=()=>{const value=mutate(read.result);table.put(value,key);done(value);};
    });
  }
  return {get,all,change,transact};
})();
function safeText(value) {
  return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
}
function storageError(){tell("浏览器未能保存记录，请检查可用空间和站点存储权限。");}
const petDefault=()=>({days:[],points:0,meals:0});
function petView(){
  return heading("CAMP COMPANION","伙伴小屋","每天来营地签到，收集积分，照顾你的小熊猫。")+
    '<div class="camp-columns"><article class="pet-portrait"><img src="assets/pet.webp" alt="系着黄围巾、抬爪打招呼的小熊猫栗栗"><div><h2>栗栗</h2><span>营地的小熊猫</span></div></article><section class="sheet pet-record" id="pet-record" aria-live="polite">正在翻开成长手记…</section></div>';
}
function paintPet(p){
  const panel=document.getElementById("pet-record");
  if(!panel)return;
  const checked=p.days.includes(dayKey()), rank=Math.floor(p.meals/5)+1;
  panel.innerHTML='<div class="eyebrow">GROWTH JOURNAL</div><h2>栗栗的成长手记</h2><div class="pet-counts"><div><b>'+p.points+'</b>可用积分</div><div><b>'+p.days.length+'</b>签到天数</div><div><b>'+p.meals+'</b>喂养次数</div></div>'+
    '<label class="meter-label">伙伴等级 '+rank+'<span>距离升级还需喂养 '+(5-p.meals%5)+' 次</span></label><progress max="5" value="'+p.meals%5+'"></progress>'+
    '<div class="pet-actions"><button class="primary" data-pet="check" '+(checked?'disabled':'')+'>'+icon("calendar")+(checked?'今日已签到':'今日签到 +10 积分')+'</button><button class="sound" data-pet="feed" '+(p.points<5?'disabled':'')+'>'+icon("leaf")+' 喂一口竹叶 · 5 积分</button></div>';
}
async function interactPet(action){
  let feedback="";
  const p=await campDB.change("pet","friend",current=>{
    const record=current||petDefault();
    if(action==="check"&&!record.days.includes(dayKey())){
      record.days.push(dayKey());record.points+=10;feedback="签到成功，获得 10 积分。";
    }else if(action==="feed"&&record.points>=5){
      record.points-=5;record.meals++;feedback="栗栗吃下竹叶，开心地摆了摆尾巴！";
    }
    return record;
  });
  paintPet(p);if(feedback)tell(feedback);
}
function homeActivities(){
  const entries=[
    ["#power/3","book","Power Up 分级题库","7 个级别 · 63 个单元 · 1,575 题",""],
    ["#tree/one","leaf","单词树","从一个词出发，沿词根和意思联想",""],
    ["#listen","headphones","每日熏听","设置目标，听英语故事","home-listen"],
    ["#songs","music","歌曲学英语","听完整歌曲，看歌词跟唱",""],
    ["#pet","leaf","伙伴小屋","签到领积分，给栗栗喂食","home-pet"]
  ];
  const links=entries.map(([url,symbol,title,description,id])=>
    '<a href="'+url+'"><i>'+icon(symbol,24)+'</i><div><strong>'+title+'</strong><small'+(id?' id="'+id+'"':'')+'>'+description+'</small></div>'+icon("chevron",15)+'</a>');
  return '<section class="hub-links" aria-label="每日学习">'+links.join("")+'</section>';

}
async function loadCampPage(view){
  try{
    if(view==="pet")paintPet(await campDB.get("pet","friend")||petDefault());
    if(view==="listen")await listening.mount();
    if(view==="home"){
      const [today,settings,p]=await Promise.all([campDB.get("daily",dayKey()),campDB.get("settings","listen"),campDB.get("pet","friend")]);
      const summary=document.getElementById("home-listen"),pet=document.getElementById("home-pet");
      if(summary)summary.textContent="今日已听 "+formatTime(today?.seconds || 0)+" / "+(settings?.goal||15)+" 分钟";
      if(pet&&p)pet.textContent=(p.days.includes(dayKey())?"今日已签到":"今天还可签到")+" · "+p.points+" 积分";
    }
  }catch{storageError();}
}
document.addEventListener("click",e=>{
  const button=e.target.closest("[data-pet]");
  if(button)interactPet(button.dataset.pet).catch(storageError);
});
window.addEventListener("focus",()=>{if(["pet","home"].includes(route().view))loadCampPage(route().view);});

