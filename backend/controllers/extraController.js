import {
  ChecklistRepo,
  TripRepo,
  ReviewRepo,
  DestinationRepo,
  UserRepo,
  isValidObjectId,
} from '../config/store.js';

const CHECKLIST_CATEGORIES = new Set([
  'Clothes',
  'Travel documents',
  'Electronics',
  'Medicines',
  'Toiletries',
  'Accessories',
  'Custom items',
]);

function defaultChecklistItems() {
  return [
    { id: 'c1', category: 'Travel documents', text: 'Government Photo ID / Passport & copies', completed: false },
    { id: 'c2', category: 'Travel documents', text: 'Hotel & transport confirmation notes', completed: false },
    { id: 'c3', category: 'Clothes', text: 'Weather-appropriate layers & walking shoes', completed: false },
    { id: 'c4', category: 'Electronics', text: 'Phone charger, power bank & universal adapter', completed: false },
    { id: 'c5', category: 'Medicines', text: 'Personal prescriptions & basic first-aid kit', completed: false },
    { id: 'c6', category: 'Toiletries', text: 'Sunscreen, lip balm & travel toiletries pouch', completed: false },
    { id: 'c7', category: 'Accessories', text: 'Sunglasses, daypack & reusable water bottle', completed: false },
  ];
}

function sanitizeItems(items) {
  if (!Array.isArray(items)) return [];
  return items
    .slice(0, 120)
    .map((item, idx) => ({
      id: typeof item?.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 40) : `item_${idx}_${Date.now()}`,
      category: CHECKLIST_CATEGORIES.has(item?.category) ? item.category : 'Custom items',
      text: typeof item?.text === 'string' ? item.text.trim().slice(0, 200) : '',
      completed: Boolean(item?.completed),
    }))
    .filter((i) => i.text.length > 0);
}

// ==================== CHECKLISTS ====================
async function verifyTripOwnership(userId, tripId) {
  if (!isValidObjectId(tripId)) return { error: 'Invalid trip ID format.', status: 400 };
  const trip = await TripRepo.findById(tripId);
  if (!trip) return { error: 'Trip not found.', status: 404 };
  if (trip.userId !== userId) return { error: 'Forbidden: you do not own this trip.', status: 403 };
  return { trip };
}

export async function getChecklist(req, res, next) {
  try {
    const check = await verifyTripOwnership(req.user.id, req.params.tripId);
    if (check.error) return res.status(check.status).json({ error: check.error });

    let checklist = await ChecklistRepo.findByTrip(req.user.id, req.params.tripId);
    if (!checklist) {
      checklist = await ChecklistRepo.upsert(req.user.id, req.params.tripId, defaultChecklistItems());
    }
    return res.json({ checklist });
  } catch (err) {
    next(err);
  }
}

export async function saveChecklist(req, res, next) {
  try {
    const check = await verifyTripOwnership(req.user.id, req.params.tripId);
    if (check.error) return res.status(check.status).json({ error: check.error });

    const items = sanitizeItems(req.body?.items);
    const checklist = await ChecklistRepo.upsert(req.user.id, req.params.tripId, items);
    return res.json({ message: 'Packing checklist saved.', checklist });
  } catch (err) {
    next(err);
  }
}

export async function deleteChecklist(req, res, next) {
  try {
    const check = await verifyTripOwnership(req.user.id, req.params.tripId);
    if (check.error) return res.status(check.status).json({ error: check.error });

    await ChecklistRepo.remove(req.user.id, req.params.tripId);
    return res.json({ message: 'Checklist cleared.' });
  } catch (err) {
    next(err);
  }
}

// ==================== REVIEWS ====================
export async function getReviews(req, res, next) {
  try {
    const { destinationId } = req.params;
    if (!isValidObjectId(destinationId)) {
      return res.status(400).json({ error: 'Invalid destination ID.' });
    }
    const reviews = await ReviewRepo.listByDestination(destinationId);
    return res.json({ count: reviews.length, reviews });
  } catch (err) {
    next(err);
  }
}

export async function createReview(req, res, next) {
  try {
    const { destinationId } = req.params;
    if (!isValidObjectId(destinationId)) {
      return res.status(400).json({ error: 'Invalid destination ID.' });
    }
    const dest = await DestinationRepo.findById(destinationId);
    if (!dest) {
      return res.status(404).json({ error: 'Destination not found.' });
    }

    const rating = Number(req.body?.rating);
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be a whole number between 1 and 5.' });
    }
    if (comment.length < 3 || comment.length > 1000) {
      return res.status(400).json({ error: 'Review comment must be between 3 and 1000 characters.' });
    }

    const review = await ReviewRepo.create({
      userId: req.user.id,
      userName: req.user.name,
      destinationId,
      rating,
      comment,
    });
    return res.status(201).json({ message: 'Review published.', review });
  } catch (err) {
    next(err);
  }
}

export async function deleteReview(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid review ID.' });
    }
    const removed = await ReviewRepo.remove(id);
    if (!removed) {
      return res.status(404).json({ error: 'Review not found.' });
    }
    return res.json({ message: 'Review deleted.', id });
  } catch (err) {
    next(err);
  }
}

// ==================== ADMIN ANALYTICS ====================
export async function getAdminStats(_req, res, next) {
  try {
    const [destinations, users, trips, reviews] = await Promise.all([
      DestinationRepo.list(),
      UserRepo.listAllSafe(),
      TripRepo.listAllStats(),
      ReviewRepo.listAll(),
    ]);

    const indiaCount = destinations.filter((d) => d.country.toLowerCase() === 'india').length;
    const worldCount = destinations.length - indiaCount;
    const totalPlannedBudget = trips.reduce((sum, t) => sum + (Number(t.budget) || 0), 0);

    const categoryBreakdown = {};
    for (const d of destinations) {
      categoryBreakdown[d.category] = (categoryBreakdown[d.category] || 0) + 1;
    }

    return res.json({
      stats: {
        totalDestinations: destinations.length,
        indiaDestinations: indiaCount,
        worldDestinations: worldCount,
        totalUsers: users.length,
        totalTrips: trips.length,
        totalReviews: reviews.length,
        totalPlannedBudget,
        categoryBreakdown,
      },
      users,
      reviews,
      recentTrips: trips.slice(0, 10),
    });
  } catch (err) {
    next(err);
  }
}

// ==================== OPTIONAL WEATHER & EXCHANGE RATES ====================
export async function getWeather(req, res) {
  const rawCity = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const safeCity = rawCity.replace(/[^a-zA-Z0-9\s,-]/g, '').slice(0, 60);
  if (!safeCity) {
    return res.status(400).json({ available: false, message: 'City name is required.' });
  }

  const apiKey = (process.env.WEATHER_API_KEY || '').trim();
  if (!apiKey) {
    return res.json({
      available: false,
      message: 'Live weather data is unavailable because WEATHER_API_KEY is not configured on the server.',
    });
  }

  try {
    const url = new URL('https://api.openweathermap.org/data/2.5/weather');
    url.searchParams.set('q', safeCity);
    url.searchParams.set('appid', apiKey);
    url.searchParams.set('units', 'metric');

    const response = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      return res.json({
        available: false,
        message: 'Live weather provider returned an unavailable status for this location.',
      });
    }
    const data = await response.json();
    return res.json({
      available: true,
      city: data.name || safeCity,
      temperatureC: Math.round(data.main?.temp ?? 0),
      feelsLikeC: Math.round(data.main?.feels_like ?? 0),
      humidity: data.main?.humidity ?? 0,
      condition: data.weather?.[0]?.main || 'Clear',
      description: data.weather?.[0]?.description || '',
      icon: data.weather?.[0]?.icon || '',
      windKmh: Math.round((data.wind?.speed ?? 0) * 3.6),
    });
  } catch {
    return res.json({
      available: false,
      message: 'Unable to reach the live weather service at this moment.',
    });
  }
}

export async function getExchangeRates(_req, res) {
  const apiKey = (process.env.EXCHANGE_RATE_API_KEY || '').trim();
  try {
    const endpoint = apiKey
      ? `https://v6.exchangerate-api.com/v6/${encodeURIComponent(apiKey)}/latest/INR`
      : 'https://open.er-api.com/v6/latest/INR';
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(4000) });
    if (response.ok) {
      const data = await response.json();
      const rates = data.conversion_rates || data.rates;
      if (rates && rates.USD && rates.EUR) {
        return res.json({
          live: true,
          source: 'Live exchange rate API',
          base: 'INR',
          rates: {
            USD: Number(rates.USD),
            EUR: Number(rates.EUR),
            GBP: Number(rates.GBP),
            AED: Number(rates.AED),
            JPY: Number(rates.JPY),
            SGD: Number(rates.SGD),
            THB: Number(rates.THB),
            AUD: Number(rates.AUD),
          },
        });
      }
    }
  } catch {
    // Fallback to clearly labeled illustrative rates below
  }

  return res.json({
    live: false,
    source: 'Illustrative sample rates (live exchange-rate API unavailable)',
    base: 'INR',
    rates: {
      USD: 0.0119,
      EUR: 0.0110,
      GBP: 0.0094,
      AED: 0.0437,
      JPY: 1.82,
      SGD: 0.0160,
      THB: 0.41,
      AUD: 0.0182,
    },
  });
}
