import React, { useState } from "react";
import { useNavigate } from "react-router-dom";


import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  InputAdornment,
  IconButton
} from "@mui/material";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import axios from "axios";
import API_BASE_URL from "../config";


export default function Login() {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();




const handleLogin = async (e) => {
  e.preventDefault();
  try {
    const res = await axios.post(`${API_BASE_URL}/api/auth/login`, {
      email,
      password
    });

    // ✅ save token
    localStorage.setItem("token", res.data.token);

    // ✅ save complete user object
    localStorage.setItem("user", JSON.stringify(res.data.user));

    // ✅ keep restaurantId strictly scoped to the logged-in user
    if (res.data.user?.role === "restaurant" && res.data.user?.restaurantId) {
      localStorage.setItem("restaurantId", res.data.user.restaurantId);
    } else {
      localStorage.removeItem("restaurantId");
    }

    // ✅ notify navbar to update
    window.dispatchEvent(new Event("userUpdated"));

    alert("Login Successful!");
    setPassword("");
    setEmail("");

    const user = res.data.user;
    if (user.role === "admin")      navigate("/admin");
    else if (user.role === "restaurant") navigate("/restaurant");
    else navigate("/");

  } catch (err) {
    alert(err.response?.data?.msg || "Login failed");
  }
};


  return (
    <Box
      sx={{
        minHeight: "90vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background:
          "linear-gradient(to right, #fff3e0, #ffe0b2)"
      }}
    >
      <Paper
        elevation={6}
        sx={{
          padding: 4,
          width: 350,
          borderRadius: 3
        }}
      >
        <Typography variant="h4" align="center" fontWeight="bold">
          Login
        </Typography>

        <Typography align="center" color="text.secondary" mb={3}>
          Welcome back to FoodWagon
        </Typography>

        <form onSubmit={handleLogin}>
          <TextField
            fullWidth
            label="Email"
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <EmailIcon />
                </InputAdornment>
              )
            }}
            required
          />

          <TextField
            fullWidth
            label="Password"
            type={showPassword ? "text" : "password"}
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <LockIcon />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              )
            }}
            required
          />

          <Button
            type="submit"
            variant="contained"
            fullWidth
            sx={{
              mt: 3,
              backgroundColor: "#ff9800",
              ":hover": { backgroundColor: "#fb8c00" }
            }}
          >
            Login
          </Button>
        </form>

        <Typography align="center" mt={2}>
          Don't have an account?{" "}
          <span
  style={{ color: "#ff9800", cursor: "pointer" }}
  onClick={() => navigate("/register")}
>
  Register
</span>


        </Typography>
      </Paper>
    </Box>
  );
}

