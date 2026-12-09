// TRiPSPHERE — Saved Wishlist Page Controller
import { apiRequest } from './api.js';
import { initShell, state, escapeHtml, safeUrl, formatINR, showToast } from './app.js';

async function loadWishlistPage() {
  await initShell('wishlist');
  const container = document.getElementById('wishlist-container');
  if (!container) return;

  if (!state.user) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Sign in to view your saved wishlist</h3>
        <p>Create a free account or sign in to bookmark destinations across India and the world and access them from any device.</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <a href="/login.html?next=/wishlist.html" class="btn btn-navy">Sign In</a>
          <a href="/register.html" class="btn btn-primary">Create Account</a>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = '<div class="dest-grid"><div class="skeleton-card"></div><div class="skeleton-card"></div><div class="skeleton-card"></div></div>';

  try {
    const res = await apiRequest('/api/wishlist');
    const items = res.wishlist || [];

    if (!items.length) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>Your wishlist is currently empty</h3>
          <p>Tap the heart icon on any Indian or international destination card to save it here for quick trip planning.</p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <a href="/explore-india.html" class="btn btn-primary">Explore India</a>
            <a href="/explore-world.html" class="btn btn-outline">Explore World</a>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="results-meta">
        <span>You have <strong class="tabular">${items.length}</strong> saved destination${items.length === 1 ? '' : 's'}</span>
        <a href="/destination.html" class="btn btn-outline btn-sm">Add More Destinations</a>
      </div>
      <div class="dest-grid">
        ${items
          .map((item) => {
            const d = item.destination;
            const loc = d.country === 'India' ? `${d.state}, India` : `${d.country} · ${d.region || d.state}`;
            return `
            <article class="dest-card" data-wish-card="${escapeHtml(item._id)}">
              <div class="dest-media">
                <img src="${escapeHtml(safeUrl(d.image))}" alt="${escapeHtml(d.name)}" loading="lazy" referrerpolicy="no-referrer" />
                <div class="dest-media-scrim"></div>
                <span class="dest-media-caption">${escapeHtml(loc)}</span>
              </div>
              <div class="dest-body">
                <div class="dest-meta-line">
                  <span>${escapeHtml(d.category)}</span>
                  <span>&middot;</span>
                  <span>${escapeHtml(d.duration)}</span>
                  <span>&middot;</span>
                  <span>${escapeHtml(d.bestSeason)}</span>
                </div>
                <h3 class="dest-name">${escapeHtml(d.name)}</h3>
                <p class="dest-desc">${escapeHtml(d.description)}</p>
                <div class="dest-footer">
                  <div>
                    <span class="dest-price-label">Est. Budget (INR)</span>
                    <span class="dest-price-value">${formatINR(d.estimatedCost)}</span>
                  </div>
                  <div class="dest-card-actions">
                    <a href="/destination.html?id=${encodeURIComponent(d._id)}" class="btn btn-outline btn-sm">Details</a>
                    <a href="/planner.html?destination=${encodeURIComponent(d._id)}" class="btn btn-primary btn-sm">Plan Trip</a>
                  </div>
                </div>
                <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px;color:var(--danger);" data-remove-wish="${escapeHtml(item._id)}" data-dest-id="${escapeHtml(d._id)}">
                  Remove from Wishlist
                </button>
              </div>
            </article>
          `;
          })
          .join('')}
      </div>
    `;

    container.querySelectorAll('[data-remove-wish]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const wishId = btn.dataset.removeWish;
        const destId = btn.dataset.destId;
        try {
          await apiRequest(`/api/wishlist/${encodeURIComponent(wishId)}`, { method: 'DELETE' });
          state.wishlistIds.delete(destId);
          showToast('Removed from wishlist.');
          await loadWishlistPage();
        } catch (err) {
          showToast(err.message || 'Could not remove item.', 'error');
        }
      });
    });
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h3>Could not load wishlist</h3><p>${escapeHtml(err.message)}</p></div>`;
  }
}

loadWishlistPage();
