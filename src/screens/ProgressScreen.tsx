// ProgressScreen.tsx
// Shows charts and a table summarizing the user's workout and calorie history.
// Charts are powered by react-native-chart-kit, which draws onto a Canvas
// (the same technology browsers use) but works inside a native mobile view.

import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Dimensions,
} from 'react-native';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';

import { theme } from '../theme';
import { loadState, AppState, defaultState, ExerciseEntry, SetEntry } from '../storage';

const SCREEN_W = Dimensions.get('window').width - 32; // full width minus padding

// ─── Math helpers (same formulas as the original HTML) ───────────────────────
function calcVolume(sets: SetEntry[]): number {
  return sets.reduce((s, set) => s + set.reps * set.weight, 0);
}
function calcORM(sets: SetEntry[]): number {
  // Epley formula: weight × (1 + reps/30)
  const best = sets.reduce((b, s) => {
    const orm = s.weight * (1 + s.reps / 30);
    return orm > b ? orm : b;
  }, 0);
  return Math.round(best);
}

// ─── Chart config shared across all charts ───────────────────────────────────
const chartConfig = {
  backgroundGradientFrom: theme.surface,
  backgroundGradientTo: theme.surface,
  color: (opacity = 1) => `rgba(232, 255, 58, ${opacity})`,  // accent yellow
  labelColor: () => theme.muted,
  strokeWidth: 2,
  propsForBackgroundLines: { stroke: theme.surface2 },
};

export default function ProgressScreen() {
  const [appState, setAppState] = useState<AppState>(defaultState);
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadState().then(s => {
        setAppState(s);
        // Auto-select the first exercise when the page loads
        const exercises = getUniqueExercises(s);
        if (exercises.length > 0 && !selectedExercise) {
          setSelectedExercise(exercises[0]);
        }
      });
    }, [])
  );

  function getUniqueExercises(s: AppState): string[] {
    return [...new Set(
      s.workoutHistory.flatMap(w => w.exercises.map(e => e.name.trim())).filter(Boolean)
    )];
  }

  function getExerciseHistory(name: string) {
    return appState.workoutHistory
      .map(w => {
        const ex = w.exercises.find(e => e.name.trim() === name);
        return ex ? { date: w.date, sets: ex.sets } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a!.date.localeCompare(b!.date)) as { date: string; sets: SetEntry[] }[];
  }

  const exercises = getUniqueExercises(appState);

  // ── Volume chart data ──
  const volumeHistory = selectedExercise ? getExerciseHistory(selectedExercise) : [];
  const volumeData = {
    labels: volumeHistory.map(h => h.date.slice(5)),   // "MM-DD"
    datasets: [{ data: volumeHistory.map(h => calcVolume(h.sets)) }],
  };

  // ── 1RM chart data ──
  const ormData = {
    labels: volumeHistory.map(h => h.date.slice(5)),
    datasets: [{ data: volumeHistory.map(h => calcORM(h.sets)) }],
  };

  // ── Calorie history (last 7 days) ──
  const last7: { date: string; cals: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const str = d.toISOString().split('T')[0];
    const entry = appState.calorieHistory.find(h => h.date === str);
    last7.push({ date: str.slice(5), cals: entry ? entry.cals : 0 });
  }
  const calData = {
    labels: last7.map(d => d.date),
    datasets: [{ data: last7.map(d => d.cals) }],
  };

  const hasWorkoutData = volumeHistory.length > 0;
  const hasCalData = last7.some(d => d.cals > 0);

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.sectionTitle}>Progress Overview</Text>

      {/* ── Exercise filter buttons ── */}
      {exercises.length === 0 ? (
        <Text style={styles.emptyMsg}>NO WORKOUT HISTORY YET</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
          <View style={styles.filterRow}>
            {exercises.map(ex => (
              <TouchableOpacity
                key={ex}
                style={[styles.filterBtn, selectedExercise === ex && styles.filterBtnActive]}
                onPress={() => setSelectedExercise(ex)}
              >
                <Text style={[styles.filterBtnText, selectedExercise === ex && { color: theme.accent }]}>
                  {ex}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}

      {/* ── Volume chart ── */}
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Volume Over Time (Sets × Reps × Weight)</Text>
        {hasWorkoutData ? (
          <LineChart
            data={volumeData.datasets[0].data.length > 0 ? volumeData : { labels: ['No data'], datasets: [{ data: [0] }] }}
            width={SCREEN_W}
            height={200}
            chartConfig={chartConfig}
            bezier
            style={{ marginLeft: -16 }}
          />
        ) : (
          <Text style={styles.emptyMsg}>Log workouts to see volume trends</Text>
        )}
      </View>

      {/* ── 1RM chart ── */}
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Estimated 1 Rep Max (Epley Formula)</Text>
        {hasWorkoutData ? (
          <BarChart
            data={ormData.datasets[0].data.length > 0 ? ormData : { labels: ['No data'], datasets: [{ data: [0] }] }}
            width={SCREEN_W}
            height={200}
            yAxisLabel=""
            yAxisSuffix=""
            chartConfig={{ ...chartConfig, color: (o = 1) => `rgba(255, 92, 58, ${o})` }}
            style={{ marginLeft: -16 }}
          />
        ) : (
          <Text style={styles.emptyMsg}>Log workouts to see 1RM estimates</Text>
        )}
      </View>

      {/* ── Calorie chart ── */}
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Calorie Intake — Last 7 Days</Text>
        {hasCalData ? (
          <BarChart
            data={calData}
            width={SCREEN_W}
            height={200}
            yAxisLabel=""
            yAxisSuffix=""
            chartConfig={{ ...chartConfig, color: (o = 1) => `rgba(58, 255, 160, ${o})` }}
            style={{ marginLeft: -16 }}
          />
        ) : (
          <Text style={styles.emptyMsg}>Log food to see calorie history</Text>
        )}
      </View>

      {/* ── Progressive overload table ── */}
      <View style={styles.chartCard}>
        <Text style={styles.cardTitle}>Progressive Overload Summary</Text>
        {exercises.length === 0 ? (
          <Text style={styles.emptyMsg}>No data yet</Text>
        ) : (
          <>
            {/* Table header */}
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2 }]}>Exercise</Text>
              <Text style={[styles.tableCell, styles.tableHeaderText]}>Best Vol</Text>
              <Text style={[styles.tableCell, styles.tableHeaderText]}>Best 1RM</Text>
              <Text style={[styles.tableCell, styles.tableHeaderText]}>Sessions</Text>
              <Text style={[styles.tableCell, styles.tableHeaderText]}>Trend</Text>
            </View>

            {exercises.map(ex => {
              const history = getExerciseHistory(ex);
              if (!history.length) return null;
              const volumes = history.map(h => calcVolume(h.sets));
              const orms = history.map(h => calcORM(h.sets));
              const bestVol = Math.max(...volumes);
              const bestORM = Math.max(...orms);
              const last = volumes[volumes.length - 1];
              const prev = volumes.length > 1 ? volumes[volumes.length - 2] : last;
              const trend = last > prev ? '▲' : last < prev ? '▼' : '—';
              const tColor = last > prev ? theme.green : last < prev ? theme.accent2 : theme.muted;
              return (
                <View key={ex} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { flex: 2, fontWeight: '700', color: theme.text }]}>{ex}</Text>
                  <Text style={[styles.tableCell, { color: theme.muted }]}>{bestVol.toLocaleString()}</Text>
                  <Text style={[styles.tableCell, { color: theme.muted }]}>{bestORM}</Text>
                  <Text style={[styles.tableCell, { color: theme.muted }]}>{history.length}</Text>
                  <Text style={[styles.tableCell, { color: tColor, fontSize: 18 }]}>{trend}</Text>
                </View>
              );
            })}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.bg, padding: 16 },
  sectionTitle: {
    fontSize: 22, fontWeight: '900', letterSpacing: 3, textTransform: 'uppercase',
    color: theme.text, borderLeftWidth: 4, borderLeftColor: theme.accent,
    paddingLeft: 14, marginBottom: 20,
  },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterBtn: { borderWidth: 1, borderColor: theme.border, paddingHorizontal: 14, paddingVertical: 6 },
  filterBtnActive: { borderColor: theme.accent },
  filterBtnText: { color: theme.muted, fontWeight: '700', letterSpacing: 1, fontSize: 12, textTransform: 'uppercase' },
  chartCard: {
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
    padding: 20, marginBottom: 16, overflow: 'hidden',
  },
  cardTitle: {
    fontSize: 11, letterSpacing: 2, textTransform: 'uppercase',
    color: theme.muted, marginBottom: 14, fontFamily: 'monospace',
  },
  emptyMsg: {
    color: theme.muted, fontSize: 12, textAlign: 'center',
    paddingVertical: 20, letterSpacing: 2, fontFamily: 'monospace',
  },
  tableRow: {
    flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.surface2,
    paddingVertical: 8,
  },
  tableHeader: { borderBottomColor: theme.border },
  tableHeaderText: { color: theme.muted, letterSpacing: 1, textTransform: 'uppercase' },
  tableCell: { flex: 1, fontFamily: 'monospace', fontSize: 11, paddingHorizontal: 4 },
});
