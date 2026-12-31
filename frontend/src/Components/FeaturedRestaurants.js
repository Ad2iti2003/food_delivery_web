import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Card,
  CardMedia,
  CardContent,
  Typography,
  Grid,
  Chip,
  Button,
  Paper,
  CircularProgress,
  Alert,
  FormControl,
  Select,
  MenuItem
} from "@mui/material";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import AddBusinessIcon from "@mui/icons-material/AddBusiness";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import API_BASE_URL from "../config";

export default function FeaturedRestaurants({
  restaurants = [],
  loading = false,
  error = "",
  locationLabel = "",
  hasSearched = false,
  hasCoords = false,
  radiusKm = 15,
  onRadiusChange,
  onReset
}) {
  const navigate = useNavigate();

  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();

  const handleCreateProfile = () => {
    if (storedUser?.role === "restaurant") {
      navigate("/restaurant/profile");
    } else {
      const params = new URLSearchParams({ role: "restaurant" });
      if (locationLabel && locationLabel !== "your current location") {
        params.set("address", locationLabel);
      }
      navigate(`/register?${params.toString()}`);
    }
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", px: 4, py: 5 }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
          mb: 3
        }}
      >
        <Box>
          <Typography variant="h5" fontWeight="bold">
            {hasSearched && locationLabel
              ? `Restaurants near "${locationLabel}"`
              : "Nearby & Available Restaurants"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {restaurants.length > 0
              ? `${restaurants.length} restaurant${restaurants.length === 1 ? "" : "s"} found`
              : hasSearched
              ? "No matching restaurant found at this location."
              : "Browse registered restaurants and their menus."}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
          {hasCoords && onRadiusChange && (
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <Select
                value={radiusKm}
                onChange={(e) => onRadiusChange(Number(e.target.value))}
              >
                <MenuItem value={5}>Within 5 km</MenuItem>
                <MenuItem value={10}>Within 10 km</MenuItem>
                <MenuItem value={15}>Within 15 km</MenuItem>
                <MenuItem value={30}>Within 30 km</MenuItem>
                <MenuItem value={100}>Within 100 km</MenuItem>
              </Select>
            </FormControl>
          )}
          {hasSearched && onReset && (
            <Button variant="outlined" size="small" onClick={onReset} sx={{ textTransform: "none" }}>
              Show All
            </Button>
          )}
          <Button
            variant="outlined"
            color="warning"
            size="small"
            startIcon={<AddBusinessIcon />}
            onClick={handleCreateProfile}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            {storedUser?.role === "restaurant" ? "My Restaurant Profile" : "Add Restaurant"}
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress color="warning" />
        </Box>
      ) : restaurants.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            textAlign: "center",
            borderRadius: 3,
            border: "1px dashed #ffb74d",
            backgroundColor: "#fff8f0"
          }}
        >
          <RestaurantIcon sx={{ fontSize: 48, color: "#ff9800", mb: 1 }} />
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            {locationLabel
              ? `No restaurants available near "${locationLabel}" yet`
              : "No restaurants available yet"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3, maxWidth: 500, mx: "auto" }}>
            Own a restaurant in this area? Create your restaurant profile to add your
            address, upload your menu, and start receiving orders separately.
          </Typography>
          <Box sx={{ display: "flex", justifyContent: "center", gap: 2, flexWrap: "wrap" }}>
            <Button
              variant="contained"
              startIcon={<AddBusinessIcon />}
              onClick={handleCreateProfile}
              sx={{
                backgroundColor: "#ff9800",
                textTransform: "none",
                fontWeight: "bold",
                px: 3,
                "&:hover": { backgroundColor: "#fb8c00" }
              }}
            >
              {storedUser?.role === "restaurant"
                ? "Complete Restaurant Profile"
                : "Create Restaurant Profile"}
            </Button>
            {hasSearched && onReset && (
              <Button
                variant="outlined"
                onClick={onReset}
                sx={{ textTransform: "none" }}
              >
                View All Restaurants
              </Button>
            )}
          </Box>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {restaurants.map((r) => (
            <Grid item xs={12} sm={6} md={4} key={r._id}>
              <Card
                onClick={() => navigate(`/restaurants/${r._id}`)}
                sx={{
                  borderRadius: 3,
                  boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
                  border: "1px solid #eaeaea",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  cursor: "pointer",
                  transition: "transform 0.15s ease",
                  "&:hover": { transform: "translateY(-3px)" }
                }}
              >
                {r.image ? (
                  <CardMedia
                    component="img"
                    height="170"
                    image={`${API_BASE_URL}${r.image}`}
                    alt={r.name}
                    sx={{ objectFit: "cover" }}
                  />
                ) : (
                  <Box
                    sx={{
                      height: 150,
                      background: "linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#ff9800"
                    }}
                  >
                    <RestaurantIcon sx={{ fontSize: 48 }} />
                  </Box>
                )}

                <CardContent sx={{ flexGrow: 1, display: "flex", flexDirection: "column", gap: 1 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1 }}>
                    <Typography variant="h6" fontWeight="bold">
                      {r.name}
                    </Typography>
                    {r.distanceKm !== null && r.distanceKm !== undefined && (
                      <Chip
                        label={`${r.distanceKm} km`}
                        size="small"
                        color="warning"
                        variant="outlined"
                      />
                    )}
                  </Box>

                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    {r.cuisine && <Chip label={r.cuisine} size="small" />}
                    <Chip
                      label={`${r.menuCount ?? r.menuItems?.length ?? 0} items`}
                      size="small"
                      color="success"
                      variant="outlined"
                    />
                  </Box>

                  {(r.city || r.address) && (
                    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 0.5, mt: 0.5 }}>
                      <LocationOnIcon sx={{ fontSize: 16, color: "#ff9800", mt: 0.3 }} />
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
                        {[r.address, r.city, r.pincode].filter(Boolean).join(", ")}
                      </Typography>
                    </Box>
                  )}

                  {r.openingHours && (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <AccessTimeIcon sx={{ fontSize: 15, color: "#666" }} />
                      <Typography variant="caption" color="text.secondary">
                        {r.openingHours}
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ mt: "auto", pt: 1 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      color="warning"
                      size="small"
                      sx={{ textTransform: "none", fontWeight: 600 }}
                    >
                      View Menu & Order
                    </Button>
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
