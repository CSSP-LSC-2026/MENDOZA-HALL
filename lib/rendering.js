// Merge only non-interactive, direct-child scenery. Doors, signs, papers,
// instanced rails and animated groups retain their objects and raycast targets.
export function batchStaticMeshes(T,parent){
  const groups=new Map();
  for(const child of [...parent.children]){
    if(!child.isMesh||child.isInstancedMesh||child.userData.type||!child.visible||Array.isArray(child.material))continue;
    if(!['position','normal','uv'].every(key=>child.geometry.getAttribute(key)))continue;
    if(!groups.has(child.material))groups.set(child.material,[]);
    groups.get(child.material).push(child);
  }
  let removed=0;
  for(const [material,meshes] of groups){
    if(meshes.length<2)continue;
    const geometries=meshes.map(m=>{
      m.updateMatrix();const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      return g.applyMatrix4(m.matrix);
    });
    const merged=new T.BufferGeometry();
    for(const key of ['position','normal','uv']){
      const size=geometries[0].getAttribute(key).itemSize;
      const data=new Float32Array(geometries.reduce((n,g)=>n+g.getAttribute(key).array.length,0));
      let offset=0;for(const g of geometries){data.set(g.getAttribute(key).array,offset);offset+=g.getAttribute(key).array.length;}
      merged.setAttribute(key,new T.BufferAttribute(data,size));
    }
    merged.computeBoundingSphere();
    const batch=new T.Mesh(merged,material);batch.receiveShadow=true;batch.name='Static scenery';parent.add(batch);
    for(const m of meshes)parent.remove(m);
    // Original geometries may be shared (e.g. shrubs); dispose once, after all
    // batches have consumed them. The renderer can re-upload any retained copy.
    for(const geometry of new Set(meshes.map(m=>m.geometry)))geometry.dispose();
    for(const g of geometries)g.dispose();
    removed+=meshes.length-1;
  }
  return removed;
}

// Time-based damping feels identical on a 30 Hz phone and a 120 Hz display.
export const dampFactor=(rate,dt)=>1-Math.exp(-rate*Math.max(0,dt));
export function nearestAngle(from,to){return from+Math.atan2(Math.sin(to-from),Math.cos(to-from));}
