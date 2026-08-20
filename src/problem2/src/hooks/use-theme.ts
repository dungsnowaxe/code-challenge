import { createContext, use } from "react";

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "swap-form-theme";

export const ThemeContext = createContext<{
  theme: Theme;
  toggleTheme: () => void;
} | null>(null);

export function useTheme() {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
