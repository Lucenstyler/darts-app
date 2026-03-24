import { CheckoutMode, GameState } from '../types';

/**
 * Erzeugt einen frischen Spielzustand mit konfigurierbarem Startscore und Checkout-Modus.
 */
export function createInitialState(
  startingScore: number,
  checkoutMode: CheckoutMode = 'doubleOut',
  player1Name = 'Spieler 1',
  player2Name = 'Spieler 2',
): GameState {
  return {
    players: [
      { id: 1, name: player1Name, score: startingScore },
      { id: 2, name: player2Name, score: startingScore },
    ],
    currentPlayerIndex: 0,
    winner: null,
    isGameOver: false,
    checkoutMode,
    history: [],
  };
}
