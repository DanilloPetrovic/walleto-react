import React, { useState, useEffect, useCallback } from "react";
import {
  Stack,
  Typography,
  Tabs,
  Tab,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  IconButton,
  TextField,
  Button,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import MovieIcon from "@mui/icons-material/Movie";
import HealthAndSafetyIcon from "@mui/icons-material/HealthAndSafety";
import SchoolIcon from "@mui/icons-material/School";
import FlightIcon from "@mui/icons-material/Flight";
import PaymentsIcon from "@mui/icons-material/Payments";
import LaptopMacIcon from "@mui/icons-material/LaptopMac";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import CategoryIcon from "@mui/icons-material/Category";
import {
  getAllCategories,
  createCategory,
  editCategory,
  deleteCategory,
} from "../api/categoryApi";
import LoadingScreen from "../components/LoadingScreen";

const ICON_OPTIONS = [
  { key: "Restaurant", label: "Hrana", Icon: RestaurantIcon },
  { key: "DirectionsCar", label: "Transport", Icon: DirectionsCarIcon },
  { key: "ReceiptLong", label: "Računi", Icon: ReceiptLongIcon },
  { key: "ShoppingBag", label: "Kupovina", Icon: ShoppingBagIcon },
  { key: "Movie", label: "Zabava", Icon: MovieIcon },
  { key: "HealthAndSafety", label: "Zdravlje", Icon: HealthAndSafetyIcon },
  { key: "School", label: "Edukacija", Icon: SchoolIcon },
  { key: "Flight", label: "Putovanja", Icon: FlightIcon },
  { key: "Payments", label: "Plata", Icon: PaymentsIcon },
  { key: "LaptopMac", label: "Freelance", Icon: LaptopMacIcon },
  { key: "TrendingUp", label: "Investicije", Icon: TrendingUpIcon },
  { key: "CardGiftcard", label: "Poklon", Icon: CardGiftcardIcon },
  { key: "Category", label: "Ostalo", Icon: CategoryIcon },
];

const NAME_TO_ICON_KEY = {
  food: "Restaurant",
  transport: "DirectionsCar",
  bills: "ReceiptLong",
  shopping: "ShoppingBag",
  entertainment: "Movie",
  health: "HealthAndSafety",
  education: "School",
  travel: "Flight",
  salary: "Payments",
  freelance: "LaptopMac",
  investment: "TrendingUp",
  gift: "CardGiftcard",
};

const getCategoryIconComponent = (iconName, categoryName) => {
  const normalizedKey = String(iconName || "")
    .trim()
    .toLowerCase();
  const matchedByKey = ICON_OPTIONS.find(
    (item) => item.key.toLowerCase() === normalizedKey,
  );
  if (matchedByKey) return matchedByKey.Icon;

  const normalizedName = String(categoryName || "")
    .trim()
    .toLowerCase();
  const mappedKey = NAME_TO_ICON_KEY[normalizedName];
  const matchedByName = ICON_OPTIONS.find((item) => item.key === mappedKey);
  return matchedByName ? matchedByName.Icon : CategoryIcon;
};

export default function CategoriesPage() {
  const [activeTab, setActiveTab] = useState("expense");
  const [categories, setCategories] = useState({ income: [], expense: [] });
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newIconName, setNewIconName] = useState("Category");
  const [error, setError] = useState("");
  const [editingCat, setEditingCat] = useState(null);
  const [editName, setEditName] = useState("");
  const [editIconName, setEditIconName] = useState("Category");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAllCategories();
      setCategories({
        income: data?.income || [],
        expense: data?.expense || [],
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Greška pri učitavanju kategorija.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setError("");
    try {
      await createCategory({
        name: newName.trim(),
        for: activeTab,
        iconName: newIconName,
      });
      setNewName("");
      setNewIconName("Category");
      await loadCategories();
    } catch (err) {
      setError(
        err.response?.data?.message || "Dodavanje kategorije nije uspelo.",
      );
    }
  };

  const handleSaveEdit = async () => {
    if (!editingCat || !editName.trim()) return;
    setError("");
    try {
      await editCategory(editingCat.id, {
        name: editName.trim(),
        for: activeTab,
        iconName: editIconName,
      });
      setEditingCat(null);
      await loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Izmena kategorije nije uspela.");
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await deleteCategory(id, { for: activeTab });
      await loadCategories();
    } catch (err) {
      setError(
        err.response?.data?.message || "Brisanje kategorije nije uspelo.",
      );
    }
  };

  const list = categories[activeTab] || [];

  return (
    <Stack
      spacing={2.5}
      sx={{ pb: { xs: "calc(96px + env(safe-area-inset-bottom))", md: 3 } }}
    >
      <Typography variant="h5">Kategorije</Typography>

      <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)}>
        <Tab label="Rashodi (Expense)" value="expense" />
        <Tab label="Prihodi (Income)" value="income" />
      </Tabs>

      {error && <Alert severity="error">{error}</Alert>}

      <Card>
        <CardContent>
          <form onSubmit={handleAdd}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <TextField
                fullWidth
                label={`Nova ${activeTab === "income" ? "prihodna" : "rashodna"} kategorija`}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
              />
              <TextField
                select
                label="Ikonica"
                value={newIconName}
                onChange={(e) => setNewIconName(e.target.value)}
                sx={{ minWidth: 190 }}
              >
                {ICON_OPTIONS.map(({ key, label, Icon }) => (
                  <MenuItem key={key} value={key}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Icon fontSize="small" />
                      <span>{label}</span>
                    </Stack>
                  </MenuItem>
                ))}
              </TextField>
              <Button type="submit" variant="contained">
                Dodaj
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingScreen fullScreen={false} message="Učitavanje kategorija..." />
      ) : (
        <Card>
          <List disablePadding>
            {list.map((cat) => {
              const IconComponent = getCategoryIconComponent(
                cat.iconName,
                cat.name,
              );
              return (
                <ListItem
                  key={cat.id}
                  divider
                  secondaryAction={
                    <>
                      <IconButton
                        onClick={() => {
                          setEditingCat(cat);
                          setEditName(cat.name);
                          setEditIconName(cat.iconName || "Category");
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        color="error"
                        onClick={() => handleDelete(cat.id)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </>
                  }
                >
                  <ListItemAvatar>
                    <Avatar
                      sx={{
                        bgcolor:
                          activeTab === "income"
                            ? "success.light"
                            : "primary.light",
                        color:
                          activeTab === "income"
                            ? "success.contrastText"
                            : "primary.contrastText",
                      }}
                    >
                      <IconComponent fontSize="small" />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText primary={cat.name} />
                </ListItem>
              );
            })}
          </List>
        </Card>
      )}

      <Dialog
        open={Boolean(editingCat)}
        onClose={() => setEditingCat(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Izmeni kategoriju</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              fullWidth
              label="Naziv"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            <TextField
              select
              fullWidth
              label="Ikonica"
              value={editIconName}
              onChange={(e) => setEditIconName(e.target.value)}
            >
              {ICON_OPTIONS.map(({ key, label, Icon }) => (
                <MenuItem key={key} value={key}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Icon fontSize="small" />
                    <span>{label}</span>
                  </Stack>
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingCat(null)}>Otkaži</Button>
          <Button variant="contained" onClick={handleSaveEdit}>
            Sačuvaj
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
