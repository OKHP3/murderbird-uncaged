import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  buildTriangleSurface,
  groupAdjacentMotionContactWindows,
  measureSurfaceClearance,
  measureSurfaceContacts,
  measureSweptSurfaceClearance,
} from '../scripts/triangle-clearance.mjs';
import { createEraMechanisms } from '../src/scene/era-mechanisms.js';

function triangleSurface(name, triangles) {
  const root = new THREE.Group();
  root.name = name;
  for (const { name: meshName, x, z } of triangles) {
    const geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute([
        x, 0, z,
        x + .2, 0, z,
        x, .2, z,
      ], 3),
    );
    const mesh = new THREE.Mesh(geometry);
    mesh.name = meshName;
    root.add(mesh);
  }
  return buildTriangleSurface(root);
}

test('swept clearance reports every separate collision window with its surfaces and triangles', () => {
  const movingAt = (laneAZ, laneBZ) => triangleSurface('moving', [
    { name: 'moving-lane-a', x: 0, z: laneAZ },
    { name: 'moving-lane-b', x: 2, z: laneBZ },
  ]);
  const obstacle = triangleSurface('obstacles', [
    { name: 'obstacle-lane-a', x: 0, z: 0 },
    { name: 'obstacle-lane-b', x: 2, z: 0 },
  ]);

  const result = measureSweptSurfaceClearance(
    movingAt(-.5, .8),
    movingAt(.5, -.2),
    obstacle,
    obstacle,
    { minimumSeparationMeters: .002 },
  );

  assert.equal(result.status, 'violation');
  assert.equal(result.violations.length, 2);
  assert.equal(result.violation, result.violations[0], 'legacy first-violation access remains available');
  assert.deepEqual(result.violations.map(issue => issue.closestTriangles), [
    [
      { mesh: 'moving-lane-a', triangle: 0 },
      { mesh: 'obstacle-lane-a', triangle: 0 },
    ],
    [
      { mesh: 'moving-lane-b', triangle: 1 },
      { mesh: 'obstacle-lane-b', triangle: 1 },
    ],
  ]);
  assert.ok(result.violations[0].timeIntervalSeconds[0] <= .5
    && result.violations[0].timeIntervalSeconds[1] >= .5);
  assert.ok(result.violations[1].timeIntervalSeconds[0] <= .8
    && result.violations[1].timeIntervalSeconds[1] >= .8);
  assert.ok(result.violations[0].timeIntervalSeconds[1] < result.violations[1].timeIntervalSeconds[0]);
  assert.ok(result.violations.every(issue => issue.surfaces === 'moving / obstacles'
    && Number.isFinite(issue.minimumSeparationMeters)
    && issue.minimumSeparationMeters < .002));
});

function surface(name,zs){const root=new THREE.Group();root.name=name;zs.forEach((z,i)=>{const x=i*2;const m=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([x,0,z,x+.2,0,z,x,.2,z],3)));m.name=name+'-'+i;root.add(m);});return buildTriangleSurface(root);}
function sweep(a,b,threshold=.002){const obstacle=surface('obstacle',a.map(()=>0));return measureSweptSurfaceClearance(surface('moving',a),surface('moving',b),obstacle,obstacle,{minimumSeparationMeters:threshold});}

test('all simultaneous contact pairs retain their triangle identities and time context',()=>{
 const r=sweep([-.5,-.5],[.5,.5]);
 assert.equal(r.violations.length,2,'each simultaneous triangle-pair contact must appear exactly once');
 assert.equal(r.violation,r.violations[0],'legacy first-violation access remains available');
 assert.deepEqual(r.violations.map(v=>v.closestTriangles),[
  [{mesh:'moving-0',triangle:0},{mesh:'obstacle-0',triangle:0}],
  [{mesh:'moving-1',triangle:1},{mesh:'obstacle-1',triangle:1}],
 ]);
 assert.ok(r.violations.every(v=>v.timeIntervalSeconds[0]<=.5&&v.timeIntervalSeconds[1]>=.5
  &&Number.isFinite(v.minimumSeparationMeters)));
});
test('middle contact is retained when endpoints and midpoint involve different pairs',()=>{const r=sweep([0,-.01,-.02],[.02,.01,0]);assert.ok(r.violations.some(v=>v.closestTriangles.some(t=>t.mesh==='moving-1')),'missing middle lane contact');});
test('zero-clearance request cannot label an actual crossing clear',()=>{const r=sweep([-.5],[.5],0);assert.notEqual(r.status,'clear');});

test('contact enumeration visits split BVH leaves and preserves caller pair order',()=>{
 const a=surface('a',Array(16).fill(0)), b=surface('b',Array(16).fill(.001));
 for(const [first,second] of [[a,b],[b,a]]){
  const contacts=measureSurfaceContacts(first,second,{minimumSeparationMeters:.002});
  assert.equal(contacts.length,16);
  assert.equal(new Set(contacts.map(v=>JSON.stringify(v.closestTriangles))).size,16);
  assert.ok(contacts.every(v=>v.closestTriangles[0].mesh.startsWith(first.name+'-') && v.closestTriangles[1].mesh.startsWith(second.name+'-')));
 }
 assert.ok(Math.abs(measureSurfaceClearance(a,b).minimumSeparationMeters-.001)<1e-7);
});
test('persistent contact cannot conceal a second transient contact',()=>{
 const r=sweep([0,-.5],[0,.5]);
 assert.equal(new Set(r.violations.map(v=>v.closestTriangles[0].mesh)).size,2);
  assert.equal(r.violations.filter(v=>v.closestTriangles[0].mesh==='moving-0').length,1,
   'subdivision repeats for a persistent contact must be collapsed');
 assert.ok(r.violations.some(v=>v.closestTriangles[0].mesh==='moving-0' && v.timeIntervalSeconds[0]===0 && v.timeIntervalSeconds[1]===1));
});
test('duplicate triangle identities do not duplicate swept contact reports',()=>{
 const duplicateIdentity=(value)=>({...value,triangles:[...value.triangles,value.triangles[0]]});
 const start=duplicateIdentity(surface('moving',[-.5]));
 const end=duplicateIdentity(surface('moving',[.5]));
 const obstacle=surface('obstacle',[0]);
 const r=measureSweptSurfaceClearance(start,end,obstacle,obstacle,{minimumSeparationMeters:.002});
 assert.equal(r.status,'violation');
 assert.equal(r.violations.length,1);
 assert.deepEqual(r.violations[0].closestTriangles,[
  {mesh:'moving-0',triangle:0},{mesh:'obstacle-0',triangle:0},
 ]);
 assert.ok(r.violations[0].timeIntervalSeconds[0]<=.5&&r.violations[0].timeIntervalSeconds[1]>=.5);
});
test('separated windows do not acquire a broad interval over a known clear gap',()=>{
 const r=sweep([0,-.01,-.02],[.02,.01,0]);
 assert.ok(!r.violations.some(v=>v.timeIntervalSeconds[0]<=.25 && v.timeIntervalSeconds[1]>=.25));
});
function contactWindow({
  scenario = 'left toe / floor',
  surfaces = 'toe / floor',
  movingTriangle = 3,
  motionFrameIndex,
  stage = 'contact',
  start,
  end,
  separation,
}) {
  return {
    scenario,
    surfaces,
    closestTriangles: [
      { mesh: 'toe-shell', triangle: movingTriangle },
      { mesh: 'floor', triangle: 0 },
    ],
    motionFrameIndex,
    stage,
    timeIntervalSeconds: [start, end],
    minimumSeparationMeters: separation,
    detectedAtSeconds: end,
    intervalEvidence: 'bounded-contact-span',
  };
}

test('adjacent motion-frame contacts group with complete scenario, stage, time, and minimum evidence', () => {
  const grouped = groupAdjacentMotionContactWindows([
    contactWindow({ motionFrameIndex: 14, stage: 'recovery', start: 2.2, end: 2.3, separation: .0011 }),
    contactWindow({ motionFrameIndex: 12, stage: 'approach', start: 2, end: 2.1, separation: .0014 }),
    contactWindow({ motionFrameIndex: 13, stage: 'contact', start: 2.1, end: 2.2, separation: .0008 }),
  ]);

  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].scenario, 'left toe / floor');
  assert.equal(grouped[0].surfaces, 'toe / floor');
  assert.deepEqual(grouped[0].closestTriangles, [
    { mesh: 'toe-shell', triangle: 3 },
    { mesh: 'floor', triangle: 0 },
  ]);
  assert.deepEqual(grouped[0].timeIntervalSeconds, [2, 2.3]);
  assert.equal(grouped[0].minimumSeparationMeters, .0008);
  assert.equal(grouped[0].detectedAtSeconds, 2.2);
  assert.deepEqual(grouped[0].intervalEvidenceKinds, ['bounded-contact-span']);
  assert.deepEqual(grouped[0].motionFrameRange, [12, 14]);
  assert.deepEqual(grouped[0].stageRange, {
    start: 'approach',
    end: 'recovery',
    stages: ['approach', 'contact', 'recovery'],
  });
  assert.equal(grouped[0].contributingMotionFrames, 3);
  assert.deepEqual(grouped[0].frameEvidence.map(evidence => [
    evidence.motionFrameIndex,
    evidence.timeIntervalSeconds,
    evidence.minimumSeparationMeters,
    evidence.intervalEvidence,
    evidence.detectedAtSeconds,
  ]), [
    [12, [2, 2.1], .0014, 'bounded-contact-span', 2.1],
    [13, [2.1, 2.2], .0008, 'bounded-contact-span', 2.2],
    [14, [2.2, 2.3], .0011, 'bounded-contact-span', 2.3],
  ]);
});

test('contact-window gaps, triangle changes, surface changes, and scenarios remain distinct', () => {
  const entries = [
    contactWindow({ motionFrameIndex: 0, start: 0, end: 1, separation: .001 }),
    contactWindow({ motionFrameIndex: 1, start: 1, end: 2, separation: .0009 }),
    contactWindow({ motionFrameIndex: 3, start: 2, end: 3, separation: .0008 }),
    contactWindow({ motionFrameIndex: 4, movingTriangle: 4, start: 3, end: 4, separation: .0007 }),
    contactWindow({ motionFrameIndex: 5, scenario: 'right toe / floor', start: 4, end: 5, separation: .0006 }),
    contactWindow({ motionFrameIndex: 6, surfaces: 'toe / rail', start: 5, end: 6, separation: .0005 }),
    contactWindow({ motionFrameIndex: 7, start: 6.01, end: 7, separation: .0004 }),
  ];
  const grouped = groupAdjacentMotionContactWindows(entries);

  assert.equal(grouped.length, 6);
  assert.deepEqual(grouped.map(entry => entry.motionFrameRange), [
    [0, 1], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7],
  ]);
  assert.deepEqual(grouped[0].timeIntervalSeconds, [0, 2]);
  assert.equal(grouped[1].closestTriangles[0].triangle, 3);
  assert.equal(grouped[2].closestTriangles[0].triangle, 4);
  assert.equal(grouped[3].scenario, 'right toe / floor');
  assert.equal(grouped[4].surfaces, 'toe / rail');
  assert.deepEqual(grouped[5].timeIntervalSeconds, [6.01, 7]);
});

test('depth-limited unproven intervals remain uncertain, including each pair',()=>{
 const obstacle=surface('obstacle',[0,0]);
 const r=measureSweptSurfaceClearance(surface('moving',[-.07,-.07]),surface('moving',[.13,.13]),obstacle,obstacle,{minimumSeparationMeters:.002,maximumDepth:0});
 assert.equal(r.status,'uncertain'); assert.equal(r.uncertainties.length,2);
 assert.equal(r.uncertain,r.uncertainties[0]); assert.equal(r.violations.length,0);
});
test('sweep validates depth, threshold and time inputs',()=>{
 const a=surface('a',[0]),b=surface('b',[1]);
 for(const maximumDepth of [-1,.5,21,NaN]) assert.throws(()=>measureSweptSurfaceClearance(a,a,b,b,{maximumDepth}));
 for(const minimumSeparationMeters of [-1,NaN,Infinity]) assert.throws(()=>measureSweptSurfaceClearance(a,a,b,b,{minimumSeparationMeters}));
 assert.throws(()=>measureSweptSurfaceClearance(a,a,b,b,{startTimeSeconds:2,endTimeSeconds:1}));
});
test('shared articulated mesh cannot silently fall back after a hierarchy change',()=>{
 const root=new THREE.Group();root.name='moving';const m=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3)));root.add(m);
 const start=buildTriangleSurface(root);const parent=new THREE.Group();root.add(parent);parent.add(m);const end=buildTriangleSurface(root);const obstacle=surface('obstacle',[2]);
 assert.throws(()=>measureSweptSurfaceClearance(start,end,obstacle,obstacle),/hierarchy changed/);
});
test('mutated source geometry is rejected before a distant interval can be certified',()=>{
 const root=new THREE.Group();root.name='moving';const m=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3)));root.add(m);
 const start=buildTriangleSurface(root);m.geometry.attributes.position.setX(0,.2);const end=buildTriangleSurface(root);const obstacle=surface('obstacle',[20]);
 assert.throws(()=>measureSweptSurfaceClearance(start,end,obstacle,obstacle),/source geometry changed/);
});

test('a zero-length Mechanic knee link fails with its visible component named',()=>{
 const scene=new THREE.Scene(),model=new THREE.Group();model.name='murderbird';scene.add(model);
 const nodes={};
 for(const name of ['body','neck','head','jaw','left-foot','right-mantle','right-wing-shield','left-thigh','right-thigh','left-shin','right-shin','power-core','processing']){
  const node=new THREE.Group();node.name=name;model.add(node);nodes[name]=node;
 }
 const mechanisms=createEraMechanisms({scene,model,nodes,rest:{}});mechanisms.setEra('mechanic');
 const gearbox=mechanisms.getPart('drive'),shin=nodes['left-shin'];
 const mechanismGroup=scene.getObjectByName('era-mechanic-mechanisms');
 model.updateMatrixWorld(true);
 const zeroLengthKnee=gearbox.localToWorld(new THREE.Vector3(.4,-.16+.067,.035));
 const pose=offset=>{
  model.updateMatrixWorld(true);
  shin.position.copy(shin.parent.worldToLocal(zeroLengthKnee.clone().add(offset)));
  mechanisms.tick(0,{}, {camAngle:0,mechanicalPhase:0},{open:0,separation:0});
  scene.updateMatrixWorld(true);
  return buildTriangleSurface(mechanismGroup);
 };
 const extended=pose(new THREE.Vector3(.01,0,0)),collapsed=pose(new THREE.Vector3());
 const sleeveName='mechanic-left-slotted-knee-link-sleeve';
 assert.ok(extended.articulated.meshes.some(mesh=>mesh.name===sleeveName&&mesh.triangles.length>0));
 assert.ok(!collapsed.articulated.meshes.some(mesh=>mesh.name===sleeveName),
  'the zero-length sleeve must be absent from the visible collision surface');
 const obstacle=surface('stationary-toe-obstacle',[5]);
 assert.throws(()=>measureSweptSurfaceClearance(extended,collapsed,obstacle,obstacle,
  {minimumSeparationMeters:.002}),
 /leg-drive component "mechanic-left-slotted-knee-link-sleeve" became hidden .*visible meshes only.*split the sweep/i);
 mechanisms.dispose();
});

test('equal triangle totals still report a leg-drive part disappearing as another appears',()=>{
 const root=new THREE.Group();root.name='swapping-leg-drive';
 const makePart=name=>{
  const mesh=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',
   new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3)));
  mesh.name=name;mesh.userData.clearanceComponent='leg-drive';root.add(mesh);return mesh;
 };
 const steady=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',
  new THREE.Float32BufferAttribute([2,0,0,3,0,0,2,1,0],3)));
 steady.name='persistent-mechanism';root.add(steady);
 const disappearing=makePart('mechanic-link-before-zero');
 const appearing=makePart('mechanic-link-after-zero');appearing.visible=false;
 const before=buildTriangleSurface(root);
 disappearing.visible=false;appearing.visible=true;
 const after=buildTriangleSurface(root),obstacle=surface('obstacle',[10]);
 assert.equal(before.triangles.length,after.triangles.length);
 assert.throws(()=>measureSweptSurfaceClearance(before,after,obstacle,obstacle),
  /"mechanic-link-before-zero" became hidden .*"mechanic-link-after-zero" appeared/);
});

const MIN_TOE_CLEARANCE_METERS=.002;
function verifyTriangleClearanceKernel() {
  const makeTriangle = (name, points) => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute(
      'position', new THREE.Float32BufferAttribute(points.flat(), 3),
    ));
    mesh.name = name;
    const root = new THREE.Group();
    root.name = name;
    root.add(mesh);
    return root;
  };
  const plane = makeTriangle('plane', [[0, 0, 0], [1, 0, 0], [0, 1, 0]]);
  const near = makeTriangle('near-parallel', [[0, 0, .01], [1, 0, .01], [0, 1, .01]]);
  const crossing = makeTriangle('crossing', [[.25, .25, -.5], [.25, .25, .5], [.75, .25, 0]]);
  const distance = measureSurfaceClearance(buildTriangleSurface(plane), buildTriangleSurface(near));
  const intersection = measureSurfaceClearance(buildTriangleSurface(plane), buildTriangleSurface(crossing));
  // Keep the mesh identity stable and put the crossing off the midpoint so
  // the test proves adaptive subdivision, not just a single midpoint sample.
  const below = makeTriangle('swept-moving', [[.2, .2, -.07], [.7, .2, -.07], [.2, .7, -.07]]);
  const above = makeTriangle('swept-moving', [[.2, .2, .13], [.7, .2, .13], [.2, .7, .13]]);
  const sweptThrough = measureSweptSurfaceClearance(
    buildTriangleSurface(below), buildTriangleSurface(above),
    buildTriangleSurface(plane), buildTriangleSurface(plane),
    { minimumSeparationMeters: MIN_TOE_CLEARANCE_METERS, startTimeSeconds: 4, endTimeSeconds: 5 },
  );
  const arcScene = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.name = 'articulated-arc-pivot';
  const movingMesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute(
    'position', new THREE.Float32BufferAttribute([
      .99, -.01, 0,
      1.01, -.01, 0,
      1, .01, 0,
    ], 3),
  ));
  movingMesh.name = 'articulated-arc-triangle';
  pivot.add(movingMesh);
  const obstacle = makeTriangle('arc-obstacle', [
    [.998, -.006, .001],
    [1.002, -.006, .001],
    [1, .006, .001],
  ]);
  arcScene.add(pivot, obstacle);
  pivot.rotation.z = -.35;
  const arcStart = buildTriangleSurface(pivot);
  pivot.rotation.z = .35;
  const arcEnd = buildTriangleSurface(pivot);
  const obstacleSurface = buildTriangleSurface(obstacle);
  const firstArcTriangle = arcStart.triangles[0];
  const lastArcTriangle = arcEnd.triangles[0];
  const chordRoot = makeTriangle('arc-endpoint-chord', [
    firstArcTriangle.a.clone().lerp(lastArcTriangle.a, .5).toArray(),
    firstArcTriangle.b.clone().lerp(lastArcTriangle.b, .5).toArray(),
    firstArcTriangle.c.clone().lerp(lastArcTriangle.c, .5).toArray(),
  ]);
  const chordClearance = measureSurfaceClearance(buildTriangleSurface(chordRoot), obstacleSurface);
  const articulatedArc = measureSweptSurfaceClearance(
    arcStart, arcEnd, obstacleSurface, obstacleSurface,
    { minimumSeparationMeters: MIN_TOE_CLEARANCE_METERS },
  );
  const laneTriangle = (name, x, z) => makeTriangle(name, [
    [x, 0, z], [x + .2, 0, z], [x, .2, z],
  ]);
  const movingAt = (laneAZ, laneBZ) => {
    const surface = new THREE.Group();
    surface.name = 'double-window-moving';
    surface.add(laneTriangle('moving-lane-a', 0, laneAZ));
    surface.add(laneTriangle('moving-lane-b', 2, laneBZ));
    return buildTriangleSurface(surface);
  };
  const doubleWindowObstacleRoot = new THREE.Group();
  doubleWindowObstacleRoot.name = 'double-window-obstacle';
  doubleWindowObstacleRoot.add(laneTriangle('obstacle-lane-a', 0, 0));
  doubleWindowObstacleRoot.add(laneTriangle('obstacle-lane-b', 2, 0));
  const doubleWindowObstacle = buildTriangleSurface(doubleWindowObstacleRoot);
  const doubleWindow = measureSweptSurfaceClearance(
    movingAt(-.5, .8), movingAt(.5, -.2),
    doubleWindowObstacle, doubleWindowObstacle,
    { minimumSeparationMeters: MIN_TOE_CLEARANCE_METERS },
  );
  assert.ok(Math.abs(distance.minimumSeparationMeters - .01) < 1e-6,
    `parallel-triangle separation was ${distance.minimumSeparationMeters}m`);
  assert.equal(distance.surfaceIntersection, false);
  assert.equal(intersection.surfaceIntersection, true, 'crossing triangle surfaces were not detected');
  assert.equal(sweptThrough.status, 'violation', 'triangle surfaces crossing between endpoints were not detected');
  assert.ok(sweptThrough.violation.timeIntervalSeconds[0] <= 4.35
    && sweptThrough.violation.timeIntervalSeconds[1] >= 4.35,
  'adaptive sweep did not bracket the off-midpoint collision time');
  assert.ok(chordClearance.minimumSeparationMeters > MIN_TOE_CLEARANCE_METERS,
    `straight endpoint chord unexpectedly approached the obstacle: ${chordClearance.minimumSeparationMeters}m`);
  assert.equal(articulatedArc.status, 'violation',
    'the rotating articulated path collided with the obstacle but was not detected');
  assert.ok(articulatedArc.violation.minimumSeparationMeters < MIN_TOE_CLEARANCE_METERS,
    'the articulated-path regression did not cross the configured clearance threshold');
  assert.equal(doubleWindow.violations.length, 2,
    `expected two separate between-pose collision intervals, received ${JSON.stringify(doubleWindow.violations)}`);
  assert.notDeepEqual(
    doubleWindow.violations[0].closestTriangles,
    doubleWindow.violations[1].closestTriangles,
    'the separate collision windows did not retain their distinct triangle identities',
  );
  assert.ok(doubleWindow.violations[0].timeIntervalSeconds[1] < doubleWindow.violations[1].timeIntervalSeconds[0],
    'separate collision windows were incorrectly merged');
  return {
    parallelTriangleSeparationMeters: distance.minimumSeparationMeters,
    crossingTriangleIntersectionDetected: intersection.surfaceIntersection,
    betweenPoseIntersectionDetected: sweptThrough.status === 'violation',
    betweenPoseIntervalSeconds: sweptThrough.violation.timeIntervalSeconds,
    betweenPoseMinimumSeparationMeters: sweptThrough.violation.minimumSeparationMeters,
    curvedPathChordClearanceMeters: chordClearance.minimumSeparationMeters,
    curvedPathCollisionDetected: articulatedArc.status === 'violation',
    curvedPathMinimumSeparationMeters: articulatedArc.violation.minimumSeparationMeters,
    allBetweenPoseWindowsReported: doubleWindow.violations.length,
    betweenPoseWindows: doubleWindow.violations,
    minimumRequiredSeparationMeters: MIN_TOE_CLEARANCE_METERS,
  };
}


test('retained static, off-midpoint, articulated-arc and separate-window kernel cases',()=>{verifyTriangleClearanceKernel();});
