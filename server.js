import "dotenv/config";
import express from "express";
import cors from "cors";
import routes from "./routes.js";
import { pathToFileURL } from "node:url";
const app = express();
app.use(
  cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }),
  express.json({ limit: "100kb" }),
);
app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
}, routes);
if (!process.env.VERCEL) app.use(express.static("dist"));
app.use((req, res) =>
  res.status(404).json({ success: false, message: "Not found" }),
);
app.use((e, req, res, next) => {
  const status =
    e.code === 11000
      ? 409
      : e.name === "ValidationError"
        ? 400
        : e.status || 500;
  if (status === 500) console.error(e.name, e.code);
  res
    .status(status)
    .json({
      success: false,
      message:
        e.publicMessage ||
        (status === 409
          ? "Duplicate record"
          : status === 400
            ? "Invalid input"
            : "Unable to complete request. Please retry."),
    });
});
if (
  !process.env.VERCEL &&
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
)
  app.listen(process.env.PORT || 3001);
export default app;
