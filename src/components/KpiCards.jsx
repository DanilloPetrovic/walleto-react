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

  const cardRows = [
    [
      {
        title: "Ukupni saldo",
        value: formatMoney(balanceConverted, displayCurrency),
        subtitle: "Prihodi minus rashodi",
        icon: <AccountBalanceWalletIcon fontSize="small" />,
        accent: theme.palette.primary.main,
        highlight: true,
      },
      {
        title: "Mesečni neto",
        value: formatMoney(
          (Number(monthIncomeConverted) || 0) -
            (Number(monthExpenseConverted) || 0),
          displayCurrency,
        ),
        subtitle: "Mesec: prihodi - rashodi",
        icon: <TrendingDownIcon fontSize="small" />,
        accent: "#8b5cf6",
      },
    ],
    [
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
    ],
    [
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
    ],
    [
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
    ],
  ];

  const renderMetricCard = (card) => (
    <Card
      sx={{
        width: "100%",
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
      <CardContent sx={{ p: { xs: 1.75, sm: 2.5 } }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: { xs: 1.5, sm: 2.5 },
            mb: { xs: 1.25, sm: 1.75 },
          }}
        >
          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={600}
            sx={{
              fontSize: { xs: "0.74rem", sm: "0.875rem" },
              lineHeight: 1.25,
              flex: 1,
              minWidth: 0,
            }}
          >
            {card.title}
          </Typography>
          <Box
            sx={{
              width: { xs: 32, sm: 38 },
              height: { xs: 32, sm: 38 },
              flexShrink: 0,
              ml: 1,
              borderRadius: 2.25,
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
        <Typography
          variant="h5"
          sx={{
            mb: 0.4,
            fontSize: { xs: "1.02rem", sm: "1.45rem" },
            lineHeight: 1.2,
            wordBreak: "break-word",
          }}
        >
          {card.value}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            fontSize: { xs: "0.68rem", sm: "0.75rem" },
            display: "block",
          }}
        >
          {card.subtitle}
        </Typography>
      </CardContent>
    </Card>
  );

  return (
    <Grid container spacing={{ xs: 1.75, sm: 2.25 }}>
      {cardRows.map((row, rowIndex) => (
        <Grid item xs={12} key={rowIndex}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns:
                row.length === 1 ? "1fr" : "repeat(2, minmax(0, 1fr))",
              gap: { xs: 1.75, sm: 2.25 },
              alignItems: "stretch",
            }}
          >
            {row.map((card) => (
              <Box
                key={card.title}
                sx={{ display: "flex", minWidth: 0, width: "100%" }}
              >
                {renderMetricCard(card)}
              </Box>
            ))}
          </Box>
        </Grid>
      ))}

      <Grid item xs={12}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: { xs: 1.75, sm: 2.25 },
            alignItems: "stretch",
          }}
        >
          <Card sx={{ width: "100%", height: "100%" }}>
            <CardContent
              sx={{
                p: { xs: 1.75, sm: 2.5 },
                height: "100%",
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                gap: { xs: 1.25, sm: 2 },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: { xs: 1.5, sm: 2 },
                  minWidth: 0,
                  flex: 1,
                }}
              >
                <Box
                  sx={{
                    width: { xs: 36, sm: 44 },
                    height: { xs: 36, sm: 44 },
                    flexShrink: 0,
                    mr: 0.5,
                    borderRadius: 2.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: alpha("#ef4444", 0.15),
                    color: "#dc2626",
                  }}
                >
                  <EmojiEventsIcon fontSize="small" />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={600}
                    sx={{
                      fontSize: { xs: "0.64rem", sm: "0.75rem" },
                      display: "block",
                    }}
                  >
                    TOP RASHOD (MESEC)
                  </Typography>
                  <Typography
                    variant="h6"
                    noWrap
                    sx={{ fontSize: { xs: "0.92rem", sm: "1.25rem" } }}
                  >
                    {topCategory ? topCategory.category : "Nema rashoda"}
                  </Typography>
                </Box>
              </Box>
              {topCategory && (
                <Chip
                  color="error"
                  size="small"
                  sx={{
                    fontWeight: 700,
                    px: 0.5,
                    height: { xs: 24, sm: 32 },
                    ml: { sm: "auto" },
                  }}
                  label={formatMoney(
                    topCategory.totalConverted,
                    displayCurrency,
                  )}
                />
              )}
            </CardContent>
          </Card>

          <Card sx={{ width: "100%", height: "100%" }}>
            <CardContent
              sx={{
                p: { xs: 1.75, sm: 2.5 },
                height: "100%",
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                gap: { xs: 1.25, sm: 2 },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: { xs: 1.5, sm: 2 },
                  minWidth: 0,
                  flex: 1,
                }}
              >
                <Box
                  sx={{
                    width: { xs: 36, sm: 44 },
                    height: { xs: 36, sm: 44 },
                    flexShrink: 0,
                    mr: 0.5,
                    borderRadius: 2.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: alpha("#10b981", 0.15),
                    color: "#059669",
                  }}
                >
                  <TrendingUpIcon fontSize="small" />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={600}
                    sx={{
                      fontSize: { xs: "0.64rem", sm: "0.75rem" },
                      display: "block",
                    }}
                  >
                    TOP PRIHOD (MESEC)
                  </Typography>
                  <Typography
                    variant="h6"
                    noWrap
                    sx={{ fontSize: { xs: "0.92rem", sm: "1.25rem" } }}
                  >
                    {topIncomeCategory
                      ? topIncomeCategory.category
                      : "Nema prihoda"}
                  </Typography>
                </Box>
              </Box>
              {topIncomeCategory && (
                <Chip
                  color="success"
                  size="small"
                  sx={{
                    fontWeight: 700,
                    px: 0.5,
                    height: { xs: 24, sm: 32 },
                    ml: { sm: "auto" },
                  }}
                  label={formatMoney(
                    topIncomeCategory.totalConverted,
                    displayCurrency,
                  )}
                />
              )}
            </CardContent>
          </Card>
        </Box>
      </Grid>
    </Grid>
  );
}
