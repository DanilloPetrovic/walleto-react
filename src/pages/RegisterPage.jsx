import React, { useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Alert,
  Stack,
  Link,
} from "@mui/material";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate("/verify-email", { state: { email: email.trim() } });
    } catch (err) {
      setError(err.response?.data?.message || "Registracija nije uspela.");
    } finally {
      setSubmitting(false);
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
      <Card sx={{ maxWidth: 420, width: "100%" }}>
        <CardContent sx={{ p: 3.5 }}>
          <Typography variant="h5" gutterBottom>
            Kreiraj Walleto nalog
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Poslaćemo ti 6-cifreni kod za verifikaciju na email.
          </Typography>

          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField
                label="Ime i prezime"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <TextField
                label="Lozinka (min. 8 karaktera)"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                inputProps={{ minLength: 8 }}
                required
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={submitting}
              >
                Registruj se
              </Button>
            </Stack>
          </form>

          <Typography variant="body2" sx={{ mt: 2.5 }} textAlign="center">
            Već imaš nalog?{" "}
            <Link component={RouterLink} to="/login">
              Prijavi se
            </Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
