export const fmtCurrency = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;
export const errMsg = (err) => err?.response?.data?.message || err?.message || "Something went wrong.";
export const fmtTime = (t) => String(t || "").slice(0, 5);
export const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-CA") : "—";
export const capitalize = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";