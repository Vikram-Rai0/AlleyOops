const CLOUD = 'dysoyoxsa';
const IMAGE_BASE = `https://res.cloudinary.com/${CLOUD}/image/upload`;
const VIDEO_BASE = `https://res.cloudinary.com/${CLOUD}/video/upload`;

const GRAVITY_COMPATIBLE_CROPS = new Set([
  'fill', 'lfill', 'fill_pad', 'crop', 'thumb', 'pad', 'lpad',
]);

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

// Detects whether a Cloudinary URL is video or image and injects
// transforms correctly without corrupting the resource_type segment.
export function transformCldUrl(url, opts = {}) {
  if (!url || !url.includes('res.cloudinary.com')) return url ?? '';

  const transforms = buildTransforms(opts);
  const isVideo = url.includes('/video/upload/');

  // Replace only the first /upload/ occurrence to avoid doubling
  return url.replace(
    isVideo ? '/video/upload/' : '/image/upload/',
    isVideo ? `/video/upload/${transforms}/` : `/image/upload/${transforms}/`
  );
}

export function getCldSrcSet(url, widths = [400, 800, 1200]) {
  return widths.map(w => `${transformCldUrl(url, { w })} ${w}w`).join(', ');
}

// For hero images — builds from bare publicId (image only)
export function getCldUrl(publicId, opts = {}) {
  if (!publicId) return '';
  const transforms = buildTransforms(opts);
  return `${IMAGE_BASE}/${transforms}/${publicId}`;
}

// For hero videos — builds from bare publicId (video only)
export function getCldVideoUrl(publicId, opts = {}) {
  if (!publicId) return '';
  const transforms = buildTransforms(opts);
  return `${VIDEO_BASE}/${transforms}/${publicId}`;
}