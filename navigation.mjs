// The rectangles are exported alongside the geometry. Blender +Y becomes Three.js −Z.
export function streetGrid({limits:[east,south],blocks,props,crossings}) {
  const obstacles = blocks.concat(props);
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
  // Keep the sight line outside awnings. Pull sideways rather than zooming into the avatar.
  const poles=props.filter(([, ,w,d])=>w<=.25&&d<=.25);
  function cameraSpace(x,z,yaw,limit){
    let best={yaw,distance:0,score:-Infinity};
    const near=blocks.filter(([a,b,w,h])=>Math.abs(a-x)<w+limit+1&&Math.abs(b-z)<h+limit+1);
    const streetProps=poles.filter(([a,b])=>Math.abs(a-x)<limit+1&&Math.abs(b-z)<limit+1);
    for(let i=0;i<=24;i++){
      const offset=Math.ceil(i/2)*(i%2?1:-1)*.243;
      const angle=yaw+offset,dx=Math.sin(angle),dz=Math.cos(angle);
      let distance=limit;
      for(let d=.42;d<limit;d+=.22){
        const u=x+dx*d,v=z+dz*d;
        if(hits(near,u,v,Math.min(.92,.125*d)) || (d>.8&&hits(streetProps,u,v,d>2.8?.64:.2))){
          distance=d-.21;break;
        }
      }
      const score=Math.min(distance,5.1)-Math.abs(offset)*.96;
      if(score>best.score)best={yaw:angle,distance,score};
      if(distance>=5.1)break;
    }
    return best;
  }

  // Cache a flood from the destination. Moving the player only retraces the last few streets.
  const halfX=Math.floor(east*2),halfZ=Math.floor(south*2),stride=2*halfX+3;
  const walls=new Uint8Array(stride*(2*halfZ+3)),next=new Int32Array(walls.length);
  const cell=(x,z)=>(Math.round(z*2)+halfZ+1)*stride+Math.round(x*2)+halfX+1;
  const point=i=>[(i%stride-halfX-1)/2,(Math.floor(i/stride)-halfZ-1)/2];
  walls.fill(1,0,stride);walls.fill(1,walls.length-stride);
  for(let i=stride;i<walls.length;i+=stride)walls[i]=walls[i-1]=1;
  for(const [x,z,w,h] of obstacles) {
    const l=Math.max(-halfX,Math.ceil((x-w-.29)*2)),r=Math.min(halfX,Math.floor((x+w+.29)*2));
    if(r<l)continue;
    for(let row=Math.max(-halfZ,Math.ceil((z-h-.29)*2));row<=Math.min(halfZ,(z+h+.29)*2);row++) {
      const base=cell(0,row/2);walls.fill(1,base+l,base+r+1);
    }
  }
  const directions=[-1,1,-stride,stride];
  const ridingCost=new Uint8Array(walls.length);
  for(let n=0;n<walls.length;n++){
    if(walls[n])continue;
    const [x,z]=point(n),a=Math.abs(x);
    const lane=(a>=1&&a<=2.5)||Math.abs(a-18.5)<=2.65;
    const cross=crossings.some(v=>Math.abs(v-z)<3)&&a<23;
    ridingCost[n]=lane||cross?1:elevation(x,z)>.1?4:2;
  }
  function closest(x,z) {
    const center=cell(x,z);
    if(!walls[center])return center;
    let best=Infinity,index=0;
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
      const n=center+a+b*stride;
      if(walls[n]!==0)continue;
      const [u,v]=point(n),d=(u-x)**2+(v-z)**2;
      if(d<best){best=d;index=n;}
    }
    return index;
  }
  function navigate(x,z,riding=false) {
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
  }
  function waypoints(x,z) {
    let n=closest(x,z);
    if(!next[n])return [];
    const path=[[x,z]];
    while(n!==next[n]){
      const delta=next[n]-n;
      while(next[n]-n===delta)n=next[n];
      path.push(point(n));
    }
    return path;
  }
  return {blocked,fitBike,elevation,cameraSpace,navigate,waypoints};
}
