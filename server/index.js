import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import path from "node:path";

const app = express();
const port = Number(process.env.PORT) || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const progressSchema = new mongoose.Schema(
  {
    profileId: { type: String, required: true, unique: true },
    progress: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);
const Progress = mongoose.model("Progress", progressSchema);

app.use(express.json({ limit: "32kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, databaseConnected: mongoose.connection.readyState === 1 });
});

app.get("/api/progress/:profileId", async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: "MongoDB is not connected" });
  }
  try {
    const record = await Progress.findOne({ profileId: req.params.profileId }).lean();
    res.json({ progress: record?.progress ?? null });
  } catch (error) {
    next(error);
  }
});

app.put("/api/progress/:profileId", async (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: "MongoDB is not connected" });
  }
  const { lv, timer, hints, played, S } = req.body ?? {};
  if (
    !Number.isInteger(lv) || lv < 0 ||
    ![180, 300, 600].includes(timer) ||
    !Number.isInteger(hints) || hints < 0 ||
    !Array.isArray(played) || !played.every((date) => typeof date === "string") ||
    !S || typeof S !== "object" || Array.isArray(S) ||
    !["sound", "vib", "dark", "cb", "cong"].every((key) => typeof S[key] === "boolean")
  ) {
    return res.status(400).json({ error: "Invalid progress data" });
  }

  try {
    const progress = { lv, timer, hints, played, S };
    await Progress.findOneAndUpdate(
      { profileId: req.params.profileId },
      { $set: { progress } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
    res.json({ saved: true });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});

if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log("Connected to MongoDB"))
    .catch((error) => console.error("MongoDB connection failed:", error.message));
} else {
  console.warn("MONGODB_URI is not set; cloud progress sync is disabled.");
}

app.listen(port, "127.0.0.1", () => {
  console.log(`Puzzle API listening at http://127.0.0.1:${port}`);
});

if (process.env.NODE_ENV === "production") {
  const distPath = path.resolve(__dirname, "../client/dist");
  app.use(express.static(distPath));
  app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
}
