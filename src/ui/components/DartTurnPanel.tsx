import { StyleSheet, Text, View } from 'react-native';
import { Dart, dartLabel, dartPoints } from '../../game/types';
import { C, R } from '../theme';

interface Props {
  darts: Dart[];
  /** Index des nächsten freien Slots (0, 1, 2) – für visuelle Hervorhebung */
  activeDartIndex: number;
}

export default function DartTurnPanel({ darts, activeDartIndex }: Props) {
  const slots: (Dart | null)[] = [darts[0] ?? null, darts[1] ?? null, darts[2] ?? null];
  const total = darts.reduce((s, d) => s + dartPoints(d), 0);
  const hasAny = darts.length > 0;

  return (
    <View style={s.wrapper}>
      {/* ── 3 Dart-Slots ─────────────────────────────────────────────── */}
      <View style={s.slotsRow}>
        {slots.map((dart, i) => {
          const pts = dart ? dartPoints(dart) : null;
          const isNext = i === activeDartIndex;
          const isFilled = dart !== null;

          return (
            <View
              key={i}
              style={[
                s.slot,
                isFilled && s.slotFilled,
                isNext && !isFilled && s.slotNext,
              ]}
            >
              <Text style={s.slotNum}>#{i + 1}</Text>
              <Text style={[s.slotLabel, !isFilled && s.slotPlaceholder]}>
                {isFilled ? dartLabel(dart!) : isNext ? '?' : '–'}
              </Text>
              <Text style={s.slotPts}>
                {pts !== null ? `${pts}` : ''}
              </Text>
            </View>
          );
        })}
      </View>

      {/* ── Summen-Strip ─────────────────────────────────────────────── */}
      <View style={s.totalStrip}>
        <Text style={s.totalLabel}>Aufnahme</Text>
        <Text style={[s.totalValue, hasAny && s.totalValueActive]}>
          {hasAny ? total : '–'}
        </Text>
        <Text style={s.totalLabel}>Punkte</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    gap: 8,
  },

  // Slots
  slotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  slot: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: R.md,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: C.border,
    minHeight: 72,
    justifyContent: 'center',
  },
  slotFilled: {
    borderColor: C.accent,
    backgroundColor: '#1a1030',
  },
  slotNext: {
    borderColor: C.deep,
    borderStyle: 'dashed',
  },
  slotNum: {
    fontSize: 10,
    color: C.textDim,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  slotLabel: {
    fontSize: 24,
    fontWeight: '900',
    color: C.textMain,
    letterSpacing: -0.5,
    lineHeight: 28,
  },
  slotPlaceholder: {
    color: C.textDim,
    fontSize: 20,
  },
  slotPts: {
    fontSize: 11,
    color: C.textSub,
    marginTop: 3,
    fontWeight: '600',
  },

  // Total
  totalStrip: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderRadius: R.md,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: C.border,
  },
  totalLabel: {
    fontSize: 13,
    color: C.textSub,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 26,
    fontWeight: '900',
    color: C.textDim,
    letterSpacing: -0.5,
    minWidth: 50,
    textAlign: 'center',
  },
  totalValueActive: {
    color: C.textMain,
  },
});
