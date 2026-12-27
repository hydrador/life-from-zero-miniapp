// Telegram's window gestures are independent of CSS touch-action.
export function citySwipes(tg){
  if(!tg?.isVersionAtLeast?.("7.7") || tg.isVerticalSwipesEnabled===false ||
     !tg.disableVerticalSwipes || !tg.enableVerticalSwipes)return;
  tg.disableVerticalSwipes();
  return ()=>tg.enableVerticalSwipes();
}

export function gameInsets(tg,root){
  if(!tg?.isVersionAtLeast?.("8.0"))return;
  function refresh(){
    for(const side of ["top","right","bottom","left"]){
      const system=tg.safeAreaInset?.[side]||0;
      const content=tg.contentSafeAreaInset?.[side]||0;
      root.style.setProperty("--game-"+side,(system+content)+"px");
    }
  }
  for(const name of ["safeAreaChanged","contentSafeAreaChanged","fullscreenChanged","viewportChanged"])
    tg.onEvent(name,refresh);
  refresh();
}

export function bindDrag(element,listen,start,move,finish){
  let active=null;
  function reset(){
    if(active===null)return;
    const id=active;
    active=null;
    if(element.hasPointerCapture(id))element.releasePointerCapture(id);
    finish();
  }
  listen(element,"pointerdown",e=>{
    if(active!==null)return;
    element.setPointerCapture(e.pointerId);
    active=e.pointerId;
    start(e);
  });
  listen(element,"pointermove",e=>{if(active===e.pointerId)move(e);});
  for(const name of ["pointerup","pointercancel","lostpointercapture"])
    listen(element,name,e=>{if(active===e.pointerId)reset();});
  return reset;
}
