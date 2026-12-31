import React, { useState, useEffect, useCallback } from "react";
import {
  Typography, Button, Box, Paper, Chip,
  TextField, Radio, RadioGroup, FormControlLabel,
  FormControl, FormLabel, IconButton, Alert,
  CircularProgress, Divider
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import StarIcon from "@mui/icons-material/Star";
import UpiQrDialog from "../UpiQrDialog";
import API_BASE_URL from "../../config";

function Payments() {
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [methodType, setMethodType] = useState("upi");
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [upiId, setUpiId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Dynamic UPI QR verification state
  const [upiDialogOpen, setUpiDialogOpen] = useState(false);
  const [upiPaymentData, setUpiPaymentData] = useState(null);
  const [confirmingUpi, setConfirmingUpi] = useState(false);
  const [upiError, setUpiError] = useState("");

  const token = localStorage.getItem("token");

  const persistMethods = (methods) => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user")) || {};
      localStorage.setItem(
        "user",
        JSON.stringify({ ...storedUser, paymentMethods: methods })
      );
    } catch {
      // ignore storage errors
    }
  };

  const loadMethods = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/payment/methods`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPaymentMethods(data.paymentMethods || []);
        persistMethods(data.paymentMethods || []);
      }
    } catch {
      try {
        const storedUser = JSON.parse(localStorage.getItem("user"));
        if (storedUser?.paymentMethods) {
          setPaymentMethods(storedUser.paymentMethods);
        }
      } catch {
        // ignore
      }
    }
  }, [token]);

  useEffect(() => {
    loadMethods();
  }, [loadMethods]);

  const saveMethodToProfile = async () => {
    const res = await fetch(`${API_BASE_URL}/api/payment/save-method`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        type: methodType,
        last4: methodType === "card" ? cardNumber.slice(-4) : "",
        upiId: methodType === "upi" ? upiId.trim() : "",
        cardHolder: methodType === "card" ? cardHolder.trim() : ""
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Failed to save payment method.");
    }
    setPaymentMethods(data.paymentMethods || []);
    persistMethods(data.paymentMethods || []);
    setShowForm(false);
    setCardNumber("");
    setCardHolder("");
    setUpiId("");
  };

  const validateMethodForm = () => {
    if (methodType === "card") {
      if (!cardNumber || cardNumber.length < 16) {
        setError("Please enter a valid 16-digit card number");
        return false;
      }
      if (!cardHolder.trim()) {
        setError("Please enter card holder name");
        return false;
      }
    }
    if (methodType === "upi" && !upiId.includes("@")) {
      setError("Please enter a valid UPI ID (e.g. name@upi)");
      return false;
    }
    return true;
  };

  const handleSaveDirect = async () => {
    setError("");
    setSuccess("");
    if (!validateMethodForm()) return;

    try {
      setLoading(true);
      await saveMethodToProfile();
      setSuccess("Payment method saved!");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyWithUpiQr = async () => {
    setError("");
    setSuccess("");
    setUpiError("");
    if (!validateMethodForm()) return;

    try {
      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/payment/upi/create-qr`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ purpose: "verify" })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to generate QR.");
      setUpiPaymentData(data);
      setUpiDialogOpen(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmVerifyUpi = async (utr) => {
    try {
      setConfirmingUpi(true);
      setUpiError("");
      const res = await fetch(`${API_BASE_URL}/api/payment/upi/confirm`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          purpose: "verify",
          transactionRef: upiPaymentData?.transactionRef,
          utr
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Verification failed.");

      await saveMethodToProfile();
      setUpiDialogOpen(false);
      setUpiPaymentData(null);
      setSuccess("Payment method verified via UPI QR and saved!");
    } catch (err) {
      setUpiError(err.message);
    } finally {
      setConfirmingUpi(false);
    }
  };

  const handleSetPrimary = async (methodId) => {
    try {
      setError("");
      const res = await fetch(
        `${API_BASE_URL}/api/payment/set-primary/${methodId}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update primary method.");
      setPaymentMethods(data.paymentMethods || []);
      persistMethods(data.paymentMethods || []);
      setSuccess("Primary payment method updated.");
    } catch (err) {
      setError(err.message || "Failed to update primary method.");
    }
  };

  const handleDelete = async (methodId) => {
    try {
      setError("");
      const res = await fetch(
        `${API_BASE_URL}/api/payment/delete-method/${methodId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to remove payment method.");
      setPaymentMethods(data.paymentMethods || []);
      persistMethods(data.paymentMethods || []);
      setSuccess("Payment method removed.");
    } catch (err) {
      setError(err.message || "Failed to remove payment method.");
    }
  };

  return (
    <>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h6">Saved Payment Methods</Typography>
        <Chip label="Dynamic UPI QR Ready" color="success" size="small" variant="outlined" />
      </Box>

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

      {/* Saved Methods List */}
      {paymentMethods.length === 0 ? (
        <Typography sx={{ color: "#777", mb: 3 }}>
          No saved payment methods yet.
        </Typography>
      ) : (
        paymentMethods.map((method) => (
          <Paper
            key={method._id}
            sx={{
              p: 2,
              mb: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              border: method.isPrimary ? "1px solid #ff9800" : "1px solid #eee",
              borderRadius: 2
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              {method.type === "card" ? (
                <CreditCardIcon sx={{ color: "#1976d2", fontSize: 32 }} />
              ) : (
                <AccountBalanceIcon sx={{ color: "#4caf50", fontSize: 32 }} />
              )}
              <Box>
                {method.type === "card" ? (
                  <>
                    <Typography fontWeight={600}>
                      •••• •••• •••• {method.last4}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {method.cardHolder}
                    </Typography>
                  </>
                ) : (
                  <Typography fontWeight={600}>{method.upiId}</Typography>
                )}
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              {method.isPrimary ? (
                <Chip icon={<StarIcon />} label="Primary" size="small" color="warning" />
              ) : (
                <Button
                  size="small"
                  variant="text"
                  onClick={() => handleSetPrimary(method._id)}
                  sx={{ textTransform: "none", fontSize: "0.78rem" }}
                >
                  Set Primary
                </Button>
              )}
              <Chip
                label={method.type === "card" ? "Card" : "UPI"}
                size="small"
                color={method.type === "card" ? "primary" : "success"}
              />
              <IconButton color="error" size="small" onClick={() => handleDelete(method._id)}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
          </Paper>
        ))
      )}

      {/* Add Payment Method Form */}
      {showForm ? (
        <Paper sx={{ p: 3, borderRadius: 2, border: "1px solid #eee" }}>
          <Typography fontWeight={600} mb={2}>
            Add New Payment Method
          </Typography>

          <FormControl sx={{ mb: 3 }}>
            <FormLabel>Method Type</FormLabel>
            <RadioGroup
              row
              value={methodType}
              onChange={(e) => setMethodType(e.target.value)}
            >
              <FormControlLabel
                value="upi"
                control={<Radio color="warning" />}
                label="UPI"
              />
              <FormControlLabel
                value="card"
                control={<Radio color="warning" />}
                label="Credit / Debit Card"
              />
            </RadioGroup>
          </FormControl>

          {methodType === "card" ? (
            <>
              <TextField
                fullWidth
                label="Card Number"
                value={cardNumber}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 16);
                  setCardNumber(val);
                }}
                placeholder="1234 5678 9012 3456"
                sx={{ mb: 2 }}
                inputProps={{ maxLength: 16 }}
              />
              <TextField
                fullWidth
                label="Card Holder Name"
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                sx={{ mb: 2 }}
              />
            </>
          ) : (
            <TextField
              fullWidth
              label="UPI ID"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@upi"
              sx={{ mb: 2 }}
            />
          )}

          <Divider sx={{ mb: 2 }} />

          <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
            <Button
              variant="contained"
              onClick={handleSaveDirect}
              disabled={loading}
              sx={{ backgroundColor: "#ff9800", textTransform: "none" }}
            >
              {loading ? <CircularProgress size={20} color="inherit" /> : "Save Method"}
            </Button>
            <Button
              variant="outlined"
              color="warning"
              onClick={handleVerifyWithUpiQr}
              disabled={loading}
              sx={{ textTransform: "none" }}
            >
              Verify with ₹1 UPI QR
            </Button>
            <Button
              variant="outlined"
              onClick={() => {
                setShowForm(false);
                setError("");
                setCardNumber("");
                setCardHolder("");
                setUpiId("");
              }}
              sx={{ textTransform: "none" }}
            >
              Cancel
            </Button>
          </Box>
        </Paper>
      ) : (
        <Button
          variant="contained"
          onClick={() => setShowForm(true)}
          sx={{ backgroundColor: "#ff9800", textTransform: "none" }}
        >
          + Add Payment Method
        </Button>
      )}

      <UpiQrDialog
        open={upiDialogOpen}
        paymentData={upiPaymentData}
        confirming={confirmingUpi}
        error={upiError}
        onConfirm={handleConfirmVerifyUpi}
        onCancel={() => {
          setUpiDialogOpen(false);
          setUpiPaymentData(null);
          setUpiError("");
        }}
      />
    </>
  );
}

export default Payments;
