const playback=(()=>{
  const key="fieldnotes-playback-rate", speeds=[0.5,0.65,0.8,1,1.25,1.5,2], playing=new Set();
  let rate=.8;
  try{
    const saved=Number(localStorage.getItem(key)||localStorage.getItem("fieldnotes-practice-speed"));
    if(speeds.includes(saved))rate=saved;
  }catch{}
  function apply(media){
    if(media.playbackRate!==rate)media.dispatchEvent(new Event("camp-rate-changing"));
    if(media.defaultPlaybackRate!==rate)media.defaultPlaybackRate=rate;
    if(media.playbackRate!==rate)media.playbackRate=rate;
    media.preservesPitch=true;
  }
  function bind(media){
    apply(media);
    media.controlsList?.add("noplaybackrate");
    media.addEventListener("loadedmetadata",()=>apply(media));
    media.addEventListener("play",()=>{playing.add(media);apply(media);});
    for(const event of ["pause","ended","emptied","error"])media.addEventListener(event,()=>playing.delete(media));
    return media;
  }
  function set(value){
    if(!speeds.includes(value))return;
    rate=value;
    document.getElementById("global-speed").value=String(rate);
    new Set([...playing,...document.querySelectorAll("audio")]).forEach(apply);
  }
  const select=document.getElementById("global-speed");
  for(const n of speeds)select.add(new Option(n+"×",String(n),false,n===rate));
  select.onchange=()=>{
    set(Number(select.value));
    try{localStorage.setItem(key,String(rate));}catch{}
  };
  window.addEventListener("storage",e=>{if(e.key===key)set(Number(e.newValue));});
  return {bind};
})();

