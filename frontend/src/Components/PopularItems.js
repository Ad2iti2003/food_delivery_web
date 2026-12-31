import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Button,
  Chip,
  CircularProgress
} from "@mui/material";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";
import { useCart } from "../Context/CartContext";
import API_BASE_URL from "../config";

export default function PopularItems({
  items: propItems,
  loading = false,
  locationLabel = "",
  hasSearched = false
}) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [fallbackItems, setFallbackItems] = useState([]);

  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    if (propItems === undefined) {
      axios
        .get(`${API_BASE_URL}/api/menu`)
        .then((res) => setFallbackItems(res.data))
        .catch((err) => console.error("Error fetching popular items:", err));
    }
  }, [propItems]);

  const items = propItems !== undefined ? propItems : fallbackItems;

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", px: 4, py: 3 }}>
      <Typography variant="h5" fontWeight="bold" mb={0.5}>
        {hasSearched && locationLabel
          ? `Menu Items near "${locationLabel}"`
          : "Popular Items"}
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        {items.length > 0
          ? "Dishes loaded directly from available restaurants."
          : hasSearched
          ? "No menu items available in this area yet."
          : "No items available yet."}
      </Typography>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
          <CircularProgress color="warning" />
        </Box>
      ) : items.length === 0 ? (
        <Typography color="text.secondary">
          {hasSearched
            ? "Try expanding the search radius or add a restaurant profile for this location."
            : "No items available yet."}
        </Typography>
      ) : (
        <Grid container spacing={3}>
          {items.map((item) => (
            <Grid item xs={12} sm={6} md={3} key={item._id || item.id}>
              <Card
                sx={{
                  borderRadius: 3,
                  boxShadow: 2,
                  height: "100%",
                  display: "flex",
                  flexDirection: "column"
                }}
              >
                {item.image && (
                  <CardMedia
                    component="img"
                    height="140"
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
                    {item.restaurant?.name && (
                      <Typography
                        variant="caption"
                        color="warning.main"
                        fontWeight="bold"
                        display="block"
                        sx={{ cursor: "pointer" }}
                        onClick={() => navigate(`/restaurants/${item.restaurant._id}`)}
                      >
                        {item.restaurant.name}
                        {item.restaurant.distanceKm !== null &&
                        item.restaurant.distanceKm !== undefined
                          ? ` • ${item.restaurant.distanceKm} km`
                          : ""}
                      </Typography>
                    )}
                    <Box sx={{ display: "flex", gap: 0.5, my: 0.8, flexWrap: "wrap" }}>
                      {item.category && (
                        <Chip
                          label={item.category}
                          size="small"
                          sx={{ height: 20, fontSize: "0.7rem" }}
                        />
                      )}
                      {item.isVeg !== undefined && (
                        <Chip
                          label={item.isVeg === false ? "Non-veg" : "Veg"}
                          size="small"
                          color={item.isVeg === false ? "error" : "success"}
                          variant="outlined"
                          sx={{ height: 20, fontSize: "0.7rem" }}
                        />
                      )}
                    </Box>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        my: 1,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden"
                      }}
                    >
                      {item.description}
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 1 }}>
                    <Typography variant="subtitle1" fontWeight="bold" color="success.main">
                      ₹{item.price}
                    </Typography>
                    {storedUser?.role !== "restaurant" && (
                      <Button
                        size="small"
                        variant="contained"
                        color="warning"
                        startIcon={<AddShoppingCartIcon />}
                        onClick={() => addToCart(item)}
                        sx={{ textTransform: "none", fontWeight: 600 }}
                      >
                        Add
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
