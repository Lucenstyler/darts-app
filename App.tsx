import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CheckoutMode, Dart, GameState, MatchType, SeriesType, dartPoints } from './src/game/types';
import { applyThrow } from './src/game/engine/scoring';
import { createInitialState } from './src/game/engine/state';
import ScoreHeader from './src/ui/components/ScoreHeader';
import DartPad from './src/ui/components/DartPad';
import { C, R } from './src/ui/theme';

const SCORE_OPTIONS = [1001, 901, 801, 701, 601, 501, 301, 201, 101];
const DEFAULT_SCORE = 501;

const CHECKOUT_OPTIONS: { value: CheckoutMode; label: string }[] = [
  { value: 'doubleOut',   label: 'Double Out' },
  { value: 'straightOut', label: 'Straight Out' },
];

const MATCH_TYPE_OPTIONS: { value: MatchType; label: string }[] = [
  { value: 'legs', label: 'Legs' },
  { value: 'sets', label: 'Sets' },
];
const SERIES_TYPE_OPTIONS: { value: SeriesType; label: string }[] = [
  { value: 'firstTo', label: 'First to' },
  { value: 'bestOf',  label: 'Best of' },
];
const LEGS_OPTIONS_FIRST_TO = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const LEGS_OPTIONS_BEST_OF  = [1, 3, 5, 7, 9, 11];
const SETS_OPTIONS_FIRST_TO = [1, 2, 3, 4, 5, 6, 7];
const SETS_OPTIONS_BEST_OF  = [1, 3, 5, 7, 9];

function getWinTarget(config: number, seriesType: SeriesType): number {
  return seriesType === 'bestOf' ? Math.floor(config / 2) + 1 : config;
}

interface MatchConfig {
  matchType: MatchType;
  seriesType: SeriesType;
  legsConfig: number;
  setsConfig: number;
  startingScore: number;
  checkoutMode: CheckoutMode;
}

interface RestoreSnapshot {
  game: GameState;
  darts: Dart[];
  lastTurnDartsPerPlayer: Record<number, Dart[]>;
}

export default function App() {
  // ── Setup state ───────────────────────────────────────────────────
  const [selectedScore, setSelectedScore] = useState(DEFAULT_SCORE);
  const [selectedCheckoutMode, setSelectedCheckoutMode] = useState<CheckoutMode>('doubleOut');
  const [matchType, setMatchType] = useState<MatchType>('legs');
  const [seriesType, setSeriesType] = useState<SeriesType>('firstTo');
  const [legsConfig, setLegsConfig] = useState(1);
  const [setsConfig, setSetsConfig] = useState(3);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // ── Match state ───────────────────────────────────────────────────
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [matchCfg, setMatchCfg] = useState<MatchConfig | null>(null);
  const [legsWon, setLegsWon] = useState<number[]>([0, 0]);
  const [setsWon, setSetsWon] = useState<number[]>([0, 0]);
  const [isMatchOver, setIsMatchOver] = useState(false);

  const [game, setGame]   = useState<GameState>(createInitialState(DEFAULT_SCORE));
  const [darts, setDarts] = useState<Dart[]>([]);
  const [lastTurnDartsPerPlayer, setLastTurnDartsPerPlayer] = useState<Record<number, Dart[]>>({});
  const [restoreStack, setRestoreStack] = useState<RestoreSnapshot[]>([]);

  const canRestore  = restoreStack.length > 0;
  const lastRecord  = game.history.length > 0 ? game.history[game.history.length - 1] : null;
  const winner      = game.winner !== null ? game.players.find((p) => p.id === game.winner) : null;

  // Index of the leg winner (-1 when no leg is over)
  const legWinnerIdx = game.winner !== null
    ? game.players.findIndex((p) => p.id === game.winner)
    : -1;
  // Dropdown option lists that depend on the currently selected series type
  const legsOptions = seriesType === 'bestOf' ? LEGS_OPTIONS_BEST_OF : LEGS_OPTIONS_FIRST_TO;
  const setsOptions = seriesType === 'bestOf' ? SETS_OPTIONS_BEST_OF : SETS_OPTIONS_FIRST_TO;
  // Projected win counts shown in the leg-won overlay (AFTER this leg is processed)
  const newLegsAfterWin = legWinnerIdx >= 0
    ? legsWon.map((v, i) => i === legWinnerIdx ? v + 1 : v)
    : legsWon;
  const legTargetForOverlay = matchCfg ? getWinTarget(matchCfg.legsConfig, matchCfg.seriesType) : 0;
  const legWonASet =
    matchCfg?.matchType === 'sets' &&
    legWinnerIdx >= 0 &&
    newLegsAfterWin[legWinnerIdx] >= legTargetForOverlay;
  const newSetsAfterWin = legWonASet
    ? setsWon.map((v, i) => i === legWinnerIdx ? v + 1 : v)
    : setsWon;

  const averagesPerPlayer = game.players.map((player, idx) => {
    const turns = game.history.filter((r) => r.playerIndex === idx).length;
    if (turns === 0) return 0;
    return (selectedScore - player.score) / turns;
  });

  const dartsPerPlayer = game.players.map((_, idx) => {
    const fromHistory = game.history
      .filter((r) => r.playerIndex === idx)
      .reduce((sum, r) => sum + r.darts.length, 0);
    const inProgress = idx === game.currentPlayerIndex ? darts.length : 0;
    return fromHistory + inProgress;
  });

  const displayScores = game.players.map((player, idx) => {
    if (idx !== game.currentPlayerIndex || game.isGameOver) return player.score;
    const inTurnPoints = darts.reduce((sum, d) => sum + dartPoints(d), 0);
    return Math.max(0, player.score - inTurnPoints);
  });

  function handleDartsChange(newDarts: Dart[]) {
    setRestoreStack([]);
    const runningPoints = newDarts.reduce((s, d) => s + dartPoints(d), 0);
    if (runningPoints >= game.players[game.currentPlayerIndex].score) {
      // Score reached or exceeded — confirm immediately so applyThrow handles win/bust
      handleConfirm(newDarts);
      return;
    }
    setDarts(newDarts);
  }

  function handleConfirm(confirmedDarts: Dart[]) {
    setRestoreStack([]);
    const playerIndex = game.currentPlayerIndex;
    const points = confirmedDarts.reduce((s, d) => s + dartPoints(d), 0);
    setGame((prev) => applyThrow(prev, points, confirmedDarts));
    setLastTurnDartsPerPlayer((prev) => ({ ...prev, [playerIndex]: confirmedDarts }));
    setDarts([]);
  }

  function handleDeleteLastDart() {
    const snapshot: RestoreSnapshot = { game, darts, lastTurnDartsPerPlayer };
    setRestoreStack(prev => [...prev, snapshot]);
    if (darts.length > 0) {
      setDarts(darts.slice(0, -1));
      return;
    }
    if (game.history.length === 0) return;
    const lastRecord = game.history[game.history.length - 1];
    const newHistory = game.history.slice(0, -1);
    const reopenedDarts = lastRecord.darts.slice(0, -1);
    const nowInactiveIdx = game.currentPlayerIndex;
    setGame({
      ...game,
      players: game.players.map((p, i) =>
        i === lastRecord.playerIndex ? { ...p, score: lastRecord.scoreBefore } : p
      ),
      currentPlayerIndex: lastRecord.playerIndex,
      winner: null,
      isGameOver: false,
      history: newHistory,
    });
    setDarts(reopenedDarts);
    setLastTurnDartsPerPlayer((prev) => {
      const next = { ...prev };
      delete next[lastRecord.playerIndex];
      const prevTurn = [...newHistory].reverse().find((r) => r.playerIndex === nowInactiveIdx);
      if (prevTurn) {
        next[nowInactiveIdx] = prevTurn.darts;
      } else {
        delete next[nowInactiveIdx];
      }
      return next;
    });
  }

  function handleRestoreDart() {
    if (restoreStack.length === 0) return;
    const snapshot = restoreStack[restoreStack.length - 1];
    setRestoreStack(prev => prev.slice(0, -1));
    setGame(snapshot.game);
    setDarts(snapshot.darts);
    setLastTurnDartsPerPlayer(snapshot.lastTurnDartsPerPlayer);
  }

  function handleSeriesTypeChange(st: SeriesType) {
    setSeriesType(st);
    if (st === 'bestOf') {
      if (!LEGS_OPTIONS_BEST_OF.includes(legsConfig)) setLegsConfig(LEGS_OPTIONS_BEST_OF[0]);
      if (!SETS_OPTIONS_BEST_OF.includes(setsConfig)) setSetsConfig(SETS_OPTIONS_BEST_OF[0]);
    }
  }

  function handleNewGame() {
    setIsGameStarted(false);
    setMatchCfg(null);
    setLegsWon([0, 0]);
    setSetsWon([0, 0]);
    setIsMatchOver(false);
    setDarts([]);
    setLastTurnDartsPerPlayer({});
    setRestoreStack([]);
  }

  function handleStart() {
    const cfg: MatchConfig = {
      matchType, seriesType, legsConfig, setsConfig,
      startingScore: selectedScore,
      checkoutMode: selectedCheckoutMode,
    };
    setMatchCfg(cfg);
    setLegsWon([0, 0]);
    setSetsWon([0, 0]);
    setIsMatchOver(false);
    setGame(createInitialState(selectedScore, selectedCheckoutMode));
    setDarts([]);
    setLastTurnDartsPerPlayer({});
    setRestoreStack([]);
    setIsGameStarted(true);
  }

  function handleNextLeg() {
    if (!matchCfg || legWinnerIdx < 0) return;

    if (matchCfg.matchType === 'legs') {
      const newLegs = legsWon.map((v, i) => i === legWinnerIdx ? v + 1 : v);
      setLegsWon(newLegs);
      if (newLegs[legWinnerIdx] >= getWinTarget(matchCfg.legsConfig, matchCfg.seriesType)) {
        setIsMatchOver(true);
        return;
      }
    } else {
      const newLegs = legsWon.map((v, i) => i === legWinnerIdx ? v + 1 : v);
      if (newLegs[legWinnerIdx] >= getWinTarget(matchCfg.legsConfig, matchCfg.seriesType)) {
        const newSets = setsWon.map((v, i) => i === legWinnerIdx ? v + 1 : v);
        setSetsWon(newSets);
        setLegsWon([0, 0]);
        if (newSets[legWinnerIdx] >= getWinTarget(matchCfg.setsConfig, matchCfg.seriesType)) {
          setIsMatchOver(true);
          return;
        }
      } else {
        setLegsWon(newLegs);
      }
    }

    setGame(createInitialState(matchCfg.startingScore, matchCfg.checkoutMode));
    setDarts([]);
    setLastTurnDartsPerPlayer({});
    setRestoreStack([]);
  }

  return (
    <SafeAreaView style={s.root}>
      <StatusBar style="light" />

      {!isGameStarted ? (
        /* ── Setup screen ─────────────────────────────────────────────── */
        <View style={s.setupScreen}>
          <Text style={s.setupTitle}>Spielmodus</Text>

          <ScrollView
            style={s.setupScroll}
            contentContainerStyle={s.setupFields}
            showsVerticalScrollIndicator={false}
          >
            {/* ── Start-Score ─────────────────────────────────────────── */}
            <View style={s.dropdownWrapper}>
              <Text style={s.dropdownLabel}>Start-Score</Text>
              <Pressable
                style={[s.dropdownTrigger, openDropdown === 'score' && s.dropdownTriggerOpen]}
                onPress={() => setOpenDropdown((o) => (o === 'score' ? null : 'score'))}
              >
                <Text style={s.dropdownValue}>{selectedScore}</Text>
                <Text style={[s.dropdownChevron, openDropdown === 'score' && s.dropdownChevronOpen]}>▾</Text>
              </Pressable>
              {openDropdown === 'score' && (
                <View style={s.dropdownList}>
                  {SCORE_OPTIONS.map((score) => {
                    const active = score === selectedScore;
                    return (
                      <Pressable key={score} style={[s.dropdownItem, active && s.dropdownItemActive]}
                        onPress={() => { setSelectedScore(score); setOpenDropdown(null); }}>
                        <Text style={[s.dropdownItemText, active && s.dropdownItemTextActive]}>{score}</Text>
                        {active && <Text style={s.dropdownCheck}>✓</Text>}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            {/* ── Checkout ────────────────────────────────────────────── */}
            <View style={s.dropdownWrapper}>
              <Text style={s.dropdownLabel}>Checkout</Text>
              <Pressable
                style={[s.dropdownTrigger, openDropdown === 'checkout' && s.dropdownTriggerOpen]}
                onPress={() => setOpenDropdown((o) => (o === 'checkout' ? null : 'checkout'))}
              >
                <Text style={s.dropdownValue}>
                  {CHECKOUT_OPTIONS.find((o) => o.value === selectedCheckoutMode)?.label}
                </Text>
                <Text style={[s.dropdownChevron, openDropdown === 'checkout' && s.dropdownChevronOpen]}>▾</Text>
              </Pressable>
              {openDropdown === 'checkout' && (
                <View style={s.dropdownList}>
                  {CHECKOUT_OPTIONS.map((opt) => {
                    const active = opt.value === selectedCheckoutMode;
                    return (
                      <Pressable key={opt.value} style={[s.dropdownItem, active && s.dropdownItemActive]}
                        onPress={() => { setSelectedCheckoutMode(opt.value); setOpenDropdown(null); }}>
                        <Text style={[s.dropdownItemText, active && s.dropdownItemTextActive]}>{opt.label}</Text>
                        {active && <Text style={s.dropdownCheck}>✓</Text>}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            {/* ── Match-Typ ───────────────────────────────────────────── */}
            <View style={s.toggleGroup}>
              <Text style={s.dropdownLabel}>Match-Typ</Text>
              <View style={s.toggleRow}>
                {MATCH_TYPE_OPTIONS.map((opt) => (
                  <Pressable key={opt.value}
                    style={[s.toggleBtn, matchType === opt.value && s.toggleBtnActive]}
                    onPress={() => setMatchType(opt.value)}>
                    <Text style={[s.toggleBtnText, matchType === opt.value && s.toggleBtnTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* ── Serie ───────────────────────────────────────────────── */}
            <View style={s.toggleGroup}>
              <Text style={s.dropdownLabel}>Serie</Text>
              <View style={s.toggleRow}>
                {SERIES_TYPE_OPTIONS.map((opt) => (
                  <Pressable key={opt.value}
                    style={[s.toggleBtn, seriesType === opt.value && s.toggleBtnActive]}
                    onPress={() => handleSeriesTypeChange(opt.value)}>
                    <Text style={[s.toggleBtnText, seriesType === opt.value && s.toggleBtnTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* ── Legs ────────────────────────────────────────────────── */}
            <View style={s.dropdownWrapper}>
              <Text style={s.dropdownLabel}>
                {matchType === 'sets' ? 'Legs pro Set' : 'Legs'}
              </Text>
              <Pressable
                style={[s.dropdownTrigger, openDropdown === 'legs' && s.dropdownTriggerOpen]}
                onPress={() => setOpenDropdown((o) => (o === 'legs' ? null : 'legs'))}
              >
                <Text style={s.dropdownValue}>{legsConfig}</Text>
                <Text style={[s.dropdownChevron, openDropdown === 'legs' && s.dropdownChevronOpen]}>▾</Text>
              </Pressable>
              {openDropdown === 'legs' && (
                <View style={s.dropdownList}>
                  {legsOptions.map((n) => {
                    const active = n === legsConfig;
                    return (
                      <Pressable key={n} style={[s.dropdownItem, active && s.dropdownItemActive]}
                        onPress={() => { setLegsConfig(n); setOpenDropdown(null); }}>
                        <Text style={[s.dropdownItemText, active && s.dropdownItemTextActive]}>{n}</Text>
                        {active && <Text style={s.dropdownCheck}>✓</Text>}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            {/* ── Sets (nur im Sets-Modus) ─────────────────────────────── */}
            {matchType === 'sets' && (
              <View style={s.dropdownWrapper}>
                <Text style={s.dropdownLabel}>Sets</Text>
                <Pressable
                  style={[s.dropdownTrigger, openDropdown === 'sets' && s.dropdownTriggerOpen]}
                  onPress={() => setOpenDropdown((o) => (o === 'sets' ? null : 'sets'))}
                >
                  <Text style={s.dropdownValue}>{setsConfig}</Text>
                  <Text style={[s.dropdownChevron, openDropdown === 'sets' && s.dropdownChevronOpen]}>▾</Text>
                </Pressable>
                {openDropdown === 'sets' && (
                  <View style={s.dropdownList}>
                    {setsOptions.map((n) => {
                      const active = n === setsConfig;
                      return (
                        <Pressable key={n} style={[s.dropdownItem, active && s.dropdownItemActive]}
                          onPress={() => { setSetsConfig(n); setOpenDropdown(null); }}>
                          <Text style={[s.dropdownItemText, active && s.dropdownItemTextActive]}>{n}</Text>
                          {active && <Text style={s.dropdownCheck}>✓</Text>}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          <Pressable style={s.startBtn} onPress={handleStart}>
            <Text style={s.startBtnText}>Start</Text>
          </Pressable>
        </View>
      ) : (
        /* ── Match screen ─────────────────────────────────────────────── */
        <View style={s.screen}>

        {/* ── Score-Header ───────────────────────────────────────────────── */}
        <View style={s.headerArea}>
          <ScoreHeader
            players={game.players}
            currentPlayerIndex={game.currentPlayerIndex}
            isGameOver={game.isGameOver}
            darts={darts}
            lastTurnDartsPerPlayer={lastTurnDartsPerPlayer}
            averagesPerPlayer={averagesPerPlayer}
            dartsPerPlayer={dartsPerPlayer}
            displayScores={displayScores}
            startingScore={selectedScore}
            legsWon={legsWon}
            setsWon={matchCfg?.matchType === 'sets' ? setsWon : undefined}
          />
        </View>

        {/* ── Bust-Banner ────────────────────────────────────────────────── */}
        {!game.isGameOver && lastRecord?.wasBust && (
          <View style={s.bustBanner}>
            <Text style={s.bustText}>
              💥 Bust — Score bleibt bei {game.players[lastRecord.playerIndex].score}
            </Text>
          </View>
        )}

        {/* ── Leg gewonnen ───────────────────────────────────────────────── */}
        {game.isGameOver && winner && !isMatchOver && matchCfg && (
          <View style={s.legWonCard}>
            <Text style={s.legWonEmoji}>🎯</Text>
            <Text style={s.legWonName}>{winner.name}</Text>
            <Text style={s.legWonSub}>gewinnt das Leg!</Text>
            <View style={s.legWonScoreRow}>
              {game.players.map((p, i) => (
                <View key={p.id} style={s.legWonScoreItem}>
                  <Text style={s.legWonScoreName}>{p.name}</Text>
                  {matchCfg.matchType === 'sets' && (
                    <Text style={s.legWonScoreNumLg}>
                      {newSetsAfterWin[i]}{' '}
                      <Text style={s.legWonScoreUnit}>Sets</Text>
                    </Text>
                  )}
                  <Text style={[s.legWonScoreNum, matchCfg.matchType === 'sets' && s.legWonScoreNumSub]}>
                    {newLegsAfterWin[i]}{' '}
                    <Text style={s.legWonScoreUnit}>Legs</Text>
                  </Text>
                </View>
              ))}
            </View>
            <Pressable style={s.nextLegBtn} onPress={handleNextLeg}>
              <Text style={s.nextLegBtnText}>Nächstes Leg →</Text>
            </Pressable>
          </View>
        )}

        {/* ── Match gewonnen ─────────────────────────────────────────────── */}
        {isMatchOver && winner && (
          <View style={s.winnerCard}>
            <Text style={s.winnerEmoji}>🏆</Text>
            <Text style={s.winnerName}>{winner.name}</Text>
            <Text style={s.winnerSub}>gewinnt das Match!</Text>
            <Pressable style={s.newGameBtn} onPress={handleNewGame}>
              <Text style={s.newGameBtnText}>Neues Spiel</Text>
            </Pressable>
          </View>
        )}

        {/* ── Dart-Eingabe-Pad ───────────────────────────────────────────── */}
        {!game.isGameOver && (
          <View style={s.padArea}>
            <DartPad
              darts={darts}
              onDartsChange={handleDartsChange}
              onConfirm={handleConfirm}
              canRestore={canRestore}
              onRestore={handleRestoreDart}
              canDelete={darts.length > 0 || game.history.length > 0}
              onDeleteDart={handleDeleteLastDart}
            />
          </View>
        )}
        </View>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },

  // ── Setup screen ────────────────────────────────────────────────────
  setupScreen: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 32,
    alignItems: 'center',
  },
  setupScroll: {
    flex: 1,
    width: '100%',
  },
  setupTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: C.textMain,
    letterSpacing: -0.5,
    marginBottom: 24,
  },
  setupFields: {
    width: '100%',
    gap: 20,
    paddingBottom: 8,
  },

  // Toggle (shared by Match-Typ and Serie)
  toggleGroup: {
    width: '100%',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 1.5,
    borderColor: C.border,
  },
  toggleBtnActive: {
    backgroundColor: C.deep,
    borderColor: C.accent,
  },
  toggleBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: C.textSub,
  },
  toggleBtnTextActive: {
    color: C.textMain,
  },

  // Dropdown (shared by all dropdown selectors)
  dropdownWrapper: {
    width: '100%',
  },
  dropdownLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: C.textSub,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 1.5,
    borderColor: C.border,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  dropdownTriggerOpen: {
    borderColor: C.accent,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  dropdownValue: {
    fontSize: 24,
    fontWeight: '900',
    color: C.textMain,
    letterSpacing: -0.5,
  },
  dropdownChevron: {
    fontSize: 20,
    color: C.textSub,
    lineHeight: 24,
  },
  dropdownChevronOpen: {
    color: C.accent,
    transform: [{ rotate: '180deg' }],
  },
  dropdownList: {
    backgroundColor: C.card,
    borderWidth: 1.5,
    borderTopWidth: 0,
    borderColor: C.accent,
    borderBottomLeftRadius: R.lg,
    borderBottomRightRadius: R.lg,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  dropdownItemActive: {
    backgroundColor: C.deep,
  },
  dropdownItemText: {
    fontSize: 20,
    fontWeight: '800',
    color: C.textSub,
    letterSpacing: -0.3,
  },
  dropdownItemTextActive: {
    color: C.textMain,
  },
  dropdownCheck: {
    fontSize: 16,
    fontWeight: '900',
    color: C.accent,
  },

  startBtn: {
    width: '100%',
    backgroundColor: C.accent,
    borderRadius: R.lg,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 32,
  },
  startBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  // ── Match screen ────────────────────────────────────────────────────
  screen: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerArea: {
    marginBottom: 8,
  },

  // Bust
  bustBanner: {
    backgroundColor: '#2a1500',
    borderRadius: R.md,
    paddingVertical: 7,
    paddingHorizontal: 14,
    marginBottom: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.warn,
  },
  bustText: {
    color: C.warn,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.2,
  },

  // Gewinner
  winnerCard: {
    backgroundColor: C.card,
    borderRadius: R.xl,
    padding: 32,
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
    borderWidth: 1,
    borderColor: C.accent,
  },
  winnerEmoji: {
    fontSize: 52,
    lineHeight: 60,
  },
  winnerName: {
    fontSize: 30,
    fontWeight: '900',
    color: C.textMain,
    marginTop: 4,
  },
  winnerSub: {
    fontSize: 16,
    color: C.textSub,
    fontWeight: '600',
    marginBottom: 16,
  },
  newGameBtn: {
    backgroundColor: C.accent,
    borderRadius: R.lg,
    paddingVertical: 14,
    paddingHorizontal: 48,
  },
  newGameBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  // Pad
  padArea: {
    flex: 1,
  },

  // ── Leg-Won card ────────────────────────────────────────────────────
  legWonCard: {
    backgroundColor: C.card,
    borderRadius: R.xl,
    padding: 24,
    alignItems: 'center',
    gap: 4,
    marginTop: 12,
    borderWidth: 1,
    borderColor: C.success,
  },
  legWonEmoji: {
    fontSize: 36,
    lineHeight: 44,
  },
  legWonName: {
    fontSize: 22,
    fontWeight: '900',
    color: C.textMain,
  },
  legWonSub: {
    fontSize: 14,
    color: C.textSub,
    fontWeight: '600',
    marginBottom: 8,
  },
  legWonScoreRow: {
    flexDirection: 'row',
    gap: 32,
    marginBottom: 12,
  },
  legWonScoreItem: {
    alignItems: 'center',
    gap: 2,
  },
  legWonScoreName: {
    fontSize: 10,
    fontWeight: '700',
    color: C.textDim,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  legWonScoreNumLg: {
    fontSize: 24,
    fontWeight: '900',
    color: C.textMain,
  },
  legWonScoreNum: {
    fontSize: 20,
    fontWeight: '900',
    color: C.textMain,
  },
  legWonScoreNumSub: {
    fontSize: 15,
    color: C.textSub,
  },
  legWonScoreUnit: {
    fontSize: 12,
    fontWeight: '700',
    color: C.textSub,
  },
  nextLegBtn: {
    backgroundColor: C.success,
    borderRadius: R.lg,
    paddingVertical: 12,
    paddingHorizontal: 32,
  },
  nextLegBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
