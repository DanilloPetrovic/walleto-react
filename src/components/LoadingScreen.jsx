import React from "react";
import {
  Box,
  Avatar,
  Typography,
  LinearProgress,
  alpha,
  useTheme,
} from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";

export default function LoadingScreen({
  message = "Učitavanje finansija...",
  fullScreen = true,
}) {
  const theme = useTheme();

  return (
    <Box
      sx={{
        minHeight: fullScreen ? "100vh" : 260,
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 3,
        bgcolor: fullScreen ? "background.default" : "transparent",
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 320,
          p: 3.5,
          borderRadius: 4,
          textAlign: "center",
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          boxShadow:
            theme.palette.mode === "light"
              ? "0 18px 40px -18px rgba(15, 23, 42, 0.16)"
              : "0 20px 48px -18px rgba(0, 0, 0, 0.65)",
        }}
      >
        <Box
          sx={{
            position: "relative",
            display: "inline-flex",
            mb: 2,
            "&::after": {
              content: '""',
              position: "absolute",
              inset: -6,
              borderRadius: "50%",
              border: `2px solid ${alpha(theme.palette.primary.main, 0.25)}`,
              borderTopColor: theme.palette.primary.main,
              animation: "walletoSpin 1s linear infinite",
            },
            "@keyframes walletoSpin": {
              "0%": { transform: "rotate(0deg)" },
              "100%": { transform: "rotate(360deg)" },
            },
          }}
        >
          <Avatar
            sx={{
              width: 58,
              height: 58,
              background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
              color: "#ffffff",
            }}
          >
            <AccountBalanceWalletIcon fontSize="medium" />
          </Avatar>
        </Box>

        <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
          Walleto
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          {message}
        </Typography>

        <LinearProgress
          sx={{
            height: 6,
            borderRadius: 999,
            bgcolor: alpha(theme.palette.primary.main, 0.14),
            "& .MuiLinearProgress-bar": {
              borderRadius: 999,
              background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            },
          }}
        />
      </Box>
    </Box>
  );
}
