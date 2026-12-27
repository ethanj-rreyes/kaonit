// The plate is drawn from a recipe's own amounts, so a new recipe needs no artwork. Vegetables start at the top left, as in the logo.
export function plate(shares, cls = '') {
  let from = -Math.PI / 2;
  const slices = [[shares[0], 'veg'], [shares[2], 'car'], [shares[1], 'pro']].map(([v, c]) => {
    if (v < 0.004) return '';
    if (v > 0.995) return `<circle class="${c}" cx="100" cy="100" r="78"/>`;
    const to = from - v * 2 * Math.PI, mid = (from + to) / 2, R = 78;
    const push = 3 / Math.max(0.35, Math.sin(Math.min(v * Math.PI, Math.PI / 2)));
    const x = 100 + push * Math.cos(mid), y = 100 + push * Math.sin(mid);
    const at = (t) => `${(x + R * Math.cos(t)).toFixed(1)} ${(y + R * Math.sin(t)).toFixed(1)}`;
    const d = `M${x.toFixed(1)} ${y.toFixed(1)}L${at(from)}A${R} ${R} 0 ${v > 0.5 ? 1 : 0} 0 ${at(to)}Z`;
    from = to;
    return `<path class="${c}" d="${d}"/>`;
  }).join('');
  return `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true"><circle class="rim" cx="100" cy="100" r="98"/>${slices}</svg>`;
}
