import React, { createContext, useContext, useState, useEffect } from "react";

const PreferencesContext = createContext(null);

export const PreferencesProvider = ({ children }) => {
  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem("walleto_theme") || "light",
  );
  const [displayCurrency, setDisplayCurrency] = useState(
    () => localStorage.getItem("walleto_currency") || "EUR",
  );

  useEffect(() => {
    localStorage.setItem("walleto_theme", themeMode);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem("walleto_currency", displayCurrency);
  }, [displayCurrency]);

  const toggleTheme = () =>
    setThemeMode((prev) => (prev === "light" ? "dark" : "light"));

  return (
    <PreferencesContext.Provider
      value={{
        themeMode,
        toggleTheme,
        displayCurrency,
        setDisplayCurrency,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};

export const usePreferences = () => useContext(PreferencesContext);
