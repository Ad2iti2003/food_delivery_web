import React, { useState, useEffect } from "react";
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

export default function RestaurantProfile() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    image: ""
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });
  
  // 👈 New state to track edit vs saved mode
  const [isEditing, setIsEditing] = useState(false);

  // Load existing profile from MongoDB if restaurantId exists in localStorage
  useEffect(() => {
    const storedRestaurantId = localStorage.getItem("restaurantId");
    if (storedRestaurantId) {
      fetch(`http://localhost:5000/api/restaurant/${storedRestaurantId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data) {
            setProfile({
              name: data.name || "",
              email: data.email || "",
              phone: data.phone || "",
              address: data.address || "",
              image: data.image || ""
            });
            if (data.image) {
              setImagePreview(`http://localhost:5000${data.image}`);
            }
            // If data exists, default to view mode (Saved)
            setIsEditing(false);
          }
        })
        .catch((err) => {
          console.error("Error fetching restaurant profile:", err);
          setIsEditing(true); // Default to editing if error/not found
        });
    } else {
      // If no ID exists in localStorage, user needs to create one
      setIsEditing(true);
    }
  }, []);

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
          if (data && data.display_name) {
            setProfile((prev) => ({ ...prev, address: data.display_name }));
          } else {
            setProfile((prev) => ({ ...prev, address: `Lat: ${latitude}, Lon: ${longitude}` }));
          }
        } catch (error) {
          console.error("Geocoding error:", error);
          setProfile((prev) => ({ ...prev, address: `Lat: ${latitude}, Lon: ${longitude}` }));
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

  const handleSave = async () => {
    setLoading(true);
    setMessage({ text: "", type: "" });

    try {
      const storedRestaurantId = localStorage.getItem("restaurantId");
      const url = storedRestaurantId
        ? `http://localhost:5000/api/restaurant/${storedRestaurantId}`
        : "http://localhost:5000/api/restaurant";
      const method = storedRestaurantId ? "PUT" : "POST";

      const formData = new FormData();
      formData.append("name", profile.name);
      formData.append("email", profile.email);
      formData.append("phone", profile.phone);
      formData.append("address", profile.address);
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const response = await fetch(url, {
        method: method,
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save profile");
      }

      if (data._id) {
        localStorage.setItem("restaurantId", data._id);
      }

      setMessage({ text: "Restaurant profile saved successfully in MongoDB!", type: "success" });
      setIsEditing(false); // Switch back to "Saved / Edit" view mode
    } catch (error) {
      console.error("Error saving profile:", error);
      setMessage({ text: "Failed to save profile. Check backend server.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return "MR";
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  };

  return (
    <Box sx={{ maxWidth: 750, mx: "auto", p: 3, mb: 6 }}>
      {/* Page Header */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: "#1a1a1a", mb: 0.5 }}>
            Restaurant profile
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Customers see these details when they find and order from you.
          </Typography>
        </Box>

        {/* Top-right toggle button for Saved vs Edit */}
        {!isEditing && (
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
        <Alert severity={message.type} sx={{ mb: 3 }}>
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
              {isEditing ? "Upload your restaurant logo or storefront image." : "Logo locked. Click 'Edit Profile' to change."}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Contact Details Section */}
      <Paper elevation={0} sx={{ p: 4, mb: 3, borderRadius: 3, border: "1px solid #eaeaea" }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
          Contact details
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          We use these to send order alerts and receipts.
        </Typography>

        <Grid container spacing={3}>
          <Grid item xs={12}>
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
              label="Email"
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
              label="Phone number"
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              disabled={!isEditing}
              variant="outlined"
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Location Section */}
      <Paper elevation={0} sx={{ p: 4, mb: 4, borderRadius: 3, border: "1px solid #eaeaea" }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
          Location
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Delivery distance and time are calculated from this address.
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

        <TextField
          fullWidth
          label="Full address"
          name="address"
          multiline
          rows={3}
          value={profile.address}
          onChange={handleChange}
          disabled={!isEditing}
          variant="outlined"
        />
      </Paper>

      {/* Action Button Bar: Shows Save Changes only when editing, otherwise shows Saved state */}
      {isEditing && (
        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
          <Button
            variant="outlined"
            onClick={() => setIsEditing(false)}
            sx={{ textTransform: "none", color: "#6b7280", borderColor: "#d1d5db" }}
          >
            Cancel
          </Button>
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
            {loading ? "Saving Changes..." : "SAVE CHANGES"}
          </Button>
        </Box>
      )}

      {!isEditing && (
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