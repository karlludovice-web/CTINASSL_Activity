const mongoose = require("mongoose");

const businessConnection = mongoose.createConnection();
const customerConnection = mongoose.createConnection();
const legacyConnection = mongoose.createConnection();

const businessDbName = process.env.BUSINESS_DB_NAME || "ratewise_business";
const customerDbName = process.env.CUSTOMER_DB_NAME || "ratewise_customers";
const legacyDbName = process.env.LEGACY_DB_NAME || "ratewise";

async function migrateCollection(source, target, collectionName) {
  if (source.name === target.name) return;

  const documents = await source.collection(collectionName).find({}).toArray();
  let migrated = 0;
  for (const document of documents) {
    try {
      const result = await target.collection(collectionName).updateOne(
        { _id: document._id },
        { $setOnInsert: document },
        { upsert: true },
      );
      if (result.upsertedCount) migrated += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  if (migrated > 0) {
    console.log(`Copied ${migrated} existing record(s) into ${target.name}.${collectionName}`);
  }
}

async function connectDB() {
  const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/ratewise";
  try {
    await Promise.all([
      businessConnection.openUri(uri, { dbName: businessDbName }),
      customerConnection.openUri(uri, { dbName: customerDbName }),
      legacyConnection.openUri(uri, { dbName: legacyDbName }),
    ]);

    await Promise.all([
      migrateCollection(legacyConnection, businessConnection, "businessowners"),
      migrateCollection(legacyConnection, customerConnection, "customers"),
    ]);

    await legacyConnection.close();
    console.log(`MongoDB connected: ${businessDbName} and ${customerDbName}`);
  } catch (error) {
    await Promise.allSettled([
      businessConnection.close(),
      customerConnection.close(),
      legacyConnection.close(),
    ]);
    console.error("Error connecting to MongoDB:", error.message);
    throw error;
  }
}

module.exports = { connectDB, businessConnection, customerConnection };
