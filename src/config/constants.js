import { env } from './env';

// Domain constants. Environment-specific values live in config/env.js.

export const COLLECTIONS = Object.freeze({
  // This app's user collection (name comes from .env)
  users: env.collections.users,
  maps: env.collections.maps,
  gallery: env.collections.gallery, // maps/{mapId}/gallery
});

export const ROLES = Object.freeze({ admin: 'admin', employee: 'employee', guest: 'guest' });

export const SESSION_KEY = env.sessionKey;

// ── Plots ────────────────────────────────────────────────────────────────────
/** Brand navy (from the VRG logo), used for "All" / "Total" filters and counts. */
export const BRAND_NAVY = '#34447A';

export const SQM_TO_SQFT = 10.7639;

export const PLOT_CATEGORIES = ['Residential', 'Commercial', 'Semi-Commercial', 'Corner'];

/** Sales-pipeline order. */
export const PLOT_STATUSES = ['Available', 'Hold', 'Booked', 'Reserved', 'Part Payment', 'Agreement', 'Sold'];

/** Price is already agreed with a buyer - bulk rate updates must not touch it. */
export const PRICE_LOCKED_STATUSES = new Set(['Reserved', 'Part Payment', 'Agreement', 'Sold']);

export const FACINGS = [
  'North', 'South', 'East', 'West',
  'North-East', 'North-West', 'South-East', 'South-West',
];

export const STATUS_COLORS = {
  Available: '#1F66C1',
  Hold: '#F3E3BE',
  Booked: '#F59E0B',
  Reserved: '#111827',
  'Part Payment': '#10B981',
  Agreement: '#EF4444',
  Sold: '#64748B',
};

/** Readable ink/border overrides for light status colors such as cream ("Hold"). */
export const STATUS_INK_OVERRIDES = {
  Hold: { ink: '#7C6024', border: '#D4BE8A', onFill: '#5C471B' },
};

/** CSS custom properties for status chips (keeps light backgrounds readable). */
export function statusChipStyle(status, fallbackColor = BRAND_NAVY) {
  const color = STATUS_COLORS[status] ?? fallbackColor;
  const ov = STATUS_INK_OVERRIDES[status];
  return ov
    ? { '--c': color, '--ci': ov.ink, '--cb': ov.border, '--cf': ov.onFill }
    : { '--c': color };
}

export const CATEGORY_COLORS = {
  Residential: '#34447A',
  Commercial: '#8B5CF6',
  'Semi-Commercial': '#06B6D4',
  Corner: '#EC4899',
};

export const CATEGORY_SHORT = {
  Residential: 'R',
  Commercial: 'C',
  'Semi-Commercial': 'SC',
  Corner: 'CR',
};

export const PLOT_SORTS = [
  { value: 'plotNo', label: 'Plot No (1, 2, 3…)' },
  { value: 'area', label: 'Area' },
  { value: 'price', label: 'Price (high → low)' },
  { value: 'status', label: 'Status' },
];
