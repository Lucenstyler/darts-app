import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Dart, Multiplier } from '../../game/types';
import ScorePad from './ScorePad';

interface Props {
  darts: Dart[];
  onDartsChange: (darts: Dart[]) => void;
  onConfirm: (darts: Dart[]) => void;
  canRestore: boolean;
  onRestore: () => void;
  canDelete: boolean;
  onDeleteDart: () => void;
  disabled?: boolean;
}

export default function DartPad({
  darts,
  onDartsChange,
  onConfirm,
  canRestore,
  onRestore,
  canDelete,
  onDeleteDart,
  disabled,
}: Props) {
  const [multiplier, setMultiplier] = useState<Multiplier>('S');

  const canAdd = darts.length < 3 && !disabled;

  function addDart(dart: Dart) {
    if (!canAdd) return;
    const next = [...darts, dart];
    setMultiplier('S');
    if (next.length === 3) {
      onConfirm(next);
    } else {
      onDartsChange(next);
    }
  }

  function handleNumber(n: number) { addDart({ value: n, multiplier }); }
  function handleMiss()             { addDart({ value: 0,  multiplier: 'S' }); }
  function handle25()               { addDart({ value: 25, multiplier: 'S' }); }
  function handleBull()             { addDart({ value: 25, multiplier: 'D' }); }

  function handleMultiplierChange(m: Multiplier) {
    setMultiplier(prev => prev === m ? 'S' : m);
  }

  function handleDelete() {
    setMultiplier('S');
    onDeleteDart();
  }

  function handleRestore() {
    setMultiplier('S');
    onRestore();
  }

  return (
    <View style={s.wrapper}>
      <ScorePad
        multiplier={multiplier}
        onMultiplierChange={handleMultiplierChange}
        canAdd={canAdd}
        canDelete={canDelete}
        canUndo={canRestore}
        onNumber={handleNumber}
        onMiss={handleMiss}
        on25={handle25}
        onBull={handleBull}
        onDelete={handleDelete}
        onUndo={handleRestore}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
});
