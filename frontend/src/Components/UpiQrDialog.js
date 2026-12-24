import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  TextField,
  Alert,
  Chip,
  IconButton,
  CircularProgress,
  Divider
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import QrCode2Icon from "@mui/icons-material/QrCode2";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";

export default function UpiQrDialog({
  open,
  paymentData,
  confirming = false,
  error = "",
  onConfirm,
  onCancel
}) {
  const [utr, setUtr] = useState("");
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);

  useEffect(() => {
    if (!open || !paymentData?.expiresAt) return;
    setUtr("");
    setCopied(false);

    const updateRemaining = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(paymentData.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };

    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [open, paymentData]);

  if (!paymentData) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const expired = secondsLeft === 0;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(paymentData.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard fallback ignored
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onConfirm) {
      onConfirm(utr.trim());
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          pb: 1
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <QrCode2Icon sx={{ color: "#ff8c00" }} />
          <Typography variant="h6" fontWeight="bold">
            Pay via Dynamic UPI QR
          </Typography>
        </Box>
        <IconButton size="small" onClick={onCancel} disabled={confirming}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {paymentData.usingDefaultUpi && (
          <Alert severity="info" sx={{ mb: 2, fontSize: "0.78rem" }}>
            Demo UPI ID active (<code>{paymentData.upiId}</code>). Set your real{" "}
            <code>UPI_ID</code> in <code>backend/.env</code> to receive live payments.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Amount & Timer */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
            px: 1
          }}
        >
          <Box>
            <Typography variant="caption" color="text.secondary">
              Amount to Pay
            </Typography>
            <Typography variant="h5" fontWeight="bold" color="success.main">
              ₹{Number(paymentData.amount).toFixed(2)}
            </Typography>
          </Box>
          <Chip
            label={expired ? "QR Expired" : `Expires in ${mins}:${secs}`}
            color={expired ? "error" : "warning"}
            size="small"
            variant="outlined"
          />
        </Box>

        {/* Dynamic QR Code */}
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            p: 2,
            borderRadius: 2,
            border: "1px solid #eaeaea",
            backgroundColor: "#fff"
          }}
        >
          <img
            src={paymentData.qrCodeDataUrl}
            alt="Dynamic UPI Payment QR"
            style={{
              width: 220,
              height: 220,
              opacity: expired ? 0.35 : 1
            }}
          />
          <Typography variant="caption" color="text.secondary" mt={1}>
            Scan with Google Pay, PhonePe, Paytm, or BHIM
          </Typography>

          {/* UPI ID + Copy */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 1 }}>
            <Typography variant="body2" fontWeight={600}>
              {paymentData.upiId}
            </Typography>
            <IconButton size="small" onClick={handleCopyUpi} title="Copy UPI ID">
              {copied ? (
                <CheckCircleOutlineIcon fontSize="small" color="success" />
              ) : (
                <ContentCopyIcon fontSize="small" />
              )}
            </IconButton>
          </Box>
          <Typography variant="caption" color="text.secondary">
            Ref: {paymentData.transactionRef}
          </Typography>

          {/* Deep-link button for mobile UPI apps */}
          <Button
            component="a"
            href={paymentData.upiUri}
            variant="outlined"
            color="warning"
            size="small"
            startIcon={<OpenInNewIcon />}
            disabled={expired}
            sx={{ mt: 1.5, textTransform: "none", fontWeight: 600 }}
          >
            Open in UPI App
          </Button>
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* UTR Confirmation Form */}
        <Box component="form" id="upi-confirm-form" onSubmit={handleSubmit}>
          <Typography variant="subtitle2" fontWeight="bold" mb={0.5}>
            After completing payment, enter your UTR / Ref ID:
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" mb={1}>
            You'll find the 12-digit UPI transaction reference in your payment app.
          </Typography>
          <TextField
            fullWidth
            size="small"
            label="UTR / UPI Reference Number"
            placeholder="e.g. 435612345678"
            value={utr}
            onChange={(e) => setUtr(e.target.value)}
            disabled={confirming || expired}
            required
          />
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button
          onClick={onCancel}
          disabled={confirming}
          color="inherit"
          sx={{ textTransform: "none" }}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form="upi-confirm-form"
          variant="contained"
          color="warning"
          disabled={confirming || expired || !utr.trim()}
          sx={{ textTransform: "none", fontWeight: "bold", px: 3 }}
        >
          {confirming ? (
            <CircularProgress size={18} color="inherit" />
          ) : (
            "I've Paid — Confirm"
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
