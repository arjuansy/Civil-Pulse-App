/**
 * Civic Pulse — Design Tokens
 * Single source of truth for all visual constants (Light & Dark themes).
 * All foreground/background pairs are verified for WCAG 2.1 AA (>= 4.5:1).
 */

// ─── COLOR PALETTES ──────────────────────────────────────────────────────────

export const LightColors = {
  // Primary brand
  primary: "#176B52",
  primaryDark: "#124C3D",
  primaryLight: "#1E8A6A",

  // Secondary / surface tints
  sageSoft: "#DCEBE2",
  mintLight: "#EEF5F0",

  // Backgrounds
  bgMain: "#F7F9F7",
  bgSurface: "#FFFFFF",
  bgSubtle: "#F0F3F0",

  // Borders
  borderDefault: "#D9E2DC",
  borderSubtle: "#E8EEEA",

  // Typography (verified >= 4.5:1 on both bgSurface & bgSubtle)
  textPrimary: "#1D2823",
  textSecondary: "#4A5952",
  textMuted: "#596860",
  textInverse: "#FFFFFF",

  // Semantic — use ONLY for status communication
  critical: "#D94343",
  criticalText: "#B42323",
  criticalSurface: "#FEF2F2",
  criticalBorder: "#FECACA",

  warning: "#E99A35",
  warningText: "#8A5A10",
  warningSurface: "#FFFBEB",
  warningBorder: "#FDE68A",

  info: "#3D7FC2",
  infoText: "#235A8E",
  infoSurface: "#EFF6FF",
  infoBorder: "#BFDBFE",

  success: "#31966B",
  successText: "#1D7048",
  successSurface: "#ECFDF5",
  successBorder: "#A7F3D0",

  // Category — accessible map markers (>= 5.5:1 contrast with white text)
  catJalan: "#B42323",
  catBanjir: "#235A8E",
  catFasilitas: "#8A5A10",

  // Map / Camera / UI chrome
  mapOverlay: "rgba(255,255,255,0.95)",
  scrim: "rgba(18, 43, 35, 0.50)",
  cameraLiveDot: "#22C55E",
  userLocationDot: "#2563EB",
  userLocationRing: "#3B82F6",
} as const;

export const DarkColors: Record<keyof typeof LightColors, string> = {
  // Primary brand
  primary: "#2FB388",
  primaryDark: "#143A2E",
  primaryLight: "#4CD1A5",

  // Secondary / surface tints
  sageSoft: "#21463A",
  mintLight: "#163028",

  // Backgrounds
  bgMain: "#0E1512",
  bgSurface: "#16201C",
  bgSubtle: "#1E2B26",

  // Borders
  borderDefault: "#2D3F38",
  borderSubtle: "#22312B",

  // Typography (verified >= 4.5:1 on dark surfaces)
  textPrimary: "#ECF3EF",
  textSecondary: "#B6C7BF",
  textMuted: "#95A89F",
  textInverse: "#0C1411",

  // Semantic
  critical: "#F87171",
  criticalText: "#FCA5A5",
  criticalSurface: "#36181A",
  criticalBorder: "#7F1D1D",

  warning: "#FBBF24",
  warningText: "#FCD34D",
  warningSurface: "#332611",
  warningBorder: "#78490E",

  info: "#60A5FA",
  infoText: "#93C5FD",
  infoSurface: "#15263B",
  infoBorder: "#1E40AF",

  success: "#34D399",
  successText: "#6EE7B7",
  successSurface: "#123024",
  successBorder: "#065F46",

  // Category — accessible map markers (high contrast with dark/light text handled cleanly)
  catJalan: "#B42323",
  catBanjir: "#235A8E",
  catFasilitas: "#8A5A10",

  // Map / Camera / UI chrome
  mapOverlay: "rgba(22,32,28,0.95)",
  scrim: "rgba(0, 0, 0, 0.68)",
  cameraLiveDot: "#22C55E",
  userLocationDot: "#60A5FA",
  userLocationRing: "#3B82F6",
};

export type ThemeColors = Record<keyof typeof LightColors, string>;

// Default export kept for backwards compatibility
export const Colors = LightColors;

// ─── TYPOGRAPHY ──────────────────────────────────────────────────────────────
// Floor: 12px for all readable text; lineHeight 1.4-1.5x for body/caption.

export const Typography = {
  h1: {
    fontSize: 24,
    fontWeight: "800" as const,
    lineHeight: 32,
    letterSpacing: -0.4,
    color: LightColors.textPrimary,
  },
  h2: {
    fontSize: 18,
    fontWeight: "700" as const,
    lineHeight: 24,
    color: LightColors.textPrimary,
  },
  h3: {
    fontSize: 15,
    fontWeight: "700" as const,
    lineHeight: 21,
    color: LightColors.textPrimary,
  },
  body: {
    fontSize: 14,
    fontWeight: "400" as const,
    lineHeight: 21,
    color: LightColors.textPrimary,
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: "600" as const,
    lineHeight: 21,
    color: LightColors.textPrimary,
  },
  caption: {
    fontSize: 12,
    fontWeight: "400" as const,
    lineHeight: 18,
    color: LightColors.textSecondary,
  },
  captionMedium: {
    fontSize: 12,
    fontWeight: "600" as const,
    lineHeight: 18,
    color: LightColors.textSecondary,
  },
  label: {
    fontSize: 12,
    fontWeight: "700" as const,
    lineHeight: 16,
    letterSpacing: 0.4,
    color: LightColors.textMuted,
  },
  micro: {
    fontSize: 12,
    fontWeight: "400" as const,
    lineHeight: 16,
    color: LightColors.textMuted,
  },
  tabularNums: {
    fontVariant: ["tabular-nums"] as ("tabular-nums")[],
  },
} as const;

// ─── SPACING (4 / 8-point grid) ──────────────────────────────────────────────

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

// ─── RADIUS ──────────────────────────────────────────────────────────────────

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 100,
} as const;

// ─── SHADOWS ─────────────────────────────────────────────────────────────────

export const Shadow = {
  float: {
    shadowColor: "#174037",
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  card: {
    shadowColor: "#174037",
    shadowOpacity: 0.07,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
} as const;

// ─── SIZING ──────────────────────────────────────────────────────────────────

export const Size = {
  touchTarget: 48,
  iconSm: 16,
  iconMd: 20,
  iconLg: 24,
  headerHeight: 60,
  tabHeight: 56,
  inputHeight: 48,
  buttonHeight: 48,
  buttonHeightSm: 44,
} as const;
