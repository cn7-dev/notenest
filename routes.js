import express from "express";
import mongoose from "mongoose";
import { fail, id, transact } from "./db.js";
const Note = mongoose.model(
  "Note",
  new mongoose.Schema(
    {
      _id: String,
      owner: String,
      title: String,
      content: String,
      tags: [String],
      colour: String,
      pinned: Boolean,
      createdAt: String,
    },
    { versionKey: false },
  ),
);
const app = express.Router();
app.all(["/notes", "/notes/:id"], async (req, res) => {
  const owner = req.get("Authorization")?.split(" ")[1];
  if (!/^[a-f0-9-]{36}$/.test(owner || "")) fail(401, "Missing notebook key");
  const method = req.method;
  const result = await transact(
    Note,
    owner,
    (rows) => {
      if (method === "GET") return { data: rows.map(({ owner, ...n }) => n) };
      const prev = rows.find((n) => n._id === req.params.id);
      if (method !== "POST" && !prev) fail(404, "Note not found");
      if (method === "DELETE") return { remove: prev._id };
      if (!["POST", "PUT"].includes(method)) fail(405, "Unsupported method");
      const {
        title,
        content = "",
        tags = [],
        pinned = false,
        colour = "lemon",
      } = req.body || {};
      if (typeof title !== "string" || !title.trim() || title.length > 100)
        fail(400, "A title is required (100 characters maximum)");
      if (
        typeof content !== "string" ||
        content.length > 10000 ||
        !Array.isArray(tags) ||
        tags.length > 30 ||
        tags.some((t) => typeof t !== "string" || t.length > 50) ||
        !["mint", "sky", "peach", "lemon", "lilac"].includes(colour) ||
        typeof pinned !== "boolean"
      )
        fail(400, "Check note text, colour and tags");
      return {
        create: method === "POST",
        data: {
          title: title.trim(),
          content,
          tags,
          pinned,
          colour,
          _id: prev?._id || id(),
          createdAt: prev?.createdAt || new Date().toISOString(),
        },
      };
    },
    method !== "GET",
  );
  res
    .status(result.remove ? 204 : result.create ? 201 : 200)
    .json({ success: true, data: result.data });
});
export default app;
