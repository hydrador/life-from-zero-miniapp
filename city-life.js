import * as THREE from "three";
import {trafficSpeed} from "./navigation.mjs?v=city16";
import {mergeGeometries} from "./vendor/three/examples/jsm/utils/BufferGeometryUtils.js";

// Rounded clothing sections taper towards wrists and ankles. Local forward is −Z.
function garment(profile,scaleZ=1){
  const g=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),12);
  return g.scale(1,1,scaleZ);
}
function part(items){
  const pieces=items.map(([geometry,hex,x=0,y=0,z=0])=>{
    const g=geometry.index?geometry.toNonIndexed():geometry;
    if(g!==geometry)geometry.dispose();
    g.translate(x,y,z);
    const color=new THREE.Color(hex),colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
    g.setAttribute("color",new THREE.BufferAttribute(colors,3));
    return g;
  });
  const result=mergeGeometries(pieces);
  for(const p of pieces)p.dispose();
  return result;
}
const oval=(x,y,z)=>new THREE.SphereGeometry(1,x<.05?7:12,x<.05?5:9).scale(x,y,z);
const coat=0xffffff,skin=0xc28b6b,hair=0x30231e,jeans=0x273446,sole=0xd4cdc1;
function strap(s){
  const points=[[.12,.33,.18],[.13,.495,.133],[.129,.536,.012],[.126,.48,-.137],[.148,.28,-.091],[.177,.075,.078],[.085,.06,.18]];
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(s*x,y,z))),16,.017,6,false);
}
function humanParts(){
  return {
    jacket:part([
      [garment([[0,-.055],[.195,-.048],[.204,-.015],[.18,.13],[.207,.37],[.218,.46],[.178,.516],[.077,.56],[0,.56]],.74),coat],
      [oval(.191,.126,.127),coat,0,.435,.075],
      [oval(.073,.112,.073),skin,0,.559,0],
      [new THREE.BoxGeometry(.012,.34,.009),0x29353a,0,.245,-.151],
      [new THREE.BoxGeometry(.105,.014,.009),0x34434a,-.085,.155,-.147],
      [new THREE.BoxGeometry(.105,.014,.009),0x34434a,.085,.155,-.147],
      ...[-1,1].map(s=>[oval(.012,.012,.007),0xd8bc80,s*.046,.31,-.158]),
    ]),
    head:part([
      [garment([[0,-.106],[.049,-.098],[.083,-.065],[.099,.003],[.098,.071],[.062,.116],[0,.128]],1.09),skin],
      [oval(.016,.026,.015),skin,-.096,0,0],[oval(.016,.026,.015),skin,.096,0,0],
      [oval(.113,.085,.124),hair,0,.078,.008],
      [oval(.101,.102,.086),hair,0,.038,.047],
      [oval(.081,.035,.038),hair,-.014,.092,-.074],
      ...[-1,1].flatMap(s=>[
        [oval(.016,.044,.035),hair,s*.088,.044,-.037],
        [oval(.016,.009,.008),0xf0dfc7,s*.038,.016,-.097],
        [oval(.006,.007,.005),0x30231e,s*.038,.016,-.103],
        [new THREE.BoxGeometry(.029,.006,.006),hair,s*.038,.036,-.1]
      ]),
      [oval(.014,.025,.016),skin,0,-.01,-.104],
      [new THREE.BoxGeometry(.034,.005,.006),0x713c36,0,-.05,-.094],
    ]),
    hardhat:part([
      [garment([[0,.046],[.139,.046],[.136,.119],[.089,.169],[.025,.185],[0,.186]],1.12),0xf3ad24],
      [oval(.149,.014,.181),0xf5c03a,0,.057,-.019],
      [oval(.017,.041,.117),0xffcf54,0,.148,0],
    ]),
    vest:part([
      ...[.10,.28].map(y=>[garment([[.204,0],[.206,.056]],.77),0xe6ecab,0,y,0]),
      ...[-1,1].map(s=>[new THREE.BoxGeometry(.046,.18,.014),0xe6ecab,s*.103,.40,-.14]),
    ]),
    helmet:part([
      [garment([[0,.046],[.139,.046],[.138,.102],[.118,.148],[.079,.179],[0,.195]],1.15),0x1e303e,0,0,.006],
      [garment([[.138,.046],[.14,.047],[.14,.059],[.138,.061]],1.15),0xd6ac6c,0,0,.006],
      [oval(.137,.1,.093),0x1e303e,0,.025,.073],
      [oval(.112,.011,.068),0x142331,0,.053,-.119],
      ...[-1,1].flatMap(s=>[
        [oval(.035,.081,.082),0x243b4c,s*.107,.003,.012],
        [oval(.009,.021,.022),0xbca688,s*.141,.024,-.007],
        [new THREE.BoxGeometry(.012,.111,.025).rotateX(.49).rotateZ(-s*.34),0x292527,s*.083,-.065,-.028],
      ]),
      [oval(.077,.013,.022),0x292527,0,-.116,-.052],
    ]),
    cap:part([
      [oval(.123,.092,.137),0x674537,0,.09,.009],
      [oval(.107,.013,.084),0x674537,0,.076,-.111],
    ]),
    bun:part([
      [oval(.09,.085,.081),hair,0,.066,.136],
      [oval(.06,.099,.071),hair,0,-.032,.152],
      [oval(.064,.013,.069),0xc9a372,0,.009,.15],
    ]),
    pack:part([
      [garment([[0,-.17],[.13,-.15],[.143,-.09],[.135,.121],[.094,.171],[0,.183]],.55),0x503628,0,.193,.162],
      [new THREE.BoxGeometry(.222,.098,.044),0x93603d,0,.126,.233],
      ...[-1,1].flatMap(s=>[
        [new THREE.BoxGeometry(.026,.189,.023),0xb58452,.073*s,.252,.225],
        [strap(s),0x49332b],
        [new THREE.BoxGeometry(.039,.042,.022),0xb19261,s*.134,.387,-.134],
      ])
    ]),
    thigh:part([[garment([[0,-.441],[.071,-.426],[.078,-.294],[.097,-.08],[.09,.033],[0,.05]],1.12),jeans]]),
    shin:part([[garment([[0,-.39],[.071,-.372],[.065,-.246],[.081,-.107],[.073,.029],[0,.054]],1.1),jeans]]),
    shoe:part([[oval(.081,.072,.155),0x282e33,0,.002,-.044],[oval(.084,.023,.163),sole,0,-.043,-.043]]),
    sleeve:part([[garment([[0,-.331],[.071,-.32],[.081,-.2],[.083,-.07],[.073,.018],[0,.065]]),coat]]),
    cuff:part([
      [garment([[0,-.255],[.052,-.253],[.062,-.197],[.075,-.043],[.07,.02],[0,.045]]),coat],
      [oval(.047,.079,.047),skin,0,-.298,-.012],
      ...[-1,1].flatMap(s=>[
        [oval(.013,.032,.016),skin,s*.022,-.354,-.021],
        [oval(.012,.028,.015),skin,s*.044,-.349,-.017],
        [oval(.017,.029,.017),skin,s*.053,-.307,-.041],
      ]),
      [oval(.01,.012,.006),0xe2c3ad,-.022,-.366,-.033],
      [oval(.01,.012,.006),0xe2c3ad,.022,-.366,-.033],
    ])
  };
}

// One cycle spans two steps. The planted foot travels backwards exactly as far
// as the player travels forwards. During a run both feet can leave the ground.
function foot(t,reach,stance,run){
  if(t<=stance)return {forward:reach*(1-2*t/stance),lift:0,pitch:0};
  const u=(t-stance)/(1-stance),arc=Math.sin(Math.PI*u)**2;
  // Match horizontal velocity at toe-off and at the next heel strike.
  const forward=reach*(2*u*u*(3-2*u)-1-2*(1-stance)/stance*u*(1-u)*(1-2*u));
  return {forward,lift:reach*(.42+.4*run)*arc,pitch:-arc*reach*(.74+run)};
}
const reachHeight=p=>.07+p.lift+Math.sqrt(.797**2-p.forward**2);
function shadowField(scene,n){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d"),gradient=ctx.createRadialGradient(32,32,1,32,32,32);
  gradient.addColorStop(0,"#000b");
  gradient.addColorStop(.55,"#0006");
  gradient.addColorStop(1,"#0000");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const field=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false}),n);
  field.frustumCulled=false;scene.add(field);
  const transform=new THREE.Object3D();
  return (i,x,y,z,w,d,yaw=0)=>{
    transform.position.set(x,y+.017,z);transform.scale.set(w,1,d);transform.rotation.y=yaw;transform.updateMatrix();
    field.setMatrixAt(i,transform.matrix);field.instanceMatrix.needsUpdate=true;
  };
}

export function cityLife(scene,carParts,grid,avatar,layout){
  const parked=layout.props.filter(([, ,w,d])=>w===.99&&d===2.05);
  const contact=shadowField(scene,parked.length);
  parked.forEach(([x,z],i)=>contact(i,x,.01,z,2.95,5.25));
  const cars=[];
  for(const avenue of [-18.5,18.5])for(const direction of [-1,1]) {
    for(let j=0;j<2;j++)cars.push({avenue,x:avenue-direction*1.6,z:direction*(-135+j*62),direction,speed:4.5,turn:0});
  }
  const carGroups=carParts.map(mesh=>{
    const geo=mesh.geometry;
    geo.applyMatrix4(mesh.matrixWorld).translate(16.9,0,6);
    const fleet=new THREE.InstancedMesh(geo,mesh.material,cars.length);
    fleet.frustumCulled=false;fleet.receiveShadow=true;
    if(mesh.material.name.includes("pearl")){
      cars.forEach((car,i)=>fleet.setColorAt(i,new THREE.Color([0xa4271d,0xffffff,0x354862,0x202723,0xc7994f,0x82858a,0x344354,0x6e1922][i])));
    }
    mesh.removeFromParent();scene.add(fleet);return fleet;
  });
  const walkers=[];
  for(const [x,z] of [[-6.12,-153],[23.15,-131],[-23.15,-85],[6.12,-47],[-6.12,-8],
                     [23.15,10],[-23.15,44],[6.12,78],[-23.15,119],[23.15,159]]){
    const offset=walkers.length;
    const height=[.94,1.04,.98,1.07,.91][offset%5];
    const width=[1.06,.91,1.16,.98][offset%4];
    walkers.push({x,z,dir:offset%2?1:-1,yaw:offset%2?Math.PI:0,step:(.37*offset)%1,
      height,width,low:z-19,high:z+19});
  }
  const people=walkers.length+1;
  // Reuse a single crew at the visible end of the district, outside pedestrian traffic.
  const crew=(layout.workLanes||[]).map(([x,span],i)=>({x,span,offset:i*2.7,step:0,yaw:0}));
  const crewIds=crew.map((_,i)=>people+i);
  const shadows=shadowField(scene,people+1+crew.length+cars.length);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83});
  const clothes=[0x4e655a,0x99422d,0x364866,0xb99462,0x4d384b,0x757675,0x1d3035];
  const playerColor={sun:0xca7729,mint:0x287a68,plum:0x783959,sky:0x366a98}[avatar]||0xca7729;
  const parts=humanParts();
  const accessories={cap:[1,6,9],bun:[2,4,7,10],pack:[0,3,7],helmet:[0],vest:crewIds,hardhat:crewIds};
  const bodies=[];
  for(const [name,geometry] of Object.entries(parts)){
    const sided=!["jacket","head"].includes(name)&&!accessories[name];
    const mesh=new THREE.InstancedMesh(geometry,material,accessories[name]?.length??(people+crew.length)*(sided?2:1));
    if(!accessories[name])bodies.push([mesh,sided?2:1]);
    mesh.name=name;
    mesh.frustumCulled=false;mesh.receiveShadow=true;
    scene.add(mesh); parts[name]=mesh;
    if(name==="jacket"||name==="sleeve"||name==="cuff"){
      const colors=geometry.attributes.color;
      // Give only clothing per-person tint, keeping skin tones independent.
      for(let i=0;i<colors.count;i++)if(colors.getX(i)<.99)colors.setXYZ(i,-colors.getX(i),-colors.getY(i),-colors.getZ(i));
      for(let i=0;i<mesh.count;i++){
        const who=sided?i>>1:i;
        mesh.setColorAt(i,new THREE.Color(who>=people?0xef621f:who?clothes[(who*5)%clothes.length]:playerColor));
      }
    }
  }
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace("#include <color_vertex>",`
      #include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
        if(color.r < 0.0) vColor.xyz = -color.xyz;
      #endif
    `);
  };
  const ridingOffset=new THREE.Matrix4().makeTranslation(0,0,.235);
  const hipOffset=new THREE.Vector3();
  const transform=new THREE.Object3D(),root=new THREE.Matrix4(),upper=new THREE.Matrix4(),lower=new THREE.Matrix4();
  const head=new THREE.Matrix4(),jacket=new THREE.Matrix4();
  function set(mesh,i,parent,x,y,z,angle=0,roll=0,heading=0){
    transform.position.set(x,y,z);transform.rotation.set(angle,heading,roll);transform.updateMatrix();
    transform.matrix.premultiply(parent);mesh.setMatrixAt(i,transform.matrix);
    return transform.matrix;
  }
  function person(i,x,y,z,yaw,phase,stride,run,ride=false,lean=0){
    const {height=1,width=1}=walkers[i-1]||{};
    const reach=.312*stride+.028*run,stance=.5-.19*run;
    const feet=[foot(phase,reach,stance,run),foot((phase+.5)%1,reach,stance,run)];
    const hip=Math.min(.867+.055*run,reachHeight(feet[0]),reachHeight(feet[1]));
    const sway=Math.sin(phase*2*Math.PI)*stride;
    transform.rotation.set(0,yaw,lean);
    transform.position.set(x,y+(ride?.023:hip*height),z);
    if(ride)transform.position.add(hipOffset.set(0,1.052,0).applyQuaternion(transform.quaternion));
    transform.scale.set(width,height,width);
    transform.updateMatrix();
    root.copy(transform.matrix);
    transform.scale.setScalar(1);
    if(ride)root.multiply(ridingOffset);
    const pitch=ride?-.2:-.04*stride-.14*run;
    jacket.copy(set(parts.jacket,i,root,0,0,0,pitch,ride?0:sway*.021,ride?0:sway*.095));
    head.copy(set(parts.head,i,jacket,0,.694,-.018,-pitch*.84,0,ride?0:-sway*.08));
    const pack=accessories.pack.indexOf(i);
    if(pack>=0)parts.pack.setMatrixAt(pack,jacket);
    for(const name of ["bun","cap"]){
      const index=accessories[name].indexOf(i);
      if(index>=0)parts[name].setMatrixAt(index,head);
    }
    if(i===0){
      parts.helmet.visible=ride;
      if(ride)parts.helmet.setMatrixAt(0,head);
    }else if(i>=people){
      parts.hardhat.setMatrixAt(i-people,head);
      parts.vest.setMatrixAt(i-people,jacket);
    }
    for(let j=0;j<2;j++){
      const s=j?1:-1,k=i*2+j,{forward,lift,pitch:ankle}=feet[j];
      // Solve the thigh and shin as a two-link chain to the ankle.
      const down=hip-.07-lift,a=.417,b=.386;
      const bend=ride?1.455:Math.acos(THREE.MathUtils.clamp((forward**2+down**2-a*a-b*b)/(2*a*b),-1,1));
      const angle=ride?1.275:Math.atan2(forward,down)+Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend));
      upper.copy(set(parts.thigh,k,root,s*(ride?.171:.096),0,0,angle,ride?s*.36:0));
      lower.copy(set(parts.shin,k,upper,0,-.417,0,-bend));
      set(parts.shoe,k,lower,0,-.386,0,ride?.18:ankle-angle+bend);
      upper.copy(set(parts.sleeve,k,ride?root:jacket,s*.202,.451,ride?-.076:0,ride?.18:-forward*1.14-.35*run,s*(ride?.30:.12)));
      set(parts.cuff,k,upper,0,-.307,0,ride?1.05:.19+.84*run);
    }
    shadows(i,x,y,z,.99,ride?1.92:.83,yaw);
  }
  let phase=0,stride=0,run=0,workTime=0;
  function updateCrew(z,dt){
    const visible=Math.abs(z)>42&&crew.length>0;
    for(const [mesh,perPerson] of bodies)mesh.count=(people+(visible?crew.length:0))*perPerson;
    parts.hardhat.visible=parts.vest.visible=visible;
    if(!visible){
      for(let i=0;i<crew.length;i++)shadows(people+i,0,-1,0,0,0);
      return;
    }
    workTime+=dt;
    const end=Math.sign(z);
    crew.forEach((worker,i)=>{
      const {x,span,offset}=worker;
      const rate=.96/span,t=workTime*rate+offset;
      const dx=span*(Math.sin(t)-Math.sin(t-dt*rate));
      worker.step=(worker.step+Math.abs(dx)/1.248)%1;
      // Slow down to inspect the barricade before walking back along it.
      const direction=Math.cos(t);
      const angle=Math.atan2(-direction,end*.25);
      worker.yaw+=Math.atan2(Math.sin(angle-worker.yaw),Math.cos(angle-worker.yaw))*(1-Math.exp(-7*dt));
      person(people+i,x+span*Math.sin(t),.01,end*layout.workDepth,worker.yaw,worker.step,
        THREE.MathUtils.smoothstep(Math.abs(direction),0,.42),0);
    });
  }
  // Compare a pedestrian with the line between the axles, including the ends.
  function clearance(w,x,z,yaw){
    const dx=w.x-x,dz=w.z-z;
    if(yaw===undefined)return Math.hypot(dx,dz);
    const s=Math.sin(yaw),c=Math.cos(yaw),along=Math.max(-.57,Math.min(.57,dx*s+dz*c));
    return Math.hypot(dx-s*along,dz-c*along);
  }
  function intersects(x,z,yaw){
    const rx=yaw===undefined?0:.57*Math.abs(Math.sin(yaw));
    const rz=yaw===undefined?0:.57*Math.abs(Math.cos(yaw));
    if(carGroups.length&&cars.some(c=>Math.abs(c.x-x)<1.22+rx&&Math.abs(c.z-z)<2.34+rz))return true;
    return walkers.some(w=>Math.abs(w.z-z)<1.2&&Math.abs(w.x-x)<1.2&&clearance(w,x,z,yaw)<.53);
  }
  function update(player,bike,dt,distance,lean){
    const speed=distance/Math.max(.001,dt);
    stride=player.ride?0:THREE.MathUtils.damp(stride,Math.min(1,speed/1.35),18,dt);
    run=player.ride?0:THREE.MathUtils.damp(run,THREE.MathUtils.smoothstep(speed,1.8,4.7),10,dt);
    if(!player.ride)phase=(phase+distance*(.5-.19*run)/Math.max(.32,2*(.312*stride+.028*run)))%1;
    person(0,player.x,grid.elevation(player.x,player.z),player.z,player.yaw,phase,stride,run,player.ride,lean);
    updateCrew(player.z,dt);
    shadows(people+crew.length,bike.x,grid.elevation(bike.x,bike.z),bike.z,.82,2.1,bike.yaw);
    walkers.forEach((w,i)=>{
      const speed=1.03+(i%5)*.083;
      const next=w.z+w.dir*speed*dt;
      const gap=(x,z)=>Math.min(Math.hypot(x-player.x,z-player.z),clearance({x,z},bike.x,bike.z,bike.yaw));
      const current=gap(w.x,w.z),approach=gap(w.x,next);
      if(current<.53){
        // A saved trip can resume exactly where a pedestrian would spawn.
        const free=[w.z-1.6,w.z+1.6,w.z-3.1,w.z+3.1].find(z=>!grid.blocked(w.x,z,.22)&&gap(w.x,z)>.8);
        if(free!==undefined)w.z=free;
      }else if(next>w.high || next<w.low || grid.blocked(w.x,next,.21) || (approach<.94&&approach<current))w.dir*=-1;
      else {w.z=next;w.step=(w.step+dt*speed/(1.248*w.width))%1;}
      w.yaw=THREE.MathUtils.damp(w.yaw,w.dir>0?Math.PI:0,9,dt);
      person(i+1,w.x,grid.elevation(w.x,w.z),w.z,w.yaw,w.step,1,0);
    });
    for(const part of Object.values(parts))part.instanceMatrix.needsUpdate=true;
    if(!carGroups.length)return;
    cars.forEach((car,i)=>{
      car.speed=trafficSpeed(car,cars,player,bike,walkers,layout.crossings,dt);
      if(car.turn||car.direction*car.z>=184){
        car.turn=Math.min(Math.PI,car.turn+dt*Math.min(2.4,car.speed)/1.6);
        car.x=car.avenue-car.direction*1.6*Math.cos(car.turn);
        car.z=car.direction*(184+1.6*Math.sin(car.turn));
        if(car.turn>=Math.PI){car.direction*=-1;car.turn=0;}
      }else car.z+=dt*car.direction*car.speed;
      const yaw=(car.direction>0?Math.PI:0)+car.turn;
      transform.position.set(car.x,.012,car.z);transform.rotation.set(0,yaw,0);transform.updateMatrix();
      for(const group of carGroups)group.setMatrixAt(i,transform.matrix);
      shadows(people+crew.length+1+i,car.x,.012,car.z,2.7,5.3,yaw);
    });
    for(const fleet of carGroups)fleet.instanceMatrix.needsUpdate=true;
  }
  return {update,intersects};
}
