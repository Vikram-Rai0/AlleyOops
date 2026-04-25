import createDOMPurify from "dompurify";
import { JSDOM } from "jsdom";

// Setup DOMPurify for Node or browser
const window = new JSDOM("").window;
const DOMPurify = createDOMPurify(window);

/**
 * Strict sanitization: removes ALL HTML
 */
export function sanitizeText(value) {
  if (typeof value !== "string") return "";
  return DOMPurify.sanitize(value, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  }).trim();
}

/**
 * Deep sanitize (handles nested objects safely)
 */
export function sanitizeObject(obj) {
  if (typeof obj !== "object" || obj === null) return obj;

  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }

  return Object.fromEntries(
    Object.entries(obj).map(([key, value]) => [
      key,
      typeof value === "string"
        ? sanitizeText(value)
        : sanitizeObject(value),
    ])
  );
}