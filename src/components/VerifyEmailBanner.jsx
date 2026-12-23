import React from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button, Box } from "@mui/material";
import { useAuth } from "../context/AuthContext";

export default function VerifyEmailBanner() {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user || user.isEmailVerified) return null;

  return (
    <Box sx={{ px: { xs: 2, md: 3 }, pt: 2 }}>
      <Alert
        severity="warning"
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() =>
              navigate("/verify-email", { state: { email: user.email } })
            }
          >
            Verifikuj
          </Button>
        }
      >
        Email adresa još nije verifikovana. Unesi 6-cifreni kod za punu potvrdu
        naloga.
      </Alert>
    </Box>
  );
}
