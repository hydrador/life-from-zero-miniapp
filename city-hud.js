import {places,sights,destinationName} from "./places.mjs?v=city13";
import {routeAngle} from "./navigation.mjs?v=city17";

const destinations=[...places,...sights];
let px,py;
function mapMarkup(layout){
  const [east,south]=layout.limits;
  px=x=>195+x*184/(east*2);py=z=>146+z*280/(south*2);
  const marks=layout.crossings.map((z,i)=>`<text x="7" y="${py(z)+4}">${layout.streetNames[i]}</text>
    <path d="M${px(-east)} ${py(z)}H${px(east)}" stroke="#647573" stroke-width="${Math.max(3,5.5*280/(south*2))}"/>`).join("");
  const vertical=[-18.5,0,18.5].map(x=>`<path d="M${px(x)} 6V286" stroke="${x?"#647573":"#af9871"}" stroke-width="${(x?3.5:4.5)*184/(east*2)}"/>`).join("");
  const buildings=layout.blocks.map(([x,z,w,h])=>`<rect x="${px(x-w)}" y="${py(z-h)}" width="${w*2*184/(east*2)}" height="${h*2*280/(south*2)}" rx="2" fill="#404f50"/>`).join("");
  const dots=destinations.map(p=>`<circle cx="${px(p.doorX)}" cy="${py(p.doorZ)}" r="2.6" fill="#efc787"/>`).join("");
  const paths=layout.courts.map(([x,z])=>`<path d="M${px(x-4.8)} ${py(z)}H${px(x+4.8)}" stroke="#a2e3bf" stroke-dasharray="3 2" stroke-width="1.75"/>`).join("");
  return `<svg viewBox="0 0 300 292" aria-label="Карта района. Слева Западная улица, в центре бульвар, справа Восточная улица." role="img">
    <rect x="97" y="5" width="196" height="282" rx="8" fill="#283c3b"/>${buildings}${vertical}${marks}${paths}${dots}
    <polyline class="map-line" stroke="#ffcd75" stroke-width="3" stroke-linejoin="round" fill="none"/>
    <polyline class="map-drive" stroke="#79e8d0" stroke-width="3" stroke-linejoin="round" fill="none"/>
    <circle class="map-goal" r="4" fill="#fa984d" stroke="#ffdfab" stroke-width="2"/>
    <g class="map-parking">
      <path d="M0 0L-4 -11H4Z" fill="#79e8d0"/>
      <circle cy="-17" r="8.5" fill="#79e8d0" stroke="#152932"/>
      <path d="M-2 -12V-21H1Q6-21 4-18Q4-16 1-16H-2" stroke="#152932" stroke-width="1.8" fill="none"/>
    </g>
    <rect class="map-bike" width="9" height="9" rx="2" fill="#a2e3bf" stroke="#17352b" stroke-width="2"/>
    <circle class="map-player" r="5" fill="#44beff" stroke="white" stroke-width="2"/>
    </svg>`;
}

export function cityHud(host,day){
  host.innerHTML=`
    <canvas class="world-canvas" aria-label="Город. Передвигайся джойстиком, стрелками или WASD. Поверни камеру пальцем, мышью или клавишами Q и R. Действие — E."></canvas>
    <div class="city-top">
      <button class="city-back">Меню</button>
      <div class="city-location"><strong>Центральный бульвар</strong><small>День ${day}</small></div>
      <button class="city-phone" aria-expanded="false"><svg aria-hidden="true"><use href="#i-pin"/></svg>Телефон</button>
    </div>
    <div class="city-route" hidden><span class="city-bearing">↑</span><strong></strong><span class="city-distance"></span><button aria-label="Отменить маршрут">×</button></div>
    <div class="city-controls">
      <div class="world-stick" aria-label="Джойстик движения"><div class="world-thumb"></div></div>
      <span class="city-instruction"></span>
      <div class="city-actions"><button class="city-park" hidden>Сесть</button><button class="world-use" hidden></button></div>
    </div>
    <dialog class="city-dialog" aria-label="Навигатор">
      <div class="phone-head"><strong>Навигатор</strong><button class="city-close" aria-label="Закрыть телефон">×</button></div>
      <div class="city-map"></div>
      <div class="map-key"><span>Вы</span><span>Мопед</span><span>Входы</span></div>
      <div class="map-stages" hidden>Бирюзовый путь до парковки · золотой пешком</div>
      <div class="city-shortcuts"><button class="city-find-bike">К мопеду</button><button class="city-tour"></button></div>
      <input type="search" aria-label="Поиск места" placeholder="Найти место или улицу">
      <div class="city-destinations"></div>
    </dialog>
    <div class="city-loader" role="status"><strong>Открываем город</strong><progress max="1"></progress><span>Готовим улицы и здания…</span></div>`;
  const find=s=>host.querySelector(s);
  const phone=find("dialog"),phoneButton=find(".city-phone"),use=find(".world-use");
  const route=find(".city-route"),location=find(".city-location strong"),sub=find(".city-location small");
  const loader=find(".city-loader"),instruction=find(".city-instruction");
  const search=find("input"),list=find(".city-destinations");
  const touch=matchMedia("(pointer:coarse)").matches;
  const bearing=find(".city-bearing"),distance=find(".city-distance");
  let parking=null,angle=0,remaining="";
  const setText=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  let tipUntil=0,selected,points=[],player,bike,roads,names,courts,streetEnd,selectRoute,clearControls,currentStop;
  function showPlaces(){
    const match=search.value.toLowerCase().trim().replaceAll("ё","е");
    const near=destinations.filter(p=>(destinationName(p)+" "+p.address).toLowerCase().replaceAll("ё","е").includes(match))
      .sort((a,b)=>Math.hypot(player.x-a.doorX,player.z-a.doorZ)-Math.hypot(player.x-b.doorX,player.z-b.doorZ));
    list.innerHTML=near.map(p=>`<button data-go="${p.id}"><span><strong>${destinationName(p)}</strong><small>${p.address}</small></span><span>${selected===p?"Выбрано":"Маршрут"}</span></button>`).join("")||"<p>Ничего не найдено</p>";
  }
  function showMap(){
    if(!roads)return;
    const set=(s,x,y)=>{const el=find(s);el.setAttribute("cx",px(x));el.setAttribute("cy",py(y));};
    set(".map-player",player.x,player.z);
    const pin=find(".map-bike");
    pin.setAttribute("x",px(bike.x)-4.5);pin.setAttribute("y",py(bike.z)-4.5);
    pin.style.display=player.ride?"none":"";
    find(".city-find-bike").hidden=player.ride||Math.hypot(player.x-bike.x,player.z-bike.z)<1.72;
    const stop=currentStop();
    find(".city-tour").hidden=!stop;
    if(stop)setText(find(".city-tour"),"Прогулка · "+stop.label);
    find(".map-goal").style.display=selected?"":"none";
    if(selected)set(".map-goal",selected.doorX,selected.doorZ);
    const parkAt=points.indexOf(parking);
    const line=path=>path.map(([x,z])=>px(x)+","+py(z)).join(" ");
    find(".map-line").setAttribute("points",line(parkAt<0?points:points.slice(parkAt)));
    find(".map-drive").setAttribute("points",parkAt<0?"":line(points.slice(0,parkAt+1)));
    find(".map-parking").style.display=parking?"":"none";
    if(parking)find(".map-parking").setAttribute("transform",`translate(${px(parking[0])} ${py(parking[1])})`);
    find(".map-stages").hidden=!parking;
    clearControls();search.value="";showPlaces();phone.showModal();phone.scrollTop=0;
    phoneButton.setAttribute("aria-expanded","true");
  }
  phoneButton.onclick=showMap;
  find(".city-find-bike").onclick=()=>{
    phone.close();selectRoute({id:"bike",label:"Мой мопед",doorX:bike.x,doorZ:bike.z});
  };
  find(".city-tour").onclick=()=>{phone.close();selectRoute(currentStop());};
  find(".city-close").onclick=()=>phone.close();
  phone.onclose=()=>phoneButton.setAttribute("aria-expanded","false");
  phone.onclick=e=>{if(e.target===phone&&e.clientX<phone.getBoundingClientRect().left)phone.close();};
  search.oninput=showPlaces;
  list.onclick=e=>{
    const button=e.target.closest("[data-go]");
    if(button){phone.close();selectRoute(destinations.find(p=>p.id===button.dataset.go));}
  };
  find(".city-route button").onclick=()=>selectRoute(null);
  return {
    find,phone,use,loader,showMap,
    setup(layout,p,b,select,clear,stop){
      currentStop=stop;
      player=p;bike=b;selectRoute=select;clearControls=clear;roads=layout.crossings;
      names=layout.streetNames;courts=layout.courts;
      streetEnd=layout.limits[1];
      find(".city-map").innerHTML=mapMarkup(layout);loader.remove();
    },
    route(p,path,stop){
      selected=p;points=path;parking=stop;route.hidden=!p;
      if(p){
        setText(find(".city-route strong"),p.label);
        const to=parking?path.indexOf(parking)+1:path.length;
        const length=path.slice(1,to).reduce((sum,[x,z],i)=>sum+Math.hypot(x-path[i][0],z-path[i][1]),0);
        remaining=path.length?(parking?"До парковки ":"")+Math.max(1,Math.ceil(length))+" м":"Нет пути";
      }
    },
    tip(text){tipUntil=performance.now()+2400;setText(instruction,text);},
    update(near,canRide,heading){
      const cross=roads.findIndex(z=>Math.abs(player.z-z)<3.96);
      const zone=player.z<-70?"Северный район":player.z>70?"Южный район":"Старый город";
      const courtyard=courts.some(([x,z,w])=>Math.abs(player.x-x)<3&&Math.abs(player.z-z)<w);
      setText(location,courtyard?"Проходной двор":cross>=0?names[cross]+" улица":Math.abs(player.x)<12?"Центральный бульвар":player.x<0?"Западная улица":"Восточная улица");
      setText(sub,zone+"  ·  "+(player.ride?"Мопед":"Пешком")+"  ·  День "+day);
      const alt=find(".city-park");
      alt.hidden=!near||!canRide||player.ride;
      use.hidden=!player.ride&&!near&&!canRide;
      if(!use.hidden)setText(use,(touch?"":"E · ")+(player.ride?"Слезть":near===currentStop()&&near?"Осмотреть · "+near.label:near?"Войти · "+near.label:"Сесть"));
      if(performance.now()>tipUntil){
        const detour=Math.abs(player.z)>streetEnd-7;
        const lastStreet=player.z<0?"Вокзальной":"Парковой";
        setText(instruction,detour?"Ремонт дороги · объезд по "+lastStreet:touch?"Смахни для обзора":"WASD · движение   /   Мышь · обзор");
      }
      if(selected){
        const atDoor=Math.hypot(player.x-selected.doorX,player.z-selected.doorZ)<1.48;
        const atParking=parking&&Math.hypot(player.x-parking[0],player.z-parking[1])<1.25;
        const reached=atDoor||atParking;
        setText(distance,reached?(player.ride?"Слезь с мопеда":"На месте"):remaining);
        bearing.hidden=!!reached||!points.length;
        if(bearing.hidden)return;
        const [x,z]=points.find(([x,z])=>Math.hypot(player.x-x,player.z-z)>.75)||[selected.doorX,selected.doorZ];
        angle=routeAngle(angle,Math.atan2(x-player.x,player.z-z)+heading);
        bearing.style.transform="rotate("+angle+"rad)";
      }
    },
    error(message,retry){
      loader.innerHTML='<strong>Город временно недоступен</strong><span></span><button class="primary">Повторить</button><button class="secondary">В меню</button>';
      loader.querySelector("span").textContent=message;
      loader.querySelector(".primary").onclick=retry;
      loader.querySelector(".secondary").onclick=()=>find(".city-back").click();
    }
  };
}
