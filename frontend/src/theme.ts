// ISU Command — Oficial / Instituțional
// White paper background + red gradient hero + navy brutalist borders + ISU red brand.
export const theme = {
  // Backgrounds — pure white with subtle gray tones
  bg: "#FFFFFF",           // pure white
  bgAlt: "#F3F4F6",        // gray-100 subtle alt
  surface: "#FFFFFF",      // pure white cards
  surface2: "#F9FAFB",     // gray-50 for soft sections

  // Text
  ink: "#0B1220",          // deep navy ink
  inkDim: "#4B5563",       // gray-600
  inkLight: "#9CA3AF",     // gray-400
  onDark: "#FFFFFF",

  // Brand
  brand: "#DC2626",        // ISU red primary
  brandDark: "#7F1D1D",    // deep red
  navy: "#0B1220",
  navySoft: "#1E293B",

  // "Aurora" tokens repurposed as RED GRADIENT stops (deep → bright → deep)
  // Kept the same names so components don't need changes.
  auroraA: "#7F1D1D",      // deep red
  auroraB: "#DC2626",      // ISU red
  auroraC: "#991B1B",      // dark red

  // Semantic
  success: "#059669",
  warning: "#D97706",
  danger: "#DC2626",
  info: "#1E40AF",         // deeper more official blue

  // Borders
  border: "#E5E7EB",       // gray-200
  borderInk: "#0B1220",    // brutalist thick border (unchanged)
  borderMuted: "#D1D5DB",  // gray-300
};

export const radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const shadow = {
  hard: {
    shadowColor: "#0B1220",
    shadowOffset: { width: 3, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 0,
    elevation: 4,
  },
  soft: {
    shadowColor: "#0B1220",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
};

export const fonts = {
  display: "System",
  text: "System",
};
