import { Router } from "express";
import { getDatabaseStatus } from "../config/db.js";

const router = Router();

router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      service: "Hospital Management System API",
      status: "healthy",
      timestamp: new Date().toISOString()
    }
  });
});

router.get("/ready", (req, res) => {
  const database = getDatabaseStatus();
  const ready = database.status === "connected";

  res.status(ready ? 200 : 503).json({
    success: ready,
    data: {
      ready,
      database,
      timestamp: new Date().toISOString()
    }
  });
});

export default router;
