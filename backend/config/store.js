import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Trip from '../models/Trip.js';
import Wishlist from '../models/Wishlist.js';
import Review from '../models/Review.js';
import Checklist from '../models/Checklist.js';
import { isMongoConnected } from './database.js';
import { SEED_DESTINATIONS } from '../data/seedDestinations.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.resolve(__dirname, '../data/tripsphere-db.json');

export function generateObjectId() {
  return crypto.randomBytes(12).toString('hex');
}

export function isValidObjectId(id) {
  return typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id);
}

function readLocalDb() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      users: [],
      destinations: SEED_DESTINATIONS.map((d) => ({
        ...d,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      trips: [],
      wishlists: [],
      reviews: [
        {
          _id: '661000000000000000000001',
          userId: '662000000000000000000001',
          userName: 'Ananya Sharma (Sample)',
          destinationId: '660000000000000000000019',
          rating: 5,
          comment: 'Solang Valley snow trails and Old Manali riverside cafes made our four-day winter trip unforgettable.',
          createdAt: new Date().toISOString(),
        },
        {
          _id: '661000000000000000000002',
          userId: '662000000000000000000002',
          userName: 'Rohan Nair (Sample)',
          destinationId: '660000000000000000000022',
          rating: 5,
          comment: 'Watching sunrise from a wooden shikara on Dal Lake with misty mountains in the background is pure serenity.',
          createdAt: new Date().toISOString(),
        },
        {
          _id: '661000000000000000000003',
          userId: '662000000000000000000003',
          userName: 'Meera Krishnan (Sample)',
          destinationId: '660000000000000000000025',
          rating: 5,
          comment: 'The early morning glow over Kanchenjunga from Tiger Hill and the heritage Toy Train ride were highlights.',
          createdAt: new Date().toISOString(),
        },
      ],
      checklists: [],
    };
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (!Array.isArray(parsed.destinations) || parsed.destinations.length === 0) {
      parsed.destinations = SEED_DESTINATIONS.map((d) => ({
        ...d,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
      writeLocalDb(parsed);
    } else {
      const existingIds = new Set(parsed.destinations.map((d) => String(d._id)));
      const missing = SEED_DESTINATIONS.filter((d) => !existingIds.has(String(d._id)));
      if (missing.length > 0) {
        const now = new Date().toISOString();
        parsed.destinations.push(
          ...missing.map((d) => ({ ...d, createdAt: now, updatedAt: now }))
        );
        writeLocalDb(parsed);
      }
    }
    return parsed;
  } catch {
    return {
      users: [],
      destinations: SEED_DESTINATIONS,
      trips: [],
      wishlists: [],
      reviews: [],
      checklists: [],
    };
  }
}

function writeLocalDb(data) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function toPlain(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (obj._id) obj._id = String(obj._id);
  if (obj.userId && typeof obj.userId === 'object' && obj.userId._id) {
    obj.userId._id = String(obj.userId._id);
  } else if (obj.userId) {
    obj.userId = String(obj.userId);
  }
  if (obj.destinationId && typeof obj.destinationId === 'object' && obj.destinationId._id) {
    obj.destinationId._id = String(obj.destinationId._id);
  } else if (obj.destinationId) {
    obj.destinationId = String(obj.destinationId);
  }
  if (obj.tripId) obj.tripId = String(obj.tripId);
  return obj;
}

// ==================== USERS ====================
export const UserRepo = {
  async findByEmail(email) {
    const normalized = String(email).toLowerCase().trim();
    if (isMongoConnected()) {
      return toPlain(await User.findOne({ email: normalized }).lean());
    }
    const db = readLocalDb();
    return db.users.find((u) => u.email === normalized) || null;
  },
  async findById(id) {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      return toPlain(await User.findById(id).lean());
    }
    const db = readLocalDb();
    return db.users.find((u) => u._id === id) || null;
  },
  async countAdmins() {
    if (isMongoConnected()) {
      return await User.countDocuments({ role: 'admin' });
    }
    const db = readLocalDb();
    return db.users.filter((u) => u.role === 'admin').length;
  },
  async create({ name, email, passwordHash, role = 'user' }) {
    const normalized = String(email).toLowerCase().trim();
    if (isMongoConnected()) {
      const created = await User.create({ name, email: normalized, passwordHash, role });
      return toPlain(created);
    }
    const db = readLocalDb();
    const record = {
      _id: generateObjectId(),
      name,
      email: normalized,
      passwordHash,
      role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.users.push(record);
    writeLocalDb(db);
    return record;
  },
  async listAllSafe() {
    if (isMongoConnected()) {
      const users = await User.find().select('-passwordHash').sort({ createdAt: -1 }).lean();
      return users.map(toPlain);
    }
    const db = readLocalDb();
    return db.users
      .map(({ passwordHash: _ignored, ...safe }) => safe)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
};

// ==================== DESTINATIONS ====================
export const DestinationRepo = {
  async list(filters = {}) {
    let items;
    if (isMongoConnected()) {
      items = (await Destination.find().lean()).map(toPlain);
    } else {
      items = readLocalDb().destinations.slice();
    }

    if (filters.scope === 'india') {
      items = items.filter((d) => d.country.toLowerCase() === 'india');
    } else if (filters.scope === 'world') {
      items = items.filter((d) => d.country.toLowerCase() !== 'india');
    }

    if (filters.country) {
      const c = filters.country.toLowerCase();
      items = items.filter((d) => d.country.toLowerCase() === c);
    }
    if (filters.state) {
      const s = filters.state.toLowerCase();
      items = items.filter((d) => d.state.toLowerCase() === s);
    }
    if (filters.region) {
      const r = filters.region.toLowerCase();
      items = items.filter((d) => (d.region || '').toLowerCase() === r);
    }
    if (filters.category && filters.category !== 'All') {
      const cat = filters.category.toLowerCase();
      items = items.filter((d) => d.category.toLowerCase() === cat);
    }
    if (filters.featured === 'true') {
      items = items.filter((d) => d.featured);
    }
    if (filters.highlight === 'true') {
      items = items.filter((d) => d.highlight);
    }
    if (filters.minBudget !== undefined && !Number.isNaN(Number(filters.minBudget))) {
      items = items.filter((d) => d.estimatedCost >= Number(filters.minBudget));
    }
    if (filters.maxBudget !== undefined && !Number.isNaN(Number(filters.maxBudget))) {
      items = items.filter((d) => d.estimatedCost <= Number(filters.maxBudget));
    }
    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      items = items.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.state.toLowerCase().includes(q) ||
          d.country.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          (Array.isArray(d.attractions) &&
            d.attractions.some((a) => a.toLowerCase().includes(q)))
      );
    }

    if (filters.sort === 'budget_asc') {
      items.sort((a, b) => a.estimatedCost - b.estimatedCost);
    } else if (filters.sort === 'budget_desc') {
      items.sort((a, b) => b.estimatedCost - a.estimatedCost);
    } else if (filters.sort === 'name_asc') {
      items.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      items.sort((a, b) => (b.popularity || 80) - (a.popularity || 80));
    }

    return items;
  },
  async findById(id) {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      return toPlain(await Destination.findById(id).lean());
    }
    return readLocalDb().destinations.find((d) => d._id === id) || null;
  },
  async create(payload) {
    if (isMongoConnected()) {
      return toPlain(await Destination.create(payload));
    }
    const db = readLocalDb();
    const record = {
      _id: generateObjectId(),
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.destinations.unshift(record);
    writeLocalDb(db);
    return record;
  },
  async update(id, payload) {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      return toPlain(
        await Destination.findByIdAndUpdate(id, payload, { new: true, runValidators: true }).lean()
      );
    }
    const db = readLocalDb();
    const idx = db.destinations.findIndex((d) => d._id === id);
    if (idx === -1) return null;
    db.destinations[idx] = {
      ...db.destinations[idx],
      ...payload,
      _id: id,
      updatedAt: new Date().toISOString(),
    };
    writeLocalDb(db);
    return db.destinations[idx];
  },
  async remove(id) {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      return toPlain(await Destination.findByIdAndDelete(id).lean());
    }
    const db = readLocalDb();
    const idx = db.destinations.findIndex((d) => d._id === id);
    if (idx === -1) return null;
    const [removed] = db.destinations.splice(idx, 1);
    writeLocalDb(db);
    return removed;
  },
};

// ==================== TRIPS ====================
function hydrateLocalTrip(t, allDests) {
  const ids =
    Array.isArray(t.destinationIds) && t.destinationIds.length
      ? t.destinationIds
      : t.destinationId
        ? [t.destinationId]
        : [];
  const destinations = ids
    .map((id) => allDests.find((d) => d._id === id))
    .filter(Boolean);
  return {
    ...t,
    destinationIds: ids,
    destination: destinations[0] || allDests.find((d) => d._id === t.destinationId) || null,
    destinations,
  };
}

function hydrateMongoTrip(t) {
  const plain = toPlain(t);
  if (t.destinationId && typeof t.destinationId === 'object') {
    plain.destination = toPlain(t.destinationId);
    plain.destinationId = String(t.destinationId._id);
  }
  if (Array.isArray(t.destinationIds) && t.destinationIds.length) {
    plain.destinations = t.destinationIds
      .filter((d) => d && typeof d === 'object')
      .map(toPlain);
    plain.destinationIds = t.destinationIds.map((d) =>
      typeof d === 'object' && d?._id ? String(d._id) : String(d)
    );
  } else {
    plain.destinations = plain.destination ? [plain.destination] : [];
    plain.destinationIds = plain.destinationId ? [plain.destinationId] : [];
  }
  return plain;
}

export const TripRepo = {
  async listByUser(userId) {
    if (isMongoConnected()) {
      const trips = await Trip.find({ userId })
        .populate('destinationId')
        .populate('destinationIds')
        .sort({ createdAt: -1 })
        .lean();
      return trips.map(hydrateMongoTrip);
    }
    const db = readLocalDb();
    return db.trips
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((t) => hydrateLocalTrip(t, db.destinations));
  },
  async findById(id) {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      const t = await Trip.findById(id)
        .populate('destinationId')
        .populate('destinationIds')
        .lean();
      if (!t) return null;
      return hydrateMongoTrip(t);
    }
    const db = readLocalDb();
    const t = db.trips.find((x) => x._id === id);
    if (!t) return null;
    return hydrateLocalTrip(t, db.destinations);
  },
  async create(payload) {
    if (isMongoConnected()) {
      const created = await Trip.create(payload);
      return await this.findById(String(created._id));
    }
    const db = readLocalDb();
    const record = {
      _id: generateObjectId(),
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.trips.unshift(record);
    writeLocalDb(db);
    return hydrateLocalTrip(record, db.destinations);
  },
  async update(id, payload) {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      await Trip.findByIdAndUpdate(id, payload, { new: true, runValidators: true });
      return await this.findById(id);
    }
    const db = readLocalDb();
    const idx = db.trips.findIndex((t) => t._id === id);
    if (idx === -1) return null;
    db.trips[idx] = {
      ...db.trips[idx],
      ...payload,
      _id: id,
      updatedAt: new Date().toISOString(),
    };
    writeLocalDb(db);
    return hydrateLocalTrip(db.trips[idx], db.destinations);
  },
  async remove(id) {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      await Checklist.deleteMany({ tripId: id });
      return toPlain(await Trip.findByIdAndDelete(id).lean());
    }
    const db = readLocalDb();
    const idx = db.trips.findIndex((t) => t._id === id);
    if (idx === -1) return null;
    const [removed] = db.trips.splice(idx, 1);
    db.checklists = db.checklists.filter((c) => c.tripId !== id);
    writeLocalDb(db);
    return removed;
  },
  async countAll() {
    if (isMongoConnected()) return await Trip.countDocuments();
    return readLocalDb().trips.length;
  },
  async listAllStats() {
    if (isMongoConnected()) {
      const trips = await Trip.find().lean();
      return trips.map(toPlain);
    }
    return readLocalDb().trips;
  },
};

// ==================== WISHLISTS ====================
export const WishlistRepo = {
  async listByUser(userId) {
    if (isMongoConnected()) {
      const list = await Wishlist.find({ userId })
        .populate('destinationId')
        .sort({ createdAt: -1 })
        .lean();
      return list
        .filter((w) => w.destinationId)
        .map((w) => ({
          _id: String(w._id),
          userId: String(w.userId),
          destinationId: String(w.destinationId._id),
          destination: toPlain(w.destinationId),
          createdAt: w.createdAt,
        }));
    }
    const db = readLocalDb();
    return db.wishlists
      .filter((w) => w.userId === userId)
      .map((w) => ({
        ...w,
        destination: db.destinations.find((d) => d._id === w.destinationId) || null,
      }))
      .filter((w) => w.destination !== null);
  },
  async add(userId, destinationId) {
    if (isMongoConnected()) {
      const existing = await Wishlist.findOne({ userId, destinationId }).lean();
      if (existing) return toPlain(existing);
      const created = await Wishlist.create({ userId, destinationId });
      return toPlain(created);
    }
    const db = readLocalDb();
    const existing = db.wishlists.find(
      (w) => w.userId === userId && w.destinationId === destinationId
    );
    if (existing) return existing;
    const record = {
      _id: generateObjectId(),
      userId,
      destinationId,
      createdAt: new Date().toISOString(),
    };
    db.wishlists.unshift(record);
    writeLocalDb(db);
    return record;
  },
  async remove(userId, idOrDestId) {
    if (isMongoConnected()) {
      const deleted = await Wishlist.findOneAndDelete({
        userId,
        $or: [{ _id: idOrDestId }, { destinationId: idOrDestId }],
      }).lean();
      return toPlain(deleted);
    }
    const db = readLocalDb();
    const idx = db.wishlists.findIndex(
      (w) => w.userId === userId && (w._id === idOrDestId || w.destinationId === idOrDestId)
    );
    if (idx === -1) return null;
    const [removed] = db.wishlists.splice(idx, 1);
    writeLocalDb(db);
    return removed;
  },
};

// ==================== CHECKLISTS ====================
export const ChecklistRepo = {
  async findByTrip(userId, tripId) {
    if (isMongoConnected()) {
      return toPlain(await Checklist.findOne({ userId, tripId }).lean());
    }
    const db = readLocalDb();
    return db.checklists.find((c) => c.userId === userId && c.tripId === tripId) || null;
  },
  async upsert(userId, tripId, items) {
    if (isMongoConnected()) {
      const doc = await Checklist.findOneAndUpdate(
        { userId, tripId },
        { userId, tripId, items },
        { new: true, upsert: true, runValidators: true }
      ).lean();
      return toPlain(doc);
    }
    const db = readLocalDb();
    const idx = db.checklists.findIndex((c) => c.userId === userId && c.tripId === tripId);
    if (idx === -1) {
      const record = {
        _id: generateObjectId(),
        userId,
        tripId,
        items,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.checklists.push(record);
      writeLocalDb(db);
      return record;
    }
    db.checklists[idx].items = items;
    db.checklists[idx].updatedAt = new Date().toISOString();
    writeLocalDb(db);
    return db.checklists[idx];
  },
  async remove(userId, tripId) {
    if (isMongoConnected()) {
      return toPlain(await Checklist.findOneAndDelete({ userId, tripId }).lean());
    }
    const db = readLocalDb();
    const idx = db.checklists.findIndex((c) => c.userId === userId && c.tripId === tripId);
    if (idx === -1) return null;
    const [removed] = db.checklists.splice(idx, 1);
    writeLocalDb(db);
    return removed;
  },
};

// ==================== REVIEWS ====================
export const ReviewRepo = {
  async listByDestination(destinationId) {
    if (isMongoConnected()) {
      const reviews = await Review.find({ destinationId }).sort({ createdAt: -1 }).lean();
      return reviews.map(toPlain);
    }
    const db = readLocalDb();
    return db.reviews
      .filter((r) => r.destinationId === destinationId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  async listAll() {
    if (isMongoConnected()) {
      const reviews = await Review.find()
        .populate('destinationId', 'name country state')
        .sort({ createdAt: -1 })
        .lean();
      return reviews.map((r) => {
        const plain = toPlain(r);
        if (r.destinationId && typeof r.destinationId === 'object') {
          plain.destinationName = r.destinationId.name;
          plain.destinationId = String(r.destinationId._id);
        }
        return plain;
      });
    }
    const db = readLocalDb();
    return db.reviews
      .map((r) => {
        const dest = db.destinations.find((d) => d._id === r.destinationId);
        return { ...r, destinationName: dest ? dest.name : 'Destination' };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  async create({ userId, userName, destinationId, rating, comment }) {
    if (isMongoConnected()) {
      return toPlain(await Review.create({ userId, userName, destinationId, rating, comment }));
    }
    const db = readLocalDb();
    const record = {
      _id: generateObjectId(),
      userId,
      userName,
      destinationId,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(record);
    writeLocalDb(db);
    return record;
  },
  async remove(id) {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      return toPlain(await Review.findByIdAndDelete(id).lean());
    }
    const db = readLocalDb();
    const idx = db.reviews.findIndex((r) => r._id === id);
    if (idx === -1) return null;
    const [removed] = db.reviews.splice(idx, 1);
    writeLocalDb(db);
    return removed;
  },
};
