import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const el = id => document.getElementById(id)
const state = { ready: false, error: null }
window.comparison = { state }
try {
  const [contract, identity] = await Promise.all(['/contract', '/identity'].map(async url => {
    const response = await fetch(url); if (!response.ok) throw Error(url); return response.json()
  }))
  const canvas = el('candidate')
  const projection = contract.projection
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(projection.pixelRatio); renderer.setSize(projection.width, projection.height, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(projection.fov, projection.width / projection.height, projection.near, projection.far)
  const lights = new THREE.Group(); scene.add(lights)
  const model = await new GLTFLoader().loadAsync('/candidate.glb')
  scene.add(model.scene); model.scene.updateMatrixWorld(true)
  const images = {}
  for (const { id } of identity.references.filter(x => x.id !== 'first-choice')) {
    const image = new Image(); image.src = `/reference/${id}`; await image.decode(); images[id] = image
  }
  // Draw an explicit fixed ROI, letterboxed without changing the source bytes.
  function drawImage(context, image, roi, width, height) {
    const [x,y,w,h] = roi, sw = w*image.width, sh = h*image.height
    const scale = Math.min(width/sw, height/sh)
    context.fillStyle='#30353a'; context.fillRect(0,0,width,height)
    context.drawImage(image,x*image.width,y*image.height,sw,sh,(width-sw*scale)/2,(height-sh*scale)/2,sw*scale,sh*scale)
  }
  function set({ view = 'canon', lighting = 'neutral', angle = -180 } = {}) {
    if (!(view in contract.heroes) && view !== 'turntable') throw Error('Unknown view')
    if (!(lighting in contract.lights)) throw Error('Unknown lighting')
    if (view === 'turntable' && !contract.turntable.azimuths.includes(angle)) throw Error('Unregistered angle')
    const v = view === 'turntable' ? { ...contract.turntable, azimuth: angle, reference: 'locked-canon', scope: 'turntable; reference is orientation context only' } : contract.heroes[view]
    const az = THREE.MathUtils.degToRad(v.azimuth), elevation = THREE.MathUtils.degToRad(v.elevation)
    camera.position.set(Math.sin(az)*Math.cos(elevation),Math.sin(elevation),Math.cos(az)*Math.cos(elevation))
      .multiplyScalar(v.distance).add(new THREE.Vector3(...v.target))
    camera.lookAt(...v.target); camera.updateMatrixWorld()
    lights.clear()
    const l = contract.lights[lighting]
    scene.background = new THREE.Color(l.background)
    lights.add(new THREE.HemisphereLight(...l.hemisphere))
    for (const values of [l.key,l.fill]) {
      const light = new THREE.DirectionalLight(values[0],values[1])
      light.position.set(...values.slice(2)); lights.add(light)
    }
    renderer.render(scene,camera)
    drawImage(el('reference').getContext('2d'),images[v.reference],contract.referenceRois[v.reference],projection.width,projection.height)
    el('reference-label').textContent = `${v.reference} · ${v.scope} · fixed reference ROI`
    el('candidate-label').textContent = `${identity.candidate.label} · ${view} · ${lighting} · ${v.azimuth}°`
    Object.assign(state,{ view, lighting, angle: v.azimuth, position: camera.position.toArray(),
      target: v.target, projection: camera.projectionMatrix.toArray(), matrixWorld: camera.matrixWorld.toArray() })
    return structuredClone(state)
  }
  function region(name) {
    const r = contract.regions[name]; if (!r) throw Error('Unknown region')
    set({ view:r.camera, lighting:state.lighting })
    const output = document.createElement('canvas'); output.width=800; output.height=480
    const ctx=output.getContext('2d')
    ctx.fillStyle='#171c20';ctx.fillRect(0,0,800,480)
    ctx.fillStyle='#ffffff';ctx.font='16px sans-serif';ctx.fillText(`${name} · ${state.lighting} · fixed rectangular ROIs · NOT ACCEPTED`,12,25)
    const left=document.createElement('canvas');left.width=400;left.height=440
    drawImage(left.getContext('2d'),images[r.reference],r.referenceRoi,400,440);ctx.drawImage(left,0,40)
    drawImage(left.getContext('2d'),canvas,r.candidateRoi,400,440);ctx.drawImage(left,400,40)
    return output.toDataURL('image/png')
  }
  const gl = renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info')
  state.environment = { three:THREE.REVISION, userAgent:navigator.userAgent, devicePixelRatio,
    viewport:[innerWidth,innerHeight], drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
    vendor:debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : 'unavailable',
    renderer:debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unavailable',
    webgl:gl.getParameter(gl.VERSION), toneMapping:'ACESFilmic', exposure:1, animation:'none; default rest pose' }
  const bounds = new THREE.Box3().setFromObject(model.scene)
  state.bounds = { min:bounds.min.toArray(),max:bounds.max.toArray() }
  Object.assign(window.comparison,{ set,region,identity,contract })
  set()
  for (const id of ['view','light','angle']) el(id).addEventListener('change', () =>
    set({view:el('view').value,lighting:el('light').value,angle:Number(el('angle').value)}))
  el('identity').textContent=JSON.stringify({identity,environment:state.environment},null,2)
  state.ready=true
  el('status').textContent='Verified pinned inputs · fixed framing ready · no artistic acceptance'
} catch (error) {
  state.error=String(error)
  el('status').textContent=`Comparison unavailable: ${error.message}. No replacement render is claimed.`
}
