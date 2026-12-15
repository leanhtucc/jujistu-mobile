import { primitiveColors } from '../tokens/colors';

export const semanticColors = {
  background: {
    canvas: primitiveColors.neutral[900],
    canvasDeep: primitiveColors.neutral[1000],
    surface: primitiveColors.neutral[850],
    surfaceSubtle: primitiveColors.neutral[800],
    surfaceElevated: primitiveColors.neutral[750],
    eventSurface: primitiveColors.neutral[550],
    overlay: primitiveColors.alpha.black80,
    accentTint: primitiveColors.orange[900],
    dangerTint: primitiveColors.red[900],
    gi: primitiveColors.gi[100],
  },

  text: {
    primary: primitiveColors.neutral[0],
    secondary: primitiveColors.neutral[100],
    tertiary: primitiveColors.neutral[300],
    accent: primitiveColors.orange[500],
    error: primitiveColors.red[400],
    inverse: primitiveColors.neutral[900],
  },

  icon: {
    primary: primitiveColors.neutral[0],
    secondary: primitiveColors.neutral[100],
    tertiary: primitiveColors.neutral[300],
    error: primitiveColors.red[400],
    inverse: primitiveColors.neutral[900],
  },

  border: {
    default: primitiveColors.neutral[800],
    subtle: primitiveColors.alpha.white10,
    strong: primitiveColors.neutral[600],
    accent: primitiveColors.orange[500],
    error: primitiveColors.red[400],
  },

  stitch: {
    color: primitiveColors.alpha.white14,
    accent: primitiveColors.alpha.orange55,
  },

  belt: primitiveColors.belt,

  action: {
    primary: primitiveColors.red[500],
    secondary: primitiveColors.neutral[750],
  },

  status: {
    error: primitiveColors.red[400],
  },
} as const;

export type TSemanticColors = typeof semanticColors;
