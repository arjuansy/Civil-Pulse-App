module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  testMatch: ["**/__tests__/**/*.test.[jt]s?(x)"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|lucide-react-native)",
  ],
  collectCoverageFrom: [
    "src/geo/**/*.{ts,tsx}",
    "src/domain/**/*.{ts,tsx}",
    "src/services/**/*.{ts,tsx}",
    "src/store/**/*.{ts,tsx}",
    "src/components/BottomNavBar.tsx",
    "src/components/AdminBottomNavBar.tsx",
    "src/components/AdminReportModerationModal.tsx",
    "src/components/NewReportModal.tsx",
    "src/screens/AlertsScreen.tsx",
    "src/screens/AdminLoginScreen.tsx",
    "src/screens/AdminDashboardScreen.tsx",
    "src/screens/AdminReportsScreen.tsx",
    "src/screens/AdminAlertsScreen.tsx",
    "src/screens/VaultProfileScreen.tsx",
  ],
};
