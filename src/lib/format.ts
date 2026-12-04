export function formatMult(m: number): string {
  if (m === 0.5) return '×½';
  if (m === 0.25) return '×¼';
  return `×${String(m).replace('.', ',')}`;
}
