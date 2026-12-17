/**
 * An isometric site plan: a field of plots standing as raised slabs, the way
 * a layout looks on a developer's table. Plots rise in a wave once on load.
 * Tone key: "navy" = available, "brass" = booked, "pale" = reserved / part payment,
 * "deep" = sold.
 */
const COLS = 9;
const ROWS = 6;
const HW = 60; // half tile width
const HH = 30; // half tile height
const GAP = 0.9; // tile fills 90% of its cell so a street shows between plots

const TONES = {
  navy: ['#5a6db0', '#3a4a86', '#2d3b70'],
  brass: ['#d4b46f', '#a88a47', '#8d7338'],
  pale: ['#e6e9f5', '#b9c0dc', '#9aa3c8'],
  deep: ['#2b3768', '#1d2750', '#171f43'],
};

// Deterministic mix so the picture never changes between renders.
const toneAt = (i, j) => {
  const n = (i * 7 + j * 13 + i * j) % 11;
  if (n === 0 || n === 7) return 'brass';
  if (n === 3 || n === 9) return 'pale';
  if (n === 5) return 'deep';
  return 'navy';
};
const heightAt = (i, j, tone) => (tone === 'deep' ? 6 : tone === 'brass' ? 22 : 10 + ((i * 3 + j * 5) % 4) * 4);

const pts = (arr) => arr.map((p) => p.join(',')).join(' ');

export function PlotField({ className }) {
  const tiles = [];
  for (let i = 0; i < COLS; i += 1) {
    for (let j = 0; j < ROWS; j += 1) tiles.push({ i, j });
  }
  tiles.sort((a, b) => a.i + a.j - (b.i + b.j) || a.i - b.i);

  const w = HW * GAP;
  const h = HH * GAP;
  const width = (COLS + ROWS) * HW;
  const height = (COLS + ROWS) * HH + 60;
  const ox = ROWS * HW; // shift so x is never negative

  return (
    <svg className={`plot-field ${className ?? ''}`} viewBox={`0 -80 ${width} ${height + 50}`} aria-hidden="true" focusable="false">
      {tiles.map(({ i, j }) => {
        const tone = toneAt(i, j);
        const [top, left, right] = TONES[tone];
        const d = heightAt(i, j, tone);
        const x = (i - j) * HW + ox;
        const y = (i + j) * HH;
        return (
          <g key={`${i}-${j}`} className="pf-tile" style={{ '--d': `${(i + j) * 60}ms` }}>
            <polygon points={pts([[x - w, y - d], [x, y + h - d], [x, y + h], [x - w, y]])} fill={left} />
            <polygon points={pts([[x, y + h - d], [x + w, y - d], [x + w, y], [x, y + h]])} fill={right} />
            <polygon points={pts([[x, y - h - d], [x + w, y - d], [x, y + h - d], [x - w, y - d]])} fill={top} />
          </g>
        );
      })}
    </svg>
  );
}
