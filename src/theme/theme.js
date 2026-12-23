import { createTheme } from "@mui/material/styles";

export const buildTheme = (mode) =>
  createTheme({
    palette: {
      mode,
      primary: {
        main: mode === "light" ? "#0f766e" : "#2dd4bf",
      },
      secondary: {
        main: mode === "light" ? "#2563eb" : "#60a5fa",
      },
      background: {
        default: mode === "light" ? "#f4f7f9" : "#0b1120",
        paper: mode === "light" ? "#ffffff" : "#111827",
      },
    },
    shape: {
      borderRadius: 14,
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h5: { fontWeight: 700 },
      h6: { fontWeight: 600 },
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            border:
              mode === "light"
                ? "1px solid rgba(15, 23, 42, 0.08)"
                : "1px solid rgba(148, 163, 184, 0.14)",
            boxShadow:
              mode === "light"
                ? "0 4px 20px rgba(15, 23, 42, 0.04)"
                : "0 6px 24px rgba(0, 0, 0, 0.28)",
          },
        },
      },
    },
  });
