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
  useMediaQuery,
  useTheme,
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import CategoryIcon from "@mui/icons-material/Category";
import PersonIcon from "@mui/icons-material/Person";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LogoutIcon from "@mui/icons-material/Logout";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import VerifyEmailBanner from "./VerifyEmailBanner";

const DRAWER_WIDTH = 248;

const NAV_ITEMS = [
  { label: "Pregled", path: "/dashboard", icon: <DashboardIcon /> },
  { label: "Transakcije", path: "/transactions", icon: <ReceiptLongIcon /> },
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

  const drawerContent = (
    <Box
      sx={{ height: "100%", display: "flex", flexDirection: "column", p: 2 }}
    >
      <Box
        sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 1, py: 1.5 }}
      >
        <Avatar sx={{ bgcolor: "primary.main", color: "primary.contrastText" }}>
          <AccountBalanceWalletIcon />
        </Avatar>
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Walleto
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Praćenje troškova
          </Typography>
        </Box>
      </Box>

      <List sx={{ mt: 2, flexGrow: 1 }}>
        {NAV_ITEMS.map((item) => (
          <ListItemButton
            key={item.path}
            selected={activeNav === item.path}
            onClick={() => {
              navigate(item.path);
              setMobileOpen(false);
            }}
            sx={{ borderRadius: 2, mb: 0.75 }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>

      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "action.hover" }}>
        <Typography variant="body2" fontWeight={600} noWrap>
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
  );

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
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
            borderBottom: "1px solid",
            borderColor: "divider",
            backdropFilter: "blur(10px)",
          }}
        >
          <Toolbar sx={{ gap: 1.5, flexWrap: "wrap" }}>
            <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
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
              <IconButton onClick={toggleTheme} color="inherit">
                {themeMode === "light" ? <DarkModeIcon /> : <LightModeIcon />}
              </IconButton>
            </Tooltip>

            <Tooltip title="Odjavi se">
              <IconButton onClick={logout} color="inherit">
                <LogoutIcon />
              </IconButton>
            </Tooltip>
          </Toolbar>
        </AppBar>

        <VerifyEmailBanner />

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: { xs: 2, md: 3 },
            pb: isMobile ? 10 : 4,
            maxWidth: 1440,
            width: "100%",
            mx: "auto",
          }}
        >
          {children}
        </Box>

        {isMobile && (
          <Paper
            elevation={8}
            sx={{
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              zIndex: 1200,
            }}
          >
            <BottomNavigation
              value={activeNav}
              onChange={(_, newValue) => navigate(newValue)}
            >
              {NAV_ITEMS.map((item) => (
                <BottomNavigationAction
                  key={item.path}
                  label={item.label}
                  value={item.path}
                  icon={item.icon}
                />
              ))}
            </BottomNavigation>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
