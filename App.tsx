// App.tsx
// This is the entry point — the very first file React Native loads.
// Its only job is to set up the navigation container and define the three tabs.
// Think of it as the "shell" that holds all three screens together.

import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';

import { theme } from './src/theme';
import CaloriesScreen from './src/screens/CaloriesScreen';
import WorkoutScreen from './src/screens/WorkoutScreen';
import ProgressScreen from './src/screens/ProgressScreen';

// The Tab object knows how to render a bottom tab bar and swap screens.
const Tab = createBottomTabNavigator();

export default function App() {
  return (
    // NavigationContainer is the outermost wrapper — it tracks which screen
    // is currently active, similar to how a browser tracks the current URL.
    <NavigationContainer>
      <StatusBar style="light" />
      <Tab.Navigator
        screenOptions={{
          // Global styles applied to every tab
          headerStyle: { backgroundColor: theme.bg, borderBottomWidth: 2, borderBottomColor: theme.accent },
          headerTintColor: theme.accent,
          headerTitleStyle: { fontWeight: '900', letterSpacing: 4, fontSize: 20 },
          tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
          tabBarActiveTintColor: theme.accent,
          tabBarInactiveTintColor: theme.muted,
          tabBarLabelStyle: { fontWeight: '700', letterSpacing: 1, fontSize: 10 },
        }}
      >
        <Tab.Screen
          name="Calories"
          component={CaloriesScreen}
          options={{
            headerTitle: 'FORGE.',
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🔥</Text>,
          }}
        />
        <Tab.Screen
          name="Workout"
          component={WorkoutScreen}
          options={{
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>💪</Text>,
          }}
        />
        <Tab.Screen
          name="Progress"
          component={ProgressScreen}
          options={{
            tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📈</Text>,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
