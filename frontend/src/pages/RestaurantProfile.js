import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  Paper,
  Alert,
  CircularProgress,
  Avatar
} from "@mui/material";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import AddPhotoAlternateIcon from "@mui/icons-material/AddPhotoAlternate";
import EditIcon from "@mui/icons-material/Edit";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import API_BASE_URL from "../config";

const EMPTY_PROFILE = {
  name: "",
  email: "",
  phone: "",
  cuisine: "",
  openingHours: "",
  address: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
  latitude: "",
  longitude: "",
  image: ""
};

export default function RestaurantProfile() {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [savedProfile, setSavedProfile] = useState(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [isEditing, setIsEditing] = useState(false);

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem("token");
    const storedUser = (() => {
      try {
        return JSON.parse(localStorage.getItem("user"));
      } catch {
        return null;
      }
    })();

    if (!token) {
      setFetching(false);
      setMessage({ text: "Please log in again to manage your restaurant profile.", type: "error" });
      return;
    }

    try {
      setFetching(true);
      const res = await fetch(`${API_BASE_URL}/api/restaurant/my-profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        const loaded = {
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          cuisine: data.cuisine || "",
          openingHours: data.openingHours || "",
          address: data.address || "",
          landmark: data.landmark || "",
          city: data.city || "",
          state: data.state || "",
          pincode: data.pincode || "",
          latitude: data.latitude ?? "",
          longitude: data.longitude ?? "",
          image: data.image || ""
        };
        setProfile(loaded);
        setSavedProfile(loaded);
        setHasProfile(true);
        setImagePreview(data.image ? `${API_BASE_URL}${data.image}` : "");
        setImageFile(null);
        setIsEditing(false);

        if (data._id) {
          localStorage.setItem("restaurantId", data._id);
          if (storedUser) {
            localStorage.setItem(
              "user",
              JSON.stringify({ ...storedUser, restaurantId: data._id })
            );
          }
        }
      } else if (res.status === 404) {
        setHasProfile(false);
        setSavedProfile(null);
        localStorage.removeItem("restaurantId");
        setProfile({
          ...EMPTY_PROFILE,
          name: storedUser?.name || "",
          email: storedUser?.email || "",
          phone: storedUser?.phone || ""
        });
        setImagePreview("");
        setImageFile(null);
        setIsEditing(true);
      } else {
        const errData = await res.json().catch(() => ({}));
        setMessage({
          text: errData.message || errData.msg || "Failed to load restaurant profile.",
          type: "error"
        });
      }
    } catch (err) {
      console.error("Error fetching restaurant profile:", err);
      setMessage({ text: "Error connecting to backend server.", type: "error" });
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();
          if (data) {
            const addr = data.address || {};
            setProfile((prev) => ({
              ...prev,
              address: data.display_name || `Lat: ${latitude}, Lon: ${longitude}`,
              city: addr.city || addr.town || addr.village || prev.city,
              state: addr.state || prev.state,
              pincode: addr.postcode || prev.pincode,
              latitude,
              longitude
            }));
          } else {
            setProfile((prev) => ({
              ...prev,
              address: `Lat: ${latitude}, Lon: ${longitude}`,
              latitude,
              longitude
            }));
          }
        } catch (error) {
          console.error("Geocoding error:", error);
          setProfile((prev) => ({
            ...prev,
            address: `Lat: ${latitude}, Lon: ${longitude}`,
            latitude,
            longitude
          }));
        } finally {
          setLocating(false);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        alert("Unable to retrieve your location. Please check browser permissions.");
        setLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const handleCancelEdit = () => {
    if (savedProfile) {
      setProfile(savedProfile);
      setImagePreview(savedProfile.image ? `${API_BASE_URL}${savedProfile.image}` : "");
    }
    setImageFile(null);
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!profile.name.trim() || !profile.email.trim()) {
      setMessage({ text: "Restaurant name and email are required.", type: "error" });
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setMessage({ text: "Session expired. Please log in again.", type: "error" });
      return;
    }

    setLoading(true);
    setMessage({ text: "", type: "" });

    try {
      const url = `${API_BASE_URL}/api/restaurant/my-profile`;
      const method = hasProfile ? "PUT" : "POST";

      const formData = new FormData();
      formData.append("name", profile.name.trim());
      formData.append("email", profile.email.trim());
      formData.append("phone", profile.phone);
      formData.append("cuisine", profile.cuisine);
      formData.append("openingHours", profile.openingHours);
      formData.append("address", profile.address);
      formData.append("landmark", profile.landmark);
      formData.append("city", profile.city);
      formData.append("state", profile.state);
      formData.append("pincode", profile.pincode);
      if (profile.latitude !== "" && profile.longitude !== "") {
        formData.append("latitude", profile.latitude);
        formData.append("longitude", profile.longitude);
      }
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.msg || "Failed to save profile");
      }

      const updated = {
        name: data.name || "",
        email: data.email || "",
        phone: data.phone || "",
        cuisine: data.cuisine || "",
        openingHours: data.openingHours || "",
        address: data.address || "",
        landmark: data.landmark || "",
        city: data.city || "",
        state: data.state || "",
        pincode: data.pincode || "",
        latitude: data.latitude ?? "",
        longitude: data.longitude ?? "",
        image: data.image || ""
      };
      setProfile(updated);
      setSavedProfile(updated);
      setHasProfile(true);
      setImageFile(null);
      setImagePreview(data.image ? `${API_BASE_URL}${data.image}` : "");

      if (data._id) {
        localStorage.setItem("restaurantId", data._id);
        const storedUser = (() => {
          try {
            return JSON.parse(localStorage.getItem("user"));
          } catch {
            return null;
          }
        })();
        if (storedUser) {
          localStorage.setItem(
            "user",
            JSON.stringify({ ...storedUser, restaurantId: data._id })
          );
        }
      }

      window.dispatchEvent(new Event("restaurantProfileUpdated"));
      setMessage({ text: "Restaurant profile & address saved successfully!", type: "success" });
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving profile:", error);
      setMessage({ text: error.message || "Failed to save profile.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return "MR";
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  };

  if (fetching) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress color="warning" />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 780, mx: "auto", p: 3, mb: 6 }}>
      {/* Page Header */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: "#1a1a1a", mb: 0.5 }}>
            Restaurant profile
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Your restaurant's own profile and store address — separate from other restaurants and customer accounts.
          </Typography>
        </Box>

        {!isEditing && hasProfile && (
          <Button
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={() => setIsEditing(true)}
            sx={{ textTransform: "none", borderRadius: 2, borderColor: "#ff9800", color: "#e65100", "&:hover": { backgroundColor: "#fff8e1" } }}
          >
            Edit Profile
          </Button>
        )}
      </Box>

      {message.text && (
        <Alert severity={message.type} sx={{ mb: 3 }} onClose={() => setMessage({ text: "", type: "" })}>
          {message.text}
        </Alert>
      )}

      {/* Brand / Logo Card */}
      <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 3, border: "1px solid #eaeaea" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 3, flexWrap: "wrap" }}>
          <Box position="relative">
            <Avatar
              src={imagePreview}
              sx={{
                width: 80,
                height: 80,
                backgroundColor: "#fff3e0",
                color: "#ff9800",
                fontWeight: "bold",
                fontSize: "1.5rem",
                border: "2px dashed #ffb74d"
              }}
            >
              {!imagePreview && getInitials(profile.name)}
            </Avatar>
            {isEditing && (
              <Button
                component="label"
                size="small"
                sx={{
                  position: "absolute",
                  bottom: -4,
                  right: -4,
                  minWidth: 28,
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  backgroundColor: "#212121",
                  color: "#fff",
                  "&:hover": { backgroundColor: "#000" }
                }}
              >
                <AddPhotoAlternateIcon sx={{ fontSize: 14 }} />
                <input type="file" hidden accept="image/*" onChange={handleFileChange} />
              </Button>
            )}
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {profile.name || "My Restaurant"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {isEditing
                ? "Upload your restaurant logo or storefront image."
                : "Logo locked. Click 'Edit Profile' to change."}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Contact & Business Details Section */}
      <Paper elevation={0} sx={{ p: 4, mb: 3, borderRadius: 3, border: "1px solid #eaeaea" }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
          Restaurant details
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          We use these to display your storefront and send order alerts.
        </Typography>

        <Grid container spacing={3}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Restaurant name"
              name="name"
              value={profile.name}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Cuisine type"
              name="cuisine"
              placeholder="e.g. North Indian, Chinese"
              value={profile.cuisine}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Business email"
              name="email"
              value={profile.email}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Business phone"
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Opening hours"
              name="openingHours"
              placeholder="e.g. 10:00 AM - 11:00 PM"
              value={profile.openingHours}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Dedicated Restaurant Store Address Section */}
      <Paper elevation={0} sx={{ p: 4, mb: 4, borderRadius: 3, border: "1px solid #eaeaea" }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
          Restaurant address (Pickup / Store Location)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Stored separately from customer delivery addresses. Used to calculate delivery distance and show your outlet location.
        </Typography>

        {isEditing && (
          <Box sx={{ mb: 3 }}>
            <Button
              variant="outlined"
              startIcon={locating ? <CircularProgress size={18} /> : <MyLocationIcon />}
              onClick={handleGetCurrentLocation}
              disabled={locating}
              sx={{
                textTransform: "none",
                borderColor: "#d1d5db",
                color: "#374151",
                borderRadius: 2,
                px: 3,
                py: 1,
                "&:hover": { borderColor: "#9ca3af", backgroundColor: "#f9fafb" }
              }}
            >
              {locating ? "Detecting location..." : "Use current location"}
            </Button>
          </Box>
        )}

        <Grid container spacing={3}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Full street address"
              name="address"
              multiline
              rows={3}
              value={profile.address}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Landmark (optional)"
              name="landmark"
              placeholder="e.g. Near City Mall"
              value={profile.landmark}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="City"
              name="city"
              value={profile.city}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="State"
              name="state"
              value={profile.state}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Pincode"
              name="pincode"
              value={profile.pincode}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Action Button Bar */}
      {isEditing && (
        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
          {hasProfile && (
            <Button
              variant="outlined"
              onClick={handleCancelEdit}
              sx={{ textTransform: "none", color: "#6b7280", borderColor: "#d1d5db" }}
            >
              Cancel
            </Button>
          )}
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={loading}
            sx={{
              backgroundColor: "#ff9800",
              fontWeight: "bold",
              px: 6,
              py: 1.5,
              borderRadius: 2,
              boxShadow: "none",
              "&:hover": { backgroundColor: "#f57c00", boxShadow: "none" }
            }}
          >
            {loading ? "Saving Changes..." : hasProfile ? "SAVE CHANGES" : "CREATE PROFILE"}
          </Button>
        </Box>
      )}

      {!isEditing && hasProfile && (
        <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 1 }}>
          <CheckCircleIcon color="success" />
          <Typography variant="body1" sx={{ fontWeight: 600, color: "success.main" }}>
            Saved
          </Typography>
        </Box>
      )}
    </Box>
  );
}
