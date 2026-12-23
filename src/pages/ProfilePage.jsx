import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Chip,
  ToggleButton,
  ToggleButtonGroup,
  Button,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePreferences } from "../context/PreferencesContext";
import { getCurrencies } from "../api/transactionApi";

export default function ProfilePage() {
  const { user, refreshMe } = useAuth();
  const { displayCurrency, setDisplayCurrency, themeMode, toggleTheme } =
    usePreferences();
  const [currencies, setCurrencies] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    refreshMe();
    getCurrencies()
      .then((res) => setCurrencies(res?.currency || []))
      .catch(() => {});
  }, [refreshMe]);

  return (
    <Stack spacing={2.5} maxWidth={680}>
      <Typography variant="h5">Profil i podešavanja</Typography>

      <Card>
        <CardContent>
          <Stack spacing={1.5}>
            <Typography variant="h6">{user?.name || "Korisnik"}</Typography>
            <Typography variant="body2" color="text.secondary">
              Email: {user?.email}
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip
                color={user?.isEmailVerified ? "success" : "warning"}
                label={
                  user?.isEmailVerified
                    ? "Email verifikovan"
                    : "Email nije verifikovan"
                }
              />
              {!user?.isEmailVerified && (
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() =>
                    navigate("/verify-email", { state: { email: user?.email } })
                  }
                >
                  Verifikuj sada
                </Button>
              )}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h6">Prikaz valute i teme</Typography>
            <ToggleButtonGroup
              exclusive
              value={displayCurrency}
              onChange={(_, val) => val && setDisplayCurrency(val)}
            >
              <ToggleButton value="RSD">RSD</ToggleButton>
              <ToggleButton value="EUR">EUR</ToggleButton>
            </ToggleButtonGroup>

            <Button
              variant="outlined"
              onClick={toggleTheme}
              sx={{ width: "fit-content" }}
            >
              Prebaci na {themeMode === "light" ? "tamnu" : "svetlu"} temu
            </Button>

            {currencies.length > 0 && (
              <Typography variant="caption" color="text.secondary">
                Kursevi iz API-ja:{" "}
                {currencies
                  .map((c) => `${c.code} (toEUR: ${c.toEUR})`)
                  .join(" • ")}
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
