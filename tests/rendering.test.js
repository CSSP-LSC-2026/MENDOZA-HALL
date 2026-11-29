import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {batchStaticMeshes,dampFactor,nearestAngle} from '../lib/rendering.js';

test('static batching preserves geometry, local transforms and interactive/dynamic objects',()=>{
  const parent=new T.Group();parent.position.y=3.5;
  const material=new T.MeshStandardMaterial(),geometry=new T.BoxGeometry(1,1,1);
  const a=new T.Mesh(geometry,material),b=new T.Mesh(geometry,material);a.position.set(-2,1,-7);b.position.set(2,1,-7);parent.add(a,b);
  const door=new T.Mesh(geometry,material);door.userData={type:'room',id:'214–215'};parent.add(door);
  const hidden=new T.Mesh(geometry,material);hidden.visible=false;parent.add(hidden);
  const rails=new T.InstancedMesh(geometry,material,1);parent.add(rails);
  const animated=new T.Group();animated.add(new T.Mesh(geometry,material));parent.add(animated);
  assert.equal(batchStaticMeshes(T,parent),1);
  for(const original of [door,hidden,rails,animated])assert.ok(parent.children.includes(original));
  const batch=parent.children.find(m=>m.name==='Static scenery');
  assert.equal(batch.material,material);assert.equal(batch.geometry.getAttribute('position').count,72);
  batch.geometry.computeBoundingBox();const bounds=batch.geometry.boundingBox;
  assert.deepEqual(bounds.min.toArray(),[-2.5,.5,-7.5]);assert.deepEqual(bounds.max.toArray(),[2.5,1.5,-6.5]);
  assert.equal(parent.position.y,3.5);
});
test('batching does not mix floor visibility or different materials',()=>{
  const floor1=new T.Group(),floor2=new T.Group();floor2.visible=false;
  for(const parent of [floor1,floor2])for(const color of ['white','tan']){
    const mat=new T.MeshStandardMaterial({color});for(let i=0;i<3;i++)parent.add(new T.Mesh(new T.BoxGeometry(),mat));
  }
  assert.equal(batchStaticMeshes(T,floor1),4);assert.equal(batchStaticMeshes(T,floor2),4);
  assert.equal(floor1.children.length,2);assert.equal(floor2.children.length,2);assert.equal(floor2.visible,false);
});
test('camera damping is frame-rate independent and takes the shortest turn',()=>{
  const approach=hz=>{let value=0;for(let i=0;i<hz;i++)value+=(10-value)*dampFactor(12,1/hz);return value;};
  assert.ok(Math.abs(approach(30)-approach(120))<1e-10);
  assert.equal(dampFactor(12,0),0);assert.equal(dampFactor(12,-1),0);
  const from=9*Math.PI,to=nearestAngle(from,.1);assert.ok(Math.abs(to-from)<=Math.PI);
  assert.ok(Math.abs(Math.sin(to)-Math.sin(.1))<1e-10);
});
