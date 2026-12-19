# React, Web & Expo Native Patterns

Consolidated from `vercel-labs/agent-skills` (`composition-patterns`, `react-best-practices`, `react-view-transitions`) and `expo/skills` (`expo-design-system`, `expo-native-ui`, `expo-animation`).

## 1. React & Component Composition
- **Compound & Composable Components:** Prefer composable children/slots over giant prop-driven monoliths with dozens of boolean flags.
- **State Colocation:** Keep UI state as close as possible to where it is used; lift only when siblings genuinely share it.
- **Predictable Styling:** Avoid conflicting CSS selector specificities; keep utility classes or design tokens consistent.
- **View Transitions:** Use smooth, purposeful transitions for route/state changes without blocking user input.

## 2. Expo / React Native UI
- **Platform Conventions:** Respect native navigation patterns, safe areas (`SafeAreaView` / insets), and touch targets (minimum 44×44pt).
- **Design System Parity:** Share semantic color/spacing tokens while adapting controls (sheets, pickers, headers) to feel native on iOS and Android.
- **Animations:** Run animations on the native/UI thread (e.g., Reanimated) for 60fps gestures and transitions; avoid heavy JS-thread layout thrashing.
