import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  InputAdornment,
  IconButton,
  MenuItem
} from "@mui/material";

import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import PersonIcon from "@mui/icons-material/Person";
import PhoneIcon from "@mui/icons-material/Phone";
import HomeIcon from "@mui/icons-material/Home";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

import axios from "axios";
import API_BASE_URL from "../config";

export default function Register() {

  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    cuisine: "",
    password: "",
    role: "user"
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const roleParam = params.get("role");
    const addrParam = params.get("address");
    if (roleParam === "restaurant" || addrParam) {
      setFormData((prev) => ({
        ...prev,
        role: roleParam === "restaurant" ? "restaurant" : prev.role,
        address: addrParam || prev.address
      }));
    }
  }, [location.search]);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Handle Input Change
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // Register User
  const handleRegister = async (e) => {
    e.preventDefault();

    console.log("Form Data:", formData);   // ✅ Debug

    const { name, email, phone, address, city, state, pincode, cuisine, password, role } = formData;

    if (!name || !email || !password) {
      return alert("Please fill all required fields");
    }

    if (password.length < 6) {
      return alert("Password must be at least 6 characters");
    }

    if (phone && !/^[0-9]{10}$/.test(phone)) {
      return alert("Enter valid 10 digit phone number");
    }

    try {

      setLoading(true);

      const response = await axios.post(
        `${API_BASE_URL}/api/auth/register`,
        {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          cuisine: cuisine.trim(),
          password,
          role
        }
      );

      console.log("Server Response:", response.data); // ✅ Debug

      alert(
        role === "restaurant"
          ? "Restaurant account and profile created successfully!"
          : "Account created successfully!"
      );

      setFormData({
        name: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        cuisine: "",
        password: "",
        role: "user"
      });

      navigate("/login");

    } catch (err) {

      console.error(err);

      alert(
        err.response?.data?.message ||
        err.response?.data?.msg ||
        "Registration failed"
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "90vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(to right, #fff3e0, #ffe0b2)"
      }}
    >
      <Paper elevation={6} sx={{ padding: 4, width: 420, borderRadius: 3 }}>

        <Typography variant="h4" align="center" fontWeight="bold">
          Create Account
        </Typography>

        <Typography align="center" color="text.secondary" mb={3}>
          Join FoodWagon 🍔
        </Typography>

        <form onSubmit={handleRegister} autoComplete="off">

          {/* Name */}
          <TextField
            fullWidth
            label={formData.role === "restaurant" ? "Restaurant Name" : "Full Name"}
            name="name"
            margin="normal"
            value={formData.name}
            onChange={handleChange}
            required
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonIcon />
                </InputAdornment>
              )
            }}
          />

          {/* Email */}
          <TextField
            fullWidth
            type="email"
            label="Email"
            name="email"
            margin="normal"
            value={formData.email}
            onChange={handleChange}
            required
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <EmailIcon />
                </InputAdornment>
              )
            }}
          />

          {/* Phone */}
          <TextField
            fullWidth
            label="Phone Number"
            name="phone"
            margin="normal"
            value={formData.phone}
            onChange={handleChange}
            inputProps={{ maxLength: 10 }}
            placeholder="10-digit mobile number"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PhoneIcon />
                </InputAdornment>
              )
            }}
          />

          {/* Address */}
          <TextField
            fullWidth
            label={formData.role === "restaurant" ? "Restaurant Address" : "Delivery Address"}
            name="address"
            margin="normal"
            value={formData.address}
            onChange={handleChange}
            multiline
            rows={2}
            placeholder={
              formData.role === "restaurant"
                ? "Shop no, Street, City, State"
                : "House no, Street, City, State"
            }
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <HomeIcon />
                </InputAdornment>
              )
            }}
          />

          {/* Extra fields only for restaurant accounts */}
          {formData.role === "restaurant" && (
            <>
              <TextField
                fullWidth
                label="Cuisine Type (optional)"
                name="cuisine"
                margin="normal"
                value={formData.cuisine}
                onChange={handleChange}
                placeholder="e.g. North Indian, Chinese, Italian"
              />
              <Box sx={{ display: "flex", gap: 1.5 }}>
                <TextField
                  fullWidth
                  label="City"
                  name="city"
                  margin="normal"
                  value={formData.city}
                  onChange={handleChange}
                />
                <TextField
                  fullWidth
                  label="State"
                  name="state"
                  margin="normal"
                  value={formData.state}
                  onChange={handleChange}
                />
              </Box>
              <TextField
                fullWidth
                label="Pincode"
                name="pincode"
                margin="normal"
                value={formData.pincode}
                onChange={handleChange}
              />
            </>
          )}

          {/* Password */}
          <TextField
            fullWidth
            label="Password"
            name="password"
            margin="normal"
            type={showPassword ? "text" : "password"}
            value={formData.password}
            onChange={handleChange}
            required
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockIcon />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />

          {/* Role */}
          <TextField
            select
            fullWidth
            label="Register As"
            name="role"
            margin="normal"
            value={formData.role}
            onChange={handleChange}
          >
            <MenuItem value="user">User</MenuItem>
            <MenuItem value="restaurant">Restaurant Owner</MenuItem>
          </TextField>

          {/* Submit */}
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={loading}
            sx={{
              mt: 3,
              backgroundColor: "#ff9800",
              ":hover": { backgroundColor: "#fb8c00" }
            }}
          >
            {loading ? "Registering..." : "Register"}
          </Button>

        </form>

        <Typography align="center" mt={2}>
          Already have an account?{" "}
          <span
            style={{ color: "#ff9800", cursor: "pointer" }}
            onClick={() => navigate("/login")}
          >
            Login
          </span>
        </Typography>

      </Paper>
    </Box>
  );
}