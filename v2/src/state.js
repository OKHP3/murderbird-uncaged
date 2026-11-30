export const ERAS = Object.freeze({ maker: 'Maker', mechanic: 'Mechanic', builder: 'Advanced' });

export function assertCandidate(candidate) {
  if (candidate?.schemaVersion !== 1 || !/^[a-z0-9-]+$/.test(candidate.id) ||
      !Object.hasOwn(ERAS, candidate.era) || candidate.transform !== 'identity' ||
      !Number.isSafeInteger(candidate.bytes) || candidate.bytes < 20 ||
      !/^[a-f0-9]{64}$/.test(candidate.sha256) ||
      typeof candidate.label !== 'string' || !candidate.label ||
      typeof candidate.path !== 'string' || candidate.path.startsWith('/') ||
      candidate.path.split(/[\\/]/).includes('..') || !candidate.path.endsWith('.glb')) {
    throw new Error('Invalid candidate identity; no replacement model will be used.');
  }
  return candidate;
}

export function assertContract(contract) {
  const finite = list => Array.isArray(list) && list.length === 3 && list.every(Number.isFinite);
  const p = contract?.projection;
  if (contract?.schemaVersion !== 1 || !contract.revision || p?.type !== 'perspective' ||
      !(p.fov > 0 && p.fov < 180 && p.near > 0 && p.far > p.near && p.width > 0 && p.height > 0)) {
    throw new Error('Camera contract unavailable or unsupported.');
  }
  for (const key of ['canon', 'july', 'maker', 'turntable']) {
    const v = key === 'turntable' ? contract.turntable : contract.heroes?.[key];
    if (!v || !finite(v.target) || !(v.distance > 0) || !Number.isFinite(v.elevation) ||
        (key !== 'turntable' && !Number.isFinite(v.azimuth))) throw new Error('Invalid fixed camera.');
  }
  if (!Array.isArray(contract.turntable.azimuths) || contract.turntable.azimuths.length !== 8 ||
      !contract.turntable.azimuths.every(Number.isFinite)) throw new Error('Eight registered angles required.');
  for (const key of ['neutral', 'exhibit']) {
    const light = contract.lights?.[key];
    if (!light?.background || light.hemisphere?.length !== 3 || light.key?.length !== 5 ||
        light.fill?.length !== 5) throw new Error('Lighting contract unavailable.');
  }
  return contract;
}

export const cameraPosition = ({ target, distance, elevation, azimuth }) => {
  const az = azimuth * Math.PI / 180, el = elevation * Math.PI / 180;
  return [
    target[0] + distance * Math.sin(az) * Math.cos(el),
    target[1] + distance * Math.sin(el),
    target[2] + distance * Math.cos(az) * Math.cos(el),
  ];
};

export function availability({ era, candidate, loaded, error, reducedMotion }) {
  const matches = candidate?.era === era;
  const interactive = Boolean(loaded && matches && !error);
  return {
    interactive,
    turntable: interactive && !reducedMotion,
    reason: !candidate ? 'Loading the verified model identity.' :
      !matches ? `${ERAS[era]} still reference. The supplied model is ${ERAS[candidate.era]}; no ${ERAS[era]} model is supplied.` :
      error ? `Still reference only. ${error}` :
      !loaded ? 'Loading the verified model. The image shown is reference art, not a render.' :
      'Interactive model; likeness NOT ACCEPTED.',
  };
}

export function plainArrow(event, focused) {
  if (!focused || event.defaultPrevented || event.isComposing ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return 0;
  return ({ ArrowLeft: -45, ArrowDown: -45, ArrowRight: 45, ArrowUp: 45 })[event.key] || 0;
}

export const sha256 = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
  .map(value => value.toString(16).padStart(2, '0')).join('');
