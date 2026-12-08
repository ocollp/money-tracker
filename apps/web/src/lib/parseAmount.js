// Accepts "1234.5", "1234,5", "1.234,56" and "2.000" (Spanish thousands separator).
export function parseAmount(raw) {
  const text = String(raw ?? '').trim().replace(/\s|€/g, '');
  if (!text) return NaN;
  let normalized = text;
  if (text.includes(',')) normalized = text.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(text)) normalized = text.replace(/\./g, '');
  return /^-?\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN;
}
