// The front bumper must stay behind the pedestrian crossing, even in the far lane.
export function trafficSpeed(car,cars,player,bike,walkers,crossings,dt){
  let free=Infinity;
  function ahead(p,width,clearance){
    const dz=(p.z-car.z)*car.direction;
    if(dz>0&&Math.abs(p.x-car.x)<width)free=Math.min(free,dz-clearance);
  }
  ahead(player,1.52,3.2);ahead(bike,1.73,3.5);
  for(const other of cars)if(other!==car)ahead(other,1.63,4.7);
  function yieldTo(p){
    if(Math.abs(p.x-car.avenue)>3.65||Math.abs(p.z-car.z)>19)return;
    for(const z of crossings){
      const stripe=z+(p.z<z?-5.25:5.25);
      if(Math.abs(stripe-p.z)>1.24)continue;
      const gap=(stripe-car.z)*car.direction;
      if(gap>0)free=Math.min(free,gap-3.32);
    }
  }
  if(!player.ride)yieldTo(player);
  for(const p of walkers)yieldTo(p);
  const speedLimit=car.turn?2.4:Math.min(5.9,2.4+Math.max(0,184-car.direction*car.z)*.65);
  return Math.min(speedLimit,car.speed+dt*2,Math.sqrt(6*Math.max(0,free)),Math.max(0,free)*2);
}

// Keep the CSS arrow on the shortest turn, including across the ±π seam.
export function routeAngle(previous,bearing){
  return previous+Math.atan2(Math.sin(bearing-previous),Math.cos(bearing-previous));
}

// The rectangles are exported alongside the geometry. Blender +Y becomes Three.js −Z.
export function streetGrid({limits:[east,south],blocks,props,crossings,parked:vehicles=[],courts=[]}) {
  // Door handles and wall lights project 30 cm into the open courtyard.
  const walls3D=blocks.concat(courts.flatMap(([x,z,r])=>
    [-1,1].map(side=>[x,z+side*(r-.15),1.5,.15])));
  const obstacles = walls3D.concat(props);
  const hits = (all,x,z,r) => all.some(([cx,cz,w,h])=>Math.abs(x-cx)<w+r && Math.abs(z-cz)<h+r);
  function blocked(x,z,r=.25) {
    return Math.abs(x)>east || Math.abs(z)>south || hits(obstacles,x,z,r);
  }
  function fitBike(x,z,yaw) {
    // Match the footprint to both axles. A turn beside a wall nudges the scooter away from it.
    const rx=.345+.57*Math.abs(Math.sin(yaw)),rz=.345+.57*Math.abs(Math.cos(yaw));
    const maxX=east+.22-rx,maxZ=south+.22-rz;
    for(let pass=0;pass<2;pass++){
      x=Math.max(-maxX,Math.min(maxX,x));z=Math.max(-maxZ,Math.min(maxZ,z));
      for(const [a,b,w,h] of obstacles){
        const dx=w+rx-Math.abs(a-x),dz=h+rz-Math.abs(b-z);
        if(dx<=0||dz<=0)continue;
        if(dx<dz)x+=x<a?-dx:dx;
        else z+=z<b?-dz:dz;
      }
    }
    if(Math.abs(x)>maxX||Math.abs(z)>maxZ||obstacles.some(([a,b,w,h])=>
      Math.abs(x-a)<w+rx-.001&&Math.abs(z-b)<h+rz-.001))return null;
    return {x,z};
  }
  function elevation(x,z) {
    const a=Math.abs(x);
    return ((a>5 && a<15) || a>22) && (a>25.1 || !crossings.some(c=>Math.abs(z-c)<4)) ? .115 : .01;
  }
  // Keep the requested yaw. Each step fits inside the free space up to the nearest facade.
  const poles=props.filter(([, ,w,d])=>w<=.25&&d<=.25);
  const parked=props.filter(([, ,w,d])=>w===.99&&d===2.05).map(([x,z,w,h])=>{
    const body=vehicles.find(([a,b])=>x===a&&z===b)?.[2];
    return [x,z,w,h,body==="van"?1.8:body==="hatch"?1.2:1];
  });
  // Soften the transition as the camera turns parallel to an outer wall or fence.
  function edgeSpace(position,direction,boundary){
    const gap=Math.max(.08,boundary-Math.abs(position));
    const outward=Math.sign(position)*direction;
    return 2*gap/(outward+Math.sqrt(outward*outward+.16*gap));
  }
  function cameraSpace(x,z,yaw,limit){
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    if(Math.abs(x)>east-limit-2)limit=Math.min(limit,edgeSpace(x,dx,east+.14));
    if(Math.abs(z)>south-limit-2)limit=Math.min(limit,edgeSpace(z,dz,south+.32));
    let distance=0;
    for(let i=0;i<16 && distance<limit;i++){
      const u=x+dx*distance,v=z+dz*distance;
      let step=limit-distance;
      for(const [a,b,w,h] of walls3D){
        step=Math.min(step,Math.max(Math.abs(u-a)-w,Math.abs(v-b)-h)-.16);
      }
      if(step<.001)break;
      distance+=step;
    }
    // Ease in before a thin pole crosses the line of sight.
    for(const [a,b,w,h] of poles){
      const along=(a-x)*dx+(b-z)*dz;
      if(along<=0 || along>distance+1)continue;
      const side=Math.abs((a-x)*dz-(b-z)*dx);
      const radius=Math.hypot(w,h)+.09;
      const blend=Math.min(1,Math.max(0,(side-radius)/.8,1-along/.48));
      const stop=Math.max(.12,along-radius);
      if(stop<distance)distance=stop+(distance-stop)*blend*blend*(3-2*blend);
    }
    // Keep a low camera above car roofs without changing the steering direction.
    let lift=0;
    for(const [a,b,w,h,height] of parked){
      const along=Math.min(distance,Math.max(0,(a-x)*dx+(b-z)*dz));
      const gap=Math.max(Math.abs(x+along*dx-a)-w,Math.abs(z+along*dz-b)-h,0);
      const k=Math.max(0,1-gap/1.6)*Math.min(1,along/1.5);
      lift=Math.max(lift,height*k*k*(3-2*k));
    }
    // Ease down before any part of the sight line enters an arch, even in reverse.
    let ceiling=Infinity;
    for(const [a,b] of courts){
      const along=Math.min(distance,Math.max(0,(a-x)*dx+(b-z)*dz));
      const gap=Math.max(0,Math.hypot(x+along*dx-a,z+along*dz-b)-3.8);
      ceiling=Math.min(ceiling,2.18+.36*gap*gap);
    }
    return {yaw,distance,lift,ceiling};
  }

  // Cache a flood from the destination. Moving the player only retraces the last few streets.
  const halfX=Math.floor(east*2),halfZ=Math.floor(south*2),stride=2*halfX+3;
  const next=new Int32Array(stride*(2*halfZ+3));
  const cell=(x,z)=>(Math.round(z*2)+halfZ+1)*stride+Math.round(x*2)+halfX+1;
  const point=i=>[(i%stride-halfX-1)/2,(Math.floor(i/stride)-halfZ-1)/2];
  function obstacleMap(radius){
    const mask=new Uint8Array(next.length);
    mask.fill(1,0,stride);mask.fill(1,mask.length-stride);
    for(let i=stride;i<mask.length;i+=stride)mask[i]=mask[i-1]=1;
    for(const [x,z,w,h] of obstacles) {
      const l=Math.max(-halfX,Math.ceil((x-w-radius)*2)),r=Math.min(halfX,Math.floor((x+w+radius)*2));
      if(r<l)continue;
      for(let row=Math.max(-halfZ,Math.ceil((z-h-radius)*2));row<=Math.min(halfZ,(z+h+radius)*2);row++) {
        const base=cell(0,row/2);mask.fill(1,base+l,base+r+1);
      }
    }
    return mask;
  }
  // Leave room for both axles when turning at a corner.
  const onFoot=obstacleMap(.29),onBike=obstacleMap(.915),exits=obstacleMap(.35);
  let walls=onFoot;
  const directions=[-1,1,-stride,stride];
  const ridingCost=new Uint8Array(walls.length);
  for(let n=0;n<walls.length;n++){
    if(walls[n])continue;
    const [x,z]=point(n),a=Math.abs(x);
    if(a>east-.695||Math.abs(z)>south-.695)onBike[n]=1;
    const lane=(a>=1&&a<=2.5)||Math.abs(a-18.5)<=2.65;
    const cross=crossings.some(v=>Math.abs(v-z)<3)&&a<23;
    ridingCost[n]=lane||cross?1:elevation(x,z)>.1?4:2;
  }
  function closest(x,z) {
    const center=cell(x,z);
    if(!walls[center])return center;
    let best=Infinity,index=0;
    const range=2;
    for(let a=-range;a<=range;a++)for(let b=-range;b<=range;b++){
      const n=center+a+b*stride;
      if(walls[n]!==0)continue;
      const [u,v]=point(n),d=(u-x)**2+(v-z)**2;
      if(d<best){best=d;index=n;}
    }
    return index;
  }
  function flood(x,z,riding) {
    walls=riding?onBike:onFoot;
    const destination=closest(x,z);
    next.fill(0);
    if(!destination)return;
    next[destination]=destination;
    // Cost depends only on the entered cell. The first visit is the cheapest.
    const frontier=[[destination]];
    for(let cost=0;cost<frontier.length;cost++){
      if(!frontier[cost])continue;
      for(const current of frontier[cost])for(const delta of directions){
        const n=current+delta;
        if(walls[n]||next[n])continue;
        next[n]=current;
        const bucket=cost+(riding?ridingCost[n]:1);
        (frontier[bucket]??=[]).push(n);
      }
    }
    if(riding){
      // A bike already parked in a tight spot can leave by a narrower path.
      // Grow this fringe last so through traffic never shortcuts across it.
      const fringe=[];
      for(let n=stride;n<next.length-stride;n++){
        if(next[n]||exits[n])continue;
        for(const delta of directions){
          if(!onBike[n+delta]&&next[n+delta]){
            next[n]=n+delta;fringe.push(n);break;
          }
        }
      }
      for(const from of fringe)for(const delta of directions){
        const n=from+delta;
        if(!next[n]&&!exits[n]){next[n]=from;fringe.push(n);}
      }
      walls=exits;
    }
  }
  function trace(x,z) {
    let n=closest(x,z);
    if(!next[n])return [];
    const path=[[x,z]];
    if(walls===exits&&n!==cell(x,z))path.push(point(n));
    while(n!==next[n]){
      const delta=next[n]-n;
      while(next[n]-n===delta)n=next[n];
      path.push(point(n));
    }
    return path;
  }
  let walk=[];
  function navigate(x,z,riding=false){
    walk=[];
    if(riding&&elevation(x,z)>.1){
      // Stop short of the entrance. Leave the zebra crossings, traffic lanes and doors clear.
      const curb=Math.sign(x)*(Math.abs(x)>22?22.5:4);
      flood(x,z,false);
      const base=Math.round(z*2)/2;
      for(let j=0;j<=32;j++){
        const row=base+(j%2?1:-1)*Math.ceil(j/2)*.5;
        if(Math.abs(row)>=south-1||crossings.some(c=>Math.abs(row-c)<7.25)||onBike[cell(curb,row)])continue;
        walk=trace(curb,row);
        if(!walk.length)continue;
        flood(curb,row,true);
        return walk[0];
      }
    }
    flood(x,z,riding);
    return null;
  }
  function waypoints(x,z){
    const path=trace(x,z);
    if(!walk.length||!path.length)return path;
    if(path.length>1)path.pop();
    return path.concat(walk);
  }
  return {blocked,fitBike,elevation,cameraSpace,navigate,waypoints};
}
