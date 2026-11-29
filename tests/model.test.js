import test from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT,ROOMS,RETIRED_BOOTHS,TABLE_SIZE,GRILL_ROW,boothLabel,blankState,cleanImport,cleanBooth,cleanRoom,publicState } from '../lib/model.js';
import {hashToken,randomToken,verifyPasscode} from '../lib/auth.js';
test('layout has 40 uniquely numbered tables plus the band, with stable preliminary IDs',()=>{
  assert.equal(ROOMS.length,15);assert.equal(LAYOUT.length,41);
  assert.equal(new Set(LAYOUT.map(b=>b.id)).size,41);
  const tables=LAYOUT.filter(b=>b.kind!=='band');
  assert.deepEqual(tables.map(b=>b.number).sort((a,b)=>a-b),Array.from({length:40},(_,i)=>i+1));
  for(const id of ['214–215-R1','214–215-G1','102-R1','B1','B2','B3','B4','115F','BAND'])assert.ok(LAYOUT.find(b=>b.id===id),id);
  assert.equal(boothLabel(LAYOUT.find(b=>b.id==='T1')),'Table 1');
});
test('exactly 19 grill tables form a straight, equally spaced row with expansion gaps',()=>{
  const row=LAYOUT.filter(b=>b.floor===1&&b.side==='grill'&&b.kind!=='band');
  assert.equal(row.length,19);
  const pitch=(GRILL_ROW.endZ-GRILL_ROW.startZ)/(GRILL_ROW.count-1);
  row.forEach((b,i)=>{
    assert.equal(b.id,`T${i+1}`);assert.equal(b.x,GRILL_ROW.x);
    assert.equal(b.z,GRILL_ROW.startZ+i*pitch);
    assert.ok(b.x+TABLE_SIZE.width/2<2.31,'table clears the grill');
    assert.ok(b.x-TABLE_SIZE.width/2>1,'table leaves the center aisle open');
    if(i)assert.ok(b.z-row[i-1].z-TABLE_SIZE.depth>TABLE_SIZE.depth,'space for another table between neighbors');
    assert.ok(Math.abs(b.z+82)>1.6+TABLE_SIZE.depth/2,'side entrance stays clear');
  });
});
test('all physical tables clear one another and room-side stairs',()=>{
  const tables=LAYOUT.filter(b=>b.kind!=='band');
  for(const [i,a] of tables.entries()){
    if(a.floor===1&&a.side==='room')for(const z of [0,-82,-132])assert.ok(Math.abs(a.z-z)>1.6+TABLE_SIZE.depth/2,`${a.id} clears stairs at ${z}`);
    for(const b of tables.slice(i+1))if(a.floor===b.floor)assert.ok(Math.abs(a.x-b.x)>=TABLE_SIZE.width||Math.abs(a.z-b.z)>=TABLE_SIZE.depth,`${a.id} overlaps ${b.id}`);
  }
});
test('room-side tables keep a clear approach to every doorway on both floors',()=>{
  for(const table of LAYOUT.filter(b=>b.side==='room'&&b.kind!=='band')){
    assert.equal(table.x,-1.65);
    for(const room of ROOMS.filter(r=>r.floor===table.floor)){
      const clearance=Math.abs(table.z-(room.z+.85))-TABLE_SIZE.depth/2-1.16/2;
      assert.ok(clearance>=.85,`${table.id} leaves only ${clearance} by ${room.id}`);
    }
  }
});
test('old grill assignments and the supplied event plan survive import without adding duplicate tables',async()=>{
  const old=blankState();
  for(const b of RETIRED_BOOTHS){old.days['1'].booths[b.id]=cleanBooth({org:`Original ${b.id}`,notes:'preserve me'});assert.ok(!LAYOUT.some(x=>x.id===b.id));}
  old.days['1'].booths.T1=cleanBooth({org:'Event table'});
  const imported=cleanImport(old);
  assert.deepEqual(imported.days,old.days);
  assert.equal(RETIRED_BOOTHS.length,14);
  const {readFile}=await import('node:fs/promises');
  const plan=JSON.parse(await readFile(new URL('../KAPPAmilihan-day1-plan.json',import.meta.url),'utf8'));
  assert.equal(Object.keys(cleanImport(plan).days['1'].booths).length,23);
});
test('validation matches UI limits and rejects unknown IDs or malformed data',()=>{
  assert.equal(cleanBooth({org:'Org'}).status,'assigned');assert.equal(cleanBooth({status:'assigned'}).status,'available');
  for(const b of [{status:'invalid'},{org:'x'.repeat(61)},{color:'red'},{notes:null},null])assert.throws(()=>cleanBooth(b));
  assert.throws(()=>cleanRoom({reservedFor:'x'.repeat(49)}));
  const s=blankState();s.days['1'].booths['unknown']={};assert.throws(()=>cleanImport(s));
  assert.throws(()=>cleanImport({days:{'1':{}}}));
});
test('public cache has no notes, including nested days, without mutating private state',()=>{
  const s=blankState();s.days['2'].booths['102-R1']=cleanBooth({org:'Org',notes:'private'});
  const p=publicState(s);assert.equal('notes' in p.days['2'].booths['102-R1'],false);assert.equal(s.days['2'].booths['102-R1'].notes,'private');
});
test('opaque sessions and server passcode verification',async()=>{
  const pass='a unique organizer passphrase';assert.equal(await verifyPasscode(pass,pass),true);assert.equal(await verifyPasscode('wrong',pass),false);assert.equal(await verifyPasscode('',pass),false);
  const token=randomToken();assert.match(token,/^[a-f0-9]{64}$/);assert.notEqual(token,randomToken());assert.match(await hashToken(token),/^[a-f0-9]{64}$/);
});
