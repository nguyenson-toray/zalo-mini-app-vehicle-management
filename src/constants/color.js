// Design tokens — SKILL.md + ZaUI conventions
// Tất cả màu trong app PHẢI import từ file này, KHÔNG hardcode

export const COLORS = {
  // ── Brand ──────────────────────────────────────────────
  PRIMARY: '#006AF5',

  // ── Semantic ───────────────────────────────────────────
  SUCCESS: '#00C853',
  WARNING: '#FFA000',
  ERROR: '#FF3B30',

  // ── Text ───────────────────────────────────────────────
  TEXT: '#141415',
  TEXT_SECONDARY: '#767A7F',
  TEXT_MUTED: '#999999',
  TEXT_WHITE: '#FFFFFF',

  // ── Background ─────────────────────────────────────────
  BG_PAGE: '#F4F5F6',
  BG_WHITE: '#FFFFFF',
  BG_LIGHT: '#f8f8f8',

  // ── Border ─────────────────────────────────────────────
  BORDER: '#e0e0e0',
  BORDER_LIGHT: '#f0f0f0',

  // ── Status backgrounds (light) ─────────────────────────
  BG_PRIMARY: '#E3F2FD',
  BG_SUCCESS: '#E8F5E9',
  BG_WARNING: '#FFF8E1',
  BG_ERROR: '#FFEBEE',
  BG_MUTED: '#F5F5F5',

  // ── Accent ─────────────────────────────────────────────
  PURPLE: '#9C27B0',
  BG_PURPLE: '#F3E5F5',
  ORANGE: '#FF6600',
  BG_ORANGE: '#FFF3E0',

  // ── Disabled / Cancelled ───────────────────────────────
  DISABLED: '#9E9E9E',

  // ── Header — đồng bộ tất cả role ──────────────────────
  HEADER_BG: '#141415',
  HEADER_GRADIENT: 'linear-gradient(135deg, #006AF5, #0099FF)',

  // ── Shadow ─────────────────────────────────────────────
  SHADOW_CARD: '0 1px 6px rgba(0,0,0,0.07)',
  SHADOW_ELEVATED: '0 2px 10px rgba(0,0,0,0.08)',
  SHADOW_BOTTOM: '0 -2px 12px rgba(0,0,0,0.1)',
};
