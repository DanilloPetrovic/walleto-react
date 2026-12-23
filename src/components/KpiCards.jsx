import React from "react";
import { Grid, Card, CardContent, Typography, Chip, Box } from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import TodayIcon from "@mui/icons-material/Today";
import DateRangeIcon from "@mui/icons-material/DateRange";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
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
}) {
  const cards = [
    {
      title: "Ukupni saldo",
      value: formatMoney(balanceConverted, displayCurrency),
      subtitle: "Prihodi minus rashodi",
      icon: <AccountBalanceWalletIcon color="primary" />,
    },
    {
      title: "Danas (rashodi)",
      value: formatMoney(todayExpenseConverted, displayCurrency),
      subtitle: `Prihodi: ${formatMoney(todayIncomeConverted, displayCurrency)}`,
      icon: <TodayIcon color="secondary" />,
    },
    {
      title: "Ova nedelja (rashodi)",
      value: formatMoney(weekExpenseConverted, displayCurrency),
      subtitle: `Prihodi: ${formatMoney(weekIncomeConverted, displayCurrency)}`,
      icon: <DateRangeIcon color="primary" />,
    },
    {
      title: "Ovaj mesec (rashodi)",
      value: formatMoney(monthExpenseConverted, displayCurrency),
      subtitle: `Prihodi: ${formatMoney(monthIncomeConverted, displayCurrency)}`,
      icon: <CalendarMonthIcon color="secondary" />,
    },
  ];

  return (
    <Grid container spacing={2}>
      {cards.map((card) => (
        <Grid item xs={12} sm={6} lg={3} key={card.title}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}
              >
                <Typography variant="body2" color="text.secondary">
                  {card.title}
                </Typography>
                {card.icon}
              </Box>
              <Typography variant="h5" gutterBottom>
                {card.value}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {card.subtitle}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}

      <Grid item xs={12}>
        <Card>
          <CardContent
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <EmojiEventsIcon color="warning" />
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Top kategorija rashoda ovog meseca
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
                color="primary"
                label={`Ukupno: ${formatMoney(topCategory.totalConverted, displayCurrency)}`}
              />
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
