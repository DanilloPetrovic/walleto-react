import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Stack,
} from "@mui/material";
import { verifyEmailCode, resendVerificationEmail } from "../api/authApi";
import { useAuth } from "../context/AuthContext";

export default function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { markEmailVerified } = useAuth();

  const [email, setEmail] = useState(
    location.state?.email ||
      localStorage.getItem("walleto_pending_email") ||
      "",
  );
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      await verifyEmailCode({ email: email.trim(), code: code.trim() });
      markEmailVerified(email.trim());
      setMessage("Email je uspešno verifikovan.");
      setTimeout(() => navigate("/dashboard"), 900);
    } catch (err) {
      setError(
        err.response?.data?.message || "Kod nije ispravan ili je istekao.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      await resendVerificationEmail({ email: email.trim() });
      setMessage("Novi kod za verifikaciju je poslat.");
    } catch (err) {
      setError(err.response?.data?.message || "Slanje novog koda nije uspelo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2,
        bgcolor: "background.default",
      }}
    >
      <Card sx={{ maxWidth: 440, width: "100%" }}>
        <CardContent sx={{ p: 3.5 }}>
          <Typography variant="h5" gutterBottom>
            Verifikacija email adrese
          </Typography>
          <form onSubmit={handleVerify}>
            <Stack spacing={2}>
              {message && <Alert severity="success">{message}</Alert>}
              {error && <Alert severity="error">{error}</Alert>}
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <TextField
                label="6-cifreni kod"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputProps={{ maxLength: 6 }}
                required
              />
              <Button type="submit" variant="contained" disabled={loading}>
                Potvrdi kod
              </Button>
              <Button
                variant="outlined"
                onClick={handleResend}
                disabled={loading || !email}
              >
                Pošalji novi kod
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
