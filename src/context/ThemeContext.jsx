import React, { useState, useEffect, useCallback } from "react";
import { ThemeContext } from "../hooks/useTheme";

function getInitialTheme() {
  if (typeof window === "undefined") return "dark";
  try {
    const saved =
      localStorage.getItem("portfolio-theme") ||
      localStorage.getItem("nithwin_theme");
    if (saved === "light" || saved === "dark") return saved;
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: light)").matches
    ) {
      return "light";
    }
  } catch {
    // Ignore storage access errors
  }
  return "dark";
}

function persistTheme(nextTheme) {
  document.documentElement.setAttribute("data-theme", nextTheme);
  try {
    localStorage.setItem("portfolio-theme", nextTheme);
    localStorage.setItem("nithwin_theme", nextTheme);
  } catch {
    // Ignore storage access errors
  }
}

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    persistTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(
    (e) => {
      const nextTheme = theme === "dark" ? "light" : "dark";
      const applyTheme = () => {
        setTheme(nextTheme);
        persistTheme(nextTheme);
      };

      if (
        !document.startViewTransition ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        applyTheme();
        return;
      }

      const btn = document.getElementById("theme-toggle");
      const rect = btn?.getBoundingClientRect();
      const x =
        e?.clientX ??
        (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
      const y =
        e?.clientY ??
        (rect ? rect.top + rect.height / 2 : window.innerHeight / 2);

      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = document.startViewTransition(() => {
        applyTheme();
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 650,
              easing: "cubic-bezier(0.2, 0, 0, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {
          applyTheme();
        });
    },
    [theme]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === "dark",
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
