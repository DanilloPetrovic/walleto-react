import React, { useMemo } from "react";
import {
  Box,
  Card,
  CardContent,
  Stack,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import { formatMoney } from "../utils/currency";

export default function CategoryDonutCard({
  categoryBreakdown,
  periodExpense,
  periodLabel,
  displayCurrency,
}) {
  const theme = useTheme();

  const donutBackground = useMemo(() => {
    if (!categoryBreakdown.length || periodExpense <= 0) {
      return alpha(theme.palette.text.secondary, 0.16);
    }
    let deg = 0;
    const stops = categoryBreakdown.map((cat) => {
      const start = deg;
      const end = deg + (cat.value / periodExpense) * 360;
      deg = end;
      return `${cat.color} ${start.toFixed(2)}deg ${end.toFixed(2)}deg`;
    });
    return `conic-gradient(${stops.join(", ")})`;
  }, [categoryBreakdown, periodExpense, theme.palette.text.secondary]);

  return (
    <Card sx={{ width: "100%", minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
          Potrošnja po kategorijama ({periodLabel})
        </Typography>

        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: "center",
            gap: { xs: 2.5, sm: 4 },
          }}
        >
          <Box
            sx={{
              width: { xs: 170, sm: 200 },
              height: { xs: 170, sm: 200 },
              borderRadius: "50%",
              background: donutBackground,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Box
              sx={{
                width: "62%",
                height: "62%",
                borderRadius: "50%",
                bgcolor: "background.paper",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                px: 1,
              }}
            >
              <Typography variant="caption" color="text.secondary">
                Ukupno
              </Typography>
              <Typography variant="body2" fontWeight={700} noWrap>
                {formatMoney(periodExpense, displayCurrency)}
              </Typography>
            </Box>
          </Box>

          <Stack spacing={1.25} sx={{ flex: 1, width: "100%", minWidth: 0 }}>
            {categoryBreakdown.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nema rashoda u izabranom periodu.
              </Typography>
            ) : (
              categoryBreakdown.map((cat) => {
                const pct =
                  periodExpense > 0
                    ? Math.round((cat.value / periodExpense) * 100)
                    : 0;
                return (
                  <Box
                    key={cat.name}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                    }}
                  >
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1.25}
                      sx={{ minWidth: 0 }}
                    >
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          bgcolor: cat.color,
                          flexShrink: 0,
                        }}
                      />
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {cat.name}
                      </Typography>
                    </Stack>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ whiteSpace: "nowrap" }}
                    >
                      {formatMoney(cat.value, displayCurrency)} ({pct}%)
                    </Typography>
                  </Box>
                );
              })
            )}
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}
