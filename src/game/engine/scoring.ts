import { Dart, GameState, TurnRecord } from '../types';

export const STARTING_SCORE = 501;
export const MAX_THROW = 180;

/** Bull (D25) zählt als valides Double. */
function isDoubleFinish(dart: Dart): boolean {
  return dart.multiplier === 'D';
}

/**
 * Wendet einen Wurf auf den aktuellen Spielzustand an.
 * Gibt immer einen neuen, unveränderlichen State zurück.
 *
 * Regeln:
 *  - Ungültige Eingaben (< 0 oder > 180) werden ignoriert.
 *  - Bust: points > verbleibender Score → Score bleibt, Spielerwechsel findet statt.
 *  - Double Out: Sieg nur wenn letzter Dart ein Double ist (D1–D20 oder Bull).
 *  - Straight Out: Sieg sobald Score genau 0 erreicht, egal welcher Dart.
 */
export function applyThrow(
  state: GameState,
  points: number,
  darts: Dart[] = [],
): GameState {
  if (state.isGameOver) return state;
  if (points < 0 || points > MAX_THROW || !Number.isInteger(points)) return state;

  const currentPlayer = state.players[state.currentPlayerIndex];
  const remaining = currentPlayer.score;
  const lastDart = darts.length > 0 ? darts[darts.length - 1] : null;

  const overshot = points > remaining;
  const exactZero = points === remaining;
  const invalidDoubleOut =
    exactZero &&
    state.checkoutMode === 'doubleOut' &&
    (lastDart === null || !isDoubleFinish(lastDart));

  const isBust = overshot || invalidDoubleOut;
  const newScore = isBust ? remaining : remaining - points;
  const isWin = newScore === 0;

  const record: TurnRecord = {
    playerIndex: state.currentPlayerIndex,
    scoreBefore: remaining,
    points,
    wasBust: isBust,
    darts,
  };

  const newPlayers = state.players.map((p, i) =>
    i === state.currentPlayerIndex ? { ...p, score: newScore } : p,
  );

  const nextPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;

  return {
    ...state,
    players: newPlayers,
    currentPlayerIndex: isWin ? state.currentPlayerIndex : nextPlayerIndex,
    winner: isWin ? currentPlayer.id : null,
    isGameOver: isWin,
    history: [...state.history, record],
  };
}

/**
 * Macht den letzten Zug rückgängig.
 * Gibt den vorherigen State zurück; bei leerem Verlauf unverändert.
 */
export function undoLastTurn(state: GameState): GameState {
  if (state.history.length === 0) return state;

  const lastRecord = state.history[state.history.length - 1];
  const newHistory = state.history.slice(0, -1);

  const newPlayers = state.players.map((p, i) =>
    i === lastRecord.playerIndex ? { ...p, score: lastRecord.scoreBefore } : p,
  );

  return {
    ...state,
    players: newPlayers,
    currentPlayerIndex: lastRecord.playerIndex,
    winner: null,
    isGameOver: false,
    history: newHistory,
  };
}
