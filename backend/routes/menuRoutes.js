import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  Paper,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  CardMedia
} from "@mui/material";
import FastfoodIcon from "@mui/icons-material/Fastfood";

export default function ManageMenu() {
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  
  const [form, setForm] = useState({
    name: "",
    price: "",
    description: ""
  });
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Retrieve the logged-in restaurant ID from localStorage
  const restaurantId = localStorage.getItem("restaurantId");

  useEffect(() => {
    const fetchMenu = async () => {
      if (!restaurantId) {
        setError("Restaurant ID not found. Please save your profile first under the 'Profile' tab.");
        setLoading(false);
        return;
      }
      try {
        const res = await axios.get(`http://localhost:5000/api/restaurant/${restaurantId}/menu`);
        setMenu(res.data);
      } catch (err) {
        console.error(err);
        setError("Failed to load menu items from the server.");
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
  }, [restaurantId]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setImageFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!restaurantId) {
      alert("Please setup your restaurant profile first.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccessMsg("");

    const data = new FormData();
    data.append("name", form.name);
    data.append("price", form.price);
    data.append("description", form.description);
    data.append("restaurant", restaurantId); // Ensures it maps properly to your restaurant ID
    if (imageFile) {
      data.append("image", imageFile);
    }

    try {
      const res = await axios.post("http://localhost:5000/api/menu", data, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setMenu([...menu, res.data]);
      setForm({ name: "", price: "", description: "" });
      setImageFile(null);
      setSuccessMsg("Menu item added successfully and saved to MongoDB!");
    } catch (err) {
      console.error(err);
      setError("Failed to add menu item.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
        <CircularProgress color="warning" />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto", p: 3 }}>
      <Typography variant="h4" fontWeight="bold" mb={3} display="flex" alignItems="center" gap={1}>
        <FastfoodIcon /> Manage Menu
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
      {successMsg && <Alert severity="success" sx={{ mb: 3 }}>{successMsg}</Alert>}

      {/* Add New Item Form */}
      <Paper sx={{ p: 4, mb: 4, borderRadius: 2 }} elevation={2}>
        <Typography variant="h6" fontWeight="bold" mb={2}>
          Add New Item
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Item Name"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Price (₹)"
                name="price"
                type="number"
                value={form.price}
                onChange={handleChange}
                required
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Description"
                name="description"
                value={form.description}
                onChange={handleChange}
              />
            </Grid>
            <Grid item xs={12} sm={6} sx={{ display: "flex", alignItems: "center" }}>
              <Button variant="outlined" component="label" fullWidth sx={{ height: "56px", textTransform: "none" }}>
                {imageFile ? imageFile.name : "Upload Image"}
                <input type="file" hidden onChange={handleFileChange} accept="image/*" />
              </Button>
            </Grid>
            <Grid item xs={12} sm={6} sx={{ display: "flex", alignItems: "center" }}>
              <Button
                type="submit"
                variant="contained"
                fullWidth
                sx={{ height: "56px", backgroundColor: "#ff9800", "&:hover": { backgroundColor: "#f57c00" } }}
                disabled={submitting}
              >
                {submitting ? "Adding Item..." : "ADD ITEM"}
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      {/* Display Existing Menu Items */}
      <Typography variant="h6" fontWeight="bold" mb={2}>
        Your Restaurant Menu
      </Typography>
      <Grid container spacing={3}>
        {menu.length === 0 ? (
          <Grid item xs={12}>
            <Typography color="text.secondary">No menu items available yet. Add your first item above!</Typography>
          </Grid>
        ) : (
          menu.map((item) => (
            <Grid item xs={12} sm={6} md={4} key={item._id}>
              <Card sx={{ borderRadius: 2, height: "100%", display: "flex", flexDirection: "column" }} elevation={2}>
                {item.image && (
                  <CardMedia
                    component="img"
                    height="160"
                    image={`http://localhost:5000${item.image}`}
                    alt={item.name}
                  />
                )}
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" fontWeight="bold">
                    {item.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>
                    {item.description}
                  </Typography>
                  <Typography variant="subtitle1" fontWeight="bold" color="orange">
                    ₹{item.price}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))
        )}
      </Grid>
    </Box>
  );
}