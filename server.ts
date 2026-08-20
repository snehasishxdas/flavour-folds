import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// SMTP credentials loaded from environment variables
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "465", 10);
const SMTP_SECURE = process.env.SMTP_SECURE === "true" || process.env.SMTP_SECURE === undefined;
const SMTP_USER = process.env.SMTP_USER || "flavourfolds@gmail.com";
const SMTP_PASS = process.env.SMTP_PASS || "ybln puuo mdsf lyid";

// API: Check status on startup
app.get("/api/config/status", async (req, res) => {
  let smtpVerified = false;
  let smtpError = "";

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      },
      connectionTimeout: 5000
    });
    await transporter.verify();
    smtpVerified = true;
  } catch (e: any) {
    smtpError = e.message || "Failed verifying SMTP.";
  }

  return res.json({
    success: true,
    mongoConnected: false,
    smtpVerified,
    mongoUri: "",
    smtpConfig: {
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      user: SMTP_USER,
      pass: SMTP_PASS
    },
    mongoError: "MongoDB disabled. Transitioned to Firebase.",
    smtpError
  });
});

// API: Test SMTP connection (backward compatibility)
app.post("/api/smtp/test", async (req, res) => {
  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      },
      connectionTimeout: 8000
    });

    await transporter.verify();
    return res.json({
      success: true,
      message: `Successfully established & validated secure connection with SMTP Gmail Server!`
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to contact or authenticate with Gmail SMTP Server."
    });
  }
});

// API: Send a live SMTP outbound email
app.post("/api/smtp/send", async (req, res) => {
  const { to, subject, body, html } = req.body;

  if (!to || !subject || (!body && !html)) {
    return res.status(400).json({
      success: false,
      message: "Recipient (to), subject, and body content are required."
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      }
    });

    // Use HTML if provided, otherwise format the text body nicely
    const emailHtml = html || `
      <div style="font-family: 'Outfit', 'Inter', sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #f0f0f0; border-radius: 24px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
        <div style="background: linear-gradient(135deg, #f59e0b, #ea580c); padding: 40px 20px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 900; letter-spacing: -0.5px;">Flavour Folds</h1>
          <p style="color: rgba(255,255,255,0.8); margin: 5px 0 0 0; font-size: 14px;">Artisan Kitchen & Smart Dispatch</p>
        </div>
        <div style="padding: 40px 30px; background-color: #ffffff; color: #334155; line-height: 1.6; font-size: 15px;">
          ${body.replace(/\n/g, "<br>")}
        </div>
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8;">
          <p style="margin: 0;">© 2026 Flavour Folds Inc. All Rights Reserved.</p>
          <p style="margin: 5px 0 0 0;">flavourfolds@gmail.com | Modern Food Delivery System</p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: `"Flavour Folds" <${SMTP_USER}>`,
      to,
      subject,
      text: body || "Please view the HTML version of this message.",
      html: emailHtml
    });

    return res.json({
      success: true,
      messageId: info.messageId,
      message: "Live premium email transmitted and delivered securely via SMTP!"
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to route outbound mail through SMTP network."
    });
  }
});

// Setup Vite Dev server middleware or static distribution folders
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FULL-STACK CORE] Flavour Folds backend listening on http://localhost:${PORT}`);
  });
}

startServer();
