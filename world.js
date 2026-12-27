import * as THREE from "three";
import {bindDrag,citySwipes} from "./mobile.mjs?v=city10";
import {GLTFLoader} from "./vendor/three/examples/jsm/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "./vendor/three/examples/jsm/libs/meshopt_decoder.module.js";
import {places,sights} from "./places.mjs?v=city10";
import {streetGrid} from "./navigation.mjs?v=city10";
import {cityLife} from "./city-life.js?v=city10";
import {cityHud} from "./city-hud.js?v=city10";

const spawn=()=>({player:{x:0,z:1.75,yaw:0,ride:false},bike:{x:1.28,z:1.44,yaw:0},heading:0,tilt:.205,target:null});
const storageKey="life-city-street-v2";
let trip=spawn();
try {
  const saved=JSON.parse(sessionStorage.getItem(storageKey));
  if(saved&&[saved.player,saved.bike].every(p=>p&&[p.x,p.z,p.yaw].every(Number.isFinite))&&
     [saved.heading,saved.tilt].every(Number.isFinite)&&typeof saved.player.ride==="boolean")trip=saved;
}catch{}

function dispose(root){
  const resources=new Set();
  root.traverse(obj=>{
    if(obj.isInstancedMesh)resources.add(obj);
    if(obj.geometry)resources.add(obj.geometry);
    for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
      if(!mat||resources.has(mat))continue;
      resources.add(mat);
      for(const value of Object.values(mat))if(value?.isTexture)resources.add(value);
    }
  });
  for(const item of resources)item.dispose();
}

function lighting(scene,renderer,night){
  const dusk=night?0x253550:0xc2cbd1;
  scene.background=new THREE.Color(dusk);
  scene.fog=new THREE.FogExp2(dusk,night?.022:.012);
  scene.environmentIntensity=night?.26:.67;
  scene.backgroundIntensity=night?.068:.96;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=night?1.06:.93;
  const sun=new THREE.DirectionalLight(night?0x95acff:0xffe6c6,night?.79:2.55);
  sun.position.set(-77,125,98);
  scene.add(sun,sun.target,new THREE.HemisphereLight(night?0x99b3ea:0xd9e6ff,night?0x564744:0x736658,night?.73:1.18));
  sun.castShadow=true;
  const size=Math.min(renderer.capabilities.maxTextureSize,matchMedia("(pointer:coarse)").matches?2048:4096);
  sun.shadow.mapSize.set(size,size);
  Object.assign(sun.shadow.camera,{left:-114,right:114,top:107,bottom:-107,near:.5,far:302});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00009;sun.shadow.normalBias=.043;sun.shadow.radius=2;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  return sun;
}

// One cutout per folded twig in the GLB gives a fine silhouette with no extra triangles.
function leafSpray(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext("2d");
  ctx.translate(64,64);
  ctx.fillStyle="#fff";ctx.strokeStyle="#fff";ctx.lineWidth=2.4;
  for(let i=0;i<5;i++){
    ctx.rotate(1.25664);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,43);ctx.stroke();
    for(let n=0;n<5;n++){
      ctx.save();
      ctx.translate(0,5+n*8);
      ctx.rotate(n===4?0:(n%2?-.86:.89));
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.bezierCurveTo(-11,6,-6,16,0,23);
      ctx.bezierCurveTo(6,16,11,6,0,0);ctx.fill();
      ctx.restore();
    }
  }
  return new THREE.CanvasTexture(canvas);
}

function dressMaterial(m,night,anisotropy,leaves){
  if(!m?.color)return;
  const name=m.name;
  if(m.map)m.map.anisotropy=anisotropy;
  const tint={"warm limestone":0xe9cfad,"muted sage":0xadc2ab,"pale sand":0xffe2b9,"blue grey":0xaab5c2,
    "dusty rose brick":0xf0b198,"asphalt aggregate":0xabaeb4,"sidewalk concrete":0xc1bdba,"curb granite":0x9e9d99};
  for(const [suffix,hex] of Object.entries(tint))if(name.endsWith(suffix))m.color.setHex(hex);
  if(name.includes("shop glass")){
    m.color.setHex(0x253640);m.metalness=.54;m.roughness=.235;
    // Give each bay its own curtains and reflected surroundings, using the existing glass draw call.
    m.onBeforeCompile=shader=>{
      shader.uniforms.cityNight={value:night?1:0};
      shader.vertexShader="varying vec3 panePosition;\n"+shader.vertexShader.replace("#include <project_vertex>",`
        #include <project_vertex>
        panePosition=(modelMatrix*vec4(transformed,1.)).xyz;
      `);
      shader.fragmentShader="varying vec3 panePosition; uniform float cityNight;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`
        #include <emissivemap_fragment>
        #ifndef USE_INSTANCING
        vec3 p=panePosition;
        if(abs(p.x)>6.0){
          vec3 ray=normalize(p-cameraPosition);
          float u=abs(dFdx(p.z))+abs(dFdy(p.z))>.001?p.z:p.x;
          float unitId=floor(u*.39)+floor(p.y*.35)*47.+sign(p.x)*31.;
          float shade=fract(sin(unitId*61.41)*921.312);
          float lit=step(.51,shade);
          float depth=ray.z/(abs(ray.x)+.35);
          float blinds=.62+.25*sin(47.*u)+.1*sin(17.*u);
          vec3 glow=vec3(1.,.61,.28);
          float wall=abs(p.x);
          bool retail=(wall>6.76&&wall<6.87)||(wall>30.46&&wall<30.57);
          bool apartment=p.x>0.&&wall<7.&&abs(p.z+11.6)<3.9;
          if(p.y<3.36&&retail&&!apartment){
            float roomX=u+depth*.75;
            float roomY=p.y+ray.y*.82;
            float row=fract(roomY*2.15);
            float shelf=1.-smoothstep(.028,.046,abs(row-.12));
            float item=fract(sin(floor(roomX*5.)*78.23+floor(roomY*2.15)*12.53)*533.1);
            float stock=step(.21,row)*step(row,.4+.53*item)*step(.15,fract(roomX*5.));
            vec3 cover=mix(vec3(.27,.53,.49),vec3(.94,.39,.19),item);
            float spot=length(vec2(fract(roomX*.66)-.5,roomY-2.67));
            totalEmissiveRadiance+=(glow*(.022+.046*shade+.083*shelf+1.55*exp(-spot*20.))+.16*cover*stock)*(.60+cityNight);
          }else{
            float curtain=step(.54,fract(shade*7.));
            totalEmissiveRadiance+=mix(vec3(.74,.82,1.),glow,shade)*blinds*(curtain*.075+lit*cityNight*.86);
          }
          vec2 opposite=vec2(u+depth*7.,p.y+ray.y*7.);
          float pane=step(.31,fract(opposite.x*.41))*step(.42,fract(opposite.y*.326));
          totalEmissiveRadiance+=vec3(.062,.092,.116)*(1.-.7*pane)*(.25+.75*abs(ray.z))*(1.-cityNight*.83);
        }
        #endif
      `);
    };
  }
  if(name.includes("road marking")){
    m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-3;
  }
  if(name.includes("reflective yellow")||name.includes("opal")||name.includes("headlight")){
    m.emissive.setHex(0xffcb79);m.emissiveIntensity=night?2:.22;
  }
  if(name.includes("taillight"))m.emissive.setHex(0xb32212);
  if(name.includes("foliage")||name.includes("Tree · shadow")){
    m.side=THREE.DoubleSide;
    m.map=leaves;m.alphaTest=.35;
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <clipping_planes_fragment>",`
        #include <clipping_planes_fragment>
        if(length(vViewPosition)<3.15)discard;
      `);
    };
  }
}

function routeDashes(scene,grid){
  const material=new THREE.MeshBasicMaterial({color:0xffcd6b,transparent:true,opacity:.93,depthWrite:false,toneMapped:false});
  const marks=new THREE.InstancedMesh(new THREE.PlaneGeometry(.14,.46).rotateX(-Math.PI/2),material,512);
  marks.count=0;marks.frustumCulled=false;scene.add(marks);
  const marker=new THREE.Mesh(new THREE.RingGeometry(.54,.65,48).rotateX(-Math.PI/2),material);
  marker.visible=false;scene.add(marker);
  const transform=new THREE.Object3D();
  return (path,goal)=>{
    marks.count=0;marker.visible=!!goal;
    if(!goal)return;
    marker.position.set(goal.doorX,grid.elevation(goal.doorX,goal.doorZ)+.045,goal.doorZ);
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z,len=Math.hypot(dx,dz);
      for(let t=.48;t<len&&marks.count<marks.instanceMatrix.count;t+=1.02){
        const u=x+dx*t/len,v=z+dz*t/len;
        transform.rotation.y=Math.atan2(dx,dz);
        transform.position.set(u,grid.elevation(u,v)+.045,v);transform.updateMatrix();
        marks.setMatrixAt(marks.count++,transform.matrix);
      }
    }
    marks.instanceMatrix.needsUpdate=true;
  };
}

export function mountWorld(host,{onEnter=()=>{},onVisit,tourStop,day=1,avatar="sun",delivery=false,initialTarget=null}={}){
  const hud=cityHud(host,day),{find,phone,loader}=hud;
  const canvas=find("canvas"),stick=find(".world-stick"),thumb=find(".world-thumb");
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(57,1,.065,188);
  const input={x:0,z:0},keys=new Set(),events=new AbortController();
  const listen=(el,name,cb)=>el.addEventListener(name,cb,{signal:events.signal});
  const night=day%2===0;
  let renderer,sun,frame,observer,grid,traffic,scooter,paintPath,near=null,canRide=false,target=null;
  let last=0,ended=false,ready=false,drag=null,acceleration=0,distance=5.8,routeCell="",wheels=[];
  let {player,bike}=trip,viewYaw=trip.heading,viewTilt=trip.tilt,ground;
  let restoreSwipes;
  function lockSwipes(){
    if(!ended&&ready&&!restoreSwipes)restoreSwipes=citySwipes(window.Telegram?.WebApp);
  }
  function unlockSwipes(){
    restoreSwipes?.();restoreSwipes=undefined;
  }
  listen(window,"telegramready",lockSwipes);
  function save(){
    trip.target=target?.id||null;
    try{sessionStorage.setItem(storageKey,JSON.stringify(trip));}catch{}
  }
  function stop(){
    if(ended)return;
    ended=true;if(ready)save();
    unlockSwipes();events.abort();cancelAnimationFrame(frame);observer?.disconnect();
    if(phone.open)phone.close();
    dispose(scene);scene.environment?.dispose();sun?.shadow.dispose();renderer?.dispose();
  }
  function fail(error){
    if(ended)return;
    console.error("City",error);
    ready=false;unlockSwipes();cancelAnimationFrame(frame);
    if(!loader.isConnected)host.append(loader);
    hud.error("Проверь соединение и поддержку WebGL 2 в браузере.",()=>onEnter("retry"));
  }
  find(".city-back").onclick=()=>onEnter("back");
  try{
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,matchMedia("(pointer:coarse)").matches?1.2:1.5));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    sun=lighting(scene,renderer,night);
    const resize=()=>{
      const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight);
      renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.fov=width<height?70:55;camera.updateProjectionMatrix();
    };
    observer=new ResizeObserver(resize);observer.observe(host);resize();
    listen(canvas,"webglcontextlost",e=>{e.preventDefault();fail(new Error("WebGL context lost"));});
    listen(canvas,"webglcontextrestored",()=>onEnter("retry"));
    new THREE.TextureLoader().load(new URL("./assets/overcast_soil_puresky_1k.jpg",import.meta.url).href,texture=>{
      if(ended){texture.dispose();return;}
      texture.colorSpace=THREE.SRGBColorSpace;texture.mapping=THREE.EquirectangularReflectionMapping;
      scene.environment=texture;scene.background=texture;
    });
    const asset=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    asset.load(new URL("./assets/detailed-world.glb?v=city10",import.meta.url).href,gltf=>{
      if(ended){dispose(gltf.scene);return;}
      try{
        const model=gltf.scene,cars=[],materials=new Set();
        let layout,oldAvatar;
        scene.add(model);model.updateMatrixWorld(true);
        model.traverse(o=>{
          if(o.userData.city_layout)layout=JSON.parse(o.userData.city_layout);
          if(o.name.startsWith("MOPED"))scooter=o;
          if(o.name.startsWith("CHARACTER"))oldAvatar=o;
          if(o.userData.traffic&&o.isMesh)cars.push(o);
          if(o.isMesh){
            o.castShadow=!o.userData.traffic;o.receiveShadow=true;
            for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
          }
        });
        if(!layout||!scooter)throw Error("Missing layout or scooter");
        oldAvatar?.removeFromParent();if(oldAvatar)dispose(oldAvatar);
        scene.attach(scooter);
        scooter.traverse(o=>{o.castShadow=false;if(/^(Front|Rear)_?tire/i.test(o.name))wheels.push(o);});
        const leaves=leafSpray();
        for(const m of materials)dressMaterial(m,night,Math.min(4,renderer.capabilities.getMaxAnisotropy()),leaves);
        grid=streetGrid(layout);
        grid.navigate(0,0);
        const unreachable=places.filter(p=>grid.blocked(p.doorX,p.doorZ)||!grid.waypoints(p.doorX,p.doorZ).length);
        console.assert(!unreachable.length,"Unreachable entrances",unreachable);
        if(grid.blocked(player.x,player.z)||grid.blocked(bike.x,bike.z)){
          trip=spawn();({player,bike}=trip);
        }
        const space=grid.fitBike(bike.x,bike.z,bike.yaw);
        if(space){
          Object.assign(bike,space);
          if(player.ride)Object.assign(player,bike);
        }
        traffic=cityLife(scene,cars,grid,avatar,layout,night);
        paintPath=routeDashes(scene,grid);
        hud.setup(layout,player,bike,selectRoute,clearControls,()=>tourStop);
        renderer.shadowMap.needsUpdate=true;ready=true;
        const id=initialTarget||trip.target||(delivery?"editorial":null);
        selectRoute(id==="bike"&&!player.ride ? {id:"bike",label:"Мой мопед",doorX:bike.x,doorZ:bike.z}
          : [...places,...sights].find(p=>p.id===id)||null,!!initialTarget);
        viewYaw=trip.heading;ground=grid.elevation(player.x,player.z);
        lockSwipes();last=performance.now();render(last);
      }catch(e){fail(e);}
    },e=>{
      if(e.total>0)find(".city-loader progress").value=e.loaded/e.total;
      if(e.loaded&&e.loaded===e.total)find(".city-loader span").textContent="Расставляем машины и прохожих…";
    },fail);
  }catch(e){fail(e);return stop;}

  function refreshPath(){
    const path=target?grid.waypoints(player.x,player.z):[];
    if(target&&path.length)path.push([target.doorX,target.doorZ]);
    paintPath(path,target);hud.route(target,path);
    routeCell=Math.round(player.x*2)+","+Math.round(player.z*2);
  }
  function selectRoute(p,faceRoute=false){
    if(p?.id==="bike"&&target&&target.id!=="bike")trip.afterBike=target.id;
    if(p?.id!=="bike")trip.afterBike=null;
    target=p;
    if(p)grid.navigate(p.doorX,p.doorZ,player.ride);
    if(p&&faceRoute){
      const first=grid.waypoints(player.x,player.z).find(([x,z])=>Math.hypot(x-player.x,z-player.z)>1.5);
      if(first)trip.heading=Math.atan2(player.x-first[0],player.z-first[1]);
    }
    refreshPath();
  }
  function clearControls(){
    keys.clear();resetStick();resetCamera();acceleration=0;
  }
  function useBike(){
    if(!ready||phone.open)return;
    if(player.ride){
      const c=Math.cos(player.yaw),s=Math.sin(player.yaw);
      const exits=[[c,-s],[-c,s],[s,c],[-s,-c],[.71,.71],[-.71,.71],[.71,-.71],[-.71,-.71]];
      const exit=exits.map(([dx,dz])=>[player.x+dx*.92,player.z+dz*.92])
        .filter(([x,z])=>!grid.blocked(x,z)&&!traffic.intersects(x,z))
        .sort(([x,z],[a,b])=>target?Math.hypot(x-target.doorX,z-target.doorZ)-Math.hypot(a-target.doorX,b-target.doorZ):0)[0];
      if(!exit){hud.tip("Отъедь от препятствия");return;}
      [player.x,player.z]=exit;player.ride=false;
    }else if(canRide){
      Object.assign(player,bike);player.ride=true;
    }
    if(target?.id==="bike"&&player.ride){
      const next=[...places,...sights].find(p=>p.id===trip.afterBike);
      selectRoute(next||(delivery?places.find(p=>p.id==="editorial"):null),true);
    }
    else if(target)selectRoute(target);
    acceleration=0;proximity();save();
  }
  function proximity(){
    near=null;
    let closest=1.48;
    if(!player.ride)for(const p of places){
      const d=Math.hypot(player.x-p.doorX,player.z-p.doorZ);
      if(d<closest){near=p;closest=d;}
    }
    if(!player.ride&&tourStop&&Math.hypot(player.x-tourStop.doorX,player.z-tourStop.doorZ)<1.48)near=tourStop;
    canRide=!player.ride&&Math.hypot(player.x-bike.x,player.z-bike.z)<1.72;
    hud.update(near,canRide,viewYaw);
  }
  function interact(){
    if(!ready||phone.open)return;
    if(near){
      if(near===tourStop){
        tourStop=onVisit(near.id);
        if(!target||target===near)selectRoute(tourStop||null);
        proximity();save();return;
      }
      if(target===near)selectRoute(null);
      onEnter(near.id);
    }else useBike();
  }
  function move(dt){
    const held=name=>Number(keys.has("Key"+name)||keys.has("Arrow"+({A:"Left",D:"Right",W:"Up",S:"Down"})[name]));
    const sx=held("D")-held("A")+input.x,sz=held("S")-held("W")+input.z;
    trip.heading+=((keys.has("KeyQ")?1:0)-(keys.has("KeyR")?1:0))*dt*1.95;
    const turn=trip.heading-viewYaw;
    viewYaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-24*dt));
    viewTilt=THREE.MathUtils.damp(viewTilt,trip.tilt,24,dt);
    const length=Math.hypot(sx,sz);
    const c=Math.cos(viewYaw),s=Math.sin(viewYaw);
    const x0=player.x,z0=player.z,yaw0=player.yaw;
    const speed=(player.ride?8.7:(keys.has("ShiftLeft")?4.7:2.95))*Math.min(length,1);
    acceleration=THREE.MathUtils.damp(acceleration,length>.09?speed:0,player.ride?5.5:19,dt);
    if(length>.09){
      const angle=Math.atan2(-(sx*c+sz*s),sx*s-sz*c);
      player.yaw+=Math.atan2(Math.sin(angle-player.yaw),Math.cos(angle-player.yaw))*Math.min(1,dt*(player.ride?8:18));
      const heading=player.ride?player.yaw:angle;
      const dx=-Math.sin(heading)*acceleration*dt,dz=-Math.cos(heading)*acceleration*dt;
      const free=(x,z)=>!grid.blocked(x,z,player.ride?.35:.25)&&!traffic.intersects(x,z)&&
        (player.ride||Math.hypot(x-bike.x,z-bike.z)>.51);
      if(free(player.x+dx,player.z))player.x+=dx;
      if(free(player.x,player.z+dz))player.z+=dz;
    }else if(player.ride&&acceleration>.08){
      const x=player.x-Math.sin(player.yaw)*acceleration*dt,z=player.z-Math.cos(player.yaw)*acceleration*dt;
      if(!grid.blocked(x,z,.35)&&!traffic.intersects(x,z)){player.x=x;player.z=z;}else acceleration=0;
    }
    if(player.ride){
      const fit=grid.fitBike(player.x,player.z,player.yaw);
      if(fit&&!traffic.intersects(fit.x,fit.z,player.yaw))Object.assign(player,fit);
      else {player.x=x0;player.z=z0;player.yaw=yaw0;acceleration=0;}
    }
    const moved=Math.hypot(x0-player.x,z0-player.z);
    if(player.ride){
      bike.x=player.x;bike.z=player.z;bike.yaw=player.yaw;
      for(const wheel of wheels)wheel.rotateOnWorldAxis(axle,-moved/.32);
    }
    return moved;
  }
  const axle=new THREE.Vector3(1,0,0);
  function render(now){
    if(ended||!ready)return;
    if(phone.open||document.hidden){last=now;frame=requestAnimationFrame(render);return;}
    const dt=Math.min(.055,Math.max(0,(now-last)/1000));last=now;
    const moved=dt?move(dt):0;
    const {x,z,ride}=player;
    // Keep baked street shadows near the player on the longer avenues.
    if(Math.abs(z-sun.target.position.z)>44){
      sun.target.position.z=Math.round(z/50)*50;
      sun.position.z=sun.target.position.z+98;
      renderer.shadowMap.needsUpdate=true;
    }
    traffic.update(player,bike,dt,moved);
    scooter.position.set(bike.x,grid.elevation(bike.x,bike.z)+.03,bike.z);
    scooter.rotation.y=bike.yaw;
    if(target&&routeCell!==Math.round(x*2)+","+Math.round(z*2))refreshPath();
    const boom=grid.cameraSpace(x,z,viewYaw,ride?6.55:5.4);
    const s=Math.sin(viewYaw),c=Math.cos(viewYaw);
    distance=Math.min(boom.distance,THREE.MathUtils.damp(distance,boom.distance,7,dt));
    proximity();
    ground=THREE.MathUtils.damp(ground,grid.elevation(x,z),14,dt);
    const h=ground+1.38,close=1-THREE.MathUtils.smoothstep(distance,.2,2.1);
    const ahead=1.42-.86*close;
    camera.position.set(x+s*distance,h+Math.tan(viewTilt)*distance+.27+close*1.15,z+c*distance);
    camera.lookAt(x-s*ahead,h-.14,z-c*ahead);
    renderer.render(scene,camera);frame=requestAnimationFrame(render);
  }
  listen(window,"blur",clearControls);
  listen(document,"visibilitychange",()=>{if(document.hidden)clearControls();});
  listen(window,"pagehide",()=>{clearControls();save();});
  listen(window,"keydown",e=>{
    if(!ready||phone.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(["KeyW","KeyA","KeyS","KeyD","KeyQ","KeyR","ArrowUp","ArrowLeft","ArrowRight","ArrowDown","ShiftLeft"].includes(e.code)){
      e.preventDefault();keys.add(e.code);
    }else if(!e.repeat&&e.code==="KeyE")interact();
    else if(!e.repeat&&e.code==="KeyM")hud.showMap();
  });
  listen(window,"keyup",e=>keys.delete(e.code));
  function stickMove(e){
    const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2;
    const max=r.width*.335,scale=Math.max(max,Math.hypot(dx,dz));
    input.x=dx/scale;input.z=dz/scale;
    thumb.style.transform=`translate(${input.x*max}px,${input.z*max}px)`;
  }
  const resetStick=bindDrag(stick,listen,stickMove,stickMove,()=>{
    input.x=input.z=0;thumb.style.transform="";
  });
  const resetCamera=bindDrag(canvas,listen,e=>{drag=e;},e=>{
    trip.heading-=(e.clientX-drag.clientX)*.006;
    trip.tilt=THREE.MathUtils.clamp(trip.tilt+(e.clientY-drag.clientY)*.004,-.05,.68);drag=e;
  },()=>{drag=null;});
  hud.use.onclick=interact;find(".city-park").onclick=useBike;
  return stop;
}
