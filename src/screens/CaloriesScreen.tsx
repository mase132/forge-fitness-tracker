// CaloriesScreen.tsx
// This screen handles everything calorie-related:
//   - The circular progress ring showing calories consumed vs. goal
//   - The three macro bars (protein, carbs, fat)
//   - The form to log a food item
//   - The scrollable list of logged foods

import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useFocusEffect } from '@react-navigation/native';

import { theme } from '../theme';
import { loadState, saveState, AppState, FoodEntry, defaultState } from '../storage';

// ─── Calorie Ring ────────────────────────────────────────────────────────────
// This replicates the SVG circle from the HTML file.
// The ring "fills" by animating the stroke-dashoffset — the same technique
// used in the original, just written in React Native's SVG syntax.
function CalorieRing({ pct }: { pct: number }) {
  const R = 42;
  const CIRC = 2 * Math.PI * R; // circumference of the circle
  const offset = CIRC - (CIRC * Math.min(pct, 100)) / 100;
  return (
    <View style={styles.ringWrap}>
      <Svg width={100} height={100} viewBox="0 0 100 100" style={{ transform: [{ rotate: '-90deg' }] }}>
        {/* Background (grey) ring */}
        <Circle cx="50" cy="50" r={R} fill="none" stroke={theme.border} strokeWidth={10} />
        {/* Foreground (yellow) ring — offset shrinks as pct increases */}
        <Circle
          cx="50" cy="50" r={R} fill="none"
          stroke={theme.accent} strokeWidth={10}
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
        />
      </Svg>
      <View style={styles.ringTextWrap}>
        <Text style={styles.ringPct}>{Math.min(Math.round(pct), 100)}%</Text>
        <Text style={styles.ringLabel}>consumed</Text>
      </View>
    </View>
  );
}

// ─── Macro Bar ───────────────────────────────────────────────────────────────
function MacroBar({ label, current, goal, color }: {
  label: string; current: number; goal: number; color: string;
}) {
  const pct = goal > 0 ? Math.min((current / goal) * 100, 100) : 0;
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={styles.macroLabelRow}>
        <Text style={[styles.macroName, { color }]}>{label}</Text>
        <Text style={styles.macroValue}>{current} / {goal}g</Text>
      </View>
      <View style={styles.barBg}>
        <View style={[styles.barFill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function CaloriesScreen() {
  // "state" holds all the app data. "setState" is how we update it and
  // trigger a re-render (the screen automatically redraws when state changes).
  const [appState, setAppState] = useState<AppState>(defaultState);

  // Form field values — kept separate from appState so typing in a box
  // doesn't save to storage on every keystroke.
  const [foodName, setFoodName] = useState('');
  const [foodCals, setFoodCals] = useState('');
  const [foodProtein, setFoodProtein] = useState('');
  const [foodCarbs, setFoodCarbs] = useState('');
  const [foodFat, setFoodFat] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [goalProtein, setGoalProtein] = useState('');
  const [goalCarbs, setGoalCarbs] = useState('');
  const [goalFat, setGoalFat] = useState('');

  // useFocusEffect runs whenever the user navigates TO this tab.
  // This keeps the data fresh if changes were made on another tab.
  useFocusEffect(
    useCallback(() => {
      loadState().then(setAppState);
    }, [])
  );

  // Derived values — recalculated from appState every render
  const totalCals = appState.foods.reduce((s, f) => s + f.cals, 0);
  const totalProtein = appState.foods.reduce((s, f) => s + f.protein, 0);
  const totalCarbs = appState.foods.reduce((s, f) => s + f.carbs, 0);
  const totalFat = appState.foods.reduce((s, f) => s + f.fat, 0);
  const pct = appState.calorieTarget > 0 ? (totalCals / appState.calorieTarget) * 100 : 0;

  async function handleAddFood() {
    const name = foodName.trim();
    const cals = parseFloat(foodCals) || 0;
    if (!name || !cals) {
      Alert.alert('Missing info', 'Food name and calories are required.');
      return;
    }
    const newFood: FoodEntry = {
      id: Date.now(),
      name,
      cals,
      protein: parseFloat(foodProtein) || 0,
      carbs: parseFloat(foodCarbs) || 0,
      fat: parseFloat(foodFat) || 0,
    };
    const todayStr = new Date().toISOString().split('T')[0];
    const newFoods = [...appState.foods, newFood];
    const totCals = newFoods.reduce((s, f) => s + f.cals, 0);
    const existingIdx = appState.calorieHistory.findIndex(h => h.date === todayStr);
    const newHistory = [...appState.calorieHistory];
    if (existingIdx >= 0) newHistory[existingIdx] = { date: todayStr, cals: totCals };
    else newHistory.push({ date: todayStr, cals: totCals });

    const updated = { ...appState, foods: newFoods, calorieHistory: newHistory };
    setAppState(updated);
    await saveState(updated);
    setFoodName(''); setFoodCals(''); setFoodProtein(''); setFoodCarbs(''); setFoodFat('');
  }

  async function handleRemoveFood(id: number) {
    const newFoods = appState.foods.filter(f => f.id !== id);
    const updated = { ...appState, foods: newFoods };
    setAppState(updated);
    await saveState(updated);
  }

  async function handleSetTarget() {
    const v = parseInt(targetInput);
    if (v > 0) {
      const updated = { ...appState, calorieTarget: v };
      setAppState(updated);
      await saveState(updated);
      setTargetInput('');
    }
  }

  async function handleSetMacroGoals() {
    const updated = {
      ...appState,
      macroGoals: {
        protein: parseInt(goalProtein) || appState.macroGoals.protein,
        carbs: parseInt(goalCarbs) || appState.macroGoals.carbs,
        fat: parseInt(goalFat) || appState.macroGoals.fat,
      },
    };
    setAppState(updated);
    await saveState(updated);
    setGoalProtein(''); setGoalCarbs(''); setGoalFat('');
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  }).toUpperCase();

  return (
    // KeyboardAvoidingView pushes the content up when the keyboard opens
    // so the input the user is typing into stays visible.
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Date badge */}
        <Text style={styles.dateBadge}>{today}</Text>

        {/* ── Calorie card ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Daily Calorie Target</Text>
          <View style={styles.row}>
            <Text style={styles.bigNum}>{totalCals} <Text style={styles.bigNumUnit}>kcal</Text></Text>
            <Text style={styles.ofGoal}>of <Text style={{ color: theme.text }}>{appState.calorieTarget}</Text> goal</Text>
          </View>
          <CalorieRing pct={pct} />
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input} placeholder="Set calorie goal"
              placeholderTextColor={theme.muted} keyboardType="numeric"
              value={targetInput} onChangeText={setTargetInput}
            />
            <TouchableOpacity style={styles.btn} onPress={handleSetTarget}>
              <Text style={styles.btnText}>Set</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Macros card ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Macronutrients</Text>
          <MacroBar label="Protein" current={totalProtein} goal={appState.macroGoals.protein} color={theme.accent} />
          <MacroBar label="Carbs" current={totalCarbs} goal={appState.macroGoals.carbs} color={theme.accent2} />
          <MacroBar label="Fat" current={totalFat} goal={appState.macroGoals.fat} color={theme.green} />
          <View style={[styles.inputRow, { flexWrap: 'wrap', gap: 6 }]}>
            <TextInput style={[styles.input, { minWidth: 90 }]} placeholder="Protein goal (g)"
              placeholderTextColor={theme.muted} keyboardType="numeric"
              value={goalProtein} onChangeText={setGoalProtein} />
            <TextInput style={[styles.input, { minWidth: 90 }]} placeholder="Carbs goal (g)"
              placeholderTextColor={theme.muted} keyboardType="numeric"
              value={goalCarbs} onChangeText={setGoalCarbs} />
            <TextInput style={[styles.input, { minWidth: 70 }]} placeholder="Fat goal (g)"
              placeholderTextColor={theme.muted} keyboardType="numeric"
              value={goalFat} onChangeText={setGoalFat} />
            <TouchableOpacity style={styles.btn} onPress={handleSetMacroGoals}>
              <Text style={styles.btnText}>Set</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Log food card ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Log Food</Text>
          <View style={[styles.inputRow, { flexWrap: 'wrap', gap: 6 }]}>
            <TextInput style={[styles.input, { flex: 2, minWidth: 150 }]}
              placeholder="Food name" placeholderTextColor={theme.muted}
              value={foodName} onChangeText={setFoodName} />
            <TextInput style={[styles.input, { minWidth: 70 }]} placeholder="kcal"
              placeholderTextColor={theme.muted} keyboardType="numeric"
              value={foodCals} onChangeText={setFoodCals} />
            <TextInput style={[styles.input, { minWidth: 80 }]} placeholder="Protein (g)"
              placeholderTextColor={theme.muted} keyboardType="numeric"
              value={foodProtein} onChangeText={setFoodProtein} />
            <TextInput style={[styles.input, { minWidth: 80 }]} placeholder="Carbs (g)"
              placeholderTextColor={theme.muted} keyboardType="numeric"
              value={foodCarbs} onChangeText={setFoodCarbs} />
            <TextInput style={[styles.input, { minWidth: 70 }]} placeholder="Fat (g)"
              placeholderTextColor={theme.muted} keyboardType="numeric"
              value={foodFat} onChangeText={setFoodFat} />
            <TouchableOpacity style={styles.btn} onPress={handleAddFood}>
              <Text style={styles.btnText}>+ ADD</Text>
            </TouchableOpacity>
          </View>

          {/* Food list */}
          {appState.foods.length === 0 ? (
            <Text style={styles.emptyMsg}>NO FOOD LOGGED YET</Text>
          ) : (
            appState.foods.map(f => (
              <View key={f.id} style={styles.foodItem}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.foodName}>{f.name}</Text>
                  <Text style={styles.foodMacros}>P: {f.protein}g · C: {f.carbs}g · F: {f.fat}g</Text>
                </View>
                <Text style={styles.foodCals}>{f.cals}</Text>
                <TouchableOpacity onPress={() => handleRemoveFood(f.id)}>
                  <Text style={{ color: theme.muted, fontSize: 18, paddingLeft: 8 }}>✕</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
// StyleSheet.create() is the React Native equivalent of CSS.
// Styles are plain JavaScript objects — no selectors or cascading.
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.bg, padding: 16 },
  dateBadge: {
    fontFamily: 'monospace', fontSize: 11, color: theme.muted,
    borderWidth: 1, borderColor: theme.border, padding: 6,
    alignSelf: 'flex-end', marginBottom: 16, letterSpacing: 1,
  },
  card: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
    padding: 20, marginBottom: 16,
  },
  cardTitle: {
    fontSize: 11, letterSpacing: 3, textTransform: 'uppercase',
    color: theme.muted, marginBottom: 12, fontFamily: 'monospace',
  },
  bigNum: { fontSize: 42, fontWeight: '900', color: theme.accent, lineHeight: 48 },
  bigNumUnit: { fontSize: 16, color: theme.muted, fontWeight: '400' },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 16, marginBottom: 12 },
  ofGoal: { fontSize: 13, color: theme.muted, marginBottom: 6 },
  ringWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: 16, height: 100 },
  ringTextWrap: { position: 'absolute', alignItems: 'center' },
  ringPct: { fontSize: 24, fontWeight: '900', color: theme.accent },
  ringLabel: { fontSize: 10, letterSpacing: 2, color: theme.muted, textTransform: 'uppercase' },
  macroLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  macroName: { fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', fontSize: 13 },
  macroValue: { color: theme.muted, fontFamily: 'monospace', fontSize: 12 },
  barBg: { backgroundColor: theme.border, height: 8, width: '100%' },
  barFill: { height: 8 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 8 },
  input: {
    flex: 1, backgroundColor: theme.surface2, borderWidth: 1, borderColor: theme.border,
    color: theme.text, fontFamily: 'monospace', fontSize: 13, padding: 10,
  },
  btn: { backgroundColor: theme.accent, paddingHorizontal: 16, paddingVertical: 10 },
  btnText: { color: '#000', fontWeight: '700', letterSpacing: 2, fontSize: 13 },
  emptyMsg: {
    color: theme.muted, fontSize: 12, textAlign: 'center',
    padding: 20, letterSpacing: 2, fontFamily: 'monospace',
  },
  foodItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border,
  },
  foodName: { color: theme.text, fontWeight: '700', fontSize: 14 },
  foodMacros: { color: theme.muted, fontFamily: 'monospace', fontSize: 11, marginTop: 2 },
  foodCals: { color: theme.accent, fontWeight: '700', fontSize: 16, marginRight: 8 },
});
