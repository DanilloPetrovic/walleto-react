import { createTheme, alpha } from "@mui/material/styles";

export const buildTheme = (mode) => {
  const isLight = mode === "light";
  const primaryMain = isLight ? "#0d9488" : "#2dd4bf";
  const secondaryMain = isLight ? "#1d4ed8" : "#60a5fa";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: primaryMain,
        light: isLight ? "#ccfbf1" : "#134e4a",
        dark: isLight ? "#0f766e" : "#5eead4",
      },
      secondary: {
        main: secondaryMain,
      },
      background: {
        default: isLight ? "#f1f5f9" : "#070d19",
        paper: isLight ? "#ffffff" : "#0f172a",
      },
      divider: isLight ? "rgba(15, 23, 42, 0.08)" : "rgba(148, 163, 184, 0.14)",
    },
    shape: {
      borderRadius: 16,
    },
    typography: {
      fontFamily:
        '"Inter", "Plus Jakarta Sans", "Roboto", "Helvetica", "Arial", sans-serif',
      h5: { fontWeight: 800, letterSpacing: "-0.02em" },
      h6: { fontWeight: 700, letterSpacing: "-0.015em" },
      subtitle1: { fontWeight: 700 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundImage: isLight
              ? "radial-gradient(at 0% 0%, rgba(13, 148, 136, 0.08) 0px, transparent 50%), radial-gradient(at 100% 0%, rgba(29, 78, 216, 0.06) 0px, transparent 50%)"
              : "radial-gradient(at 0% 0%, rgba(45, 212, 191, 0.11) 0px, transparent 48%), radial-gradient(at 100% 0%, rgba(96, 165, 250, 0.08) 0px, transparent 48%)",
            backgroundAttachment: "fixed",
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 18,
            border: isLight
              ? "1px solid rgba(15, 23, 42, 0.07)"
              : "1px solid rgba(148, 163, 184, 0.14)",
            backgroundImage: "none",
            boxShadow: isLight
              ? "0 10px 30px -12px rgba(15, 23, 42, 0.08)"
              : "0 14px 34px -14px rgba(0, 0, 0, 0.55)",
            transition:
              "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            paddingInline: 16,
          },
          contained: {
            boxShadow: "none",
            "&:hover": {
              boxShadow: `0 8px 20px -6px ${alpha(primaryMain, 0.55)}`,
            },
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundImage: "none",
            borderRight: isLight
              ? "1px solid rgba(15, 23, 42, 0.07)"
              : "1px solid rgba(148, 163, 184, 0.14)",
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            "&:hover": {
              backgroundColor: isLight
                ? "rgba(13, 148, 136, 0.04)"
                : "rgba(45, 212, 191, 0.06)",
            },
          },
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            padding: 2,
            backgroundColor: isLight
              ? "rgba(15, 23, 42, 0.04)"
              : "rgba(148, 163, 184, 0.08)",
            "& .MuiToggleButton-root": {
              border: 0,
              borderRadius: 10,
              paddingInline: 10,
              "&.Mui-selected": {
                backgroundColor: isLight ? "#ffffff" : "#1e293b",
                color: primaryMain,
                fontWeight: 700,
                boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              },
            },
          },
        },
      },
    },
  });
};
