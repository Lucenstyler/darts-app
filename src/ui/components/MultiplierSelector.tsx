import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Multiplier } from '../../game/types';
import { C, R } from '../theme';

interface Props {
  value: Multiplier;
  onChange: (m: Multiplier) => void;
}

const OPTIONS: { key: Multiplier; label: string; sub: string }[] = [
  { key: 'S', label: 'S', sub: 'Single' },
  { key: 'D', label: 'D', sub: 'Double' },
  { key: 'T', label: 'T', sub: 'Triple' },
];

export default function MultiplierSelector({ value, onChange }: Props) {
  return (
    <View style={s.row}>
      {OPTIONS.map((opt) => {
        const active = value === opt.key;
        return (
          <Pressable
            key={opt.key}
            style={[s.btn, active && s.btnActive]}
            onPress={() => onChange(opt.key)}
          >
            <Text style={[s.letter, active && s.letterActive]}>{opt.label}</Text>
            <Text style={[s.sub, active && s.subActive]}>{opt.sub}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  btn: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: R.lg,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 2,
  },
  btnActive: {
    backgroundColor: C.deep,
    borderColor: C.accent,
  },
  letter: {
    fontSize: 22,
    fontWeight: '900',
    color: C.textSub,
    lineHeight: 26,
  },
  letterActive: {
    color: C.textMain,
  },
  sub: {
    fontSize: 10,
    fontWeight: '700',
    color: C.textDim,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  subActive: {
    color: C.textSub,
  },
});
