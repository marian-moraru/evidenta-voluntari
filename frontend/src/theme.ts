// ISU Command — Light instituțional + Brutalist typography + Aurora glass + Field Ops layout
export const theme = {
  // Backgrounds
  bg: "#F4EFE6",           // warm paper cream
  bgAlt: "#EBE4D5",        // subtle alt strip
  surface: "#FFFFFF",      // pure white cards
  surface2: "#F9F5EC",     // soft ivory

  // Text
  ink: "#0B1220",          // deep navy ink
  inkDim: "#5B6472",
  inkLight: "#94A0B0",
  onDark: "#FFFFFF",

  // Brand
  brand: "#DC2626",        // ISU red primary
  brandDark: "#991B1B",
  navy: "#0B1220",         // brutalist border / secondary
  navySoft: "#1E293B",

  // Aurora accents (used only in hero gradients)
  auroraA: "#F97316",      // orange
  auroraB: "#EC4899",      // pink
  auroraC: "#8B5CF6",      // violet

  // Semantic
  success: "#059669",
  warning: "#D97706",
  danger: "#DC2626",
  info: "#2563EB",

  // Borders
  border: "#E5DFCF",       // soft cream border
  borderInk: "#0B1220",    // brutalist thick border
  borderMuted: "#D6CDB8",
};

export const radius = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const shadow = {
  // brutalist hard offset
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
