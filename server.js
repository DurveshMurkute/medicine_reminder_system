const express = require("express");
const cors = require("cors");
const axios = require("axios");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

/**
 * POST /api/send-sms
 * Sends SMS using Fast2SMS API (free, works in India)
 * Body: { to: "+91XXXXXXXXXX", body: "message text" }
 */
app.post("/api/send-sms", async (req, res) => {
  const { to, body } = req.body;

  if (!to || !body) {
    return res.status(400).json({
      success: false,
      error: "Missing 'to' or 'body' field",
    });
  }

  // For demo: if no API key or placeholder/demo value, just log and return success
  if (!process.env.FAST2SMS_API_KEY || process.env.FAST2SMS_API_KEY === "your_fast2sms_api_key_here" || process.env.FAST2SMS_API_KEY === "demo_mode" || process.env.FAST2SMS_API_KEY === "demo") {
    console.log(`📱 [DEMO] SMS would be sent to ${to}: ${body}`);
    return res.json({
      success: true,
      message: "SMS logged (demo mode - add API key to .env to send real SMS)",
      mode: "demo",
    });
  }

  try {
    // Send SMS via Fast2SMS API (GET request with query parameters)
    const phoneNumber = to.replace(/[^\d]/g, ""); // Remove all non-digits
    const response = await axios.get("https://www.fast2sms.com/dev/bulkV2", {
      params: {
        authorization: process.env.FAST2SMS_API_KEY,
        message: body,
        numbers: phoneNumber,
        route: "v3",
        language: "english",
      },
    });

    console.log(`[Fast2SMS Response] ${JSON.stringify(response.data)}`);

    if (response.data.return === true) {
      console.log(`✓ SMS sent to ${to}`);
      return res.json({
        success: true,
        message: "SMS sent successfully",
        request_id: response.data.request_id,
      });
    } else {
      console.warn(`✗ SMS failed for ${to}:`, response.data.message);
      return res.status(400).json({
        success: false,
        error: response.data.message || "SMS sending failed",
      });
    }
  } catch (err) {
    console.error(`SMS API error:`, err.message);
    console.error(`Full error:`, err.response?.data || err.config?.params);
    return res.status(500).json({
      success: false,
      error: `Server error: ${err.message}`,
    });
  }
});

/**
 * GET /api/sms-status
 * Check SMS configuration status
 */
app.get("/api/sms-status", (req, res) => {
  const hasApiKey = process.env.FAST2SMS_API_KEY && 
                    process.env.FAST2SMS_API_KEY !== "your_fast2sms_api_key_here" &&
                    process.env.FAST2SMS_API_KEY !== "demo_mode" &&
                    process.env.FAST2SMS_API_KEY !== "demo";
  res.json({
    configured: hasApiKey,
    mode: hasApiKey ? "production" : "demo",
    service: "Fast2SMS (free for India)",
  });
});

/**
 * Health check endpoint
 */
app.get("/health", (req, res) => {
  res.json({ status: "SMS server running" });
});

app.listen(PORT, () => {
  console.log(`🚀 SMS server running on http://localhost:${PORT}`);
  console.log(`📱 SMS endpoint: POST http://localhost:${PORT}/api/send-sms`);
  
  const hasApiKey = process.env.FAST2SMS_API_KEY && 
                    process.env.FAST2SMS_API_KEY !== "your_fast2sms_api_key_here" &&
                    process.env.FAST2SMS_API_KEY !== "demo_mode" &&
                    process.env.FAST2SMS_API_KEY !== "demo";
  if (hasApiKey) {
    console.log(`✓ Fast2SMS configured - Real SMS will be sent`);
  } else {
    console.log(`🎮 Running in DEMO mode - SMS will be logged to console only`);
    console.log(`   To enable real SMS, get a Free API key from: https://www.fast2sms.com`);
    console.log(`   Then add minimum 100 INR credit and update .env file`);
  }
});
