import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  CardMedia,
  Grid,
  IconButton,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  InputAdornment,
  Chip,
  Paper
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import ImageIcon from "@mui/icons-material/Image";
import CloseIcon from "@mui/icons-material/Close";
import API_BASE_URL from "../config";

const CATEGORIES = ["Starters", "Main Course", "Breads", "Desserts", "Beverages"];

const EMPTY_FORM = {
  name: "",
  price: "",
  category: "Starters",
  description: "",
  isVeg: true
};

export default function RestaurantMenu() {
  const navigate = useNavigate();
  const [menuItems, setMenuItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingItemId, setEditingItemId] = useState(null);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [missingProfile, setMissingProfile] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal state
  const [openModal, setOpenModal] = useState(false);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return { Authorization: `Bearer ${token}` };
  };

  const fetchMenu = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please log in again to manage your menu.");
      return;
    }

    try {
      setFetching(true);
      setError("");
      setMissingProfile(false);
      const res = await axios.get(`${API_BASE_URL}/api/menu/my-menu`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMenuItems(res.data);
      setFilteredItems(res.data);
    } catch (err) {
      if (err.response?.status === 404) {
        setMissingProfile(true);
        setError("Please create your restaurant profile before adding menu items.");
      } else {
        setError(
          err.response?.data?.message ||
            "Couldn't load your menu. Check your connection and try again."
        );
      }
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  useEffect(() => {
    let result = menuItems;
    if (searchQuery.trim()) {
      result = result.filter(
        (item) =>
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.description &&
            item.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    if (selectedCategory !== "All") {
      result = result.filter((item) => item.category === selectedCategory);
    }
    setFilteredItems(result);
  }, [searchQuery, selectedCategory, menuItems]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleOpenAddModal = () => {
    setEditingItemId(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setImagePreview("");
    setError("");
    setOpenModal(true);
  };

  const handleOpenEditModal = (item) => {
    setEditingItemId(item._id);
    setForm({
      name: item.name || "",
      price: item.price ?? "",
      category: item.category || "Starters",
      description: item.description || "",
      isVeg: item.isVeg !== false
    });
    setImageFile(null);
    setImagePreview(item.image ? `${API_BASE_URL}${item.image}` : "");
    setError("");
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setEditingItemId(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setImagePreview("");
  };

  const handleSaveItem = async () => {
    if (!form.name.trim() || form.price === "") {
      setError("Item name and price are required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const formData = new FormData();
      formData.append("name", form.name.trim());
      formData.append("price", form.price);
      formData.append("category", form.category);
      formData.append("description", form.description);
      formData.append("isVeg", form.isVeg);

      if (imageFile) {
        formData.append("image", imageFile);
      }

      if (editingItemId) {
        const res = await axios.put(
          `${API_BASE_URL}/api/menu/${editingItemId}`,
          formData,
          {
            headers: {
              ...getAuthHeaders(),
              "Content-Type": "multipart/form-data"
            }
          }
        );

        const updatedMenu = menuItems.map((i) =>
          i._id === editingItemId ? res.data : i
        );
        setMenuItems(updatedMenu);
        setSuccess("Menu item updated successfully!");
      } else {
        const res = await axios.post(`${API_BASE_URL}/api/menu`, formData, {
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "multipart/form-data"
          }
        });

        setMenuItems([res.data, ...menuItems]);
        setSuccess("Item added successfully!");
      }

      handleCloseModal();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (editingItemId ? "Failed to update item." : "Failed to add item.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (item) => {
    const itemId = item._id || item.id;
    if (!itemId) {
      setError("Item ID is missing.");
      return;
    }

    try {
      setError("");
      await axios.delete(`${API_BASE_URL}/api/menu/${itemId}`, {
        headers: getAuthHeaders()
      });
      setMenuItems(menuItems.filter((i) => (i._id || i.id) !== itemId));
      setSuccess("Item deleted successfully!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete item.");
    }
  };

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", p: 3, mb: 6 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: "#1a1a1a", mb: 0.5 }}>
            Menu
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage only your restaurant's dishes. Other restaurants cannot modify your menu.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          disabled={missingProfile}
          onClick={handleOpenAddModal}
          sx={{
            backgroundColor: "#ff5722",
            fontWeight: "bold",
            borderRadius: 2,
            px: 3,
            py: 1.2,
            textTransform: "none",
            boxShadow: "none",
            "&:hover": { backgroundColor: "#e64a19", boxShadow: "none" }
          }}
        >
          Add item
        </Button>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            missingProfile ? (
              <Button color="inherit" size="small" onClick={() => navigate("/restaurant/profile")}>
                Go to Profile
              </Button>
            ) : (
              <Button color="inherit" size="small" onClick={fetchMenu}>
                Try again
              </Button>
            )
          }
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      <Box sx={{ display: "flex", gap: 2, mb: 4, flexWrap: "wrap", alignItems: "center" }}>
        <TextField
          placeholder="Search dishes..."
          variant="outlined"
          size="small"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{ flexGrow: 1, minWidth: 260, backgroundColor: "#fff", borderRadius: 2 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            )
          }}
        />

        <Box sx={{ display: "flex", gap: 1, overflowX: "auto", py: 1 }}>
          <Chip
            label="All"
            onClick={() => setSelectedCategory("All")}
            sx={{
              backgroundColor: selectedCategory === "All" ? "#212121" : "#f1f1f1",
              color: selectedCategory === "All" ? "#fff" : "#333",
              fontWeight: 600
            }}
          />
          {CATEGORIES.map((cat) => (
            <Chip
              key={cat}
              label={cat}
              onClick={() => setSelectedCategory(cat)}
              sx={{
                backgroundColor: selectedCategory === cat ? "#212121" : "#f1f1f1",
                color: selectedCategory === cat ? "#fff" : "#333",
                fontWeight: 600
              }}
            />
          ))}
        </Box>
      </Box>

      {fetching ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress color="warning" />
        </Box>
      ) : filteredItems.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 6,
            textAlign: "center",
            borderRadius: 3,
            border: "1px dashed #d1d5db",
            backgroundColor: "#fafafa"
          }}
        >
          <Typography variant="h6" color="text.secondary" gutterBottom>
            {missingProfile
              ? "Complete your restaurant profile first."
              : "No dishes found in your menu."}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {missingProfile
              ? "Set up your restaurant details so your menu stays linked to your account."
              : 'Click "Add item" to start building your restaurant catalog.'}
          </Typography>
          {missingProfile ? (
            <Button
              variant="contained"
              onClick={() => navigate("/restaurant/profile")}
              sx={{ textTransform: "none", backgroundColor: "#ff9800" }}
            >
              Set up profile
            </Button>
          ) : (
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={handleOpenAddModal}
              sx={{ textTransform: "none", borderColor: "#ff5722", color: "#ff5722" }}
            >
              Add your first item
            </Button>
          )}
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {filteredItems.map((item, index) => (
            <Grid item xs={12} sm={6} md={4} key={item._id || item.id || index}>
              <Card
                sx={{
                  borderRadius: 3,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                  border: "1px solid #eaeaea",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column"
                }}
              >
                {item.image ? (
                  <CardMedia
                    component="img"
                    height="180"
                    image={`${API_BASE_URL}${item.image}`}
                    alt={item.name}
                    sx={{ objectFit: "cover" }}
                  />
                ) : (
                  <Box
                    sx={{
                      height: 140,
                      backgroundColor: "#f3f4f6",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#9ca3af"
                    }}
                  >
                    <ImageIcon sx={{ fontSize: 40 }} />
                  </Box>
                )}
                <CardContent
                  sx={{
                    flexGrow: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    p: 2.5
                  }}
                >
                  <Box>
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        mb: 1
                      }}
                    >
                      <Typography variant="h6" sx={{ fontWeight: 600, fontSize: "1.1rem" }}>
                        {item.name}
                      </Typography>
                      <Typography
                        variant="h6"
                        sx={{ fontWeight: 700, color: "#2e7d32", fontSize: "1rem" }}
                      >
                        ₹{item.price}
                      </Typography>
                    </Box>

                    <Box sx={{ display: "flex", gap: 1, mb: 1.5 }}>
                      <Chip
                        label={item.category || "General"}
                        size="small"
                        sx={{ height: 22, fontSize: "0.75rem", backgroundColor: "#f3f4f6" }}
                      />
                      <Chip
                        label={item.isVeg === false ? "Non-veg" : "Veg"}
                        size="small"
                        color={item.isVeg === false ? "error" : "success"}
                        variant="outlined"
                        sx={{ height: 22, fontSize: "0.75rem" }}
                      />
                    </Box>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden"
                      }}
                    >
                      {item.description || "No description provided."}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "flex-end",
                      gap: 1,
                      mt: 2,
                      pt: 1,
                      borderTop: "1px solid #f1f1f1"
                    }}
                  >
                    <IconButton
                      size="small"
                      color="primary"
                      title="Edit item"
                      onClick={() => handleOpenEditModal(item)}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      title="Delete item"
                      onClick={() => handleDelete(item)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog
        open={openModal}
        onClose={handleCloseModal}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle
          sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {editingItemId ? "Edit Menu Item" : "Add Menu Item"}
          </Typography>
          <IconButton onClick={handleCloseModal} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ borderTop: "none", borderBottom: "none" }}>
          <Box
            component="label"
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              p: 3,
              mb: 3,
              border: "2px dashed #cbd5e1",
              borderRadius: 2,
              backgroundColor: "#f8fafc",
              cursor: "pointer",
              "&:hover": { backgroundColor: "#f1f5f9" }
            }}
          >
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="preview"
                style={{ width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 8 }}
              />
            ) : (
              <>
                <ImageIcon sx={{ fontSize: 36, color: "#64748b", mb: 1 }} />
                <Typography variant="body2" sx={{ fontWeight: 600, color: "#334155" }}>
                  {editingItemId ? "Replace photo" : "Add a photo"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  JPG or PNG, up to 2 MB. Dishes with photos get more orders.
                </Typography>
              </>
            )}
            <input type="file" accept="image/*" hidden onChange={handleImageChange} />
          </Box>

          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Item name"
                name="name"
                placeholder="e.g. Paneer tikka"
                value={form.name}
                onChange={handleChange}
                variant="outlined"
                size="small"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Price"
                name="price"
                type="number"
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>
                }}
                value={form.price}
                onChange={handleChange}
                variant="outlined"
                size="small"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Category"
                name="category"
                value={form.category}
                onChange={handleChange}
                variant="outlined"
                size="small"
              >
                {CATEGORIES.map((cat) => (
                  <MenuItem key={cat} value={cat}>
                    {cat}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description (optional)"
                name="description"
                placeholder="What makes it good? Mention key ingredients."
                multiline
                rows={3}
                value={form.description}
                onChange={handleChange}
                variant="outlined"
                size="small"
                helperText={`${form.description.length} / 120`}
              />
            </Grid>

            <Grid item xs={12}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mb: 1, fontWeight: 600 }}
              >
                Dietary preference
              </Typography>
              <Box sx={{ display: "flex", gap: 2 }}>
                <Button
                  variant={form.isVeg ? "contained" : "outlined"}
                  onClick={() => setForm({ ...form, isVeg: true })}
                  sx={{
                    flex: 1,
                    backgroundColor: form.isVeg ? "#e8f5e9" : "transparent",
                    color: form.isVeg ? "#2e7d32" : "#666",
                    borderColor: "#c8e6c9",
                    textTransform: "none",
                    fontWeight: 600,
                    "&:hover": { backgroundColor: "#c8e6c9" }
                  }}
                >
                  Veg
                </Button>
                <Button
                  variant={!form.isVeg ? "contained" : "outlined"}
                  onClick={() => setForm({ ...form, isVeg: false })}
                  sx={{
                    flex: 1,
                    backgroundColor: !form.isVeg ? "#ffebee" : "transparent",
                    color: !form.isVeg ? "#c62828" : "#666",
                    borderColor: "#ffcdd2",
                    textTransform: "none",
                    fontWeight: 600,
                    "&:hover": { backgroundColor: "#ffcdd2" }
                  }}
                >
                  Non-veg
                </Button>
              </Box>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button
            onClick={handleCloseModal}
            variant="outlined"
            sx={{ textTransform: "none", borderColor: "#cbd5e1", color: "#475569", borderRadius: 2 }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSaveItem}
            disabled={loading}
            variant="contained"
            sx={{
              backgroundColor: "#ff5722",
              fontWeight: "bold",
              borderRadius: 2,
              px: 4,
              textTransform: "none",
              boxShadow: "none",
              "&:hover": { backgroundColor: "#e64a19", boxShadow: "none" }
            }}
          >
            {loading ? (
              <CircularProgress size={20} color="inherit" />
            ) : editingItemId ? (
              "Save changes"
            ) : (
              "Add item"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
