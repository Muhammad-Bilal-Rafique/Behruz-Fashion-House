/**
 * Safe, idempotent migration script to assign `productGroupId` and `color`
 * to all existing products in Behruz Fashion House.
 *
 * SAFETY GUARANTEES:
 * - Does NOT delete or merge any product documents.
 * - Does NOT change prices, descriptions, images, or stock.
 * - Only sets `productGroupId` and `color` if missing or if explicitly forced.
 *
 * USAGE:
 * node scripts/migrate-product-groups.js
 */

const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// Read .env.local manually if dotenv is not installed
function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf-8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx !== -1) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        process.env[key] = val;
      }
    }
  }
}

loadEnv();

function slugify(text) {
  return (text || "item")
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "_")
    .slice(0, 30);
}

async function runMigration() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Error: MONGODB_URI not found in environment or .env.local");
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(uri, { dbName: "behruz-fashion-house" });
  const col = mongoose.connection.db.collection("products");

  const total = await col.countDocuments({});
  console.log(`Total products in database: ${total}`);

  // Fetch all products ordered by creation
  const products = await col.find({}).sort({ createdAt: 1, _id: 1 }).toArray();

  // Group items by design signature: (name + fabric + price + description prefix)
  const groups = new Map();

  for (const p of products) {
    const key = [
      (p.name || "").trim().toLowerCase(),
      (p.fabric || "").trim().toLowerCase(),
      p.discountedPrice ?? p.originalPrice ?? 0,
      (p.description || "").trim().toLowerCase().slice(0, 40),
    ].join("___");

    if (!groups.has(key)) {
      const slug = slugify(p.name);
      const rand = crypto.randomBytes(4).toString("hex");
      const productGroupId = `grp_${slug}_${rand}`;

      groups.set(key, {
        productGroupId,
        name: p.name,
        fabric: p.fabric,
        products: [],
      });
    }

    groups.get(key).products.push(p);
  }

  console.log(`\nIdentified ${groups.size} distinct product groups.`);

  let updatedCount = 0;
  let skippedCount = 0;

  for (const [, grp] of groups) {
    const isMulti = grp.products.length > 1;

    for (let i = 0; i < grp.products.length; i++) {
      const p = grp.products[i];
      const assignedGroupId = p.productGroupId || grp.productGroupId;
      const assignedColor = p.color || (isMulti ? `Color ${i + 1}` : "Standard");

      const updateOp = {
        $set: {
          productGroupId: assignedGroupId,
          color: assignedColor,
        },
      };

      await col.updateOne({ _id: p._id }, updateOp);
      updatedCount++;
    }
  }

  console.log(`\nMigration completed successfully!`);
  console.log(`Updated products: ${updatedCount}`);
  console.log(`Skipped products: ${skippedCount}`);

  // Verify migration
  const missingGroupCount = await col.countDocuments({
    $or: [{ productGroupId: { $exists: false } }, { productGroupId: null }, { productGroupId: "" }],
  });
  const missingColorCount = await col.countDocuments({
    $or: [{ color: { $exists: false } }, { color: null }, { color: "" }],
  });

  console.log(`Verification:`);
  console.log(`Products without productGroupId: ${missingGroupCount}`);
  console.log(`Products without color: ${missingColorCount}`);

  await mongoose.disconnect();
}

runMigration().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
