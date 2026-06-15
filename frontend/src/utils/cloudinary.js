// src/utils/cloudinary.js
// src/utils/cloudinary.js
const CLOUD = 'dysoyoxsa'; // Public — already visible in every Cloudinary URL we serve
const BASE  = `https://res.cloudinary.com/${CLOUD}/image/upload`;

// For gallery — injects transforms into a full Cloudinary URL returned by the API
export function transformCldUrl(url, { w = 800, h, q = 'auto', f = 'auto', fit = 'fill' } = {}) {
  if (!url || !url.includes('res.cloudinary.com')) return url ?? '';
  const transforms = [
    `w_${w}`,
    h ? `h_${h}` : null,
    `c_${fit}`,
    `g_auto`,
    `q_${q}`,
    `f_${f}`,
  ].filter(Boolean).join(',');
  return url.replace('/upload/', `/upload/${transforms}/`);
}

// For gallery — generates a responsive srcset string from a full Cloudinary URL
export function getCldSrcSet(url, widths = [400, 800, 1200]) {
  return widths.map(w => `${transformCldUrl(url, { w })} ${w}w`).join(', ');
}

// For Hero — builds a URL from a bare publicId (not used in gallery)
export function getCldUrl(publicId, { w = 800, h, q = 'auto', f = 'auto', fit = 'fill' } = {}) {
  if (!publicId) return '';
  const transforms = [
    `w_${w}`,
    h ? `h_${h}` : null,
    `c_${fit}`,
    `g_auto`,
    `q_${q}`,
    `f_${f}`,
  ].filter(Boolean).join(',');
  return `${BASE}/${transforms}/${publicId}`;
}