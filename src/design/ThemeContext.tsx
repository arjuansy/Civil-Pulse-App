import React, { createContext, useContext, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { DarkColors, LightColors, ThemeColors } from "./tokens";

export type ThemePreference = "system" | "light" | "dark";

interface ThemeContextValue {
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
  isDark: boolean;
  colors: ThemeColors;
}

const ThemeContext = createContext<ThemeContextValue>({
  preference: "system",
  setPreference: () => {},
  isDark: false,
  colors: LightColors,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>("system");

  const value = useMemo<ThemeContextValue>(() => {
    const isDark =
      preference === "dark" || (preference === "system" && systemScheme === "dark");
    return {
      preference,
      setPreference,
      isDark,
      colors: isDark ? DarkColors : LightColors,
    };
  }, [preference, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
