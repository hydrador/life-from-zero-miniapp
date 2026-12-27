import {Box3,Frustum,Matrix4,Vector3} from "./vendor/three/build/three.module.min.js";

// Blender batches by material across the whole boulevard. Sort the index buffer once
// by street section, keeping all triangles and the original draw call per material.
export function streetVisibility(model){
  const batches=[],view=new Frustum(),matrix=new Matrix4();
  const point=new Vector3(),seen=new Set();
  model.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.traffic)return;
    const g=mesh.geometry,index=g.index?.array,vertices=g.attributes.position;
    if(!index||index.length<9000||g.groups.length||seen.has(g))return;
    seen.add(g);
    if(!g.boundingBox)g.computeBoundingBox();
    const box=g.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    if(box.max.z-box.min.z<64)return;
    const sections=Array.from({length:1+Math.ceil((box.max.z-box.min.z)/12)},()=>({
      bounds:new Box3(),start:0,count:0
    }));
    const ids=new Uint16Array(index.length/3);
    const depth=mesh.matrixWorld.elements;
    for(let i=0;i<index.length;i+=3){
      // Sort by one corner but include the full triangle in its section's bounds.
      const a=index[i];
      const z=depth[2]*vertices.getX(a)+depth[6]*vertices.getY(a)+depth[10]*vertices.getZ(a)+depth[14];
      const id=Math.max(0,Math.floor((z-box.min.z)/12));
      const section=sections[id];
      ids[i/3]=id;
      for(let j=i;j<i+3;j++)section.bounds.expandByPoint(point.fromBufferAttribute(vertices,index[j]));
      section.count+=3;
    }
    let offset=0;
    for(const section of sections){
      section.bounds.applyMatrix4(mesh.matrixWorld).expandByScalar(.04);
      section.start=offset;offset+=section.count;section.count=0;
    }
    const sorted=new index.constructor(index.length);
    for(let i=0;i<index.length;i+=3){
      const section=sections[ids[i/3]];
      const j=section.start+section.count;
      sorted[j]=index[i];sorted[j+1]=index[i+1];sorted[j+2]=index[i+2];
      section.count+=3;
    }
    index.set(sorted);g.index.needsUpdate=true;
    batches.push({g,sections:sections.filter(s=>s.count)});
  });
  return (camera,refreshShadows)=>{
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {g,sections} of batches){
      if(refreshShadows){g.setDrawRange(0,g.index.count);continue;}
      let first=0,last=sections.length-1;
      while(first<=last&&!view.intersectsBox(sections[first].bounds))first++;
      while(last>first&&!view.intersectsBox(sections[last].bounds))last--;
      if(first>last)g.setDrawRange(0,0);
      else{
        const start=sections[first].start;
        g.setDrawRange(start,sections[last].start+sections[last].count-start);
      }
    }
  };
}
