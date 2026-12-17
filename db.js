import mongoose from "mongoose";
import { get, put } from "@vercel/blob";
import fs from "node:fs/promises";
import { createHash, randomBytes } from "node:crypto";
const uri = process.env.MONGODB_URI,
  cloud = process.env.BLOB_READ_WRITE_TOKEN;
let connection;
const cache = new Map();
export function fail(status, message) {
  throw Object.assign(new Error(message), { status, publicMessage: message });
}
export async function transact(Model, owner, fn, write = false) {
  if (uri) {
    connection ??= mongoose.connect(uri).catch((e) => {
      connection = null;
      throw e;
    });
    await connection;
    await Model.init();
    const rows = await Model.find({ owner }).lean();
    const result = await fn(rows);
    if (write) {
      if (result.remove) {
        if (
          !(await Model.deleteOne({ _id: result.remove, owner })).deletedCount
        )
          fail(404, "Not found");
      } else if (result.create) await Model.create({ ...result.data, owner });
      else if (
        !(
          await Model.replaceOne(
            { _id: result.data._id, owner },
            { ...result.data, owner },
            { runValidators: true },
          )
        ).matchedCount
      )
        fail(404, "Not found");
    }
    return result;
  }
  const key =
    Model.modelName +
    "-" +
    createHash("sha256").update(owner).digest("hex") +
    ".json";
  const run = async () => {
    let rows = [],
      etag;
    if (cloud) {
      const blob = await get(key, { access: "private", useCache: false });
      if (blob) {
        etag = blob.blob.etag;
        rows = await new Response(blob.stream).json();
      }
    } else {
      if (process.env.VERCEL) fail(503, "Database not configured");
      await fs.mkdir(".data", { recursive: true });
      try {
        rows = JSON.parse(await fs.readFile(".data/" + key, "utf8"));
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }
    }
    const result = await fn(rows);
    if (write) {
      if (result.remove) rows = rows.filter((x) => x._id !== result.remove);
      else if (result.create) rows.push(result.data);
      else
        rows = rows.map((x) => (x._id === result.data._id ? result.data : x));
      const body = JSON.stringify(rows);
      if (cloud)
        await put(key, body, {
          access: "private",
          addRandomSuffix: false,
          allowOverwrite: !!etag,
          ifMatch: etag,
          contentType: "application/json",
        });
      else await fs.writeFile(".data/" + key, body);
    }
    return result;
  };
  const p = (cache.get(key) || Promise.resolve()).then(run, run);
  cache.set(key, p);
  try {
    return await p;
  } finally {
    if (cache.get(key) === p) cache.delete(key);
  }
}
export const id = () => randomBytes(12).toString("hex");
