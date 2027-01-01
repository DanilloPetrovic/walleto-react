import React from "react";
import {
  Box,
  Card,
  CardContent,
  Stack,
  TextField,
  alpha,
  useTheme,
} from "@mui/material";

const PERIOD_MODES = [
  { value: "all", label: "Sve" },
  { value: "month", label: "Mesec" },
  { value: "week", label: "Nedelja" },
  { value: "day", label: "Dan" },
  { value: "range", label: "Raspon" },
];

export default function DashboardFilterBar({
  mode,
  onModeChange,
  selectedMonth,
  onMonthChange,
  selectedWeekDate,
  onWeekDateChange,
  selectedDay,
  onDayChange,
  rangeFrom,
  onRangeFromChange,
  rangeTo,
  onRangeToChange,
}) {
  const theme = useTheme();
  const hasDateInputs = mode !== "all";

  return (
    <Card
      sx={{
        borderRadius: 1,
        border: "1px solid",
        borderColor: "divider",
      }}
    >
      <CardContent
        sx={{
          p: { xs: 1, sm: 1.75 },
          "&:last-child": {
            pb: hasDateInputs ? { xs: 1.25, sm: 2 } : { xs: 1, sm: 1.75 },
          },
        }}
      >
        <Stack spacing={hasDateInputs ? 1.25 : 0}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(5, minmax(0, 1fr))",
                sm: "repeat(5, auto)",
              },
              gap: 0.75,
              p: 0.5,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.text.primary, 0.05),
              width: { xs: "100%", sm: "fit-content" },
            }}
          >
            {PERIOD_MODES.map((m) => {
              const active = mode === m.value;
              return (
                <Box
                  key={m.value}
                  component="button"
                  type="button"
                  onClick={() => onModeChange(m.value)}
                  sx={{
                    border: "1px solid",
                    borderColor: active ? "primary.main" : "transparent",
                    borderRadius: 1.5,
                    px: { xs: 0.5, sm: 2 },
                    py: 0.85,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    fontSize: { xs: "0.75rem", sm: "0.875rem" },
                    fontWeight: active ? 700 : 500,
                    color: active ? "primary.contrastText" : "text.primary",
                    bgcolor: active ? "primary.main" : "transparent",
                    whiteSpace: "nowrap",
                    transition: "all 0.15s ease",
                  }}
                >
                  {m.label}
                </Box>
              );
            })}
          </Box>

          {mode === "month" && (
            <TextField
              size="small"
              type="month"
              label="Mesec"
              slotProps={{ inputLabel: { shrink: true } }}
              value={selectedMonth}
              onChange={(e) => onMonthChange(e.target.value)}
              sx={{
                minWidth: { sm: 210 },
                width: { xs: "100%", sm: "fit-content" },
              }}
            />
          )}

          {mode === "week" && (
            <TextField
              size="small"
              type="date"
              label="Nedelja (Pon-Ned)"
              slotProps={{ inputLabel: { shrink: true } }}
              value={selectedWeekDate}
              onChange={(e) => onWeekDateChange(e.target.value)}
              sx={{
                minWidth: { sm: 210 },
                width: { xs: "100%", sm: "fit-content" },
              }}
            />
          )}

          {mode === "day" && (
            <TextField
              size="small"
              type="date"
              label="Dan"
              slotProps={{ inputLabel: { shrink: true } }}
              value={selectedDay}
              onChange={(e) => onDayChange(e.target.value)}
              sx={{
                minWidth: { sm: 210 },
                width: { xs: "100%", sm: "fit-content" },
              }}
            />
          )}

          {mode === "range" && (
            <Box sx={{ display: "flex", gap: 1.25, flexWrap: "wrap" }}>
              <TextField
                size="small"
                type="date"
                label="Od"
                slotProps={{ inputLabel: { shrink: true } }}
                value={rangeFrom}
                onChange={(e) => onRangeFromChange(e.target.value)}
              />
              <TextField
                size="small"
                type="date"
                label="Do"
                slotProps={{ inputLabel: { shrink: true } }}
                value={rangeTo}
                onChange={(e) => onRangeToChange(e.target.value)}
              />
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
