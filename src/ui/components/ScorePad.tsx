import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Multiplier } from '../../game/types';
import { C, R } from '../theme';


/** Zahlen 1–20 geordnet */
const NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1);

/** Dartboard-Farben pro Zahl (offizielle Rot/Grün-Verteilung) */
const NUMBER_BOX_COLORS: Record<number, string> = {
  1: '#22A026', 2: '#E82830', 3: '#E82830', 4: '#22A026', 5: '#22A026',
  6: '#22A026', 7: '#E82830', 8: '#E82830', 9: '#22A026', 10: '#E82830',
  11: '#22A026', 12: '#E82830', 13: '#E82830', 14: '#E82830', 15: '#22A026',
  16: '#22A026', 17: '#22A026', 18: '#E82830', 19: '#22A026', 20: '#E82830',
};

const MULTIPLIERS: { key: Multiplier; label: string; sub: string }[] = [
  { key: 'D', label: 'D', sub: 'Double' },
  { key: 'T', label: 'T', sub: 'Triple' },
];

interface Props {
  multiplier: Multiplier;
  onMultiplierChange: (m: Multiplier) => void;
  canAdd: boolean;
  canDelete: boolean;
  canUndo: boolean;
  onNumber: (n: number) => void;
  onMiss: () => void;
  on25: () => void;
  onBull: () => void;
  onDelete: () => void;
  onUndo: () => void;
}

const GRID_GAP = 5;

export default function ScorePad({
  multiplier,
  onMultiplierChange,
  canAdd,
  canDelete,
  canUndo,
  onNumber,
  onMiss,
  on25,
  onBull,
  onDelete,
  onUndo,
}: Props) {
  /** Special buttons only available with implicit Single */
  const allowMiss = multiplier === 'S' && canAdd;
  const allow25   = multiplier === 'S' && canAdd;
  const allowBull = multiplier === 'S' && canAdd;

  const [gridWidth, setGridWidth] = useState(0);
  const numBtnWidth = gridWidth > 0 ? (gridWidth - 3 * GRID_GAP) / 4 : 0;

  return (
    <View style={s.wrapper}>
      <View style={s.spacer} />
      {/* ── Sonder-Felder: Miss / 25 / Bull ───────────────────────────── */}
      <View style={s.specialRow}>
        <Pressable
          style={({ pressed }) => [s.specialBtn, s.missBtn, !allowMiss && s.disabled, pressed && allowMiss && s.pressed]}
          onPress={onMiss}
          disabled={!allowMiss}
        >
          <Text style={s.specialLabel}>0</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [s.specialBtn, s.bull25Btn, !allow25 && s.disabled, pressed && allow25 && s.pressed]}
          onPress={on25}
          disabled={!allow25}
        >
          <Text style={[s.specialLabel, s.bull25Label]}>Single Bull</Text>
          <Text style={s.specialSub}>25</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [s.specialBtn, s.bullBtn, !allowBull && s.disabled, pressed && allowBull && s.pressed]}
          onPress={onBull}
          disabled={!allowBull}
        >
          <Text style={[s.specialLabel, s.bullLabel]}>Bull</Text>
          <Text style={s.specialSub}>50</Text>
        </Pressable>
      </View>

      {/* ── Zahlen 1–20  (4 Spalten × 5 Zeilen) ──────────────────────── */}
      <View style={s.grid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
        {NUMBERS.map((n) => (
          <Pressable
            key={n}
            style={({ pressed }) => [
              s.numBtn,
              numBtnWidth > 0 && { width: numBtnWidth },
              { backgroundColor: NUMBER_BOX_COLORS[n] },
              !canAdd && s.disabled,
              pressed && canAdd && s.pressed,
            ]}
            onPress={() => onNumber(n)}
            disabled={!canAdd}
          >
            <Text style={s.numText} allowFontScaling={false}>{n}</Text>
          </Pressable>
        ))}
      </View>

      {/* ── Multiplier + History in one row ───────────────────────────── */}
      <View style={s.controlRow}>
        {/* Double + Triple: flex 3 = 75% */}
        <View style={s.modifierGroup}>
          {MULTIPLIERS.map((opt) => {
            const active = multiplier === opt.key;
            return (
              <Pressable
                key={opt.key}
                style={[s.multBtn, active && s.multBtnActive]}
                onPress={() => onMultiplierChange(opt.key)}
              >
                <Text style={[s.multLetter, active && s.multLetterActive]}>{opt.label}</Text>
                <Text style={[s.multSub, active && s.multSubActive]}>{opt.sub}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Undo + Redo: flex 1 = 25% */}
        <View style={s.historyGroup}>
          <Pressable
            style={[s.actionBtn, !canDelete && s.disabled]}
            onPress={onDelete}
            disabled={!canDelete}
          >
            <Text style={s.actionIcon}>↺</Text>
            <Text style={s.actionLabel}>Undo</Text>
          </Pressable>
          <Pressable
            style={[s.actionBtn, !canUndo && s.disabled]}
            onPress={onUndo}
            disabled={!canUndo}
          >
            <Text style={s.actionIcon}>↻</Text>
            <Text style={s.actionLabel}>Redo</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    flex: 1,
    gap: 5,
  },
  spacer: {
    flex: 1,
  },

  // Multiplikator + History combined row
  controlRow: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'stretch',
  },
  modifierGroup: {
    flex: 3,
    flexDirection: 'row',
    gap: 5,
  },
  historyGroup: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  multBtn: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: R.lg,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 2,
  },
  multBtnActive: {
    backgroundColor: C.deep,
    borderColor: C.accent,
  },
  multLetter: {
    fontSize: 16,
    fontWeight: '900',
    color: C.textSub,
    lineHeight: 20,
  },
  multLetterActive: {
    color: C.textMain,
  },
  multSub: {
    fontSize: 10,
    fontWeight: '700',
    color: C.textDim,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  multSubActive: {
    color: C.textSub,
  },

  // Zahlen-Grid 1–20 (4 Spalten)
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  numBtn: {
    width: '23.2%',
    height: 36,
    backgroundColor: C.surface,
    borderRadius: R.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  numText: {
    fontSize: 16,
    fontWeight: '800',
    color: C.textMain,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },

  // Spezial-Felder
  specialRow: {
    flexDirection: 'row',
    gap: 5,
  },
  specialBtn: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: R.md,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 1.5,
    borderColor: C.border,
  },
  bullBtn: {
    borderColor: C.accent,
  },
  bull25Btn: {
    borderColor: C.success,
  },
  missBtn: {
    borderColor: 'rgba(255, 255, 255, 0.7)',
  },
  specialLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: C.textMain,
  },
  bullLabel: {
    color: C.textMain,
  },
  bull25Label: {
    color: C.textMain,
  },
  specialSub: {
    fontSize: 11,
    color: C.textMain,
    fontWeight: '600',
  },

  // Aktions-Leiste
  actionRow: {
    flexDirection: 'row',
    gap: 5,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: R.md,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: C.border,
  },
  actionIcon: {
    fontSize: 16,
    color: C.textMain,
  },
  actionLabel: {
    fontSize: 10,
    color: C.textSub,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Zustände
  disabled: {
    opacity: 0.25,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
});
