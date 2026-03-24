/** Zentrale Design-Tokens – werden in allen UI-Komponenten importiert */

export const C = {
  // Hintergründe
  bg:        '#0d0d1a',
  card:      '#161628',
  surface:   '#1e1e38',
  deep:      '#0f3460',

  // Akzente
  accent:    '#e94560',
  accentDim: '#7a1f30',
  success:   '#22c55e',
  warn:      '#f0a500',

  // Text
  textMain:  '#f0f0f8',
  textSub:   '#7878a0',
  textDim:   '#45455e',

  // Rahmen / Trennlinien
  border:    '#252540',

  // Buttons
  btnGhost:  '#1e1e38',
} as const;

export const R = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 999,
} as const;
