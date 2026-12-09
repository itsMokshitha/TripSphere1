import mongoose from 'mongoose';
import Destination from '../models/Destination.js';
import { SEED_DESTINATIONS } from '../data/seedDestinations.js';

let mongoConnected = false;

export function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri) {
    console.log('[TripSphere DB] MONGO_URI not set — running with local JSON persistence store.');
    mongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    mongoConnected = true;
    console.log('[TripSphere DB] Connected to MongoDB Atlas via Mongoose.');

    const existingDocs = await Destination.find({}, { _id: 1 }).lean();
    const existingIds = new Set(existingDocs.map((d) => String(d._id)));
    const missing = SEED_DESTINATIONS.filter((d) => !existingIds.has(String(d._id)));
    if (missing.length > 0) {
      await Destination.insertMany(missing, { ordered: false }).catch(() => {});
      console.log(`[TripSphere DB] Synced ${missing.length} new destinations into MongoDB.`);
    }
    return true;
  } catch (err) {
    console.warn(
      '[TripSphere DB] MongoDB connection failed, falling back to local persistence store:',
      err instanceof Error ? err.message : String(err)
    );
    mongoConnected = false;
    return false;
  }
}
