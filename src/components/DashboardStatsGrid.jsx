import React from "react";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import { formatMoney } from "../utils/currency";

function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent,
  chipLabel,
  onClick,
  gradient,
}) {
  return (
    <Card
      onClick={onClick}
      sx={{
        height: "100%",
        minWidth: 0,
        cursor: onClick ? "pointer" : "default",
        background: gradient || undefined,
        transition: "transform 0.15s ease, border-color 0.15s ease",
        "&:hover": onClick
          ? { transform: "translateY(-2px)", borderColor: accent }
          : undefined,
      }}
    >
      <CardContent sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 1,
            mb: 1,
          }}
        >
          <Typography
            variant="body2"
            color="text.secondary"
            fontWeight={600}
            sx={{ flex: 1, minWidth: 0 }}
          >
            {title}
          </Typography>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              ml: 1,
              bgcolor: alpha(accent, 0.14),
              color: accent,
            }}
          >
            {icon}
          </Box>
        </Box>

        <Typography
          variant={chipLabel ? "h6" : "h5"}
          fontWeight={700}
          noWrap={Boolean(chipLabel)}
          sx={{
            fontSize: chipLabel
              ? { xs: "0.95rem", sm: "1.25rem" }
              : { xs: "1.05rem", sm: "1.5rem" },
            wordBreak: "break-word",
          }}
        >
          {value}
        </Typography>

        {chipLabel ? (
          <Chip
            size="small"
            color="error"
            sx={{ mt: 0.75, fontWeight: 700 }}
            label={chipLabel}
          />
        ) : (
          <Typography variant="caption" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

export default function DashboardStatsGrid({
  displayCurrency,
  totalBalance,
  periodIncome,
  periodExpense,
  activeTopExpenseCategory,
  averageSpent,
  averageSubtitle,
  onSelectType,
}) {
  const theme = useTheme();

  return (
    <Stack spacing={1.25} sx={{ width: "100%" }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(3, minmax(0, 1fr))",
          },
          gap: { xs: 1.25, md: 2.25 },
        }}
      >
        <StatCard
          title="Ukupno"
          value={formatMoney(totalBalance, displayCurrency)}
          subtitle="Ukupan saldo"
          icon={<AccountBalanceWalletIcon fontSize="small" />}
          accent={theme.palette.primary.main}
          gradient={`linear-gradient(135deg, ${alpha(
            theme.palette.primary.main,
            0.14,
          )}, ${alpha(theme.palette.secondary.main, 0.06)})`}
        />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: "subgrid",
            },
            gridColumn: { md: "span 2" },
            gap: { xs: 1.25, md: 2.25 },
          }}
        >
          <StatCard
            title="Prihod"
            value={formatMoney(periodIncome, displayCurrency)}
            subtitle="Priliv u periodu"
            icon={<TrendingUpIcon fontSize="small" />}
            accent="#059669"
            onClick={() => onSelectType("income")}
          />
          <StatCard
            title="Potrosnja"
            value={formatMoney(periodExpense, displayCurrency)}
            subtitle="Odliv u periodu"
            icon={<TrendingDownIcon fontSize="small" />}
            accent="#dc2626"
            onClick={() => onSelectType("expense")}
          />
        </Box>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: { xs: 1.25, md: 2.25 },
        }}
      >
        <StatCard
          title="Top kategorija potrosnje"
          value={
            activeTopExpenseCategory
              ? activeTopExpenseCategory.name
              : "Nema rashoda"
          }
          chipLabel={
            activeTopExpenseCategory
              ? formatMoney(activeTopExpenseCategory.value, displayCurrency)
              : null
          }
          icon={<EmojiEventsIcon fontSize="small" />}
          accent="#d97706"
        />
        <StatCard
          title="Prosecno potroseno"
          value={formatMoney(averageSpent, displayCurrency)}
          subtitle={averageSubtitle}
          icon={<ShowChartIcon fontSize="small" />}
          accent="#7c3aed"
        />
      </Box>
    </Stack>
  );
}
