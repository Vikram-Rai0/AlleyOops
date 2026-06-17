// src/utils/cloudinary.js
const CLOUD = 'dysoyoxsa'; // Public — already visible in every Cloudinary URL we serve
const BASE = `https://res.cloudinary.com/${CLOUD}/image/upload`;

// Crop modes that actually crop pixels away (vs. just resizing/fitting the
// whole image). g_auto only has an effect on these — combining it with a
// non-cropping mode like 'limit' or 'scale' is a conflicting transformation
// that Cloudinary rejects outright with a 400.
const GRAVITY_COMPATIBLE_CROPS = new Set([
  'fill', 'lfill', 'fill_pad', 'crop', 'thumb', 'pad', 'lpad',
]);

// Builds the comma-joined transform string shared by both URL builders below.
// g_auto is added only when both w and h are present AND fit is a mode that
// crops — that's the one condition under which gravity does anything.
function buildTransforms({ w, h, q = 'auto', f = 'auto', fit = 'fill' } = {}) {
  const canUseGravity = Boolean(w) && Boolean(h) && GRAVITY_COMPATIBLE_CROPS.has(fit);

  return [
    w ? `w_${w}` : null,
    h ? `h_${h}` : null,
    `c_${fit}`,
    canUseGravity ? 'g_auto' : null,
    `q_${q}`,
    `f_${f}`,
  ].filter(Boolean).join(',');
}

// For gallery — injects transforms into a full Cloudinary URL returned by the API
export function transformCldUrl(url, opts = {}) {
  if (!url || !url.includes('res.cloudinary.com')) return url ?? '';
  const transforms = buildTransforms(opts);
  return url.replace('/upload/', `/upload/${transforms}/`);
}

// For gallery — generates a responsive srcset string from a full Cloudinary URL
export function getCldSrcSet(url, widths = [400, 800, 1200]) {
  return widths.map(w => `${transformCldUrl(url, { w })} ${w}w`).join(', ');
}

// For Hero — builds a URL from a bare publicId (not used in gallery)
export function getCldUrl(publicId, opts = {}) {
  if (!publicId) return '';
  const transforms = buildTransforms(opts);
  return `${BASE}/${transforms}/${publicId}`;
}