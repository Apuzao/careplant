import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, SegmentedButtons, TextInput } from 'react-native-paper';

export type TempUnit = 'metric' | 'imperial';

export default function WeatherConfig({ onSet, onUnitChange, unit }: { onSet: (temp: number) => void, onUnitChange: (unit: TempUnit) => void, unit: TempUnit }) {
  const [input, setInput] = useState('15');
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Notify me when temperature goes below:</Text>
      <TextInput
        mode="outlined"
        style={styles.input}
        keyboardType="numeric"
        value={input}
        onChangeText={setInput}
        right={<TextInput.Affix text={unit === 'metric' ? '°C' : '°F'} />}
      />
      <SegmentedButtons
        value={unit}
        onValueChange={onUnitChange}
        buttons={[
          { value: 'metric', label: '°C' },
          { value: 'imperial', label: '°F' },
        ]}
        style={styles.segment}
      />
      <Button mode="contained" onPress={() => onSet(Number(input))} style={styles.button}>
        Set
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 12,
  },
  label: { fontSize: 16, alignSelf: 'flex-start', marginBottom: 4 },
  input: { width: '100%', maxWidth: 200, backgroundColor: 'white' },
  button: { alignSelf: 'center', marginTop: 8, width: 120 },
  segment: { marginTop: 8, alignSelf: 'center' },
});
