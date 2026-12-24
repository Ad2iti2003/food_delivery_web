import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Typography,
  Button,
  Divider,
  IconButton,
  Paper,
  TextField,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  Alert,
  Chip,
  Checkbox,
  CircularProgress
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import DeleteIcon from "@mui/icons-material/Delete";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import AddLocationAltIcon from "@mui/icons-material/AddLocationAlt";
import StarIcon from "@mui/icons-material/Star";
import { useCart } from "../Context/CartContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import UpiQrDialog from "../Components/UpiQrDialog";

export default function Cart() {
  const {
    cart, removeFromCart, increaseQty,
    decreaseQty, totalPrice, clearCart
  } = useCart();

  const navigate = useNavigate();

  // Saved addresses from user profile
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [address, setAddress] = useState("");
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  // Add new address form state
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddressText, setNewAddressText] = useState("");
  const [setAsDefault, setSetAsDefault] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [locating, setLocating] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [paymentConfig, setPaymentConfig] = useState({
    provider: "upi",
    configured: true,
    upiId: "",
    merchantName: "FoodWagon",
    usingDefaultUpi: false
  });
  const [upiDialogOpen, setUpiDialogOpen] = useState(false);
  const [upiPaymentData, setUpiPaymentData] = useState(null);
  const [pendingOrderIds, setPendingOrderIds] = useState([]);
  const [confirmingUpi, setConfirmingUpi] = useState(false);
  const [upiError, setUpiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("token");

  // Fetch public UPI merchant config from backend
  useEffect(() => {
    axios
      .get("http://localhost:5000/api/payment/config")
      .then((res) => setPaymentConfig(res.data))
      .catch(() => {});
  }, []);

  const syncUserInStorage = (patch) => {
    try {
      const existing = JSON.parse(localStorage.getItem("user")) || {};
      localStorage.setItem("user", JSON.stringify({ ...existing, ...patch }));
      window.dispatchEvent(new Event("userUpdated"));
    } catch {
      // ignore storage errors
    }
  };

  const applyAddresses = useCallback((list = [], fallbackString = "") => {
    setSavedAddresses(list);
    if (list.length > 0) {
      const defaultAddr = list.find((a) => a.isPrimary) || list[0];
      setSelectedAddressId(defaultAddr._id || "");
      setAddress(defaultAddr.fullAddress || "");
      setShowAddAddress(false);
    } else if (fallbackString && fallbackString.trim()) {
      setSelectedAddressId("");
      setAddress(fallbackString.trim());
      setShowAddAddress(false);
    } else {
      setSelectedAddressId("");
      setAddress("");
      setShowAddAddress(true);
    }
  }, []);

  // Automatically fetch user's saved profile addresses on mount
  useEffect(() => {
    if (!token) {
      setShowAddAddress(true);
      return;
    }

    const loadUserAddresses = async () => {
      try {
        setLoadingAddresses(true);
        const res = await axios.get("http://localhost:5000/api/user/me", {
          headers: { Authorization: `Bearer ${token}` }
        });
        const user = res.data;
        applyAddresses(user.addresses || [], user.address || "");
        syncUserInStorage({ addresses: user.addresses || [], address: user.address || "" });
      } catch (err) {
        // Fallback to localStorage user if request fails
        try {
          const cached = JSON.parse(localStorage.getItem("user"));
          if (cached) {
            applyAddresses(cached.addresses || [], cached.address || "");
          } else {
            setShowAddAddress(true);
          }
        } catch {
          setShowAddAddress(true);
        }
      } finally {
        setLoadingAddresses(false);
      }
    };

    loadUserAddresses();
  }, [token, applyAddresses]);

  const handleSelectSavedAddress = (addrObj) => {
    setSelectedAddressId(addrObj._id);
    setAddress(addrObj.fullAddress);
    setError("");
  };

  const handleSetDefaultAddress = async (addressId) => {
    if (!token) return;
    try {
      setError("");
      const res = await axios.put(
        `http://localhost:5000/api/user/addresses/${addressId}/default`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updatedList = res.data.addresses || [];
      setSavedAddresses(updatedList);
      const defaultAddr = updatedList.find((a) => a.isPrimary);
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr._id);
        setAddress(defaultAddr.fullAddress);
      }
      syncUserInStorage({ addresses: updatedList, address: res.data.address || "" });
      setSuccess("Default delivery address updated!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to set default address.");
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();
          const detected = data?.display_name || `Lat: ${latitude}, Lon: ${longitude}`;
          setShowAddAddress(true);
          setNewAddressText(detected);
          if (!token) {
            setAddress(detected);
          }
        } catch {
          const fallback = `Lat: ${latitude}, Lon: ${longitude}`;
          setShowAddAddress(true);
          setNewAddressText(fallback);
          if (!token) {
            setAddress(fallback);
          }
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setError("Location permission denied. Please enter your address manually.");
      },
      { enableHighAccuracy: true }
    );
  };

  const handleSaveNewAddress = async () => {
    const trimmed = newAddressText.trim();
    if (!trimmed) {
      setError("Please enter an address to save.");
      return;
    }

    if (!token) {
      setAddress(trimmed);
      setShowAddAddress(false);
      return;
    }

    try {
      setSavingAddress(true);
      setError("");
      const res = await axios.post(
        "http://localhost:5000/api/user/addresses",
        {
          fullAddress: trimmed,
          setAsDefault: setAsDefault || savedAddresses.length === 0
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updatedList = res.data.addresses || [];
      const added = res.data.addedAddress;
      setSavedAddresses(updatedList);
      setSelectedAddressId(added?._id || "");
      setAddress(added?.fullAddress || trimmed);
      setNewAddressText("");
      setSetAsDefault(false);
      setShowAddAddress(false);
      syncUserInStorage({ addresses: updatedList, address: res.data.address || "" });
      setSuccess(res.data.message || "Address saved to your profile!");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save address.");
    } finally {
      setSavingAddress(false);
    }
  };

  const headers = { Authorization: `Bearer ${token}` };

  // Place order in DB first, then handle payment
  const createOrder = async (finalAddress) => {
    const orderItems = cart.map((item) => ({
      menuItem: item._id,
      name:     item.name,
      price:    item.price,
      quantity: item.quantity,
      image:    item.image
    }));

    const res = await axios.post(
      "http://localhost:5000/api/orders",
      {
        items:           orderItems,
        totalPrice,
        deliveryAddress: finalAddress,
        paymentMethod
      },
      { headers }
    );
    return res.data;
  };

  // Handle Cash on Delivery
  const handleCOD = async (finalAddress) => {
    try {
      setLoading(true);
      setError("");
      await createOrder(finalAddress);
      setSuccess("Order placed successfully!");
      clearCart();
      setTimeout(() => navigate("/my-orders"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to place order.");
    } finally {
      setLoading(false);
    }
  };

  // Handle Dynamic UPI QR Payment
  const handleUpiPayment = async (finalAddress) => {
    try {
      setLoading(true);
      setError("");
      setUpiError("");

      // Step 1 — Create order(s) in MongoDB (split automatically per restaurant)
      const savedOrder = await createOrder(finalAddress);
      const orderIds = savedOrder.orderIds || [savedOrder._id];
      setPendingOrderIds(orderIds);

      // Step 2 — Generate dynamic UPI QR code using authoritative server-side total
      const { data: qrData } = await axios.post(
        "http://localhost:5000/api/payment/upi/create-qr",
        { orderIds },
        { headers }
      );

      setUpiPaymentData(qrData);
      setUpiDialogOpen(true);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate UPI QR code.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmUpi = async (utr) => {
    try {
      setConfirmingUpi(true);
      setUpiError("");

      const res = await axios.post(
        "http://localhost:5000/api/payment/upi/confirm",
        {
          orderIds: pendingOrderIds,
          transactionRef: upiPaymentData?.transactionRef,
          utr
        },
        { headers }
      );

      setUpiDialogOpen(false);
      setUpiPaymentData(null);
      setPendingOrderIds([]);
      setSuccess(
        res.data?.message ||
          "UPI payment submitted! Your order is awaiting verification."
      );
      clearCart();
      setTimeout(() => navigate("/my-orders"), 2000);
    } catch (err) {
      setUpiError(
        err.response?.data?.message || "Failed to confirm UPI payment."
      );
    } finally {
      setConfirmingUpi(false);
    }
  };

  const handleCancelUpi = async () => {
    if (pendingOrderIds.length > 0) {
      await axios
        .post(
          "http://localhost:5000/api/payment/upi/cancel",
          { orderIds: pendingOrderIds },
          { headers }
        )
        .catch(() => {});
    }
    setUpiDialogOpen(false);
    setUpiPaymentData(null);
    setPendingOrderIds([]);
    setUpiError("");
    setError("UPI payment cancelled. You can retry checkout anytime.");
  };

  // Main handler
  const handlePlaceOrder = async () => {
    if (!token) {
      navigate("/login");
      return;
    }

    const finalAddress = (showAddAddress && newAddressText.trim()
      ? newAddressText.trim()
      : address
    ).trim();

    if (!finalAddress) {
      setError("Please select, detect, or enter a delivery address.");
      return;
    }

    if (paymentMethod === "Cash on Delivery") {
      await handleCOD(finalAddress);
    } else {
      await handleUpiPayment(finalAddress);
    }
  };

  if (cart.length === 0 && !success) {
    return (
      <Box sx={{
        minHeight: "80vh", display: "flex",
        flexDirection: "column", alignItems: "center",
        justifyContent: "center", gap: 2
      }}>
        <Typography variant="h5">Your cart is empty</Typography>
        <Button variant="contained" color="warning" onClick={() => navigate("/")}>
          Browse Menu
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 960, mx: "auto", p: 4 }}>
      <Typography variant="h4" fontWeight="bold" mb={3}>
        Your Cart
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      {/* Cart Items */}
      {cart.length > 0 && (
        <Paper elevation={2} sx={{ borderRadius: 2, overflow: "hidden", mb: 3 }}>
          {cart.map((item, index) => (
            <Box key={item._id}>
              <Box sx={{
                display: "flex", alignItems: "center",
                justifyContent: "space-between", p: 2
              }}>
                <Box
                  component="img"
                  src={item.image
                    ? `http://localhost:5000${item.image}`
                    : "https://img.icons8.com/color/96/food.png"}
                  alt={item.name}
                  sx={{ width: 70, height: 70, borderRadius: 2, objectFit: "cover" }}
                />
                <Box sx={{ flex: 1, mx: 2 }}>
                  <Typography fontWeight="bold">{item.name}</Typography>
                  {item.restaurant?.name && (
                    <Typography variant="caption" color="warning.main" fontWeight="bold" display="block">
                      {item.restaurant.name}
                    </Typography>
                  )}
                  <Typography variant="body2" color="text.secondary">
                    {item.description}
                  </Typography>
                  <Typography color="orange" fontWeight="bold">
                    ₹{item.price}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <IconButton
                    size="small"
                    onClick={() => decreaseQty(item._id)}
                    sx={{ border: "1px solid #ddd" }}
                  >
                    <RemoveIcon fontSize="small" />
                  </IconButton>
                  <Typography fontWeight="bold" sx={{ minWidth: 24, textAlign: "center" }}>
                    {item.quantity}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={() => increaseQty(item._id)}
                    sx={{ border: "1px solid #ddd" }}
                  >
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Box>
                <Box sx={{ ml: 2, textAlign: "right" }}>
                  <Typography fontWeight="bold">
                    ₹{item.price * item.quantity}
                  </Typography>
                  <IconButton color="error" size="small" onClick={() => removeFromCart(item._id)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
              </Box>
              {index < cart.length - 1 && <Divider />}
            </Box>
          ))}
        </Paper>
      )}

      <Box sx={{ display: "flex", gap: 3, flexWrap: "wrap", alignItems: "flex-start" }}>
        {/* Delivery + Payment */}
        <Paper elevation={2} sx={{ flex: 1, minWidth: 320, p: 3, borderRadius: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, flexWrap: "wrap", gap: 1 }}>
            <Typography variant="h6" fontWeight="bold">
              Delivery Details
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={locating ? <CircularProgress size={16} /> : <MyLocationIcon />}
              onClick={handleUseCurrentLocation}
              disabled={locating}
              sx={{ textTransform: "none", borderColor: "#ff9800", color: "#e65100" }}
            >
              {locating ? "Detecting..." : "Use Current Location"}
            </Button>
          </Box>

          {/* Saved Profile Addresses */}
          {loadingAddresses ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, my: 2 }}>
              <CircularProgress size={20} color="warning" />
              <Typography variant="body2" color="text.secondary">
                Loading your saved addresses...
              </Typography>
            </Box>
          ) : savedAddresses.length > 0 ? (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" color="text.secondary" mb={1}>
                Saved Addresses from Your Profile
              </Typography>
              {savedAddresses.map((addr) => {
                const isSelected = selectedAddressId === addr._id && !showAddAddress;
                return (
                  <Paper
                    key={addr._id}
                    variant="outlined"
                    onClick={() => {
                      setShowAddAddress(false);
                      handleSelectSavedAddress(addr);
                    }}
                    sx={{
                      p: 1.5,
                      mb: 1.2,
                      cursor: "pointer",
                      borderRadius: 2,
                      borderColor: isSelected ? "#ff9800" : "#e0e0e0",
                      backgroundColor: isSelected ? "#fff8f0" : "#fff"
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
                      <Radio
                        checked={isSelected}
                        color="warning"
                        size="small"
                        sx={{ p: 0.5, mt: -0.2 }}
                      />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: isSelected ? 600 : 400 }}>
                          {addr.fullAddress}
                        </Typography>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.8, flexWrap: "wrap" }}>
                          {addr.isPrimary ? (
                            <Chip
                              icon={<StarIcon sx={{ fontSize: 14 }} />}
                              label="Default"
                              size="small"
                              color="success"
                              sx={{ height: 22, fontSize: "0.72rem" }}
                            />
                          ) : (
                            <Button
                              size="small"
                              variant="text"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSetDefaultAddress(addr._id);
                              }}
                              sx={{
                                p: 0,
                                minWidth: 0,
                                textTransform: "none",
                                fontSize: "0.78rem",
                                color: "#e65100"
                              }}
                            >
                              Set as Default
                            </Button>
                          )}
                        </Box>
                      </Box>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          ) : (
            <Alert severity="info" sx={{ mb: 2 }}>
              {token
                ? "No saved address in your profile yet. Add one below or use your current location."
                : "Log in to fetch saved addresses, or enter a delivery address below."}
            </Alert>
          )}

          {/* Add New Address toggle / form */}
          {!showAddAddress ? (
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddLocationAltIcon />}
              onClick={() => {
                setShowAddAddress(true);
                setSetAsDefault(savedAddresses.length === 0);
              }}
              sx={{ mb: 3, textTransform: "none" }}
            >
              Add New Address
            </Button>
          ) : (
            <Box
              sx={{
                p: 2,
                mb: 3,
                border: "1px dashed #ffb74d",
                borderRadius: 2,
                backgroundColor: "#fffbf5"
              }}
            >
              <Typography variant="subtitle2" fontWeight="bold" mb={1}>
                Add / Use Another Delivery Address
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={2}
                size="small"
                label="Full Delivery Address"
                placeholder="House no, Street, Landmark, City, Pincode"
                value={newAddressText}
                onChange={(e) => {
                  setNewAddressText(e.target.value);
                  if (!token) setAddress(e.target.value);
                }}
                sx={{ mb: 1, backgroundColor: "#fff" }}
              />
              {token && (
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      color="warning"
                      checked={setAsDefault}
                      onChange={(e) => setSetAsDefault(e.target.checked)}
                    />
                  }
                  label={
                    <Typography variant="body2">Set as default address</Typography>
                  }
                  sx={{ mb: 1, display: "block" }}
                />
              )}
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                {token && (
                  <Button
                    size="small"
                    variant="contained"
                    color="warning"
                    disabled={savingAddress}
                    onClick={handleSaveNewAddress}
                    sx={{ textTransform: "none", fontWeight: 600 }}
                  >
                    {savingAddress ? "Saving..." : "Save Address"}
                  </Button>
                )}
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={locating ? <CircularProgress size={14} /> : <MyLocationIcon />}
                  disabled={locating}
                  onClick={handleUseCurrentLocation}
                  sx={{ textTransform: "none" }}
                >
                  Detect Location
                </Button>
                {savedAddresses.length > 0 && (
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => {
                      setShowAddAddress(false);
                      setNewAddressText("");
                    }}
                    sx={{ textTransform: "none" }}
                  >
                    Cancel
                  </Button>
                )}
              </Box>
            </Box>
          )}

          <FormControl>
            <FormLabel>Payment Method</FormLabel>
            <RadioGroup
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <FormControlLabel
                value="Cash on Delivery"
                control={<Radio color="warning" />}
                label="Cash on Delivery"
              />
              <FormControlLabel
                value="UPI QR"
                control={<Radio color="warning" />}
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <span>Dynamic UPI / QR Code</span>
                    <Chip
                      label={paymentConfig.usingDefaultUpi ? "Demo UPI" : "Ready"}
                      size="small"
                      color={paymentConfig.usingDefaultUpi ? "warning" : "success"}
                      variant="outlined"
                      sx={{ height: 20, fontSize: "0.7rem" }}
                    />
                  </Box>
                }
              />
            </RadioGroup>
            {paymentMethod === "UPI QR" && (
              <Typography variant="caption" color="text.secondary" mt={0.5}>
                Scan QR with GPay, PhonePe, Paytm, or BHIM. Enter UTR reference after paying.
              </Typography>
            )}
          </FormControl>
        </Paper>

        {/* Order Summary */}
        <Paper elevation={2} sx={{ width: 300, p: 3, borderRadius: 2 }}>
          <Typography variant="h6" mb={2}>Order Summary</Typography>
          <Divider sx={{ mb: 2 }} />
          {cart.map((item) => (
            <Box key={item._id} sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
              <Typography variant="body2">
                {item.name} × {item.quantity}
              </Typography>
              <Typography variant="body2">
                ₹{item.price * item.quantity}
              </Typography>
            </Box>
          ))}
          <Divider sx={{ my: 2 }} />
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
            <Typography>Delivery</Typography>
            <Typography color="green">FREE</Typography>
          </Box>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
            <Typography variant="h6" fontWeight="bold">Total</Typography>
            <Typography variant="h6" fontWeight="bold" color="orange">
              ₹{totalPrice}
            </Typography>
          </Box>
          <Button
            fullWidth
            variant="contained"
            disabled={loading}
            sx={{ backgroundColor: "#ff9800", py: 1.5, fontSize: 16, mb: 1 }}
            onClick={handlePlaceOrder}
          >
            {loading
              ? "Processing..."
              : paymentMethod === "UPI QR"
              ? `Pay ₹${totalPrice} via UPI QR`
              : "Place Order"}
          </Button>
          <Button fullWidth variant="outlined" color="error" onClick={clearCart}>
            Clear Cart
          </Button>
        </Paper>
      </Box>

      <UpiQrDialog
        open={upiDialogOpen}
        paymentData={upiPaymentData}
        confirming={confirmingUpi}
        error={upiError}
        onConfirm={handleConfirmUpi}
        onCancel={handleCancelUpi}
      />
    </Box>
  );
}
