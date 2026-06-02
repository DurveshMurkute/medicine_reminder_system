const express = require("express");
const cors = require("cors");
const twilio = require("twilio");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_FROM_NUMBER;

if (!accountSid || !authToken) {
  console.error("TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be set as environment variables.");
  process.exit(1);
}

if (!fromNumber) {
  console.warn("TWILIO_FROM_NUMBER is not configured. SMS will not be sent until it is set.");
}

const client = twilio(accountSid, authToken);

app.post("/api/send-sms", async (req, res) => {
  const { to, body } = req.body;

  if (!to || !body) {
    return res.status(400).json({ success: false, error: "Missing required fields: to, body" });
  }

  if (!fromNumber) {
    return res.status(500).json({ success: false, error: "Server not configured with TWILIO_FROM_NUMBER" });
  }

  try {
    const message = await client.messages.create({
      to,
      from: fromNumber,
      body,
    });

    return res.json({ success: true, sid: message.sid });
  } catch (error) {
    console.error("Twilio error:", error);
    return res.status(500).json({ success: false, error: error.message || "Twilio send failed" });
  }
});

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Twilio proxy server listening on http://localhost:${port}`);
});
