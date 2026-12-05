import { parseCoordinate } from './preview-math.js';

export const validationFields = ['city', 'country', 'latitude', 'longitude', 'width', 'height', 'span'];

export function responseFieldErrors(body) {
  const fields = {};
  if (!Array.isArray(body?.detail)) return fields;
  for (const entry of body.detail) {
    const field = Array.isArray(entry?.loc) ? entry.loc.at(-1) : null;
    if (!validationFields.includes(field) || typeof entry.msg !== 'string' || fields[field]) continue;
    const message = entry.msg.replace(/^Value error, /, '');
    if (message) fields[field] = message;
  }
  return fields;
}

export function validateFields(values, limits) {
  const fields = {};
  for (const [field, limit] of [['latitude', 85], ['longitude', 180]]) {
    // Only block values we can read and that are out of range; the backend accepts more
    // formats than the preview parser, and its 422 details also land on the field.
    const value = values[field]?.trim() ? parseCoordinate(values[field], Infinity) : null;
    if (value !== null && Math.abs(value) > limit) {
      fields[field] = `Enter a valid ${field} between -${limit} and ${limit}.`;
    }
  }
  for (const field of ['width', 'height']) {
    const { min, max } = limits[field], value = Number(values[field]);
    if (!values[field]?.trim() || !Number.isFinite(value) || value < Number(min) || value > Number(max)) {
      fields[field] = `Enter a value between ${min} and ${max}.`;
    }
  }
  return fields;
}
