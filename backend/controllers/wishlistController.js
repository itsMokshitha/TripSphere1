import { WishlistRepo, DestinationRepo, isValidObjectId } from '../config/store.js';

export async function getWishlist(req, res, next) {
  try {
    const items = await WishlistRepo.listByUser(req.user.id);
    return res.json({ count: items.length, wishlist: items });
  } catch (err) {
    next(err);
  }
}

export async function addToWishlist(req, res, next) {
  try {
    const { destinationId } = req.body || {};
    if (!isValidObjectId(destinationId)) {
      return res.status(400).json({ error: 'Invalid destination ID.' });
    }
    const dest = await DestinationRepo.findById(destinationId);
    if (!dest) {
      return res.status(404).json({ error: 'Destination not found.' });
    }
    const record = await WishlistRepo.add(req.user.id, destinationId);
    return res.status(201).json({
      message: `${dest.name} added to your wishlist.`,
      item: { ...record, destination: dest },
    });
  } catch (err) {
    next(err);
  }
}

export async function removeFromWishlist(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid wishlist or destination ID.' });
    }
    const removed = await WishlistRepo.remove(req.user.id, id);
    if (!removed) {
      return res.status(404).json({ error: 'Wishlist item not found.' });
    }
    return res.json({ message: 'Removed from wishlist.', id });
  } catch (err) {
    next(err);
  }
}
