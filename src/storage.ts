// storage.ts
// All data for the app is stored on the user's phone using AsyncStorage.
// This is the mobile equivalent of the browser's localStorage that the
// original HTML file used. "Async" means the phone reads/writes the data
// in the background so the UI never freezes while saving.

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'forge_state';

export interface FoodEntry {
  id: number;
  name: string;
  cals: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface SetEntry {
  reps: number;
  weight: number;
}

export interface ExerciseEntry {
  name: string;
  sets: SetEntry[];
}

export interface WorkoutSession {
  date: string;      // "YYYY-MM-DD"
  split: string;
  exercises: ExerciseEntry[];
}

export interface CalorieHistoryEntry {
  date: string;
  cals: number;
}

export interface AppState {
  calorieTarget: number;
  macroGoals: { protein: number; carbs: number; fat: number };
  foods: FoodEntry[];
  splits: Record<string, ExerciseEntry[]>;
  workoutHistory: WorkoutSession[];
  calorieHistory: CalorieHistoryEntry[];
  currentSplit: string | null;
  currentExercises: ExerciseEntry[];
}

export const defaultState: AppState = {
  calorieTarget: 2500,
  macroGoals: { protein: 150, carbs: 250, fat: 80 },
  foods: [],
  splits: {},
  workoutHistory: [],
  calorieHistory: [],
  currentSplit: null,
  currentExercises: [],
};

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return { ...defaultState, ...JSON.parse(raw) };
  } catch (_) {}
  return defaultState;
}

export async function saveState(state: AppState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}
