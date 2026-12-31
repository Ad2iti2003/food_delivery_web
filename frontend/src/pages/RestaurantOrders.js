import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box, Typography, Card, CardContent, Grid,
  MenuItem, Select, FormControl, InputLabel,
  Chip, CircularProgress, Alert, Button, Paper
} from "@mui/material";
import API_BASE_URL from "../config";

const statusColors = {
  "Pending":          "warning",
  "Preparing":        "info",
  "Out for Delivery": "secondary",
  "Delivered":        "success",
  "Cancelled":        "error"
};

export default function RestaurantOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [missingProfile, setMissingProfile] = useState(false);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setMissingProfile(false);
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `${API_BASE_URL}/api/orders/restaurant-orders`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrders(res.data);
    } catch (err) {
      if (err.response?.status === 404) {
        setMissingProfile(true);
        setError("Please complete your restaurant profile before viewing orders.");
      } else {
        setError(err.response?.data?.message || "Failed to load orders.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      setError("");
      const token = localStorage.getItem("token");
      await axios.put(
        `${API_BASE_URL}/api/orders/${id}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrders(orders.map((o) =>
        o._id === id ? { ...o, status: newStatus } : o
      ));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status.");
    }
  };

  if (loading) return <CircularProgress color="warning" />;

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" mb={0.5}>
        Restaurant Orders
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Showing only orders placed for your restaurant.
      </Typography>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          action={
            missingProfile ? (
              <Button color="inherit" size="small" onClick={() => navigate("/restaurant/profile")}>
                Go to Profile
              </Button>
            ) : (
              <Button color="inherit" size="small" onClick={fetchOrders}>
                Retry
              </Button>
            )
          }
        >
          {error}
        </Alert>
      )}

      {!missingProfile && orders.length === 0 ? (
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
          <Typography variant="h6" color="text.secondary">
            No orders for your restaurant yet.
          </Typography>
          <Typography variant="body2" color="text.secondary" mt={1}>
            When customers order your dishes, they will appear here separately from other restaurants.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {orders.map((order) => (
            <Grid item xs={12} md={6} key={order._id}>
              <Card sx={{ borderRadius: 2, border: "1px solid #eaeaea" }} elevation={0}>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="h6" fontWeight="bold">
                      Order #{order._id.slice(-6).toUpperCase()}
                    </Typography>
                    <Chip
                      label={order.paymentStatus || "Pending"}
                      size="small"
                      color={
                        order.paymentStatus === "Paid"
                          ? "success"
                          : order.paymentStatus === "Awaiting Verification"
                          ? "info"
                          : order.paymentStatus === "Failed"
                          ? "error"
                          : "default"
                      }
                      variant="outlined"
                    />
                  </Box>

                  <Typography variant="body2" color="text.secondary">
                    {new Date(order.createdAt).toLocaleString()}
                  </Typography>

                  {order.user && (
                    <Typography mt={1}>
                      <strong>Customer:</strong> {order.user.name} — {order.user.email}
                      {order.user.phone ? ` (${order.user.phone})` : ""}
                    </Typography>
                  )}

                  <Typography mt={1}>
                    <strong>Items:</strong>{" "}
                    {order.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                  </Typography>

                  <Typography mt={1}>
                    <strong>Delivery Address:</strong> {order.deliveryAddress}
                  </Typography>

                  <Typography mt={1}>
                    <strong>Payment:</strong> {order.paymentMethod}
                    {order.upiUtr ? ` (UTR: ${order.upiUtr})` : ""}
                  </Typography>

                  <Typography mt={1} color="orange" fontWeight="bold">
                    Total: ₹{order.totalPrice}
                  </Typography>

                  <Box mt={2} display="flex" alignItems="center" gap={2}>
                    <Chip
                      label={order.status}
                      color={statusColors[order.status] || "default"}
                    />
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                      <InputLabel>Update Status</InputLabel>
                      <Select
                        value={order.status}
                        label="Update Status"
                        onChange={(e) =>
                          handleStatusChange(order._id, e.target.value)
                        }
                      >
                        <MenuItem value="Pending">Pending</MenuItem>
                        <MenuItem value="Preparing">Preparing</MenuItem>
                        <MenuItem value="Out for Delivery">Out for Delivery</MenuItem>
                        <MenuItem value="Delivered">Delivered</MenuItem>
                        <MenuItem value="Cancelled">Cancelled</MenuItem>
                      </Select>
                    </FormControl>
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
