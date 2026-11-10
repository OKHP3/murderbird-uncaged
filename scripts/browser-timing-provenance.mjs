import { createHash } from 'node:crypto';
import {
  BROWSER_TIMING_CONTEXT_SCHEMA,
  validateBrowserTimingProvenance,
} from './validate-device-performance-receipt.mjs';

export const UNVERIFIED_BROWSER_DEVICE =
  'NOT RECORDED — browser environment does not verify physical device identity';

export function createLoadedModelIdentity(url, bytes) {
  if (typeof url !== 'string' || url.trim().length === 0) {
    throw new TypeError('Loaded model identity requires the exact model URL.');
  }
  if (!(bytes instanceof Uint8Array) || bytes.length < 12) {
    throw new TypeError('Loaded model identity requires the model response bytes.');
  }
  if (Buffer.from(bytes).toString('ascii', 0, 4) !== 'glTF') {
    throw new Error(`Loaded response is not a GLB model: ${url}`);
  }

  const parsedUrl = new URL(url);
  return {
    url,
    sourcePath: decodeURIComponent(parsedUrl.pathname).replace(/^\/+/, ''),
    bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}

export function observeLoadedModelResponses(page) {
  const responses = new Map();
  page.on('response', response => {
    try {
      if (/\.glb$/i.test(new URL(response.url()).pathname)) {
        responses.set(response.url(), response);
      }
    } catch {
      // Ignore non-URL response records; only actual GLB responses are relevant.
    }
  });

  return async function captureLoadedModelIdentity(modelUrl) {
    let response;
    if (modelUrl) {
      response = responses.get(modelUrl);
      if (!response) {
        throw new Error(`The browser did not load the reported model URL: ${modelUrl}`);
      }
    } else {
      const successful = [...responses.values()].filter(candidate => candidate.ok());
      if (successful.length !== 1) {
        throw new Error(`Expected one successfully loaded GLB, found ${successful.length}.`);
      }
      [response] = successful;
    }
    if (!response.ok()) {
      throw new Error(`The loaded model request failed with HTTP ${response.status()}: ${response.url()}`);
    }
    return createLoadedModelIdentity(response.url(), await response.body());
  };
}

export function createModelCandidateLabel(candidateLabel, modelIdentity) {
  if (typeof candidateLabel !== 'string' || candidateLabel.trim().length === 0) {
    throw new TypeError('Model candidate label must be a non-empty string.');
  }
  assertValidLoadedModelIdentity(modelIdentity);
  return `${candidateLabel} (${modelIdentity.url}; SHA-256 ${modelIdentity.sha256})`;
}

function assertValidLoadedModelIdentity(identity) {
  if (!identity || typeof identity !== 'object' || Array.isArray(identity)
    || typeof identity.url !== 'string' || identity.url.trim().length === 0
    || typeof identity.sourcePath !== 'string' || identity.sourcePath.trim().length === 0
    || !Number.isSafeInteger(identity.bytes) || identity.bytes < 12
    || !/^[a-f0-9]{64}$/.test(identity.sha256)) {
    throw new Error('Loaded model identity must include its URL, source path, byte count, and SHA-256.');
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(identity.url);
  } catch {
    throw new Error('Loaded model identity URL must be absolute.');
  }
  if (decodeURIComponent(parsedUrl.pathname).replace(/^\/+/, '') !== identity.sourcePath) {
    throw new Error('Loaded model identity source path does not match its URL.');
  }
}

function assertModelIdentityProvenance(report) {
  const identity = report.modelIdentity;
  if (!identity) {
    if (report.loadedModelIdentities) {
      throw new Error('Loaded model identities require a primary modelIdentity.');
    }
    return;
  }

  if (identity && typeof identity === 'object' && !Array.isArray(identity)
    && typeof identity.path === 'string'
    && typeof identity.url !== 'string') {
    if (report.modelIdentityRequired === true) {
      throw new Error('Model-backed browser reports must record the browser-loaded model identity.');
    }
    if (identity.path.trim().length === 0
      || identity.path.startsWith('/')
      || identity.path.split(/[\\/]/).includes('..')
      || !Number.isSafeInteger(identity.bytes)
      || identity.bytes < 12
      || !/^[a-f0-9]{64}$/.test(identity.sha256)) {
      throw new Error('Local source model identity must include a project-relative path, byte count, and SHA-256.');
    }
    const provenance = report.timingEvidenceProvenance;
    if (!provenance.candidate.includes(identity.path)
      || !provenance.candidate.includes(`SHA-256 ${identity.sha256}`)) {
      throw new Error('Timing candidate does not match the path and SHA-256 of the local source model.');
    }
    return;
  }

  assertValidLoadedModelIdentity(identity);
  const provenance = report.timingEvidenceProvenance;
  const expectedCandidate = createModelCandidateLabel(report.candidateLabel, identity);
  if (provenance.candidate !== expectedCandidate) {
    throw new Error('Timing candidate does not match the URL and SHA-256 of the loaded model.');
  }

  const captures = report.loadedModelIdentities;
  if (!captures || typeof captures !== 'object' || Array.isArray(captures)
    || Object.keys(captures).length === 0) {
    throw new Error('Model-backed browser reports must record each loaded model identity.');
  }
  for (const [label, captureIdentity] of Object.entries(captures)) {
    assertValidLoadedModelIdentity(captureIdentity);
    if (captureIdentity.sourcePath !== identity.sourcePath
      || captureIdentity.bytes !== identity.bytes
      || captureIdentity.sha256 !== identity.sha256) {
      throw new Error(`Loaded model for ${label} does not match the reported candidate identity.`);
    }
  }
}

export function createBrowserTimingProvenance(candidate) {
  if (typeof candidate !== 'string' || candidate.trim().length === 0) {
    throw new TypeError('Browser timing provenance requires a non-empty candidate identity.');
  }

  return {
    temporalClassification: 'CURRENT',
    interpretationContextSchema: BROWSER_TIMING_CONTEXT_SCHEMA,
    device: UNVERIFIED_BROWSER_DEVICE,
    candidate,
    hardwarePerformanceEligible: false,
    reason: 'Newly captured browser timings are current to this run, but are not verified physical-device performance evidence.',
  };
}

export function assertValidBrowserTimingReport(report) {
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    throw new TypeError('Browser validation report must be an object.');
  }
  if (!report.timingEvidenceProvenance) {
    throw new Error('Refusing to write browser validation report without timing evidence provenance.');
  }
  if (report.modelIdentityRequired === true && !report.modelIdentity) {
    throw new Error('Refusing to write browser validation report without the loaded model identity.');
  }

  const errors = validateBrowserTimingProvenance(report);
  if (errors.length > 0) {
    throw new Error(`Refusing to write invalid browser timing report:\n- ${errors.join('\n- ')}`);
  }
  assertModelIdentityProvenance(report);
}
