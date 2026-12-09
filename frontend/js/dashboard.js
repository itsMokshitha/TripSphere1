// TRiPSPHERE — My Trips Dashboard, Travel Packing Checklist & Admin Dashboard Controller
import { apiRequest, setMemoryToken, downloadPdfBlob } from './api.js';
import {
  initShell,
  state,
  escapeHtml,
  safeUrl,
  formatINR,
  showToast,
  openInfoModal,
  closeGlobalModal,
} from './app.js';

const CHECKLIST_CATEGORIES = [
  'Clothes',
  'Travel documents',
  'Electronics',
  'Medicines',
  'Toiletries',
  'Accessories',
  'Custom items',
];

const DEST_CATEGORIES = [
  'Beaches',
  'Mountains',
  'Adventure',
  'Heritage',
  'Nature',
  'Spiritual',
  'Shopping',
  'Food and Culture',
];

const LOCAL_IMAGE_CHOICES = [
  { label: 'Himalayan Peaks & Glacial Lake', path: '/src/assets/images/hero_himalayan_vista_1796840548871.jpg' },
  { label: 'Manali Snow Valley', path: '/src/assets/images/dest_manali_valley_1796840550936.jpg' },
  { label: 'Kashmir Dal Lake', path: '/src/assets/images/dest_kashmir_lake_1796840548736.jpg' },
  { label: 'Darjeeling Tea Hills', path: '/src/assets/images/dest_darjeeling_hills_1796840550649.jpg' },
  { label: 'Kerala Backwaters & Palms', path: '/src/assets/images/dest_kerala_backwaters_1796840550432.jpg' },
  { label: 'Maldives Turquoise Coast', path: '/src/assets/images/dest_maldives_world_1796840552522.jpg' },
];

// ==========================================================================
// 1. MY TRIPS DASHBOARD + INTERACTIVE PACKING CHECKLIST
// ==========================================================================
async function initMyTripsPage() {
  await initShell('trips');
  const root = document.getElementById('my-trips-root');
  const greeting = document.getElementById('trips-greeting');
  if (!root) return;

  if (!state.user) {
    root.innerHTML = `
      <div class="empty-state">
        <h3>Sign in to view your personal travel dashboard</h3>
        <p>Track planned trips, edit day-wise itineraries, manage INR budgets, and save packing checklists in your account.</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <a href="/login.html?next=/my-trips.html" class="btn btn-navy">Sign In</a>
          <a href="/register.html" class="btn btn-primary">Create Account</a>
        </div>
      </div>
    `;
    return;
  }

  if (greeting) {
    greeting.textContent = `Welcome back, ${state.user.name}`;
  }

  await renderMyTripsDashboard(root);
}

async function renderMyTripsDashboard(root) {
  root.innerHTML = '<div class="skeleton-card"></div>';
  try {
    const [tripsRes, wishRes] = await Promise.all([
      apiRequest('/api/trips'),
      apiRequest('/api/wishlist'),
    ]);

    const trips = tripsRes.trips || [];
    const wishCount = (wishRes.wishlist || []).length;
    const todayStr = new Date().toISOString().slice(0, 10);

    const upcoming = trips.filter((t) => (t.startDate || '') >= todayStr);
    const completed = trips.filter((t) => (t.startDate || '') < todayStr);
    const totalBudget = trips.reduce((sum, t) => sum + (Number(t.budget) || 0), 0);

    root.innerHTML = `
      <div class="surface-card" style="margin-bottom:28px;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;">
        <div>
          <span class="section-kicker">Traveler Profile</span>
          <h2 style="margin:0 0 4px;font-family:var(--font-display);font-size:1.5rem;">${escapeHtml(state.user.name)}</h2>
          <div style="font-size:0.88rem;color:var(--muted);">${escapeHtml(state.user.email)} &middot; Role: ${escapeHtml(
      state.user.role === 'admin' ? 'Administrator' : 'Traveler'
    )}</div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="/planner.html" class="btn btn-primary">+ Plan New Trip</a>
          <a href="/wishlist.html" class="btn btn-outline">View Wishlist (${wishCount})</a>
          ${state.user.role === 'admin' ? '<a href="/dashboard.html" class="btn btn-navy">Admin Console</a>' : ''}
        </div>
      </div>

      <div class="kpi-row">
        <div class="kpi-card">
          <div class="kpi-label">Total Trips Planned</div>
          <div class="kpi-value">${trips.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Upcoming / Completed</div>
          <div class="kpi-value">${upcoming.length} / ${completed.length}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Saved Wishlist Destinations</div>
          <div class="kpi-value">${wishCount}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Combined Planned Budget</div>
          <div class="kpi-value">${formatINR(totalBudget)}</div>
        </div>
      </div>

      <div class="section-header" style="margin-bottom:22px;">
        <div>
          <span class="section-kicker">Your Saved Plans</span>
          <h2 class="section-title" style="font-size:1.8rem;">Planned Itineraries &amp; Packing Lists</h2>
        </div>
      </div>

      ${
        !trips.length
          ? `
          <div class="empty-state">
            <h3>No trips saved yet</h3>
            <p>Use the Smart Trip Planner to generate a customized day-wise itinerary and INR budget for your next getaway.</p>
            <a href="/planner.html" class="btn btn-primary">Plan Your First Trip</a>
          </div>
        `
          : `
          <div class="trip-list">
            ${trips
              .map((t) => {
                const dest = t.destination || {};
                const routeStops =
                  Array.isArray(t.destinationNames) && t.destinationNames.length
                    ? t.destinationNames
                    : [t.destinationName || dest.name || 'Planned Journey'];
                const displayTitle = t.tripTitle || t.destinationName || dest.name || 'Planned Journey';
                const isUpcoming = (t.startDate || '') >= todayStr;
                const expSum = t.expenses
                  ? Object.values(t.expenses).reduce((a, b) => a + (Number(b) || 0), 0)
                  : 0;
                const perPerson = Math.round((Number(t.budget) || 0) / Math.max(1, Number(t.travellers) || 1));
                return `
                <article class="trip-card">
                  <div class="trip-thumb">
                    <img src="${escapeHtml(safeUrl(dest.image))}" alt="${escapeHtml(displayTitle)}" referrerpolicy="no-referrer" />
                  </div>
                  <div>
                    <div class="dest-meta-line" style="margin-bottom:6px;">
                      <span style="font-weight:600;color:${isUpcoming ? 'var(--ocean)' : 'var(--muted)'};">${
                  isUpcoming ? 'Upcoming Trip' : 'Completed Trip'
                }</span>
                      <span>&middot;</span>
                      <span class="tabular">${escapeHtml(t.startDate)}</span>
                      <span>&middot;</span>
                      <span>${escapeHtml(t.days)} Days</span>
                      <span>&middot;</span>
                      <span>${escapeHtml(t.travellers)} Travellers${
                  t.groupType ? ` (${escapeHtml(t.groupType)})` : ''
                }</span>
                    </div>
                    <h3 class="dest-name" style="margin-bottom:6px;">${escapeHtml(displayTitle)}</h3>
                    ${
                      routeStops.length > 1
                        ? `<div style="font-size:0.84rem;font-weight:600;color:var(--ocean);margin-bottom:8px;">Route (${routeStops.length} stops): ${escapeHtml(
                            routeStops.join(' → ')
                          )}</div>`
                        : ''
                    }
                    <div style="font-size:0.88rem;color:var(--muted);margin-bottom:10px;">
                      Group Budget: <strong class="tabular" style="color:var(--navy);">${formatINR(
                        t.budget
                      )}</strong>
                      (<span class="tabular">${formatINR(perPerson)}</span> / person)
                      ${
                        expSum > 0
                          ? ` &middot; Estimated Split: <strong class="tabular" style="color:var(--navy);">${formatINR(
                              expSum
                            )}</strong>`
                          : ''
                      }
                    </div>
                    ${
                      t.stayPlan || t.transportPlan
                        ? `<div style="display:flex;flex-wrap:wrap;gap:14px;font-size:0.82rem;color:var(--navy);margin-bottom:8px;">
                            ${
                              t.stayPlan
                                ? `<span><strong>Stays:</strong> ${escapeHtml(t.stayPlan.tier)} &middot; ${escapeHtml(t.stayPlan.roomsNeeded)} room(s) × ${escapeHtml(t.stayPlan.totalNights)} nights (<span class="tabular">${formatINR(t.stayPlan.estimatedStayCost)}</span>)</span>`
                                : ''
                            }
                            ${
                              t.transportPlan && t.transportPlan.vehicleLabel
                                ? `<span><strong>Vehicle:</strong> ${escapeHtml(t.transportPlan.vehicleLabel)} (<span class="tabular">${formatINR(t.transportPlan.estimatedTransportCost)}</span>)</span>`
                                : ''
                            }
                          </div>`
                        : ''
                    }
                    ${
                      Array.isArray(t.preferences) && t.preferences.length
                        ? `<div style="font-size:0.8rem;color:var(--muted);">Preferences: ${escapeHtml(
                            t.preferences.join(' · ')
                          )}</div>`
                        : ''
                    }
                  </div>
                  <div style="display:flex;flex-direction:column;gap:8px;min-width:170px;">
                    <button type="button" class="btn btn-navy btn-sm" data-open-checklist="${escapeHtml(t._id)}" data-trip-name="${escapeHtml(
                  displayTitle
                )}">Packing Checklist</button>
                    <button type="button" class="btn btn-ocean btn-sm" data-export-trip-pdf="${escapeHtml(t._id)}">Export Trip PDF</button>
                    <button type="button" class="btn btn-outline btn-sm" data-view-itinerary="${escapeHtml(t._id)}">View Itinerary</button>
                    <a href="/planner.html?tripId=${encodeURIComponent(t._id)}" class="btn btn-outline btn-sm">Edit Trip</a>
                    <button type="button" class="btn btn-danger btn-sm" data-delete-trip="${escapeHtml(t._id)}" data-trip-name="${escapeHtml(
                  displayTitle
                )}">Delete Trip</button>
                  </div>
                </article>
              `;
              })
              .join('')}
          </div>
        `
      }
    `;

    // View itinerary modal
    root.querySelectorAll('[data-view-itinerary]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trip = trips.find((x) => x._id === btn.dataset.viewItinerary);
        if (!trip) return;
        const routeStops =
          Array.isArray(trip.destinationNames) && trip.destinationNames.length
            ? trip.destinationNames
            : [trip.destinationName || 'Trip'];
        const perPerson = Math.round((Number(trip.budget) || 0) / Math.max(1, Number(trip.travellers) || 1));
        const daysHtml = (trip.itinerary || [])
          .map(
            (d) => `
            <div style="padding:14px 0;border-bottom:1px solid var(--border);">
              <h4 style="margin:0 0 8px;font-family:var(--font-display);font-size:1.1rem;">Day ${d.day}: ${escapeHtml(
              d.title || ''
            )}</h4>
              <ul style="margin:0;padding-left:20px;color:var(--muted);font-size:0.9rem;">
                ${(d.activities || []).map((a) => `<li>${escapeHtml(a)}</li>`).join('')}
              </ul>
            </div>
          `
          )
          .join('');
        const staySummaryHtml =
          trip.stayPlan && Array.isArray(trip.stayPlan.selectedHotels) && trip.stayPlan.selectedHotels.length
            ? `
              <div style="margin:14px 0;padding:14px;background:var(--cream);border:1px solid var(--border);border-radius:var(--radius-sm);">
                <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
                  <strong style="color:var(--navy);">Night-by-Night Selected Hotels (${escapeHtml(trip.stayPlan.tier)} &middot; ${escapeHtml(trip.stayPlan.roomsNeeded)} room(s))</strong>
                  <strong class="tabular" style="color:var(--ocean);">${formatINR(trip.stayPlan.estimatedStayCost)} total stay</strong>
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;font-size:0.86rem;">
                  ${trip.stayPlan.selectedHotels
                    .map(
                      (h) => `
                    <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--border);">
                      <span><strong>${escapeHtml(h.destinationName)}</strong> (${h.nights} ${h.nights === 1 ? 'night' : 'nights'}): ${escapeHtml(h.hotelName)} <span style="color:var(--muted);">· ${escapeHtml(h.area)}</span></span>
                      <span class="tabular" style="color:var(--navy);font-weight:600;">${formatINR(h.nightlyRate)}/night</span>
                    </div>
                  `
                    )
                    .join('')}
                </div>
              </div>
            `
            : '';

        const transportSummaryHtml =
          trip.transportPlan && trip.transportPlan.vehicleLabel
            ? `
              <div style="margin:14px 0;padding:14px;background:var(--cream);border:1px solid var(--border);border-radius:var(--radius-sm);font-size:0.86rem;">
                <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
                  <strong style="color:var(--navy);">Group Vehicle: ${escapeHtml(trip.transportPlan.vehicleLabel)}</strong>
                  <strong class="tabular" style="color:var(--ocean);">${formatINR(trip.transportPlan.estimatedTransportCost)} (${formatINR(trip.transportPlan.perPersonTransport)} / person)</strong>
                </div>
                <div style="color:var(--muted);">
                  Pickup Hub: ${escapeHtml(trip.transportPlan.pickupHub || 'Standard Hub')} &middot;
                  Est. <span class="tabular">${Number(trip.transportPlan.estimatedKm || 0).toLocaleString('en-IN')} km</span> @ <span class="tabular">${formatINR(trip.transportPlan.ratePerKm)}/km</span> &middot;
                  Driver Bhatta: <span class="tabular">${formatINR(trip.transportPlan.driverAllowance)}</span> &middot;
                  Permits/Tolls: <span class="tabular">${formatINR(trip.transportPlan.tollPermit)}</span>
                </div>
              </div>
            `
            : '';

        openInfoModal(
          `${trip.tripTitle || trip.destinationName || 'Trip'} — ${trip.days}-Day Itinerary`,
          `
            <div class="status-banner status-banner--info" style="margin-bottom:14px;">
              Start Date: <strong class="tabular">${escapeHtml(trip.startDate)}</strong> &middot; ${escapeHtml(
            trip.travellers
          )} Travellers${trip.groupType ? ` (${escapeHtml(trip.groupType)})` : ''} &middot; Budget: <strong class="tabular">${formatINR(
            trip.budget
          )}</strong> (${formatINR(perPerson)} / person)
              ${
                routeStops.length > 1
                  ? `<div style="margin-top:6px;"><strong>Route:</strong> ${escapeHtml(routeStops.join(' → '))}</div>`
                  : ''
              }
            </div>
            ${staySummaryHtml}
            ${transportSummaryHtml}
            ${daysHtml || '<p style="color:var(--muted);">No day-wise activities recorded yet.</p>'}
            ${
              trip.notes
                ? `<div style="margin-top:16px;padding:12px 14px;background:var(--cream);border-radius:var(--radius-sm);font-size:0.88rem;"><strong>Notes:</strong> ${escapeHtml(
                    trip.notes
                  )}</div>`
                : ''
            }
            <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px;padding-top:14px;border-top:1px solid var(--border);">
              <button type="button" class="btn btn-primary btn-sm" id="modal-export-trip-pdf-btn">Export Trip Details (PDF)</button>
            </div>
          `
        );

        const modalExportBtn = document.getElementById('modal-export-trip-pdf-btn');
        modalExportBtn?.addEventListener('click', async () => {
          const orig = modalExportBtn.textContent;
          modalExportBtn.disabled = true;
          modalExportBtn.textContent = 'Generating PDF...';
          try {
            const refCode = 'TS-' + String(trip._id).slice(-6).toUpperCase();
            await downloadPdfBlob(
              `/api/trips/${encodeURIComponent(trip._id)}/pdf`,
              `TRiPSPHERE_Trip_${refCode}.pdf`
            );
            showToast(`Exported TRiPSPHERE_Trip_${refCode}.pdf`, 'success');
          } catch (err) {
            showToast(err.message || 'Could not export trip PDF.', 'error');
          } finally {
            modalExportBtn.disabled = false;
            modalExportBtn.textContent = orig;
          }
        });
      });
    });

    // Export confirmed trip PDF button on each trip card
    root.querySelectorAll('[data-export-trip-pdf]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const tripId = btn.dataset.exportTripPdf;
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Generating PDF...';
        try {
          const refCode = 'TS-' + String(tripId).slice(-6).toUpperCase();
          await downloadPdfBlob(
            `/api/trips/${encodeURIComponent(tripId)}/pdf`,
            `TRiPSPHERE_Trip_${refCode}.pdf`
          );
          showToast(`Exported TRiPSPHERE_Trip_${refCode}.pdf`, 'success');
        } catch (err) {
          showToast(err.message || 'Could not export trip PDF.', 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      });
    });

    // Packing checklist modal
    root.querySelectorAll('[data-open-checklist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openChecklistModal(btn.dataset.openChecklist, btn.dataset.tripName);
      });
    });

    // Delete trip confirmation modal
    root.querySelectorAll('[data-delete-trip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tripId = btn.dataset.deleteTrip;
        const tripName = btn.dataset.tripName;
        openInfoModal(
          `Delete Trip to ${tripName}?`,
          `
            <p style="margin:0 0 20px;color:var(--muted);">This will permanently remove your saved itinerary and packing checklist for <strong>${escapeHtml(
              tripName
            )}</strong>.</p>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
              <button type="button" class="btn btn-outline btn-sm" id="cancel-del-trip">Cancel</button>
              <button type="button" class="btn btn-danger btn-sm" id="confirm-del-trip">Confirm Delete</button>
            </div>
          `
        );
        document.getElementById('cancel-del-trip')?.addEventListener('click', closeGlobalModal);
        document.getElementById('confirm-del-trip')?.addEventListener('click', async () => {
          try {
            await apiRequest(`/api/trips/${encodeURIComponent(tripId)}`, { method: 'DELETE' });
            closeGlobalModal();
            showToast('Trip removed from your dashboard.', 'success');
            await renderMyTripsDashboard(root);
          } catch (err) {
            showToast(err.message || 'Delete failed.', 'error');
          }
        });
      });
    });
  } catch (err) {
    root.innerHTML = `<div class="empty-state"><h3>Could not load trips</h3><p>${escapeHtml(err.message)}</p></div>`;
  }
}

async function openChecklistModal(tripId, tripName) {
  openInfoModal(`Packing Checklist — ${tripName}`, '<p style="color:var(--muted);">Loading checklist...</p>');
  try {
    const res = await apiRequest(`/api/checklists/${encodeURIComponent(tripId)}`);
    let items = Array.isArray(res.checklist?.items) ? res.checklist.items : [];

    async function persist(silent = false) {
      await apiRequest(`/api/checklists/${encodeURIComponent(tripId)}`, {
        method: 'PUT',
        body: { items },
      });
      if (!silent) showToast('Checklist progress saved.', 'success');
    }

    function renderChecklistUi() {
      const doneCount = items.filter((i) => i.completed).length;
      const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

      const body = document.getElementById('ts-global-modal-body');
      if (!body) return;

      const grouped = CHECKLIST_CATEGORIES.map((cat) => ({
        cat,
        list: items.filter((i) => i.category === cat),
      })).filter((g) => g.list.length > 0);

      body.innerHTML = `
        <div style="margin-bottom:18px;">
          <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:6px;">
            <span>Packing Completion</span>
            <strong class="tabular">${doneCount} / ${items.length} packed (${pct}%)</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;"></div>
          </div>
        </div>

        <form id="add-checklist-form" style="display:grid;grid-template-columns:160px 1fr auto;gap:10px;margin-bottom:20px;">
          <select id="cl-category" class="select">
            ${CHECKLIST_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
          </select>
          <input type="text" id="cl-text" class="input" placeholder="Add custom packing item..." required maxlength="200" />
          <button type="submit" class="btn btn-ocean btn-sm">Add Item</button>
        </form>

        <div style="max-height:360px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
          ${
            !grouped.length
              ? '<p style="padding:20px;margin:0;color:var(--muted);text-align:center;">No items in checklist yet. Add your first item above.</p>'
              : grouped
                  .map(
                    (g) => `
                <div style="background:var(--cream);padding:8px 12px;font-size:0.78rem;font-weight:600;color:var(--navy-soft);border-bottom:1px solid var(--border);">
                  ${escapeHtml(g.cat)}
                </div>
                ${g.list
                  .map(
                    (item) => `
                  <div class="checklist-item ${item.completed ? 'is-done' : ''}">
                    <label>
                      <input type="checkbox" data-cl-toggle="${escapeHtml(item.id)}" ${item.completed ? 'checked' : ''} />
                      <span>${escapeHtml(item.text)}</span>
                    </label>
                    <button type="button" class="btn btn-ghost btn-sm" data-cl-del="${escapeHtml(item.id)}">Remove</button>
                  </div>
                `
                  )
                  .join('')}
              `
                  )
                  .join('')
          }
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px;">
          <button type="button" class="btn btn-primary btn-sm" id="cl-save-btn">Save Progress</button>
        </div>
      `;

      body.querySelector('#add-checklist-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const cat = body.querySelector('#cl-category').value;
        const text = body.querySelector('#cl-text').value.trim();
        if (!text) return;
        items.push({ id: `c_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`, category: cat, text, completed: false });
        renderChecklistUi();
        await persist(true);
      });

      body.querySelectorAll('[data-cl-toggle]').forEach((cb) => {
        cb.addEventListener('change', async () => {
          const item = items.find((i) => i.id === cb.dataset.clToggle);
          if (item) {
            item.completed = cb.checked;
            renderChecklistUi();
            await persist(true);
          }
        });
      });

      body.querySelectorAll('[data-cl-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          items = items.filter((i) => i.id !== btn.dataset.clDel);
          renderChecklistUi();
          await persist(true);
        });
      });

      body.querySelector('#cl-save-btn')?.addEventListener('click', () => persist(false));
    }

    renderChecklistUi();
  } catch (err) {
    openInfoModal('Checklist Error', `<p style="color:var(--danger);">${escapeHtml(err.message)}</p>`);
  }
}

// ==========================================================================
// 2. ADMIN DASHBOARD (RBAC + Initial First-Run Admin Claim + Full CRUD)
// ==========================================================================
async function initAdminPage() {
  await initShell('dashboard');
  const root = document.getElementById('admin-root');
  if (!root) return;

  try {
    const statusRes = await apiRequest('/api/auth/admin-status');

    // First-run atomic admin setup when no admin exists and ADMIN_PASSWORD is unset
    if (!statusRes.adminConfigured && state.user?.role !== 'admin') {
      root.innerHTML = `
        <div class="surface-card" style="max-width:560px;margin-inline:auto;">
          <span class="section-kicker">One-Time Setup</span>
          <h2 class="section-title" style="font-size:1.65rem;margin-bottom:8px;">Initialize Administrator Account</h2>
          <p style="margin:0 0 20px;color:var(--muted);font-size:0.92rem;">
            No administrator has been configured yet. Create the first admin account below — once claimed, this setup route locks permanently.
          </p>
          <div id="claim-msg" class="form-msg"></div>
          <form id="claim-admin-form" class="form-stack">
            <div class="field-group">
              <label class="field-label" for="claim-name">Administrator Name</label>
              <input type="text" id="claim-name" class="input" placeholder="e.g. Admin Name" required minlength="2" />
            </div>
            <div class="field-group">
              <label class="field-label" for="claim-email">Administrator Email</label>
              <input type="email" id="claim-email" class="input" placeholder="admin@tripsphere.travel" required />
            </div>
            <div class="field-group">
              <label class="field-label" for="claim-password">Password (minimum 8 characters)</label>
              <input type="password" id="claim-password" class="input" placeholder="Choose a strong password" required minlength="8" />
            </div>
            <button type="submit" class="btn btn-navy">Create &amp; Lock Admin Account</button>
          </form>
        </div>
      `;

      document.getElementById('claim-admin-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const msgEl = document.getElementById('claim-msg');
        try {
          const res = await apiRequest('/api/auth/claim-admin', {
            method: 'POST',
            body: {
              name: document.getElementById('claim-name').value.trim(),
              email: document.getElementById('claim-email').value.trim(),
              password: document.getElementById('claim-password').value,
            },
          });
          setMemoryToken(res.token);
          showToast('Administrator account created!', 'success');
          window.location.reload();
        } catch (err) {
          msgEl.textContent = err.message || 'Could not initialize admin account.';
          msgEl.className = 'form-msg is-visible form-msg--error';
        }
      });
      return;
    }

    if (!state.user) {
      root.innerHTML = `
        <div class="empty-state">
          <h3>Administrator Sign In Required</h3>
          <p>Please sign in with an administrator account to access destination management, user records, and moderation tools.</p>
          <a href="/login.html?next=/dashboard.html" class="btn btn-navy">Sign In as Admin</a>
        </div>
      `;
      return;
    }

    if (state.user.role !== 'admin') {
      root.innerHTML = `
        <div class="empty-state">
          <h3>Access Restricted (403)</h3>
          <p>You are signed in as a standard traveler (<strong>${escapeHtml(
            state.user.email
          )}</strong>). Only administrator accounts can manage destinations, users, and reviews.</p>
          <a href="/my-trips.html" class="btn btn-primary">Go to My Trips Dashboard</a>
        </div>
      `;
      return;
    }

    await renderAdminWorkspace(root);
  } catch (err) {
    root.innerHTML = `<div class="empty-state"><h3>Unable to load admin console</h3><p>${escapeHtml(err.message)}</p></div>`;
  }
}

async function renderAdminWorkspace(root, activeTab = 'destinations') {
  root.innerHTML = '<div class="skeleton-card"></div>';
  try {
    const [statsRes, destRes] = await Promise.all([
      apiRequest('/api/admin/stats'),
      apiRequest('/api/destinations'),
    ]);

    const s = statsRes.stats;
    const users = statsRes.users || [];
    const reviews = statsRes.reviews || [];
    const recentTrips = statsRes.recentTrips || [];
    const destinations = destRes.destinations || [];

    root.innerHTML = `
      <div class="kpi-row">
        <div class="kpi-card">
          <div class="kpi-label">Destinations (India / World)</div>
          <div class="kpi-value">${s.totalDestinations} <span style="font-size:0.9rem;color:var(--muted);font-weight:400;">(${s.indiaDestinations} / ${s.worldDestinations})</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Registered Users</div>
          <div class="kpi-value">${s.totalUsers}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Planned Trips</div>
          <div class="kpi-value">${s.totalTrips}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Planned Budget</div>
          <div class="kpi-value">${formatINR(s.totalPlannedBudget)}</div>
        </div>
      </div>

      <div class="segmented-bar" id="admin-tabs">
        <button type="button" class="seg-btn ${activeTab === 'destinations' ? 'is-active' : ''}" data-tab="destinations">Destinations (${destinations.length})</button>
        <button type="button" class="seg-btn ${activeTab === 'users' ? 'is-active' : ''}" data-tab="users">Registered Users (${users.length})</button>
        <button type="button" class="seg-btn ${activeTab === 'trips' ? 'is-active' : ''}" data-tab="trips">Trip Statistics (${s.totalTrips})</button>
        <button type="button" class="seg-btn ${activeTab === 'reviews' ? 'is-active' : ''}" data-tab="reviews">Reviews Moderation (${reviews.length})</button>
      </div>

      <div id="admin-tab-content"></div>
    `;

    const tabContent = document.getElementById('admin-tab-content');

    function showTab(tab) {
      root.querySelectorAll('#admin-tabs .seg-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.tab === tab);
      });

      if (tab === 'destinations') {
        renderAdminDestinations(tabContent, destinations, s.categoryBreakdown, () =>
          renderAdminWorkspace(root, 'destinations')
        );
      } else if (tab === 'users') {
        tabContent.innerHTML = `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Registered</th>
                </tr>
              </thead>
              <tbody>
                ${
                  users.length
                    ? users
                        .map(
                          (u) => `
                    <tr>
                      <td><strong>${escapeHtml(u.name)}</strong></td>
                      <td>${escapeHtml(u.email)}</td>
                      <td>${escapeHtml(u.role)}</td>
                      <td class="tabular">${escapeHtml((u.createdAt || '').slice(0, 10))}</td>
                    </tr>
                  `
                        )
                        .join('')
                    : '<tr><td colspan="4" style="text-align:center;color:var(--muted);">No users registered yet.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        `;
      } else if (tab === 'trips') {
        const catEntries = Object.entries(s.categoryBreakdown || {}).sort((a, b) => b[1] - a[1]);
        tabContent.innerHTML = `
          <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:24px;">
            <div class="surface-card">
              <h3 style="margin:0 0 16px;font-family:var(--font-display);font-size:1.3rem;">Destinations by Category</h3>
              ${catEntries
                .map(([cat, count]) => {
                  const pct = Math.round((count / Math.max(1, s.totalDestinations)) * 100);
                  return `
                  <div class="budget-bar-row">
                    <div class="budget-bar-meta">
                      <span>${escapeHtml(cat)}</span>
                      <span class="tabular">${count} (${pct}%)</span>
                    </div>
                    <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
                  </div>
                `;
                })
                .join('')}
            </div>

            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Destination</th>
                    <th>Start Date</th>
                    <th class="num-col">Days</th>
                    <th class="num-col">Travellers</th>
                    <th class="num-col">Budget (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  ${
                    recentTrips.length
                      ? recentTrips
                          .map(
                            (t) => `
                      <tr>
                        <td><strong>${escapeHtml(t.destinationName || 'Trip')}</strong></td>
                        <td class="tabular">${escapeHtml(t.startDate)}</td>
                        <td class="num-col">${escapeHtml(t.days)}</td>
                        <td class="num-col">${escapeHtml(t.travellers)}</td>
                        <td class="num-col">${formatINR(t.budget)}</td>
                      </tr>
                    `
                          )
                          .join('')
                      : '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:28px;">No user trips have been saved yet.</td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (tab === 'reviews') {
        tabContent.innerHTML = `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Destination</th>
                  <th>Author</th>
                  <th class="num-col">Rating</th>
                  <th>Comment</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${
                  reviews.length
                    ? reviews
                        .map(
                          (r) => `
                    <tr>
                      <td><strong>${escapeHtml(r.destinationName || 'Destination')}</strong></td>
                      <td>${escapeHtml(r.userName || 'Traveler')}</td>
                      <td class="num-col">${escapeHtml(r.rating)} / 5</td>
                      <td style="max-width:420px;">${escapeHtml(r.comment)}</td>
                      <td>
                        <button type="button" class="btn btn-danger btn-sm" data-del-review="${escapeHtml(r._id)}">Delete</button>
                      </td>
                    </tr>
                  `
                        )
                        .join('')
                    : '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:28px;">No reviews found.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        `;

        tabContent.querySelectorAll('[data-del-review]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await apiRequest(`/api/reviews/${encodeURIComponent(btn.dataset.delReview)}`, {
                method: 'DELETE',
              });
              showToast('Review deleted.', 'success');
              await renderAdminWorkspace(root, 'reviews');
            } catch (err) {
              showToast(err.message || 'Could not delete review.', 'error');
            }
          });
        });
      }
    }

    root.querySelectorAll('#admin-tabs .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => showTab(btn.dataset.tab));
    });

    showTab(activeTab);
  } catch (err) {
    root.innerHTML = `<div class="empty-state"><h3>Failed to load admin analytics</h3><p>${escapeHtml(
      err.message
    )}</p></div>`;
  }
}

function renderAdminDestinations(container, destinations, _catBreakdown, onRefresh) {
  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:18px;flex-wrap:wrap;">
      <input type="search" id="admin-dest-search" class="input" style="max-width:360px;" placeholder="Filter destinations by name, state, or country..." />
      <button type="button" id="admin-add-dest-btn" class="btn btn-primary">+ Add New Destination</button>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Destination</th>
            <th>State / Country</th>
            <th>Category</th>
            <th>Duration</th>
            <th class="num-col">Est. Cost (INR)</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="admin-dest-tbody"></tbody>
      </table>
    </div>
  `;

  const tbody = container.querySelector('#admin-dest-tbody');
  const searchInput = container.querySelector('#admin-dest-search');

  function drawRows(q = '') {
    const query = q.trim().toLowerCase();
    const list = query
      ? destinations.filter((d) =>
          `${d.name} ${d.state} ${d.country} ${d.category}`.toLowerCase().includes(query)
        )
      : destinations;

    tbody.innerHTML = list
      .map(
        (d) => `
      <tr>
        <td><strong>${escapeHtml(d.name)}</strong></td>
        <td>${escapeHtml(d.state)}, ${escapeHtml(d.country)}</td>
        <td>${escapeHtml(d.category)}</td>
        <td>${escapeHtml(d.duration)}</td>
        <td class="num-col">${formatINR(d.estimatedCost)}</td>
        <td style="white-space:nowrap;">
          <button type="button" class="btn btn-outline btn-sm" data-edit-dest="${escapeHtml(d._id)}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-dest="${escapeHtml(d._id)}" data-del-name="${escapeHtml(
          d.name
        )}">Delete</button>
        </td>
      </tr>
    `
      )
      .join('');

    tbody.querySelectorAll('[data-edit-dest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dest = destinations.find((x) => x._id === btn.dataset.editDest);
        if (dest) openDestinationFormModal(dest, onRefresh);
      });
    });

    tbody.querySelectorAll('[data-del-dest]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.delDest;
        const name = btn.dataset.delName;
        openInfoModal(
          `Delete ${name}?`,
          `
            <p style="margin:0 0 18px;color:var(--muted);">Are you sure you want to permanently remove <strong>${escapeHtml(
              name
            )}</strong> from the destination catalog?</p>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
              <button type="button" class="btn btn-outline btn-sm" id="cancel-dest-del">Cancel</button>
              <button type="button" class="btn btn-danger btn-sm" id="confirm-dest-del">Delete Destination</button>
            </div>
          `
        );
        document.getElementById('cancel-dest-del')?.addEventListener('click', closeGlobalModal);
        document.getElementById('confirm-dest-del')?.addEventListener('click', async () => {
          try {
            await apiRequest(`/api/destinations/${encodeURIComponent(id)}`, { method: 'DELETE' });
            closeGlobalModal();
            showToast(`${name} deleted.`, 'success');
            await onRefresh();
          } catch (err) {
            showToast(err.message || 'Delete failed.', 'error');
          }
        });
      });
    });
  }

  searchInput.addEventListener('input', () => drawRows(searchInput.value));
  container
    .querySelector('#admin-add-dest-btn')
    ?.addEventListener('click', () => openDestinationFormModal(null, onRefresh));
  drawRows();
}

function openDestinationFormModal(existing, onSaved) {
  const isEdit = Boolean(existing);
  openInfoModal(
    isEdit ? `Edit Destination: ${existing.name}` : 'Add New Destination',
    `
      <form id="admin-dest-form" class="form-stack">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
          <div class="field-group">
            <label class="field-label" for="df-name">Destination Name</label>
            <input id="df-name" class="input" required value="${escapeHtml(existing?.name || '')}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="df-country">Country</label>
            <input id="df-country" class="input" required value="${escapeHtml(existing?.country || 'India')}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="df-state">State / Region Label</label>
            <input id="df-state" class="input" required value="${escapeHtml(existing?.state || '')}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="df-category">Category</label>
            <select id="df-category" class="select">
              ${DEST_CATEGORIES.map(
                (c) =>
                  `<option value="${escapeHtml(c)}" ${existing?.category === c ? 'selected' : ''}>${escapeHtml(
                    c
                  )}</option>`
              ).join('')}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label" for="df-cost">Estimated Cost (INR ₹)</label>
            <input id="df-cost" type="number" min="500" class="input tabular" required value="${escapeHtml(
              existing?.estimatedCost || 18000
            )}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="df-duration">Recommended Duration</label>
            <input id="df-duration" class="input" required value="${escapeHtml(existing?.duration || '3–4 Days')}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="df-season">Best Season</label>
            <input id="df-season" class="input" required value="${escapeHtml(
              existing?.bestSeason || 'October to March'
            )}" />
          </div>
          <div class="field-group">
            <label class="field-label" for="df-image">Editorial Photograph</label>
            <select id="df-image" class="select">
              ${LOCAL_IMAGE_CHOICES.map(
                (img) =>
                  `<option value="${escapeHtml(img.path)}" ${existing?.image === img.path ? 'selected' : ''}>${escapeHtml(
                    img.label
                  )}</option>`
              ).join('')}
            </select>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="df-attractions">Popular Attractions (comma-separated)</label>
          <input id="df-attractions" class="input" value="${escapeHtml(
            Array.isArray(existing?.attractions) ? existing.attractions.join(', ') : ''
          )}" placeholder="Landmark 1, Landmark 2, Scenic Viewpoint" />
        </div>
        <div class="field-group">
          <label class="field-label" for="df-desc">Description</label>
          <textarea id="df-desc" class="textarea" required minlength="10">${escapeHtml(
            existing?.description || ''
          )}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:6px;">
          <button type="button" class="btn btn-outline btn-sm" id="df-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">${isEdit ? 'Save Changes' : 'Create Destination'}</button>
        </div>
      </form>
    `
  );

  document.getElementById('df-cancel')?.addEventListener('click', closeGlobalModal);
  document.getElementById('admin-dest-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const country = document.getElementById('df-country').value.trim();
    const payload = {
      name: document.getElementById('df-name').value.trim(),
      country,
      state: document.getElementById('df-state').value.trim(),
      region: country.toLowerCase() === 'india' ? 'India' : 'Other',
      category: document.getElementById('df-category').value,
      estimatedCost: Number(document.getElementById('df-cost').value),
      duration: document.getElementById('df-duration').value.trim(),
      bestSeason: document.getElementById('df-season').value.trim(),
      image: document.getElementById('df-image').value,
      attractions: document
        .getElementById('df-attractions')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description: document.getElementById('df-desc').value.trim(),
    };

    try {
      if (isEdit) {
        await apiRequest(`/api/destinations/${encodeURIComponent(existing._id)}`, {
          method: 'PUT',
          body: payload,
        });
        showToast('Destination updated.', 'success');
      } else {
        await apiRequest('/api/destinations', {
          method: 'POST',
          body: payload,
        });
        showToast('Destination added to catalog.', 'success');
      }
      closeGlobalModal();
      await onSaved();
    } catch (err) {
      showToast(err.message || 'Could not save destination.', 'error');
    }
  });
}

const page = document.body.dataset.page;
if (page === 'my-trips') initMyTripsPage();
else if (page === 'admin') initAdminPage();
