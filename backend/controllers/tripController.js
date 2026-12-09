import { TripRepo, DestinationRepo, isValidObjectId } from '../config/store.js';

function sanitizeItinerary(itinerary) {
  if (!Array.isArray(itinerary)) return [];
  return itinerary.slice(0, 30).map((dayObj, idx) => ({
    day: Number(dayObj?.day) || idx + 1,
    title: typeof dayObj?.title === 'string' ? dayObj.title.trim().slice(0, 140) : `Day ${idx + 1}`,
    activities: Array.isArray(dayObj?.activities)
      ? dayObj.activities
          .map((a) => String(a).trim().slice(0, 240))
          .filter(Boolean)
          .slice(0, 20)
      : [],
  }));
}

function sanitizeExpenses(expenses) {
  const src = expenses && typeof expenses === 'object' ? expenses : {};
  const cleanNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
  };
  return {
    accommodation: cleanNum(src.accommodation),
    food: cleanNum(src.food),
    transportation: cleanNum(src.transportation),
    activities: cleanNum(src.activities),
    shopping: cleanNum(src.shopping),
    other: cleanNum(src.other),
  };
}

const ALLOWED_TRIP_MODES = new Set(['single', 'multi', 'state-circuit']);
const ALLOWED_STAY_TIERS = new Set(['Budget', 'Mid-Range', 'Luxury']);
const ALLOWED_SHARING = new Set(['double', 'triple', 'villa']);

function cleanPosInt(v, fallback = 0, max = 10000000) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(max, Math.round(n));
}

function sanitizeStayPlan(stayPlan) {
  if (!stayPlan || typeof stayPlan !== 'object') return undefined;
  const tier = ALLOWED_STAY_TIERS.has(stayPlan.tier) ? stayPlan.tier : 'Mid-Range';
  const roomSharing = ALLOWED_SHARING.has(stayPlan.roomSharing) ? stayPlan.roomSharing : 'double';
  const selectedHotels = Array.isArray(stayPlan.selectedHotels)
    ? stayPlan.selectedHotels.slice(0, 10).map((h) => ({
        destinationName: typeof h?.destinationName === 'string' ? h.destinationName.trim().slice(0, 120) : '',
        hotelName: typeof h?.hotelName === 'string' ? h.hotelName.trim().slice(0, 140) : '',
        tier: ALLOWED_STAY_TIERS.has(h?.tier) ? h.tier : tier,
        area: typeof h?.area === 'string' ? h.area.trim().slice(0, 120) : '',
        nightlyRate: cleanPosInt(h?.nightlyRate, 0, 500000),
        nights: Math.max(1, cleanPosInt(h?.nights, 1, 30)),
      }))
    : [];
  return {
    tier,
    roomSharing,
    roomsNeeded: Math.max(1, cleanPosInt(stayPlan.roomsNeeded, 1, 30)),
    totalNights: Math.max(1, cleanPosInt(stayPlan.totalNights, 1, 30)),
    estimatedStayCost: cleanPosInt(stayPlan.estimatedStayCost, 0, 10000000),
    selectedHotels,
  };
}

function sanitizeTransportPlan(transportPlan) {
  if (!transportPlan || typeof transportPlan !== 'object') return undefined;
  return {
    vehicleType:
      typeof transportPlan.vehicleType === 'string'
        ? transportPlan.vehicleType.trim().slice(0, 60)
        : 'suv',
    vehicleLabel:
      typeof transportPlan.vehicleLabel === 'string'
        ? transportPlan.vehicleLabel.trim().slice(0, 120)
        : '',
    seats: Math.max(1, cleanPosInt(transportPlan.seats, 4, 60)),
    pickupHub:
      typeof transportPlan.pickupHub === 'string'
        ? transportPlan.pickupHub.trim().slice(0, 120)
        : '',
    estimatedKm: cleanPosInt(transportPlan.estimatedKm, 0, 20000),
    ratePerKm: cleanPosInt(transportPlan.ratePerKm, 0, 5000),
    driverAllowance: cleanPosInt(transportPlan.driverAllowance, 0, 200000),
    tollPermit: cleanPosInt(transportPlan.tollPermit, 0, 200000),
    estimatedTransportCost: cleanPosInt(transportPlan.estimatedTransportCost, 0, 10000000),
    perPersonTransport: cleanPosInt(transportPlan.perPersonTransport, 0, 5000000),
  };
}

async function resolveDestinationList(destinationId, destinationIds) {
  const rawIds =
    Array.isArray(destinationIds) && destinationIds.length > 0
      ? destinationIds
      : destinationId
        ? [destinationId]
        : [];

  const uniqueValid = [];
  for (const id of rawIds) {
    if (!isValidObjectId(id)) return { error: 'One or more selected destination IDs are invalid.' };
    if (!uniqueValid.includes(id)) uniqueValid.push(id);
  }
  if (uniqueValid.length === 0) return { error: 'Please select at least one destination.' };
  if (uniqueValid.length > 8) return { error: 'A single trip can include up to 8 destinations.' };

  const resolved = [];
  for (const id of uniqueValid) {
    const dest = await DestinationRepo.findById(id);
    if (!dest) return { error: 'One of the selected destinations does not exist.' };
    resolved.push(dest);
  }
  return { resolved };
}

export async function createTrip(req, res, next) {
  try {
    const {
      destinationId,
      destinationIds,
      tripMode,
      tripTitle,
      stateRegion,
      groupType,
      startDate,
      days,
      travellers,
      budget,
      preferences,
      itinerary,
      expenses,
      stayPlan,
      transportPlan,
      notes,
    } = req.body || {};

    const destResult = await resolveDestinationList(destinationId, destinationIds);
    if (destResult.error) {
      return res.status(400).json({ error: destResult.error });
    }
    const resolvedDests = destResult.resolved;

    if (typeof startDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      return res.status(400).json({ error: 'Please choose a valid start date (YYYY-MM-DD).' });
    }

    const daysNum = Number(days);
    const travellersNum = Number(travellers);
    const budgetNum = Number(budget);
    if (!Number.isInteger(daysNum) || daysNum < 1 || daysNum > 30) {
      return res.status(400).json({ error: 'Trip duration must be between 1 and 30 days.' });
    }
    if (!Number.isInteger(travellersNum) || travellersNum < 1 || travellersNum > 30) {
      return res.status(400).json({ error: 'Travellers must be between 1 and 30.' });
    }
    if (!Number.isFinite(budgetNum) || budgetNum < 0) {
      return res.status(400).json({ error: 'Budget must be a valid non-negative amount.' });
    }

    const cleanMode = ALLOWED_TRIP_MODES.has(tripMode)
      ? tripMode
      : resolvedDests.length > 1
        ? 'multi'
        : 'single';
    const destNames = resolvedDests.map((d) => d.name);
    const cleanTitle =
      typeof tripTitle === 'string' && tripTitle.trim()
        ? tripTitle.trim().slice(0, 160)
        : destNames.join(' → ');

    const created = await TripRepo.create({
      userId: req.user.id,
      tripMode: cleanMode,
      tripTitle: cleanTitle,
      stateRegion: typeof stateRegion === 'string' ? stateRegion.trim().slice(0, 100) : '',
      groupType:
        typeof groupType === 'string' && groupType.trim()
          ? groupType.trim().slice(0, 60)
          : 'Friends Group',
      destinationId: resolvedDests[0]._id,
      destinationIds: resolvedDests.map((d) => d._id),
      destinationName: cleanTitle,
      destinationNames: destNames,
      startDate,
      days: daysNum,
      travellers: travellersNum,
      budget: Math.round(budgetNum),
      preferences: Array.isArray(preferences)
        ? preferences.map((p) => String(p).trim()).filter(Boolean).slice(0, 12)
        : [],
      itinerary: sanitizeItinerary(itinerary),
      expenses: sanitizeExpenses(expenses),
      stayPlan: sanitizeStayPlan(stayPlan),
      transportPlan: sanitizeTransportPlan(transportPlan),
      notes: typeof notes === 'string' ? notes.trim().slice(0, 2000) : '',
    });

    return res.status(201).json({ message: 'Trip saved to your dashboard.', trip: created });
  } catch (err) {
    next(err);
  }
}

export async function getTrips(req, res, next) {
  try {
    const trips = await TripRepo.listByUser(req.user.id);
    return res.json({ count: trips.length, trips });
  } catch (err) {
    next(err);
  }
}

export async function getTripById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid trip ID format.' });
    }
    const trip = await TripRepo.findById(id);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    if (trip.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You do not have permission to view this trip.' });
    }
    return res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid trip ID format.' });
    }
    const existing = await TripRepo.findById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own trips.' });
    }

    const body = req.body || {};
    const patch = {};
    if (body.destinationIds || body.destinationId) {
      const destResult = await resolveDestinationList(body.destinationId, body.destinationIds);
      if (destResult.error) {
        return res.status(400).json({ error: destResult.error });
      }
      const resolvedDests = destResult.resolved;
      patch.destinationId = resolvedDests[0]._id;
      patch.destinationIds = resolvedDests.map((d) => d._id);
      patch.destinationNames = resolvedDests.map((d) => d.name);
      patch.destinationName =
        typeof body.tripTitle === 'string' && body.tripTitle.trim()
          ? body.tripTitle.trim().slice(0, 160)
          : patch.destinationNames.join(' → ');
    }
    if (ALLOWED_TRIP_MODES.has(body.tripMode)) {
      patch.tripMode = body.tripMode;
    }
    if (typeof body.tripTitle === 'string' && body.tripTitle.trim()) {
      patch.tripTitle = body.tripTitle.trim().slice(0, 160);
      patch.destinationName = patch.tripTitle;
    }
    if (typeof body.stateRegion === 'string') {
      patch.stateRegion = body.stateRegion.trim().slice(0, 100);
    }
    if (typeof body.groupType === 'string' && body.groupType.trim()) {
      patch.groupType = body.groupType.trim().slice(0, 60);
    }
    if (typeof body.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate)) {
      patch.startDate = body.startDate;
    }
    if (body.days !== undefined) {
      const d = Number(body.days);
      if (Number.isInteger(d) && d >= 1 && d <= 30) patch.days = d;
    }
    if (body.travellers !== undefined) {
      const tr = Number(body.travellers);
      if (Number.isInteger(tr) && tr >= 1 && tr <= 30) patch.travellers = tr;
    }
    if (body.budget !== undefined) {
      const b = Number(body.budget);
      if (Number.isFinite(b) && b >= 0) patch.budget = Math.round(b);
    }
    if (Array.isArray(body.preferences)) {
      patch.preferences = body.preferences.map((p) => String(p).trim()).filter(Boolean).slice(0, 12);
    }
    if (Array.isArray(body.itinerary)) {
      patch.itinerary = sanitizeItinerary(body.itinerary);
    }
    if (body.expenses && typeof body.expenses === 'object') {
      patch.expenses = sanitizeExpenses(body.expenses);
    }
    if (body.stayPlan && typeof body.stayPlan === 'object') {
      patch.stayPlan = sanitizeStayPlan(body.stayPlan);
    }
    if (body.transportPlan && typeof body.transportPlan === 'object') {
      patch.transportPlan = sanitizeTransportPlan(body.transportPlan);
    }
    if (typeof body.notes === 'string') {
      patch.notes = body.notes.trim().slice(0, 2000);
    }

    const updated = await TripRepo.update(id, patch);
    return res.json({ message: 'Trip updated successfully.', trip: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid trip ID format.' });
    }
    const existing = await TripRepo.findById(id);
    if (!existing) {
      return res.status(404).json({ error: 'Trip not found.' });
    }
    if (existing.userId !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own trips.' });
    }

    await TripRepo.remove(id);
    return res.json({ message: 'Trip deleted.', id });
  } catch (err) {
    next(err);
  }
}
