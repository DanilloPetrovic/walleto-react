import React from "react";
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Box,
  alpha,
  useTheme,
} from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import TodayIcon from "@mui/icons-material/Today";
import DateRangeIcon from "@mui/icons-material/DateRange";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import { formatMoney } from "../utils/currency";

export default function KpiCards({
  displayCurrency,
  balanceConverted,
  todayExpenseConverted,
  todayIncomeConverted,
  weekExpenseConverted,
  weekIncomeConverted,
  monthExpenseConverted,
  monthIncomeConverted,
  topCategory,
  topIncomeCategory,
}) {
  const theme = useTheme();

  const cards = [
    {
      title: "Ukupni saldo",
      value: formatMoney(balanceConverted, displayCurrency),
      subtitle: "Prihodi minus rashodi",
      icon: <AccountBalanceWalletIcon fontSize="small" />,
      accent: theme.palette.primary.main,
      highlight: true,
    },
    {
      title: "Danas (rashodi)",
      value: formatMoney(todayExpenseConverted, displayCurrency),
      subtitle: "Dnevni odliv",
      icon: <TodayIcon fontSize="small" />,
      accent: "#ef4444",
    },
    {
      title: "Danas (prihodi)",
      value: formatMoney(todayIncomeConverted, displayCurrency),
      subtitle: "Dnevni priliv",
      icon: <TrendingUpIcon fontSize="small" />,
      accent: "#10b981",
    },
    {
      title: "Ova nedelja (rashodi)",
      value: formatMoney(weekExpenseConverted, displayCurrency),
      subtitle: "Nedeljni odliv",
      icon: <DateRangeIcon fontSize="small" />,
      accent: "#f97316",
    },
    {
      title: "Ova nedelja (prihodi)",
      value: formatMoney(weekIncomeConverted, displayCurrency),
      subtitle: "Nedeljni priliv",
      icon: <TrendingUpIcon fontSize="small" />,
      accent: "#0d9488",
    },
    {
      title: "Ovaj mesec (rashodi)",
      value: formatMoney(monthExpenseConverted, displayCurrency),
      subtitle: "Mesečni odliv",
      icon: <CalendarMonthIcon fontSize="small" />,
      accent: "#e11d48",
    },
    {
      title: "Ovaj mesec (prihodi)",
      value: formatMoney(monthIncomeConverted, displayCurrency),
      subtitle: "Mesečni priliv",
      icon: <TrendingUpIcon fontSize="small" />,
      accent: "#2563eb",
    },
    {
      title: "Mesečni neto bilans",
      value: formatMoney(
        (Number(monthIncomeConverted) || 0) -
          (Number(monthExpenseConverted) || 0),
        displayCurrency,
      ),
      subtitle: "Prihodi minus rashodi (mesec)",
      icon: <TrendingDownIcon fontSize="small" />,
      accent: "#8b5cf6",
    },
  ];

  return (
    <Grid container spacing={2.25}>
      {cards.map((card) => (
        <Grid item xs={12} sm={6} lg={3} key={card.title}>
          <Card
            sx={{
              height: "100%",
              position: "relative",
              overflow: "hidden",
              background: card.highlight
                ? `linear-gradient(135deg, ${alpha(card.accent, 0.14)}, ${alpha(
                    theme.palette.secondary.main,
                    0.06,
                  )})`
                : undefined,
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 1.75,
                }}
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                  fontWeight={600}
                >
                  {card.title}
                </Typography>
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: 2.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: alpha(card.accent, 0.14),
                    color: card.accent,
                  }}
                >
                  {card.icon}
                </Box>
              </Box>
              <Typography variant="h5" sx={{ mb: 0.6 }}>
                {card.value}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {card.subtitle}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}

      <Grid item xs={12} md={6}>
        <Card sx={{ height: "100%" }}>
          <CardContent
            sx={{
              p: 2.25,
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.75 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 3,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: alpha("#ef4444", 0.15),
                  color: "#dc2626",
                }}
              >
                <EmojiEventsIcon />
              </Box>
              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={600}
                >
                  TOP KATEGORIJA RASHODA OVOG MESECA
                </Typography>
                <Typography variant="h6">
                  {topCategory
                    ? topCategory.category
                    : "Nema zabeleženih rashoda"}
                </Typography>
              </Box>
            </Box>
            {topCategory && (
              <Chip
                color="error"
                sx={{ fontWeight: 700, px: 0.5, height: 32 }}
                label={`Ukupno: ${formatMoney(topCategory.totalConverted, displayCurrency)}`}
              />
            )}
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={6}>
        <Card sx={{ height: "100%" }}>
          <CardContent
            sx={{
              p: 2.25,
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.75 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 3,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: alpha("#10b981", 0.15),
                  color: "#059669",
                }}
              >
                <TrendingUpIcon />
              </Box>
              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={600}
                >
                  TOP KATEGORIJA PRIHODA OVOG MESECA
                </Typography>
                <Typography variant="h6">
                  {topIncomeCategory
                    ? topIncomeCategory.category
                    : "Nema zabeleženih prihoda"}
                </Typography>
              </Box>
            </Box>
            {topIncomeCategory && (
              <Chip
                color="success"
                sx={{ fontWeight: 700, px: 0.5, height: 32 }}
                label={`Ukupno: ${formatMoney(topIncomeCategory.totalConverted, displayCurrency)}`}
              />
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
