import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Dart, Player, dartLabel, dartPoints } from '../../game/types';
import { C, R } from '../theme';

interface Props {
  players: Player[];
  currentPlayerIndex: number;
  isGameOver: boolean;
  darts: Dart[];
  lastTurnDartsPerPlayer: Record<number, Dart[]>;
  averagesPerPlayer: number[];
  dartsPerPlayer: number[];
  displayScores: number[];
  startingScore: number;
  legsWon?: number[];
  setsWon?: number[];
}

const RING_SIZE = 76;
const RING_RADIUS = 31;
const RING_STROKE = 6;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function ScoreRing({ score, isActive, startingScore }: { score: number; isActive: boolean; startingScore: number }) {
  const dashOffset = CIRCUMFERENCE * (1 - score / startingScore);
  const cx = RING_SIZE / 2;
  const cy = RING_SIZE / 2;
  return (
    <View style={{ width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={RING_SIZE} height={RING_SIZE}>
        <Circle cx={cx} cy={cy} r={RING_RADIUS} stroke={C.surface} strokeWidth={RING_STROKE} fill="none" />
        <Circle
          cx={cx} cy={cy} r={RING_RADIUS}
          stroke={isActive ? C.accent : C.textDim}
          strokeWidth={RING_STROKE}
          fill="none"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          rotation={-90}
          origin={`${cx}, ${cy}`}
        />
      </Svg>
      <Text style={{
        position: 'absolute',
        fontSize: 20,
        fontWeight: '900',
        color: isActive ? C.textMain : C.textSub,
        textAlign: 'center',
        letterSpacing: -0.5,
      }}>
        {score}
      </Text>
    </View>
  );
}

export default function ScoreHeader({ players, currentPlayerIndex, isGameOver, darts, lastTurnDartsPerPlayer, averagesPerPlayer, dartsPerPlayer, displayScores, startingScore, legsWon, setsWon }: Props) {
  return (
    <View style={s.col}>
      {players.map((player, index) => {
        const isActive  = !isGameOver && index === currentPlayerIndex;
        const slotDarts = isActive ? darts : (lastTurnDartsPerPlayer[index] ?? []);
        const slots     = [slotDarts[0] ?? null, slotDarts[1] ?? null, slotDarts[2] ?? null];
        const nextIdx   = slotDarts.length;
        const total     = slotDarts.reduce((sum, d) => sum + dartPoints(d), 0);
        const hasAny    = slotDarts.length > 0;
        const showSlots = isActive || slotDarts.length > 0;

        return (
          <View key={player.id} style={[s.card, isActive && s.cardActive]}>
            {/* AM ZUG badge — right-aligned, anchored above the slot area */}
            {isActive && (
              <View style={s.turnBadge}>
                <Text style={s.turnBadgeText}>AM ZUG</Text>
              </View>
            )}

            <View style={s.cardInner}>
              {/* Left: player info */}
              <View style={s.scoreSide}>
                <View style={s.nameRow}>
                  <Text style={s.name} numberOfLines={1}>{player.name}</Text>
                  {legsWon && (
                    <View style={s.winsChip}>
                      <Text style={s.winsChipText}>
                        {setsWon
                          ? `${setsWon[index]}S·${legsWon[index]}L`
                          : `${legsWon[index]}L`}
                      </Text>
                    </View>
                  )}
                </View>
                <ScoreRing score={displayScores[index]} isActive={isActive} startingScore={startingScore} />
                <View style={s.statsRow}>
                  <Text style={s.avg}>Ø {averagesPerPlayer[index].toFixed(1)}</Text>
                  <Text style={s.statsSep}>  ·  </Text>
                  <Text style={s.dartsThrown}>🎯 {dartsPerPlayer[index]}</Text>
                </View>
              </View>

              {/* Dart slots: live for active player, historical for inactive */}
              {showSlots && (
                <>
                  <View style={s.divider} />
                  <View style={s.slotsSide}>
                    <View style={s.slotsRow}>
                      {slots.map((dart, i) => {
                        const pts      = dart ? dartPoints(dart) : null;
                        const isFilled = dart !== null;
                        const isNext   = isActive && i === nextIdx;
                        return (
                          <View
                            key={i}
                            style={[
                              s.slot,
                              isFilled && s.slotFilled,
                              isNext && !isFilled && s.slotNext,
                              !isActive && isFilled && s.slotHistory,
                            ]}
                          >
                            <Text style={s.slotNum}>#{i + 1}</Text>
                            <Text style={[s.slotLabel, !isFilled && s.slotPlaceholder]}>
                              {isFilled ? dartLabel(dart!) : isNext ? '?' : '-'}
                            </Text>
                            {pts !== null && <Text style={s.slotPts}>{pts}</Text>}
                          </View>
                        );
                      })}
                    </View>
                    <View style={s.totalRow}>
                      <Text style={s.totalLabel}>Aufnahme </Text>
                      <Text style={[s.totalValue, hasAny && s.totalValueActive]}>
                        {hasAny ? total : '-'}
                      </Text>
                    </View>
                  </View>
                </>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const CARD_HEIGHT = 140;

const s = StyleSheet.create({
  col: {
    gap: 6,
  },
  card: {
    width: '100%',
    height: CARD_HEIGHT,
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  cardActive: {
    borderColor: C.accent,
    backgroundColor: '#1a1428',
  },
  turnBadge: {
    position: 'absolute',
    top: 8,
    right: 14,
    backgroundColor: C.accent,
    borderRadius: R.full,
    paddingHorizontal: 9,
    paddingVertical: 3,
    zIndex: 1,
  },
  turnBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  cardInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 0,
  },
  scoreSide: {
    justifyContent: 'center',
    alignItems: 'flex-start',
    minWidth: 80,
  },
  name: {
    fontSize: 12,
    color: C.textSub,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  winsChip: {
    backgroundColor: C.surface,
    borderRadius: R.full,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  winsChipText: {
    fontSize: 9,
    fontWeight: '800',
    color: C.accent,
    letterSpacing: 0.3,
  },
  score: {
    fontSize: 44,
    fontWeight: '900',
    color: C.textMain,
    letterSpacing: -2,
    lineHeight: 48,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  statsSep: {
    fontSize: 12,
    color: C.textDim,
  },
  avg: {
    fontSize: 14,
    fontWeight: '700',
    color: C.textSub,
    letterSpacing: 0.2,
  },
  dartsThrown: {
    fontSize: 14,
    fontWeight: '700',
    color: C.textDim,
    letterSpacing: 0.2,
  },
  scoreInactive: {
    color: C.textSub,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: C.border,
    marginHorizontal: 12,
  },
  slotsSide: {
    flex: 1,
    gap: 6,
    justifyContent: 'center',
  },
  slotsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  slot: {
    flex: 1,
    backgroundColor: C.surface,
    borderRadius: R.sm,
    paddingVertical: 7,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: C.border,
    minHeight: 48,
    justifyContent: 'center',
  },
  slotFilled: {
    borderColor: C.accent,
    backgroundColor: '#1a1030',
  },
  slotHistory: {
    borderColor: C.border,
    backgroundColor: C.surface,
    opacity: 0.6,
  },
  slotNext: {
    borderColor: C.deep,
    borderStyle: 'dashed',
  },
  slotNum: {
    fontSize: 10,
    color: C.textDim,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  slotLabel: {
    fontSize: 15,
    fontWeight: '900',
    color: C.textMain,
    letterSpacing: -0.3,
    lineHeight: 18,
  },
  slotPlaceholder: {
    color: C.textDim,
    fontSize: 15,
  },
  slotPts: {
    fontSize: 11,
    color: C.textSub,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  totalLabel: {
    fontSize: 11,
    color: C.textDim,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 15,
    fontWeight: '900',
    color: C.textDim,
  },
  totalValueActive: {
    color: C.textMain,
  },
});
