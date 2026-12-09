import { DestinationRepo, isValidObjectId } from '../config/store.js';

const ALLOWED_CATEGORIES = new Set([
  'Beaches',
  'Mountains',
  'Adventure',
  'Heritage',
  'Nature',
  'Spiritual',
  'Shopping',
  'Food and Culture',
]);

function isSafeImageUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function getDestinations(req, res, next) {
  try {
    const {
      scope,
      country,
      state,
      region,
      category,
      featured,
      highlight,
      minBudget,
      maxBudget,
      search,
      sort,
    } = req.query;

    const items = await DestinationRepo.list({
      scope: typeof scope === 'string' ? scope : undefined,
      country: typeof country === 'string' ? country : undefined,
      state: typeof state === 'string' ? state : undefined,
      region: typeof region === 'string' ? region : undefined,
      category: typeof category === 'string' ? category : undefined,
      featured: typeof featured === 'string' ? featured : undefined,
      highlight: typeof highlight === 'string' ? highlight : undefined,
      minBudget: minBudget !== undefined ? Number(minBudget) : undefined,
      maxBudget: maxBudget !== undefined ? Number(maxBudget) : undefined,
      search: typeof search === 'string' ? search : undefined,
      sort: typeof sort === 'string' ? sort : undefined,
    });

    return res.json({ count: items.length, destinations: items });
  } catch (err) {
    next(err);
  }
}

export async function getDestinationById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid destination ID format.' });
    }
    const destination = await DestinationRepo.findById(id);
    if (!destination) {
      return res.status(404).json({ error: 'Destination not found.' });
    }
    return res.json({ destination });
  } catch (err) {
    next(err);
  }
}

export async function createDestination(req, res, next) {
  try {
    const body = req.body || {};
    const {
      name,
      country,
      state,
      region,
      description,
      image,
      estimatedCost,
      duration,
      bestSeason,
      category,
      attractions,
      featured,
      highlight,
      highlightTag,
      popularity,
    } = body;

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Destination name is required.' });
    }
    if (typeof country !== 'string' || !country.trim()) {
      return res.status(400).json({ error: 'Country is required.' });
    }
    if (typeof state !== 'string' || !state.trim()) {
      return res.status(400).json({ error: 'State or region label is required.' });
    }
    if (typeof description !== 'string' || description.trim().length < 10) {
      return res.status(400).json({ error: 'Description must be at least 10 characters.' });
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Invalid destination category.' });
    }
    const costNum = Number(estimatedCost);
    if (!Number.isFinite(costNum) || costNum < 500) {
      return res.status(400).json({ error: 'Estimated cost must be a valid INR amount (>= 500).' });
    }

    const imgUrl =
      typeof image === 'string' && isSafeImageUrl(image)
        ? image.trim()
        : '/src/assets/images/hero_himalayan_vista_1796840548871.jpg';

    const attractionsArr = Array.isArray(attractions)
      ? attractions.map((a) => String(a).trim()).filter(Boolean)
      : typeof attractions === 'string'
        ? attractions
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean)
        : [];

    const created = await DestinationRepo.create({
      name: name.trim(),
      country: country.trim(),
      state: state.trim(),
      region:
        typeof region === 'string' && region.trim()
          ? region.trim()
          : country.trim().toLowerCase() === 'india'
            ? 'India'
            : 'Other',
      description: description.trim(),
      image: imgUrl,
      estimatedCost: Math.round(costNum),
      duration: typeof duration === 'string' && duration.trim() ? duration.trim() : '3–4 Days',
      bestSeason:
        typeof bestSeason === 'string' && bestSeason.trim() ? bestSeason.trim() : 'Oct to Mar',
      category,
      attractions: attractionsArr,
      featured: Boolean(featured),
      highlight: Boolean(highlight),
      highlightTag: typeof highlightTag === 'string' ? highlightTag.trim() : '',
      popularity: Number.isFinite(Number(popularity))
        ? Math.min(100, Math.max(1, Number(popularity)))
        : 85,
    });

    return res.status(201).json({ message: 'Destination created.', destination: created });
  } catch (err) {
    next(err);
  }
}

export async function updateDestination(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid destination ID format.' });
    }

    const body = req.body || {};
    const patch = {};
    if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim();
    if (typeof body.country === 'string' && body.country.trim()) patch.country = body.country.trim();
    if (typeof body.state === 'string' && body.state.trim()) patch.state = body.state.trim();
    if (typeof body.region === 'string' && body.region.trim()) patch.region = body.region.trim();
    if (typeof body.description === 'string' && body.description.trim()) {
      patch.description = body.description.trim();
    }
    if (typeof body.image === 'string' && isSafeImageUrl(body.image)) {
      patch.image = body.image.trim();
    }
    if (body.estimatedCost !== undefined) {
      const costNum = Number(body.estimatedCost);
      if (!Number.isFinite(costNum) || costNum < 500) {
        return res.status(400).json({ error: 'Invalid estimated cost.' });
      }
      patch.estimatedCost = Math.round(costNum);
    }
    if (typeof body.duration === 'string' && body.duration.trim()) {
      patch.duration = body.duration.trim();
    }
    if (typeof body.bestSeason === 'string' && body.bestSeason.trim()) {
      patch.bestSeason = body.bestSeason.trim();
    }
    if (body.category !== undefined) {
      if (!ALLOWED_CATEGORIES.has(body.category)) {
        return res.status(400).json({ error: 'Invalid category.' });
      }
      patch.category = body.category;
    }
    if (body.attractions !== undefined) {
      patch.attractions = Array.isArray(body.attractions)
        ? body.attractions.map((a) => String(a).trim()).filter(Boolean)
        : typeof body.attractions === 'string'
          ? body.attractions
              .split(',')
              .map((a) => a.trim())
              .filter(Boolean)
          : [];
    }
    if (typeof body.featured === 'boolean') patch.featured = body.featured;
    if (typeof body.highlight === 'boolean') patch.highlight = body.highlight;
    if (typeof body.highlightTag === 'string') patch.highlightTag = body.highlightTag.trim();
    if (body.popularity !== undefined && Number.isFinite(Number(body.popularity))) {
      patch.popularity = Math.min(100, Math.max(1, Number(body.popularity)));
    }

    const updated = await DestinationRepo.update(id, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Destination not found.' });
    }
    return res.json({ message: 'Destination updated.', destination: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteDestination(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid destination ID format.' });
    }
    const deleted = await DestinationRepo.remove(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Destination not found.' });
    }
    return res.json({ message: 'Destination deleted.', id });
  } catch (err) {
    next(err);
  }
}
