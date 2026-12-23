/** Shared native family name (matches the fonts' OpenType name ID 16 / name ID 1). */
export const FONT_FAMILY = 'Roboto';

/** Real font faces for Roboto; 600 uses Medium and 800 uses Bold for clean weight scaling. */
export const FONT_DEFINITIONS = [
  { weight: 100, face: 'Thin' },
  { weight: 300, face: 'Light' },
  { weight: 400, face: 'Regular' },
  { weight: 500, face: 'Medium' },
  { weight: 600, face: 'Medium' },
  { weight: 700, face: 'Bold' },
  { weight: 800, face: 'Bold' },
  { weight: 900, face: 'Black' },
].flatMap(({ weight, face }) => [
  { path: `./src/assets/fonts/Roboto-${face}.ttf`, weight, style: 'normal' as const },
  {
    path: `./src/assets/fonts/Roboto-${face}Italic.ttf`,
    weight,
    style: 'italic' as const,
  },
]);


