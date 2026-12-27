import * as THREE from "three";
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
const oval=(x,y,z)=>new THREE.SphereGeometry(1,12,9).scale(x,y,z);
const coat=0xffffff,skin=0xc28b6b,hair=0x30231e,jeans=0x273446,sole=0xd4cdc1;
function humanParts(){
  return {
    jacket:part([
      [garment([[0,-.055],[.181,-.048],[.19,-.015],[.18,.13],[.207,.37],[.218,.46],[.178,.516],[.077,.56],[0,.56]],.74),coat],
      [oval(.191,.126,.127),coat,0,.435,.075],
      [oval(.093,.099,.098),skin,0,.57,0],
      [garment([[0,0],[.093,.028],[.116,.115],[.113,.216],[.079,.268],[0,.28]],1.08),skin,0,.557,-.018],
      [oval(.125,.107,.129),hair,0,.772,0],
      [oval(.113,.115,.086),hair,0,.716,.058],
      [oval(.029,.033,.038),skin,0,.663,-.125],
      ...[-1,1].flatMap(s=>[[oval(.021,.036,.024),skin,.109*s,.684,-.014],[oval(.014,.009,.009),hair,s*.046,.704,-.134]]),
    ]),
    pack:part([
      [garment([[0,-.17],[.13,-.15],[.143,-.09],[.135,.121],[.094,.171],[0,.183]],.55),0x503628,0,.193,.162],
      [new THREE.BoxGeometry(.222,.098,.044),0x93603d,0,.126,.233],
      ...[-1,1].map(s=>[new THREE.BoxGeometry(.026,.189,.023),0xb58452,.073*s,.252,.225])
    ]),
    thigh:part([[garment([[0,-.441],[.071,-.426],[.078,-.294],[.097,-.08],[.09,.033],[0,.05]],1.12),jeans]]),
    shin:part([[garment([[0,-.39],[.071,-.372],[.065,-.246],[.081,-.107],[.073,.029],[0,.054]],1.1),jeans]]),
    shoe:part([[oval(.081,.072,.155),0x282e33,0,.002,-.044],[oval(.084,.023,.163),sole,0,-.043,-.043]]),
    sleeve:part([[garment([[0,-.331],[.071,-.32],[.081,-.2],[.083,-.07],[.073,.018],[0,.065]]),coat]]),
    cuff:part([[garment([[0,-.255],[.052,-.253],[.062,-.197],[.075,-.043],[.07,.02],[0,.045]]),coat],[oval(.047,.079,.047),skin,0,-.298,-.012]])
  };
}

function shadowField(scene,n,light=false){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d"),gradient=ctx.createRadialGradient(32,32,1,32,32,32);
  gradient.addColorStop(0,light?"#ffc17577":"#000b");
  gradient.addColorStop(.55,light?"#ffa45233":"#0006");
  gradient.addColorStop(1,light?"#ff8b3300":"#0000");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const field=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,blending:light?THREE.AdditiveBlending:THREE.NormalBlending}),n);
  field.frustumCulled=false;scene.add(field);
  const transform=new THREE.Object3D();
  return (i,x,y,z,w,d,yaw=0)=>{
    transform.position.set(x,y+.017,z);transform.scale.set(w,1,d);transform.rotation.y=yaw;transform.updateMatrix();
    field.setMatrixAt(i,transform.matrix);field.instanceMatrix.needsUpdate=true;
  };
}

export function cityLife(scene,carParts,grid,avatar,layout,night){
  const parked=layout.props.filter(([, ,w,d])=>w===.99&&d===2.05);
  const contact=shadowField(scene,parked.length);
  parked.forEach(([x,z],i)=>contact(i,x,.01,z,2.95,5.25));
  if(night){
    const lamps=layout.props.filter(([, ,w,d])=>w===.19&&d===.19);
    const light=shadowField(scene,lamps.length);
    lamps.forEach(([x,z],i)=>light(i,x-Math.sign(x)*1.75,.012,z,7.2,8.4));
  }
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
    walkers.push({x,z,dir:offset%2?1:-1,step:offset,low:z-19,high:z+19});
  }
  const shadows=shadowField(scene,walkers.length+2+cars.length);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83});
  const clothes=[0x4e655a,0x99422d,0x364866,0xb99462,0x4d384b,0x757675,0x1d3035];
  const playerColor={sun:0xca7729,mint:0x287a68,plum:0x783959,sky:0x366a98}[avatar]||0xca7729;
  const parts=humanParts();
  for(const [name,geometry] of Object.entries(parts)){
    const sided=!["jacket","pack"].includes(name);
    const mesh=new THREE.InstancedMesh(geometry,material,name==="pack"?1:(walkers.length+1)*(sided?2:1));
    mesh.frustumCulled=false;mesh.receiveShadow=true;
    scene.add(mesh); parts[name]=mesh;
    if(name==="jacket"||name==="sleeve"||name==="cuff"){
      const colors=geometry.attributes.color;
      // Give only clothing per-person tint, keeping skin tones independent.
      for(let i=0;i<colors.count;i++)if(colors.getX(i)<.99)colors.setXYZ(i,-colors.getX(i),-colors.getY(i),-colors.getZ(i));
      for(let i=0;i<mesh.count;i++){
        const who=sided?i>>1:i;
        mesh.setColorAt(i,new THREE.Color(who?clothes[(who*5)%clothes.length]:playerColor));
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
  const transform=new THREE.Object3D(),root=new THREE.Matrix4(),upper=new THREE.Matrix4(),lower=new THREE.Matrix4();
  function set(mesh,i,parent,x,y,z,angle=0,roll=0){
    transform.position.set(x,y,z);transform.rotation.set(angle,0,roll);transform.updateMatrix();
    transform.matrix.premultiply(parent);mesh.setMatrixAt(i,transform.matrix);
    return transform.matrix;
  }
  function person(i,x,y,z,yaw,phase,stride,ride=false){
    const sw=Math.sin(phase)*stride,bob=Math.abs(Math.cos(phase))*.036*stride;
    transform.rotation.set(0,yaw,0);
    transform.position.set(x,y+(ride?1.013:.875+bob),z);transform.updateMatrix();
    root.copy(transform.matrix);
    if(ride)root.multiply(ridingOffset);
    set(parts.jacket,i,root,0,0,0,ride?-.2:0);
    if(i===0)set(parts.pack,0,root,0,0,0,ride?-.2:0);
    for(let j=0;j<2;j++){
      const s=j?1:-1,k=i*2+j,swing=sw*s;
      const bend=ride?1.35:Math.max(0,Math.cos(phase)*s)*stride*.68;
      upper.copy(set(parts.thigh,k,root,s*(ride?.154:.096),0,0,ride?1.20:swing*.56+bend*.36,s*.018));
      lower.copy(set(parts.shin,k,upper,0,-.417,0,-bend));
      set(parts.shoe,k,lower,0,-.386,0,ride?.15:-swing*.52+bend*.43);
      upper.copy(set(parts.sleeve,k,root,s*.202,.451,ride?-.076:0,ride?.77:-swing*.38,s*(ride?.23:.12)));
      set(parts.cuff,k,upper,0,-.307,0,ride?.77:.19);
    }
    shadows(i,x,y,z,.99,ride?1.92:.83,yaw);
  }
  let phase=0;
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
  function update(player,bike,dt,distance){
    phase+=distance*4.4;
    person(0,player.x,grid.elevation(player.x,player.z),player.z,player.yaw,phase,player.ride?0:Math.min(1,distance/Math.max(.001,dt*1.8)),player.ride);
    shadows(walkers.length+1,bike.x,grid.elevation(bike.x,bike.z),bike.z,.82,2.1,bike.yaw);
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
      else {w.z=next;w.step+=dt*speed*4.8;}
      person(i+1,w.x,grid.elevation(w.x,w.z),w.z,w.dir>0?Math.PI:0,w.step,.73);
    });
    for(const part of Object.values(parts))part.instanceMatrix.needsUpdate=true;
    if(!carGroups.length)return;
    cars.forEach((car,i)=>{
      const gap=Math.min(...[player,bike,...cars].map(p=>{
        const d=(p.z-car.z)*car.direction;
        return p!==car && d>0 && Math.abs(p.x-car.x)<1.48 ? d-(p.direction?4.7:3.2):Infinity;
      }));
      car.speed=Math.max(0,Math.min(car.speed+dt*2,5.9,gap*1.4));
      if(car.turn||car.direction*car.z>=184){
        car.turn=Math.min(Math.PI,car.turn+dt*Math.min(2.4,car.speed)/1.6);
        car.x=car.avenue-car.direction*1.6*Math.cos(car.turn);
        car.z=car.direction*(184+1.6*Math.sin(car.turn));
        if(car.turn>=Math.PI){car.direction*=-1;car.turn=0;}
      }else car.z+=dt*car.direction*car.speed;
      const yaw=(car.direction>0?Math.PI:0)+car.turn;
      transform.position.set(car.x,.012,car.z);transform.rotation.set(0,yaw,0);transform.updateMatrix();
      for(const group of carGroups)group.setMatrixAt(i,transform.matrix);
      shadows(walkers.length+2+i,car.x,.012,car.z,2.7,5.3,yaw);
    });
    for(const fleet of carGroups)fleet.instanceMatrix.needsUpdate=true;
  }
  return {update,intersects};
}
