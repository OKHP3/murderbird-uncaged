/** Check the altered visible exterior's contacts and rigid attachment contract. */
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { loadRigidValidation } from './load-rigid-validation.mjs';
const modelPath='assets/models/uncaged-exterior-v1/murderbird-exterior-v1.glb';
const gltf=await loadRigidValidation(await readFile(modelPath));
const scene=gltf.scene;scene.updateMatrixWorld(true);
const inventory=JSON.parse(await readFile('assets/models/uncaged-exterior-v1/exterior-inventory.json','utf8'));
const checks=[];
function check(name,fn){try{checks.push({name,status:'passed',detail:fn()});}catch(e){checks.push({name,status:'failed',error:e.message});}}
function meshSurface(root){
 const triangles=[],vertices=[];
 root.traverse(o=>{
  if(!o.isMesh)return;
  const geometry=o.geometry,position=geometry.attributes.position,index=geometry.index;
  for(let i=0;i<position.count;i++)vertices.push(new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld));
  const count=index?index.count:position.count;
  for(let i=0;i<count;i+=3){
   const ids=index?[index.getX(i),index.getX(i+1),index.getX(i+2)]:[i,i+1,i+2];
   triangles.push(new THREE.Triangle(...ids.map(id=>new THREE.Vector3().fromBufferAttribute(position,id).applyMatrix4(o.matrixWorld))));
  }
 });
 return {triangles,vertices};
}
function surfaceDistance(points,triangles){
 assert(points.length>0,'exported group has no vertices');assert(triangles.length>0,'exported plate has no triangles');
 const closest=new THREE.Vector3();let maximum=0;
 for(const point of points){
  let nearest=Infinity;
  for(const triangle of triangles){triangle.closestPointToPoint(point,closest);nearest=Math.min(nearest,point.distanceTo(closest));}
  maximum=Math.max(maximum,nearest);
 }
 return maximum;
}
check('Bill contact landmark lies on the new hard bill surface',()=>{
 const tip=scene.getObjectByName('bill-contact').getWorldPosition(new THREE.Vector3());
 const upper=scene.getObjectByName('upper-bill');const triangle=new THREE.Triangle(),closest=new THREE.Vector3();let distance=Infinity,triangles=0;
 upper.traverse(o=>{let owner=o;while(owner&&!owner.userData.exteriorEras)owner=owner.parent;if(!o.isMesh||owner?.userData.exteriorEras!=='builder')return;const p=o.geometry.attributes.position,index=o.geometry.index;
  const count=index?index.count:p.count;
  for(let i=0;i<count;i+=3){for(const [point,offset] of [[triangle.a,0],[triangle.b,1],[triangle.c,2]])point.fromBufferAttribute(p,index?index.getX(i+offset):i+offset).applyMatrix4(o.matrixWorld);triangle.closestPointToPoint(tip,closest);distance=Math.min(distance,tip.distanceTo(closest));triangles++;}
 });assert(triangles>0);assert(distance<.015,`contact landmark is ${distance} m from upper bill`);return {distanceMeters:distance,triangles,scope:'Static exported surface proximity; dynamic contact is checked separately'};
});
check('Opening covers and joint armor retain independent rigid owners',()=>{
 const pairs={'cranial-cover':'head','breastplate':'body','left-wing-shield':'left-mantle','right-wing-shield':'right-mantle'};
 for(const [child,parent] of Object.entries(pairs))assert.equal(scene.getObjectByName(child).parent.name,parent);
 for(const p of inventory.parts){
  if(p.region==='wing')assert(/-(?:mantle|wing-shield)$/.test(p.attachment),p.part);
  if(p.part.startsWith('Cranial '))assert.equal(p.attachment,'cranial-cover',p.part);
  if(p.part.includes('fitted shin guard'))assert(/-shin/.test(p.attachment),p.part);
   if(p.part.toLowerCase().includes('toe sheath')){
    if(p.toeSheathPartKind==='plate')assert(/-toes$/.test(p.attachment),p.part);
    else assert.equal(p.attachment,p.toeSheathOwner,p.part);
   }
 }
 return {pairs,editableParts:inventory.parts.length,scope:'Rigid ownership, not a full swept collision solver'};
});
const toeSheaths=Array.from({length:2},(_,sideIndex)=>({
 side:sideIndex===0?'left':'right',
 label:sideIndex===0?'Left':'Right',
})).flatMap(({side,label})=>[1,2,3].map(number=>({
 side,label,number,owner:`${label} toe sheath ${number}`,
})));
for(const era of ['maker','mechanic','builder']){
 for(const sheath of toeSheaths){
  const checkName=`Toe-sheath details remain on ${era} ${sheath.side} plate ${sheath.number}`;
  check(checkName,()=>{
   const rows=inventory.parts.filter(p=>p.era===era&&p.toeSheathOwner===sheath.owner);
   const plateRows=rows.filter(p=>p.toeSheathPartKind==='plate');
   const edgeRows=rows.filter(p=>p.toeSheathPartKind==='edge');
   const rivetRows=rows.filter(p=>p.toeSheathPartKind==='rivet');
   assert.equal(plateRows.length,1,`${era} ${sheath.side} plate ${sheath.number}: expected one inventoried plate, got ${plateRows.length}`);
   assert.equal(edgeRows.length,8,`${era} ${sheath.side} plate ${sheath.number}: expected 8 owned edge rods, got ${edgeRows.length}`);
   assert.equal(rivetRows.length,2,`${era} ${sheath.side} plate ${sheath.number}: expected 2 owned rivets, got ${rivetRows.length}`);
   assert(rows.every(p=>p.region==='foot'),`${era} ${sheath.side} plate ${sheath.number}: inventory region is not foot`);
   assert(plateRows[0].attachment===`${sheath.side}-toes`,`${era} ${sheath.side} plate ${sheath.number}: plate is not attached to its toe assembly`);
   assert([...edgeRows,...rivetRows].every(p=>p.attachment===sheath.owner),`${era} ${sheath.side} plate ${sheath.number}: a detail attachment no longer names its owning plate`);
   const exported=[];
   scene.traverse(o=>{
    if(o.userData.toeSheathOwner===sheath.owner&&o.userData.exteriorEras===era)
     exported.push(o);
   });
   const plateGroups=exported.filter(o=>o.userData.toeSheathPartKind==='plate');
   const detailGroups=exported.filter(o=>['edge','rivet'].includes(o.userData.toeSheathPartKind));
   assert.equal(plateGroups.length,1,`${era} ${sheath.side} plate ${sheath.number}: exported plate ownership group is missing or duplicated`);
   assert.equal(detailGroups.length,2,`${era} ${sheath.side} plate ${sheath.number}: expected separate exported edge and rivet groups`);
   plateGroups[0].updateWorldMatrix(true,true);
   for(const detail of detailGroups)detail.updateWorldMatrix(true,true);
   const plateSurface=meshSurface(plateGroups[0]);
   const details=detailGroups.map(group=>({
    kind:group.userData.toeSheathPartKind,
    ...meshSurface(group),
   }));
   const distances=details.map(detail=>({
    kind:detail.kind,
    maxVertexDistanceMeters:surfaceDistance(detail.vertices,plateSurface.triangles),
   }));
   for(const d of distances)assert(d.maxVertexDistanceMeters<=.025,
    `${era} ${sheath.side} plate ${sheath.number}: ${d.kind} detail is ${d.maxVertexDistanceMeters.toFixed(4)} m from its plate (limit 0.025 m)`);
   return {owner:sheath.owner,edgeRods:edgeRows.length,rivets:rivetRows.length,distancesMeters:distances,scope:'Exported mesh vertices measured against the owning plate triangles'};
  });
 }
}
check('Earlier exteriors exclude awakened lenses, power and processing',()=>{
 const late=inventory.parts.filter(p=>p.role==='optic'||['power-core','processing','builder-optics'].includes(p.attachment));
 assert(late.length>0);assert(late.every(p=>p.era==='builder'));
 const repairs=inventory.parts.filter(p=>p.attachment==='industrial-repairs');assert(repairs.length>0);assert(repairs.every(p=>p.era!=='maker'));
 return {advancedOnlyParts:late.length,laterRepairParts:repairs.length};
});
const report={generatedAt:new Date().toISOString(),model:modelPath,status:checks.every(c=>c.status==='passed')?'passed':'failed',checks};
await writeFile('assets/audit/exterior-v1/construction-validation.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));if(report.status!=='passed')process.exitCode=1;
