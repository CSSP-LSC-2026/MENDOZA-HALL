export const ROOMS = [
  {id:'214–215',code:'214–215',name:'Room 214–215',z:-7,floor:2},
  ...[['102',-14],['103',-22],['105',-30],['106',-38],['dean',-46],['philo',-54],['socsci',-62],['psych',-70],['110',-90],['111',-98],['112',-106],['113',-114],['114',-122],['115',-130]].map(([id,z])=>({id,code:id.toUpperCase(),name:({dean:'Dean’s Office',philo:'Philosophy Department',socsci:'Social Sciences Department',psych:'Psychology Department'})[id]||`Room ${id}`,z,floor:1}))
];
export const DAYS = ['1','2','3'];
export const STATUSES = ['available','assigned','reserved','maintenance'];
export const DEFAULT_COLOR = '#F8FAFC';
export const PAPER_COLORS = ['#FFE680','#FFB8C6','#BDEBC8','#BFDDFF','#FFFFFF'];
// Dimensions are shared by the 3D tables, map and spacing regression tests.
export const TABLE_SIZE={width:.78,depth:1.62};
export const GRILL_ROW={count:19,x:1.85,startZ:-129.5,endZ:-39.5};
const nearestRoomZ=(z,floor=1)=>{let best=ROOMS.find(r=>r.floor===floor),bd=Infinity;for(const r of ROOMS){if(r.floor!==floor)continue;const d=Math.abs(r.z-z);if(d<bd||(d===bd&&r.z<best.z)){bd=d;best=r;}}return best.id;};
const grillTables=Array.from({length:GRILL_ROW.count},(_,i)=>{
  const z=GRILL_ROW.startZ+i*(GRILL_ROW.endZ-GRILL_ROW.startZ)/(GRILL_ROW.count-1);
  return {id:`T${i+1}`,number:i+1,room:nearestRoomZ(z),floor:1,x:GRILL_ROW.x,z,side:'grill'};
});
// Keep the preliminary room-side and shared tables, but take them out of the
// center aisle. Stable storage IDs retain all existing event assignments.
const preliminaryTables=[
  ...ROOMS.filter(r=>r.floor===1).map(r=>({id:`${r.code}-R1`,room:r.id,floor:1,x:-1.65,z:r.id==='115'?-128.9:r.z-.9,side:'room'})),
  ...[['B1',-118.9],['B2',-102.9],['B3',-76.9],['B4',-58.9],['115F',-136.9]].map(([id,z])=>({id,room:nearestRoomZ(z),floor:1,x:-1.65,z,side:'room'}))
].sort((a,b)=>a.z-b.z).map((b,i)=>({...b,number:GRILL_ROW.count+1+i}));
const upstairsTables=['R','G'].map((side,i)=>({id:`214–215-${side}1`,number:GRILL_ROW.count+preliminaryTables.length+1+i,room:'214–215',floor:2,x:side==='R'?-1.65:1.85,z:-7.9,side:side==='R'?'room':'grill'}));
export const LAYOUT=[...grillTables,...preliminaryTables,...upstairsTables,
  // The band stage lives in a widened pavilion bay that extends the hallway
  // to the grill side between Rooms 105 and 106. x is the stage center.
  {id:'BAND',room:'105',floor:1,x:4.6,z:-34,side:'grill',kind:'band'}
];
// The old per-room grill row duplicated the event row. Retain its storage IDs
// for lossless imports/exports and organizer reassignment, NOT extra 3D tables.
export const RETIRED_BOOTHS=ROOMS.filter(r=>r.floor===1).map(r=>({id:`${r.code}-G1`,room:r.id,floor:1,x:GRILL_ROW.x,z:r.z-.9,side:'grill',retired:true}));
export const ALL_BOOTHS=[...LAYOUT,...RETIRED_BOOTHS];
export const boothLabel=b=>b.retired?`Previous layout · ${b.id}`:`Table ${b.number}`;
export const blankState = ()=>({version:3,revision:0,updatedAt:0,days:Object.fromEntries(DAYS.map(d=>[d,{title:'',booths:{},rooms:{}}]))});
export function text(v,max){
  if(v===undefined) return '';
  if(typeof v!=='string'||v.length>max||/[\u0000-\u001f]/.test(v)) throw new Error(`Text must be at most ${max} characters, without control characters`);
  return v.trim();
}
export function color(v,defaultValue){
  if(v===undefined) return defaultValue;
  if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v)) throw new Error('Invalid color');
  return v.toUpperCase();
}
export function object(v){if(!v||typeof v!=='object'||Array.isArray(v)) throw new Error('Expected an object');return v;}
export function cleanBooth(raw){
  const b=object(raw), status=b.status??'available';
  if(!STATUSES.includes(status)) throw new Error('Invalid booth status');
  const out={org:text(b.org,60),rep:text(b.rep,60),description:text(b.description,90),notes:text(b.notes,300),color:color(b.color,DEFAULT_COLOR),status};
  if(out.org&&out.status==='available') out.status='assigned';
  if(!out.org&&out.status==='assigned') out.status='available';
  return out;
}
export const boothEmpty = b=>!b.org&&!b.rep&&!b.description&&!b.notes&&b.color===DEFAULT_COLOR&&b.status==='available';
export function cleanRoom(raw){const r=object(raw);return {reservedFor:text(r.reservedFor,48),note:text(r.note,60),paper:color(r.paper,PAPER_COLORS[0])};}
export function validateDay(d){if(!DAYS.includes(d)) throw new Error('Invalid event day');return d;}
export function validateId(type,id){if(!(type==='booths'?ALL_BOOTHS:ROOMS).some(x=>x.id===id)) throw new Error('Unknown booth or room');return id;}
export function cleanImport(raw){
  const src=object(object(raw).days), out=blankState();
  if(Object.keys(src).some(d=>!DAYS.includes(d))||DAYS.some(d=>!Object.hasOwn(src,d))) throw new Error('Import must include exactly days 1, 2 and 3');
  for(const d of DAYS){
    const day=object(src[d]);out.days[d].title=text(day.title,48);
    for(const [id,b] of Object.entries(object(day.booths))){validateId('booths',id);const c=cleanBooth(b);if(!boothEmpty(c)) out.days[d].booths[id]=c;}
    for(const [id,r] of Object.entries(object(day.rooms))){validateId('rooms',id);const c=cleanRoom(r);if(c.reservedFor) out.days[d].rooms[id]=c;}
  }
  return out;
}
export function publicState(raw){
  const out=structuredClone(raw);
  for(const d of DAYS) for(const b of Object.values(out.days[d].booths)) delete b.notes;
  return out;
}
