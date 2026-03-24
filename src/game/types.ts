// ─── Dart-Primitives ──────────────────────────────────────────────────────────

export type Multiplier    = 'S' | 'D' | 'T';
export type CheckoutMode  = 'doubleOut' | 'straightOut';
export type MatchType     = 'legs' | 'sets';
export type SeriesType    = 'firstTo' | 'bestOf';

export interface Dart {
  /** 0 = Miss, 1–20 = normale Felder, 25 = Outer Bull / Inner Bull */
  value: number;
  multiplier: Multiplier;
}

/**
 * Berechnet die Punkte eines einzelnen Darts.
 * Miss (0), 25 (Outer Bull) und Bull (D25) ignorieren den Multiplikator.
 */
export function dartPoints(dart: Dart): number {
  if (dart.value === 0) return 0;
  if (dart.value === 25 && dart.multiplier === 'D') return 50; // Inner Bull
  if (dart.value === 25) return 25;                            // Outer Bull
  const factor = dart.multiplier === 'T' ? 3 : dart.multiplier === 'D' ? 2 : 1;
  return dart.value * factor;
}

/** Kurz-Label eines Darts, z. B. "T20", "D16", "Bull", "25", "Miss" */
export function dartLabel(dart: Dart): string {
  if (dart.value === 0) return 'Miss';
  if (dart.value === 25 && dart.multiplier === 'D') return 'Bull';
  if (dart.value === 25) return '25';
  return `${dart.multiplier}${dart.value}`;
}

// ─── Spieler & State ──────────────────────────────────────────────────────────

export interface Player {
  id: number;
  name: string;
  /** Verbleibender Score */
  score: number;
}

export interface TurnRecord {
  playerIndex: number;
  /** Score des Spielers VOR diesem Zug */
  scoreBefore: number;
  /** Eingegebene Punkte (Summe der Darts) */
  points: number;
  /** War der Zug ein Bust? */
  wasBust: boolean;
  /** Einzelne Darts dieser Aufnahme */
  darts: Dart[];
}

export interface GameState {
  players: Player[];
  /** Index des Spielers der gerade dran ist */
  currentPlayerIndex: number;
  /** id des Gewinners, null wenn kein Gewinner */
  winner: number | null;
  /** Ob das Spiel beendet ist */
  isGameOver: boolean;
  /** Checkout-Modus: doubleOut oder straightOut */
  checkoutMode: CheckoutMode;
  /** Verlauf aller Züge (für Undo) */
  history: TurnRecord[];
}
