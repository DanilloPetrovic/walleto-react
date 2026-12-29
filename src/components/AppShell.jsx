import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ToggleButton,
  ToggleButtonGroup,
  BottomNavigation,
  BottomNavigationAction,
  Paper,
  Avatar,
  Tooltip,
  alpha,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import HistoryIcon from "@mui/icons-material/History";
import CategoryIcon from "@mui/icons-material/Category";
import PersonIcon from "@mui/icons-material/Person";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LogoutIcon from "@mui/icons-material/Logout";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import VerifyEmailBanner from "./VerifyEmailBanner";

const DRAWER_WIDTH = 260;

const NAV_ITEMS = [
  { label: "Pregled", path: "/dashboard", icon: <DashboardIcon /> },
  { label: "Transakcije", path: "/transactions", icon: <ReceiptLongIcon /> },
  { label: "Istorija", path: "/history", icon: <HistoryIcon /> },
  { label: "Kategorije", path: "/categories", icon: <CategoryIcon /> },
  { label: "Profil", path: "/profile", icon: <PersonIcon /> },
];

export default function AppShell({ children }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { themeMode, toggleTheme, displayCurrency, setDisplayCurrency } =
    usePreferences();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.path))?.path ||
    "/dashboard";

  const initials = (user?.name || "W")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const drawerContent = (
    <Box
      sx={{ height: "100%", display: "flex", flexDirection: "column", p: 2.25 }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: 1.25,
          py: 1.5,
          borderRadius: 3.5,
          background: `linear-gradient(135deg, ${alpha(
            theme.palette.primary.main,
            0.16,
          )}, ${alpha(theme.palette.secondary.main, 0.1)})`,
        }}
      >
        <Avatar
          sx={{
            width: 42,
            height: 42,
            background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            color: "#ffffff",
          }}
        >
          <AccountBalanceWalletIcon fontSize="small" />
        </Avatar>
        <Box>
          <Typography variant="subtitle1" lineHeight={1.15}>
            Walleto
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Lične finansije
          </Typography>
        </Box>
      </Box>

      <List sx={{ mt: 2.5, flexGrow: 1 }}>
        {NAV_ITEMS.map((item) => {
          const isSelected = activeNav === item.path;
          return (
            <ListItemButton
              key={item.path}
              selected={isSelected}
              onClick={() => {
                navigate(item.path);
                setMobileOpen(false);
              }}
              sx={{
                borderRadius: 3,
                mb: 0.75,
                px: 1.75,
                py: 1.1,
                "&.Mui-selected": {
                  bgcolor: alpha(theme.palette.primary.main, 0.14),
                  color: "primary.main",
                  fontWeight: 700,
                  "& .MuiListItemIcon-root": {
                    color: "primary.main",
                  },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 38 }}>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  fontWeight: isSelected ? 700 : 500,
                  fontSize: "0.94rem",
                }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Box
        sx={{
          p: 1.5,
          borderRadius: 3.5,
          display: "flex",
          alignItems: "center",
          gap: 1.25,
          bgcolor: alpha(theme.palette.text.primary, 0.05),
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Avatar
          sx={{
            width: 36,
            height: 36,
            fontSize: "0.85rem",
            fontWeight: 700,
            bgcolor: alpha(theme.palette.primary.main, 0.2),
            color: "primary.main",
          }}
        >
          {initials}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={700} noWrap>
            {user?.name || "Korisnik"}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            display="block"
          >
            {user?.email || ""}
          </Typography>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
        overflowX: "hidden",
      }}
    >
      {!isMobile && (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              boxSizing: "border-box",
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      {isMobile && (
        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{ "& .MuiDrawer-paper": { width: DRAWER_WIDTH } }}
        >
          {drawerContent}
        </Drawer>
      )}

      <Box
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        <AppBar
          position="sticky"
          elevation={0}
          color="inherit"
          sx={{
            bgcolor: alpha(theme.palette.background.paper, 0.78),
            borderBottom: "1px solid",
            borderColor: "divider",
            backdropFilter: "blur(14px)",
          }}
        >
          <Toolbar sx={{ gap: 1.25, flexWrap: "wrap", minHeight: 68 }}>
            <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 800 }}>
              {NAV_ITEMS.find((n) => n.path === activeNav)?.label || "Walleto"}
            </Typography>

            <ToggleButtonGroup
              size="small"
              exclusive
              value={displayCurrency}
              onChange={(_, val) => val && setDisplayCurrency(val)}
            >
              <ToggleButton value="RSD">RSD</ToggleButton>
              <ToggleButton value="EUR">EUR</ToggleButton>
            </ToggleButtonGroup>

            <Tooltip
              title={themeMode === "light" ? "Tamna tema" : "Svetla tema"}
            >
              <IconButton
                onClick={toggleTheme}
                color="inherit"
                sx={{
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 3,
                }}
              >
                {themeMode === "light" ? (
                  <DarkModeIcon fontSize="small" />
                ) : (
                  <LightModeIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>

            <Tooltip title="Odjavi se">
              <IconButton
                onClick={logout}
                color="inherit"
                sx={{
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 3,
                }}
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Toolbar>
        </AppBar>

        <VerifyEmailBanner />

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: { xs: 2, md: 3.5 },
            pb: isMobile ? 11 : 4,
            maxWidth: 1440,
            width: "100%",
            mx: "auto",
          }}
        >
          {children}
        </Box>

        {isMobile && (
          <Paper
            elevation={0}
            sx={{
              position: "fixed",
              bottom: 10,
              left: 8,
              right: 8,
              maxWidth: "calc(100vw - 16px)",
              zIndex: 1200,
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: alpha(theme.palette.background.paper, 0.94),
              backdropFilter: "blur(14px)",
              overflow: "hidden",
            }}
          >
            <BottomNavigation
              showLabels
              value={activeNav}
              onChange={(_, newValue) => navigate(newValue)}
              sx={{
                bgcolor: "transparent",
                width: "100%",
                minWidth: 0,
                height: 62,
                "& .MuiBottomNavigationAction-root": {
                  minWidth: 0,
                  flex: 1,
                  px: 0.25,
                  py: 0.75,
                  color: "text.secondary",
                  "&.Mui-selected": {
                    color: "primary.main",
                  },
                },
                "& .MuiBottomNavigationAction-label": {
                  fontSize: "0.63rem",
                  lineHeight: 1.15,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  "&.Mui-selected": {
                    fontSize: "0.65rem",
                    fontWeight: 700,
                  },
                },
              }}
            >
              {NAV_ITEMS.map((item) => (
                <BottomNavigationAction
                  key={item.path}
                  label={item.label}
                  value={item.path}
                  icon={React.cloneElement(item.icon, { fontSize: "small" })}
                />
              ))}
            </BottomNavigation>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
