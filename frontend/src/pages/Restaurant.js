import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardMedia,
  CardContent,
  Chip,
  Button,
  CircularProgress,
  Alert,
  Avatar
} from "@mui/material";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import PhoneIcon from "@mui/icons-material/Phone";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import { useCart } from "../Context/CartContext";
import API_BASE_URL from "../config";

export default function Restaurant() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    const loadRestaurant = async () => {
      try {
        setLoading(true);
        setError("");
        const [restRes, menuRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/restaurant/${id}`),
          axios.get(`${API_BASE_URL}/api/restaurant/${id}/menu`)
        ]);
        setRestaurant(restRes.data);
        setMenu(menuRes.data);
      } catch (err) {
        setError(err.response?.data?.message || "Restaurant not found.");
      } finally {
        setLoading(false);
      }
    };
    loadRestaurant();
  }, [id]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress color="warning" />
      </Box>
    );
  }

  if (error || !restaurant) {
    return (
      <Box sx={{ maxWidth: 800, mx: "auto", p: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error || "Restaurant not found."}
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/")}>
          Back to Home
        </Button>
      </Box>
    );
  }

  const fullAddress = [
    restaurant.address,
    restaurant.landmark,
    restaurant.city,
    restaurant.state,
    restaurant.pincode
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", p: 4 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/")}
        sx={{ mb: 2, textTransform: "none" }}
      >
        Back to Restaurants
      </Button>

      {/* Restaurant Profile Header */}
      <Paper
        elevation={0}
        sx={{
          p: 4,
          mb: 4,
          borderRadius: 3,
          border: "1px solid #eaeaea",
          display: "flex",
          gap: 3,
          alignItems: "center",
          flexWrap: "wrap"
        }}
      >
        <Avatar
          src={restaurant.image ? `${API_BASE_URL}${restaurant.image}` : ""}
          sx={{
            width: 96,
            height: 96,
            backgroundColor: "#fff3e0",
            color: "#ff9800"
          }}
        >
          <RestaurantIcon sx={{ fontSize: 44 }} />
        </Avatar>

        <Box sx={{ flex: 1, minWidth: 240 }}>
          <Typography variant="h4" fontWeight="bold">
            {restaurant.name}
          </Typography>
          <Box sx={{ display: "flex", gap: 1, my: 1, flexWrap: "wrap" }}>
            {restaurant.cuisine && <Chip label={restaurant.cuisine} color="warning" size="small" />}
            <Chip label={`${menu.length} dishes`} size="small" variant="outlined" />
          </Box>
          {fullAddress && (
            <Box sx={{ display: "flex", alignItems: "flex-start", gap: 0.7, mt: 0.5 }}>
              <LocationOnIcon sx={{ fontSize: 18, color: "#ff9800", mt: 0.2 }} />
              <Typography variant="body2" color="text.secondary">
                {fullAddress}
              </Typography>
            </Box>
          )}
          <Box sx={{ display: "flex", gap: 3, mt: 1, flexWrap: "wrap" }}>
            {restaurant.phone && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <PhoneIcon sx={{ fontSize: 16, color: "#666" }} />
                <Typography variant="body2" color="text.secondary">
                  {restaurant.phone}
                </Typography>
              </Box>
            )}
            {restaurant.openingHours && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <AccessTimeIcon sx={{ fontSize: 16, color: "#666" }} />
                <Typography variant="body2" color="text.secondary">
                  {restaurant.openingHours}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Paper>

      {/* Menu Section */}
      <Typography variant="h5" fontWeight="bold" mb={3}>
        Menu
      </Typography>

      {menu.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            textAlign: "center",
            borderRadius: 3,
            border: "1px dashed #d1d5db",
            backgroundColor: "#fafafa"
          }}
        >
          <Typography color="text.secondary">
            This restaurant hasn't added any menu items yet.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {menu.map((item) => (
            <Grid item xs={12} sm={6} md={4} key={item._id}>
              <Card
                sx={{
                  borderRadius: 3,
                  border: "1px solid #eaeaea",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column"
                }}
                elevation={0}
              >
                {item.image && (
                  <CardMedia
                    component="img"
                    height="170"
                    image={`${API_BASE_URL}${item.image}`}
                    alt={item.name}
                    sx={{ objectFit: "cover" }}
                  />
                )}
                <CardContent
                  sx={{
                    flexGrow: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between"
                  }}
                >
                  <Box>
                    <Typography variant="h6" fontWeight="bold">
                      {item.name}
                    </Typography>
                    <Box sx={{ display: "flex", gap: 0.7, my: 1 }}>
                      {item.category && <Chip label={item.category} size="small" />}
                      <Chip
                        label={item.isVeg === false ? "Non-veg" : "Veg"}
                        size="small"
                        color={item.isVeg === false ? "error" : "success"}
                        variant="outlined"
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {item.description || "Delicious dish freshly prepared."}
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 2 }}>
                    <Typography variant="h6" color="success.main" fontWeight="bold">
                      ₹{item.price}
                    </Typography>
                    {storedUser?.role !== "restaurant" && (
                      <Button
                        variant="contained"
                        color="warning"
                        size="small"
                        startIcon={<AddShoppingCartIcon />}
                        onClick={() =>
                          addToCart({
                            ...item,
                            restaurant: { _id: restaurant._id, name: restaurant.name }
                          })
                        }
                        sx={{ textTransform: "none", fontWeight: 600 }}
                      >
                        Add to Cart
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
