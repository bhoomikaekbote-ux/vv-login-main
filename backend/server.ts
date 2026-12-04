import express from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin === frontendOrigin) {
    res.setHeader("Access-Control-Allow-Origin", frontendOrigin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
});
app.use(express.json());
app.use("/api", authRoutes);

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error("MONGODB_URI is missing. Add it to the root .env file.");
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB Atlas");
  app.listen(PORT, () => {
    console.log(`VV Login API is running at http://localhost:${PORT}`);
  });
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error("Could not connect to MongoDB:", message);
  process.exit(1);
}
