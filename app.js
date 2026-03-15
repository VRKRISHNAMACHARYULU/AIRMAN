require("dotenv").config();

const express = require("express");
const { v4: uuidv4 } = require("uuid");
const db = require("../db/database");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

/* ---------------- HEALTH CHECK ---------------- */

app.get("/health", (req, res) => {

  console.log("Health check requested");

  res.json({
    status: "ok",
    service: "skynet-ops-audit-service",
    environment: process.env.NODE_ENV || "dev",
    timestamp: new Date().toISOString()
  });

});


/* ---------------- CREATE EVENT ---------------- */

app.post("/events", (req, res) => {

  console.log("New event received:", req.body);

  const { type, tenantId, severity, message, source } = req.body;

  if (!tenantId || !message) {
    console.error("Invalid event payload");
    return res.status(400).json({ error: "Invalid input" });
  }

  const id = uuidv4();
  const createdAt = new Date().toISOString();

  db.run(
    `INSERT INTO events VALUES (?,?,?,?,?,?,?)`,
    [id, type, tenantId, severity, message, source, createdAt],
    (err) => {

      if (err) {
        console.error("Database error:", err);
        return res.status(500).json({ error: "Database error" });
      }

      console.log("Event stored successfully:", id);

      res.status(201).json({
        success: true,
        eventId: id,
        storedAt: createdAt
      });

    }
  );

});


/* ---------------- GET EVENTS ---------------- */

app.get("/events", (req, res) => {

  console.log("Fetching events with filters:", req.query);

  const { tenantId, severity, limit = 20, offset = 0 } = req.query;

  let query = "SELECT * FROM events WHERE 1=1";
  const params = [];

  if (tenantId) {
    query += " AND tenantId = ?";
    params.push(tenantId);
  }

  if (severity) {
    query += " AND severity = ?";
    params.push(severity);
  }

  query += " ORDER BY createdAt DESC LIMIT ? OFFSET ?";
  params.push(limit, offset);

  db.all(query, params, (err, rows) => {

    if (err) {
      console.error("Database fetch error:", err);
      return res.status(500).json({ error: "Database error" });
    }

    console.log("Events returned:", rows.length);

    res.json({
      items: rows,
      limit: Number(limit),
      offset: Number(offset)
    });

  });

});


/* ---------------- METRICS DEMO ---------------- */

app.get("/metrics-demo", (req, res) => {

  const { mode } = req.query;

  console.log("Metrics demo triggered:", mode);

  if (mode === "error") {

    console.error("Simulated error triggered");
    return res.status(500).json({ error: "Simulated error" });

  }

  if (mode === "slow") {

    console.log("Simulating slow response");

    setTimeout(() => {
      res.json({ message: "Slow response simulated" });
    }, 2000);

    return;
  }

  if (mode === "burst") {

    console.log("Simulating burst logs");

    for (let i = 0; i < 5; i++) {
      console.log("Burst log line", i + 1);
    }

    return res.json({ message: "Burst logs generated" });
  }

  res.json({ message: "Metrics demo normal response" });

});


/* ---------------- START SERVER ---------------- */

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});