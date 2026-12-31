import React, { useState, useEffect, useCallback } from "react";
import {
  Box, Paper, Typography, List, ListItemButton,
  ListItemIcon, ListItemText, Divider
} from "@mui/material";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import PaymentOutlinedIcon from "@mui/icons-material/PaymentOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";

import Myaddress from "./profile/MyAddresses";
import MyOrders from "./profile/MyOrders";
import Payments from "./profile/Payments";
import AccountDetails from "./profile/AccountDetails";
import API_BASE_URL from "../config";

function Profile() {
  const [userName, setUserName] = useState("Guest User");
  const [userEmail, setUserEmail] = useState("");
  const menuItems = [
    { text: "My address", key: "address", icon: <LocationOnOutlinedIcon /> },
    { text: "My Orders",    key: "orders",    icon: <ShoppingBagOutlinedIcon /> },
    { text: "Payments",     key: "payments",  icon: <PaymentOutlinedIcon /> },
    { text: "Account",      key: "account",   icon: <LockOutlinedIcon /> },
    { text: "Logout",       key: "logout",    icon: <LogoutOutlinedIcon /> }
  ];

  const [selectedSection,   setSelectedSection]   = useState("address");
  const [isEditingAccount,  setIsEditingAccount]  = useState(false);
  const [isEditingAddress,  setIsEditingAddress]  = useState(false);
  const [newAddress,        setNewAddress]        = useState("");
  const [addresses,         setAddresses]         = useState([]);
  const [accountData,       setAccountData]       = useState({
    name: "", email: "", phone: "", address: ""
  });

  const persistUser = (updated) => {
    try {
      const existing = JSON.parse(localStorage.getItem("user")) || {};
      const merged = { ...existing, ...updated };
      localStorage.setItem("user", JSON.stringify(merged));
      window.dispatchEvent(new Event("userUpdated"));
    } catch {
      // ignore storage errors
    }
  };

  const applyUserData = useCallback((data) => {
    setUserName(data.name || "Guest User");
    setUserEmail(data.email || "");
    setAccountData({
      name: data.name || "",
      email: data.email || "",
      phone: data.phone || "",
      address: data.address || ""
    });
    setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
  }, []);

  // Fetch latest user profile & saved addresses from MongoDB
  useEffect(() => {
    const token = localStorage.getItem("token");
    const storedUser = (() => {
      try {
        return JSON.parse(localStorage.getItem("user"));
      } catch {
        return null;
      }
    })();

    if (storedUser) {
      applyUserData(storedUser);
    }

    if (!token) return;

    fetch(`${API_BASE_URL}/api/user/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          applyUserData(data);
          persistUser(data);
        }
      })
      .catch((err) => console.error("Error loading profile:", err));
  }, [applyUserData]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("restaurantId");
    window.dispatchEvent(new Event("userUpdated"));
    window.location.href = "/login";
  };

  const handleMenuClick = (key) => {
    if (key === "logout") {
      handleLogout();
    } else {
      setSelectedSection(key);
    }
  };

  const handleAccountChange = (e) => {
    const { name, value } = e.target;
    setAccountData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddressChange = (index, field, value) => {
    setAddresses((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const getAuthHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`
  });

  const handleSaveAccount = async () => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      const res = await fetch(
        `${API_BASE_URL}/api/user/update/${storedUser._id}`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify(accountData)
        }
      );
      if (!res.ok) throw new Error("Update failed");
      const data = await res.json();
      applyUserData(data);
      persistUser(data);
      setIsEditingAccount(false);
      alert("Profile updated successfully!");
    } catch (error) {
      console.error(error);
      alert("Failed to update profile.");
    }
  };

  const handleSaveaddress = async () => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      const res = await fetch(
        `${API_BASE_URL}/api/user/update/${storedUser._id}`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({ addresses })
        }
      );
      if (!res.ok) throw new Error("Update failed");
      const data = await res.json();
      applyUserData(data);
      persistUser(data);
      setIsEditingAddress(false);
      alert("Addresses updated successfully!");
    } catch (error) {
      console.error(error);
      alert("Failed to update addresses.");
    }
  };

  const addNewAddress = async () => {
    if (!newAddress.trim()) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/user/addresses`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          fullAddress: newAddress.trim(),
          setAsDefault: addresses.length === 0
        })
      });
      if (!res.ok) throw new Error("Add address failed");
      const data = await res.json();
      setAddresses(data.addresses || []);
      setAccountData((prev) => ({ ...prev, address: data.address || "" }));
      persistUser({ addresses: data.addresses, address: data.address });
      setNewAddress("");
    } catch (error) {
      console.error(error);
      alert("Failed to add address.");
    }
  };

  const deleteAddress = async (index) => {
    const target = addresses[index];
    if (!target) return;

    if (target._id) {
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/user/addresses/${target._id}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
          }
        );
        if (!res.ok) throw new Error("Delete failed");
        const data = await res.json();
        setAddresses(data.addresses || []);
        setAccountData((prev) => ({ ...prev, address: data.address || "" }));
        persistUser({ addresses: data.addresses, address: data.address });
      } catch (error) {
        console.error(error);
      }
      return;
    }

    const updated = addresses.filter((_, i) => i !== index);
    setAddresses(updated);
  };

  const setPrimaryAddress = async (index) => {
    const target = addresses[index];
    if (!target) return;

    if (target._id) {
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/user/addresses/${target._id}/default`,
          {
            method: "PUT",
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
          }
        );
        if (!res.ok) throw new Error("Set default failed");
        const data = await res.json();
        setAddresses(data.addresses || []);
        setAccountData((prev) => ({ ...prev, address: data.address || "" }));
        persistUser({ addresses: data.addresses, address: data.address });
      } catch (error) {
        console.error(error);
      }
      return;
    }

    const updated = addresses.map((addr, i) => ({
      ...addr,
      isPrimary: i === index
    }));
    setAddresses(updated);
  };

  return (
    <Box sx={{
      minHeight: "100vh", backgroundColor: "#f5f5f5",
      display: "flex", justifyContent: "center",
      alignItems: "center", p: 3
    }}>
      <Paper elevation={2} sx={{
        width: "100%", maxWidth: 1000,
        display: "flex", minHeight: 520, borderRadius: 2
      }}>
        {/* Sidebar */}
        <Box sx={{
          width: 260, borderRight: "1px solid #e0e0e0",
          backgroundColor: "#fafafa"
        }}>
          <Box sx={{ p: 2, borderBottom: "1px solid #e0e0e0" }}>
            <Typography variant="h6" sx={{ mb: 0.5, fontWeight: 600 }}>
              {userName}
            </Typography>
            <Typography variant="body2" sx={{ color: "#666" }}>
              {userEmail}
            </Typography>
          </Box>

          <List disablePadding>
            {menuItems.map((item, index) => (
              <React.Fragment key={index}>
                <ListItemButton
                  onClick={() => handleMenuClick(item.key)}
                  sx={{
                    py: 1.6, px: 2,
                    backgroundColor:
                      selectedSection === item.key ? "#eeeeee" : "transparent",
                    "&:hover": { backgroundColor: "#f0f0f0" }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: "#666" }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.text}
                    primaryTypographyProps={{ fontSize: 15, color: "#444" }}
                  />
                </ListItemButton>
                <Divider />
              </React.Fragment>
            ))}
          </List>
        </Box>

        {/* Right Panel */}
        <Box sx={{ flex: 1, p: 4 }}>
          {selectedSection === "address" && (
            <Myaddress
              address={addresses}
              newAddress={newAddress}
              setNewAddress={setNewAddress}
              addNewAddress={addNewAddress}
              deleteAddress={deleteAddress}
              isEditingAddress={isEditingAddress}
              setIsEditingAddress={setIsEditingAddress}
              handleAddressChange={handleAddressChange}
              handleSaveaddress={handleSaveaddress}
              setPrimaryAddress={setPrimaryAddress}
            />
          )}
          {selectedSection === "orders"   && <MyOrders />}
          {selectedSection === "payments" && <Payments />}
          {selectedSection === "account"  && (
            <AccountDetails
              accountData={accountData}
              isEditingAccount={isEditingAccount}
              setIsEditingAccount={setIsEditingAccount}
              handleAccountChange={handleAccountChange}
              handleSaveAccount={handleSaveAccount}
            />
          )}
        </Box>
      </Paper>
    </Box>
  );
}

export default Profile;
