// WorkoutScreen.tsx
// This screen handles creating workout splits (e.g. "Push", "Pull", "Legs"),
// adding exercises to them, logging sets/reps/weight, and saving the session.

import React, { useState, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { theme } from '../theme';
import { loadState, saveState, AppState, ExerciseEntry, defaultState } from '../storage';

export default function WorkoutScreen() {
  const [appState, setAppState] = useState<AppState>(defaultState);
  const [splitNameInput, setSplitNameInput] = useState('');
  const [selectedSplit, setSelectedSplit] = useState<string | null>(null);
  const [exercises, setExercises] = useState<ExerciseEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadState().then(s => {
        setAppState(s);
        // Restore the last active split if there is one
        if (s.currentSplit) {
          setSelectedSplit(s.currentSplit);
          setExercises(JSON.parse(JSON.stringify(s.currentExercises)));
        }
      });
    }, [])
  );

  async function handleAddSplit() {
    const name = splitNameInput.trim();
    if (!name) return;
    if (!appState.splits[name]) {
      const updated = { ...appState, splits: { ...appState.splits, [name]: [] } };
      setAppState(updated);
      await saveState(updated);
    }
    setSelectedSplit(name);
    setExercises(appState.splits[name] ? JSON.parse(JSON.stringify(appState.splits[name])) : []);
    setSplitNameInput('');
  }

  function handleSelectSplit(name: string) {
    setSelectedSplit(name);
    setExercises(JSON.parse(JSON.stringify(appState.splits[name] || [])));
  }

  function addExercise() {
    setExercises(prev => [...prev, { name: '', sets: [{ reps: 0, weight: 0 }] }]);
  }

  function addSet(exIdx: number) {
    setExercises(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[exIdx].sets.push({ reps: 0, weight: 0 });
      return updated;
    });
  }

  function updateExerciseName(exIdx: number, name: string) {
    setExercises(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[exIdx].name = name;
      return updated;
    });
  }

  function updateSet(exIdx: number, setIdx: number, field: 'reps' | 'weight', value: string) {
    setExercises(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[exIdx].sets[setIdx][field] = parseFloat(value) || 0;
      return updated;
    });
  }

  function removeExercise(exIdx: number) {
    setExercises(prev => prev.filter((_, i) => i !== exIdx));
  }

  function removeSet(exIdx: number, setIdx: number) {
    setExercises(prev => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated[exIdx].sets = updated[exIdx].sets.filter((_: any, i: number) => i !== setIdx);
      return updated;
    });
  }

  async function handleSaveWorkout() {
    if (!selectedSplit) {
      Alert.alert('No split selected', 'Select or create a split first.');
      return;
    }
    const todayStr = new Date().toISOString().split('T')[0];
    const newSession = {
      date: todayStr,
      split: selectedSplit,
      exercises: JSON.parse(JSON.stringify(exercises)),
    };
    const updated: AppState = {
      ...appState,
      splits: { ...appState.splits, [selectedSplit]: exercises },
      workoutHistory: [...appState.workoutHistory, newSession],
      currentSplit: selectedSplit,
      currentExercises: exercises,
    };
    setAppState(updated);
    await saveState(updated);
    Alert.alert('Saved!', 'Workout saved successfully 💪');
  }

  const splitNames = Object.keys(appState.splits);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 60 }}>

        <Text style={styles.sectionTitle}>Workout Log</Text>

        {/* ── Create new split ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Split</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input} placeholder="New split name (e.g. Push)"
              placeholderTextColor={theme.muted}
              value={splitNameInput} onChangeText={setSplitNameInput}
            />
            <TouchableOpacity style={styles.btn} onPress={handleAddSplit}>
              <Text style={styles.btnText}>+ ADD</Text>
            </TouchableOpacity>
          </View>

          {/* Split selector buttons */}
          {splitNames.length > 0 && (
            <View style={styles.splitBtnRow}>
              {splitNames.map(name => (
                <TouchableOpacity
                  key={name}
                  style={[styles.splitBtn, selectedSplit === name && styles.splitBtnActive]}
                  onPress={() => handleSelectSplit(name)}
                >
                  <Text style={[styles.splitBtnText, selectedSplit === name && { color: theme.accent }]}>
                    {name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* ── Exercises ── */}
        {selectedSplit ? (
          <>
            {exercises.length === 0 ? (
              <Text style={styles.emptyMsg}>NO EXERCISES YET — HIT + ADD EXERCISE</Text>
            ) : (
              exercises.map((ex, i) => (
                <View key={i} style={styles.exerciseCard}>
                  <View style={styles.exNameRow}>
                    <TextInput
                      style={[styles.input, { flex: 1, fontWeight: '700', letterSpacing: 1 }]}
                      placeholder="Exercise name"
                      placeholderTextColor={theme.muted}
                      value={ex.name}
                      onChangeText={v => updateExerciseName(i, v)}
                    />
                    <TouchableOpacity style={[styles.btn, styles.btnRed]} onPress={() => removeExercise(i)}>
                      <Text style={styles.btnText}>Remove</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Set header row */}
                  <View style={styles.setHeader}>
                    <Text style={[styles.setHeaderCell, { flex: 0.3 }]}>#</Text>
                    <Text style={styles.setHeaderCell}>Reps</Text>
                    <Text style={styles.setHeaderCell}>Weight</Text>
                    <View style={{ width: 30 }} />
                  </View>

                  {/* Set rows */}
                  {ex.sets.map((s, j) => (
                    <View key={j} style={styles.setRow}>
                      <Text style={[styles.setNum, { flex: 0.3 }]}>{j + 1}</Text>
                      <TextInput
                        style={[styles.input, styles.setInput]}
                        placeholder="Reps" placeholderTextColor={theme.muted}
                        keyboardType="numeric"
                        value={s.reps ? String(s.reps) : ''}
                        onChangeText={v => updateSet(i, j, 'reps', v)}
                      />
                      <TextInput
                        style={[styles.input, styles.setInput]}
                        placeholder="Weight" placeholderTextColor={theme.muted}
                        keyboardType="numeric"
                        value={s.weight ? String(s.weight) : ''}
                        onChangeText={v => updateSet(i, j, 'weight', v)}
                      />
                      <TouchableOpacity onPress={() => removeSet(i, j)} style={{ paddingLeft: 6 }}>
                        <Text style={{ color: theme.muted, fontSize: 16 }}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}

                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: theme.surface2, borderWidth: 1, borderColor: theme.accent, marginTop: 10, alignSelf: 'flex-start' }]}
                    onPress={() => addSet(i)}
                  >
                    <Text style={[styles.btnText, { color: theme.accent }]}>+ Set</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}

            <TouchableOpacity style={[styles.btn, { marginBottom: 12 }]} onPress={addExercise}>
              <Text style={styles.btnText}>+ Add Exercise</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.btn, styles.btnRed]} onPress={handleSaveWorkout}>
              <Text style={styles.btnText}>Save Workout</Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={styles.emptyMsg}>SELECT OR CREATE A SPLIT TO START</Text>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.bg, padding: 16 },
  sectionTitle: {
    fontSize: 22, fontWeight: '900', letterSpacing: 3, textTransform: 'uppercase',
    color: theme.text, borderLeftWidth: 4, borderLeftColor: theme.accent,
    paddingLeft: 14, marginBottom: 20,
  },
  card: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
    padding: 20, marginBottom: 16,
  },
  cardTitle: {
    fontSize: 11, letterSpacing: 3, textTransform: 'uppercase',
    color: theme.muted, marginBottom: 12, fontFamily: 'monospace',
  },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1, backgroundColor: theme.surface2, borderWidth: 1, borderColor: theme.border,
    color: theme.text, fontFamily: 'monospace', fontSize: 13, padding: 10,
  },
  btn: { backgroundColor: theme.accent, paddingHorizontal: 16, paddingVertical: 10 },
  btnText: { color: '#000', fontWeight: '700', letterSpacing: 2, fontSize: 12 },
  btnRed: { backgroundColor: theme.accent2 },
  splitBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  splitBtn: {
    borderWidth: 1, borderColor: theme.border,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  splitBtnActive: { borderColor: theme.accent },
  splitBtnText: { color: theme.muted, fontWeight: '700', letterSpacing: 1, fontSize: 12 },
  emptyMsg: {
    color: theme.muted, fontSize: 12, textAlign: 'center',
    padding: 32, letterSpacing: 2, fontFamily: 'monospace',
  },
  exerciseCard: {
    backgroundColor: theme.surface2, borderWidth: 1, borderColor: theme.border,
    padding: 16, marginBottom: 12,
  },
  exNameRow: { flexDirection: 'row', gap: 10, marginBottom: 12, alignItems: 'center' },
  setHeader: { flexDirection: 'row', marginBottom: 4 },
  setHeaderCell: {
    flex: 1, color: theme.muted, letterSpacing: 2, textTransform: 'uppercase',
    fontSize: 11, fontFamily: 'monospace', paddingHorizontal: 4,
  },
  setRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  setNum: { color: theme.muted, fontFamily: 'monospace', fontSize: 12, paddingHorizontal: 4 },
  setInput: { flex: 1, marginHorizontal: 4, padding: 6, fontSize: 13 },
});
