import React, { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";

import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
  AppBar,
  CssBaseline,
  Divider
} from "@mui/material";
import API_BASE_URL from "../config";

const drawerWidth = 240;

export default function RestaurantDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [restaurantName, setRestaurantName] = useState("");

  useEffect(() => {
    const loadProfileName = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setRestaurantName("");
        return;
      }

      try {
        const res = await fetch(`${API_BASE_URL}/api/restaurant/my-profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setRestaurantName(data.name || "");
          if (data._id) {
            localStorage.setItem("restaurantId", data._id);
          }
        } else {
          setRestaurantName("");
        }
      } catch {
        setRestaurantName("");
      }
    };

    loadProfileName();
    window.addEventListener("restaurantProfileUpdated", loadProfileName);
    window.addEventListener("userUpdated", loadProfileName);
    return () => {
      window.removeEventListener("restaurantProfileUpdated", loadProfileName);
      window.removeEventListener("userUpdated", loadProfileName);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("restaurantId");
    window.dispatchEvent(new Event("userUpdated"));
    navigate("/login");
  };

  const menuItems = [
    { text: "Dashboard", path: "/restaurant" },
    { text: "Manage Menu", path: "/restaurant/menu" },
    { text: "Orders", path: "/restaurant/orders" },
    { text: "Profile", path: "/restaurant/profile" }
  ];

  const storedUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();

  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />

      {/* Top App Bar */}
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: "orange"
        }}
      >
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Typography variant="h6" noWrap>
            {restaurantName ? `${restaurantName} — Panel` : "Restaurant Panel"}
          </Typography>
          {storedUser?.email && (
            <Typography variant="body2" noWrap>
              {storedUser.email}
            </Typography>
          )}
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: {
            width: drawerWidth,
            boxSizing: "border-box"
          }
        }}
      >
        <Toolbar />
        <Box sx={{ overflow: "auto" }}>
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography variant="subtitle1" fontWeight="bold" noWrap>
              {restaurantName || storedUser?.name || "My Restaurant"}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap display="block">
              {storedUser?.email || ""}
            </Typography>
          </Box>
          <Divider />
          <List>
            {menuItems.map((item) => (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  selected={location.pathname === item.path}
                  onClick={() => navigate(item.path)}
                >
                  <ListItemText primary={item.text} />
                </ListItemButton>
              </ListItem>
            ))}

            {/* Logout */}
            <ListItem disablePadding>
              <ListItemButton onClick={handleLogout}>
                <ListItemText primary="Logout" />
              </ListItemButton>
            </ListItem>
          </List>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
