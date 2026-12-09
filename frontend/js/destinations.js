// TRiPSPHERE — Homepage, Explore India, Explore World & Destination Explorer/Detail Controller
import { apiRequest } from './api.js';
import {
  initShell,
  state,
  escapeHtml,
  safeUrl,
  formatINR,
  showToast,
  renderDestinationCard,
  bindWishlistButtons,
  animateCounters,
} from './app.js';
import { getHotelsForDestination } from './staysTransport.js';

let allDestinationsCache = [];

async function fetchDestinations(query = '') {
  const res = await apiRequest(`/api/destinations${query ? `?${query}` : ''}`);
  return res.destinations || [];
}

function renderSkeletons(container, count = 6) {
  if (!container) return;
  container.innerHTML = Array.from({ length: count })
    .map(() => '<div class="skeleton-card" aria-hidden="true"></div>')
    .join('');
}

// ==================== HOMEPAGE ====================
async function initHomepage() {
  await initShell('home');
  animateCounters();

  const featuredGrid = document.getElementById('featured-destinations-grid');
  renderSkeletons(featuredGrid, 6);

  try {
    allDestinationsCache = await fetchDestinations();
    const featuredNames = [
      'Manali',
      'Srinagar (Kashmir)',
      'Darjeeling',
      'Bali',
      'Switzerland',
      'Alleppey',
      'Maldives',
      'Paris',
      'Tokyo',
      'Dubai',
    ];
    const featured = featuredNames
      .map((name) => allDestinationsCache.find((d) => d.name === name))
      .filter(Boolean);

    const listToRender =
      featured.length >= 6
        ? featured
        : allDestinationsCache.filter((d) => d.featured).slice(0, 10);

    featuredGrid.innerHTML = listToRender
      .map((d) => renderDestinationCard(d, { showPlanBtn: false, showAttractions: false }))
      .join('');
    bindWishlistButtons(featuredGrid);
    initHeroSearchSuggestions(allDestinationsCache);
  } catch (err) {
    featuredGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>Unable to load destinations</h3><p>${escapeHtml(
      err.message
    )}</p></div>`;
  }
}

function initHeroSearchSuggestions(destinations) {
  const input = document.getElementById('hero-search-input');
  const box = document.getElementById('hero-search-suggestions');
  const form = document.getElementById('hero-search-form');
  if (!input || !box || !form) return;

  function renderSuggestions(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      box.classList.remove('is-open');
      box.innerHTML = '';
      return;
    }
    const matches = destinations
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.state.toLowerCase().includes(q) ||
          d.country.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q)
      )
      .slice(0, 6);

    if (!matches.length) {
      box.innerHTML = `<div class="suggestion-item"><span class="suggestion-meta">No direct match — press Search to browse all destinations</span></div>`;
      box.classList.add('is-open');
      return;
    }

    box.innerHTML = matches
      .map(
        (d) => `
        <a href="/destination.html?id=${encodeURIComponent(d._id)}" class="suggestion-item">
          <div>
            <div class="suggestion-name">${escapeHtml(d.name)}</div>
            <div class="suggestion-meta">${escapeHtml(
              d.country === 'India' ? `${d.state}, India` : d.country
            )} · ${escapeHtml(d.category)}</div>
          </div>
          <span class="tabular" style="font-size:0.84rem;color:var(--ocean);font-weight:600;">Est. ${formatINR(
            d.estimatedCost
          )}</span>
        </a>
      `
      )
      .join('');
    box.classList.add('is-open');
  }

  input.addEventListener('input', () => renderSuggestions(input.value));
  input.addEventListener('focus', () => {
    if (input.value.trim()) renderSuggestions(input.value);
  });
  document.addEventListener('click', (e) => {
    if (!form.contains(e.target)) box.classList.remove('is-open');
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    window.location.href = q
      ? `/destination.html?search=${encodeURIComponent(q)}`
      : '/destination.html';
  });
}

// ==================== EXPLORE INDIA ====================
async function initExploreIndia() {
  await initShell('india');

  const grid = document.getElementById('india-destinations-grid');
  const highlightsWrap = document.getElementById('india-highlights-bento');
  const countEl = document.getElementById('results-count');
  const stateSelect = document.getElementById('filter-state');
  const budgetSelect = document.getElementById('filter-budget');
  const sortSelect = document.getElementById('filter-sort');
  const searchInput = document.getElementById('filter-search');
  const categoryBar = document.getElementById('category-filter-bar');

  renderSkeletons(grid, 9);

  try {
    const indiaList = await fetchDestinations('scope=india');

    // Special visual highlights: Manali, Kashmir (Srinagar), Darjeeling, Araku Valley, Coorg, Munnar
    const spotlightOrder = [
      'Manali',
      'Srinagar (Kashmir)',
      'Darjeeling',
      'Araku Valley',
      'Coorg',
      'Munnar',
    ];
    const spotlights = spotlightOrder
      .map((name) => indiaList.find((d) => d.name === name))
      .filter(Boolean);

    if (highlightsWrap && spotlights.length) {
      highlightsWrap.innerHTML = spotlights
        .map(
          (d, idx) => `
          <article class="highlight-card ${idx < 2 ? 'highlight-card--wide' : ''}">
            <img src="${escapeHtml(safeUrl(d.image))}" alt="${escapeHtml(d.name)}, ${escapeHtml(
            d.state
          )}" loading="lazy" referrerpolicy="no-referrer" />
            <div class="highlight-card-inner">
              <div class="highlight-meta">${escapeHtml(d.state)} &middot; ${escapeHtml(
            d.duration
          )} &middot; Est. ${formatINR(d.estimatedCost)}</div>
              <h3 class="highlight-title">${escapeHtml(d.name)}</h3>
              <p class="highlight-desc">${escapeHtml(d.highlightTag || d.description)}</p>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <a href="/destination.html?id=${encodeURIComponent(
                  d._id
                )}" class="btn btn-outline-light btn-sm">Explore Details</a>
                <a href="/planner.html?destination=${encodeURIComponent(
                  d._id
                )}" class="btn btn-primary btn-sm">Plan a Trip</a>
              </div>
            </div>
          </article>
        `
        )
        .join('');
    }

    // Render 10-Day Full-State Group Circuit Cards
    const circuitsGrid = document.getElementById('india-circuits-grid');
    const featuredCircuits = [
      { state: 'Himachal Pradesh', route: 'Shimla → Manali → Kasol → Bir Billing → Dharamshala → Dalhousie → Spiti', blurb: 'Seven iconic Himalayan valleys, snow passes, paragliding ridges, and Tibetan monasteries in one customizable 10-day group road trip.' },
      { state: 'Jammu and Kashmir', route: 'Srinagar → Sonamarg → Gulmarg → Pahalgam → Patnitop', blurb: 'Dal Lake houseboats, Thajiwas glacier meadows, Gulmarg Gondola peaks, and Lidder pine valleys for friends or family groups.' },
      { state: 'Kerala', route: 'Kochi → Munnar → Thekkady → Alleppey → Varkala → Wayanad', blurb: 'Historic spice ports, emerald tea estates, Periyar safaris, backwater houseboats, and Arabian Sea cliffs across Kerala.' },
      { state: 'Rajasthan', route: 'Jaipur → Pushkar → Jodhpur → Jaisalmer → Udaipur → Mount Abu', blurb: 'Hilltop Rajput forts, indigo old cities, Thar sand dunes, Lake Pichola palaces, and cool Aravalli hills in one royal loop.' },
      { state: 'Karnataka', route: 'Bengaluru → Mysuru → Coorg → Chikmagalur → Gokarna → Hampi', blurb: 'Royal palaces, twin coffee highlands, Arabian Sea coves, and UNESCO Vijayanagara stone ruins across Karnataka.' },
      { state: 'Uttarakhand', route: 'Rishikesh → Mussoorie → Auli → Nainital → Jim Corbett', blurb: 'Ganges white-water rafting, misty Garhwal ridges, alpine ski cableways, emerald lakes, and tiger reserve safaris.' },
      { state: 'Meghalaya', route: 'Shillong → Cherrapunji → Mawlynnong → Dawki & Shnongpdeng', blurb: 'Pine canyons, double-decker living root bridges, Asia’s cleanest village, and glass-clear Umngot River boating.' },
      { state: 'Gujarat', route: 'Statue of Unity → Gir National Park → Somnath & Dwarka → Rann of Kutch', blurb: 'Narmada riverfront monuments, Asiatic Lion jeep safaris, coastal Jyotirlinga shrines, and moonlit white salt flats.' },
      { state: 'Andhra Pradesh', route: 'Visakhapatnam → Araku Valley → Lambasingi → Gandikota → Tirupati', blurb: 'Bay of Bengal beaches, Eastern Ghats coffee valleys, misty winter hills, Pennar canyon, and sacred hill shrines.' },
    ];
    if (circuitsGrid) {
      circuitsGrid.innerHTML = featuredCircuits
        .map((c) => {
          const stItems = indiaList.filter((d) => d.state === c.state);
          const avgCost = stItems.length
            ? Math.round(
                (stItems.reduce((s, d) => s + d.estimatedCost, 0) / stItems.length) * (10 / 4)
              )
            : 38000;
          return `
            <article class="circuit-card">
              <div>
                <div class="dest-meta-line" style="margin-bottom:6px;">
                  <span>10 Days</span>
                  <span>&middot;</span>
                  <span>${stItems.length} Destinations</span>
                  <span>&middot;</span>
                  <span>Est. ${formatINR(avgCost)} / person</span>
                </div>
                <h3 class="dest-name" style="margin-bottom:6px;">Full ${escapeHtml(c.state)}</h3>
                <div style="font-size:0.84rem;font-weight:600;color:var(--ocean);margin-bottom:8px;">${escapeHtml(c.route)}</div>
                <p style="margin:0;font-size:0.88rem;color:var(--muted);">${escapeHtml(c.blurb)}</p>
              </div>
              <div>
                <a href="/planner.html?state=${encodeURIComponent(c.state)}" class="btn btn-outline btn-sm">Plan 10-Day Group Circuit &rarr;</a>
              </div>
            </article>
          `;
        })
        .join('');
    }

    // Populate state filter
    const states = [...new Set(indiaList.map((d) => d.state))].sort((a, b) => a.localeCompare(b));
    if (stateSelect) {
      stateSelect.innerHTML =
        '<option value="">All Indian States &amp; UTs</option>' +
        states.map((st) => `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`).join('');
    }

    const planStateBtn = document.getElementById('plan-selected-state-btn');
    let activeCategory = 'All';

    function applyFilters() {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const st = stateSelect?.value || '';
      const budgetVal = budgetSelect?.value || '';
      const sortVal = sortSelect?.value || 'popularity';

      if (planStateBtn) {
        const targetState = st || 'Himachal Pradesh';
        planStateBtn.href = `/planner.html?state=${encodeURIComponent(targetState)}`;
        planStateBtn.textContent = `Plan Full ${targetState} (10 Days)`;
      }

      let filtered = indiaList.filter((d) => {
        if (st && d.state !== st) return false;
        if (activeCategory !== 'All' && d.category !== activeCategory) return false;
        if (budgetVal === 'under15k' && d.estimatedCost > 15000) return false;
        if (budgetVal === '15k-25k' && (d.estimatedCost < 15000 || d.estimatedCost > 25000)) return false;
        if (budgetVal === 'above25k' && d.estimatedCost <= 25000) return false;
        if (q) {
          const hay = `${d.name} ${d.state} ${d.category} ${d.description} ${(d.attractions || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (sortVal === 'budget_asc') filtered.sort((a, b) => a.estimatedCost - b.estimatedCost);
      else if (sortVal === 'budget_desc') filtered.sort((a, b) => b.estimatedCost - a.estimatedCost);
      else if (sortVal === 'name_asc') filtered.sort((a, b) => a.name.localeCompare(b.name));
      else filtered.sort((a, b) => (b.popularity || 80) - (a.popularity || 80));

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${indiaList.length} Indian destinations (all budgets in INR are estimates)`;
      }

      if (!filtered.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <h3>No Indian destinations match those filters</h3>
            <p>Try clearing a state, category, or budget filter to view all ${indiaList.length} destinations across India.</p>
            <button type="button" class="btn btn-ocean" id="reset-india-filters">Reset Filters</button>
          </div>
        `;
        document.getElementById('reset-india-filters')?.addEventListener('click', () => {
          if (searchInput) searchInput.value = '';
          if (stateSelect) stateSelect.value = '';
          if (budgetSelect) budgetSelect.value = '';
          activeCategory = 'All';
          categoryBar?.querySelectorAll('.seg-btn').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.cat === 'All');
          });
          applyFilters();
        });
        return;
      }

      grid.innerHTML = filtered
        .map((d) => renderDestinationCard(d, { showPlanBtn: true, showAttractions: true }))
        .join('');
      bindWishlistButtons(grid);
    }

    categoryBar?.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat || 'All';
        categoryBar.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        applyFilters();
      });
    });

    searchInput?.addEventListener('input', applyFilters);
    stateSelect?.addEventListener('change', applyFilters);
    budgetSelect?.addEventListener('change', applyFilters);
    sortSelect?.addEventListener('change', applyFilters);

    document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (stateSelect) stateSelect.value = '';
      if (budgetSelect) budgetSelect.value = '';
      if (sortSelect) sortSelect.value = 'popularity';
      activeCategory = 'All';
      categoryBar?.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.cat === 'All');
      });
      applyFilters();
    });

    applyFilters();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>Failed to load India catalog</h3><p>${escapeHtml(
      err.message
    )}</p></div>`;
  }
}

// ==================== EXPLORE WORLD ====================
async function initExploreWorld() {
  await initShell('world');

  const grid = document.getElementById('world-destinations-grid');
  const countEl = document.getElementById('results-count');
  const countrySelect = document.getElementById('filter-country');
  const budgetSelect = document.getElementById('filter-budget');
  const categorySelect = document.getElementById('filter-category');
  const sortSelect = document.getElementById('filter-sort');
  const searchInput = document.getElementById('filter-search');
  const regionBar = document.getElementById('region-filter-bar');

  renderSkeletons(grid, 9);

  try {
    const worldList = await fetchDestinations('scope=world');
    const countries = [...new Set(worldList.map((d) => d.country))].sort((a, b) => a.localeCompare(b));
    if (countrySelect) {
      countrySelect.innerHTML =
        '<option value="">All Countries</option>' +
        countries.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    }

    let activeRegion = 'All';

    function applyFilters() {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const country = countrySelect?.value || '';
      const category = categorySelect?.value || '';
      const budgetVal = budgetSelect?.value || '';
      const sortVal = sortSelect?.value || 'popularity';

      let filtered = worldList.filter((d) => {
        if (activeRegion !== 'All' && d.region !== activeRegion) return false;
        if (country && d.country !== country) return false;
        if (category && d.category !== category) return false;
        if (budgetVal === 'under80k' && d.estimatedCost > 80000) return false;
        if (budgetVal === '80k-160k' && (d.estimatedCost < 80000 || d.estimatedCost > 160000)) return false;
        if (budgetVal === 'above160k' && d.estimatedCost <= 160000) return false;
        if (q) {
          const hay = `${d.name} ${d.country} ${d.region} ${d.category} ${d.description} ${(d.attractions || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (sortVal === 'budget_asc') filtered.sort((a, b) => a.estimatedCost - b.estimatedCost);
      else if (sortVal === 'budget_desc') filtered.sort((a, b) => b.estimatedCost - a.estimatedCost);
      else if (sortVal === 'name_asc') filtered.sort((a, b) => a.name.localeCompare(b.name));
      else filtered.sort((a, b) => (b.popularity || 80) - (a.popularity || 80));

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${worldList.length} international destinations · All INR budgets are planning estimates`;
      }

      if (!filtered.length) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <h3>No international destinations found</h3>
            <p>Adjust your region, country, or budget filter to explore all 22 global escapes.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered
        .map((d) => renderDestinationCard(d, { showPlanBtn: true, showAttractions: true }))
        .join('');
      bindWishlistButtons(grid);
    }

    regionBar?.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRegion = btn.dataset.region || 'All';
        regionBar.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        applyFilters();
      });
    });

    searchInput?.addEventListener('input', applyFilters);
    countrySelect?.addEventListener('change', applyFilters);
    categorySelect?.addEventListener('change', applyFilters);
    budgetSelect?.addEventListener('change', applyFilters);
    sortSelect?.addEventListener('change', applyFilters);

    document.getElementById('clear-filters-btn')?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (countrySelect) countrySelect.value = '';
      if (categorySelect) categorySelect.value = '';
      if (budgetSelect) budgetSelect.value = '';
      if (sortSelect) sortSelect.value = 'popularity';
      activeRegion = 'All';
      regionBar?.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.region === 'All');
      });
      applyFilters();
    });

    applyFilters();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>Failed to load world catalog</h3><p>${escapeHtml(
      err.message
    )}</p></div>`;
  }
}

// ==================== DESTINATION DETAIL & EXPLORER ====================
async function initDestinationPage() {
  await initShell('destination');
  const params = new URLSearchParams(window.location.search);
  const destId = params.get('id');

  const detailRoot = document.getElementById('destination-detail-view');
  const explorerRoot = document.getElementById('destination-explorer-view');

  if (destId) {
    if (explorerRoot) explorerRoot.style.display = 'none';
    if (detailRoot) detailRoot.style.display = 'block';
    await renderDestinationDetail(destId, detailRoot);
  } else {
    if (detailRoot) detailRoot.style.display = 'none';
    if (explorerRoot) explorerRoot.style.display = 'block';
    await initFullExplorer(params);
  }
}

async function renderDestinationDetail(destId, container) {
  container.innerHTML = '<div class="container section"><div class="skeleton-card"></div></div>';
  try {
    const { destination: d } = await apiRequest(`/api/destinations/${encodeURIComponent(destId)}`);
    document.title = `${d.name} — TRiPSPHERE Destination Guide`;

    const isSaved = state.wishlistIds.has(d._id);
    const locationText = d.country === 'India' ? `${d.state}, India` : `${d.country} (${d.region || d.state})`;

    // Sample expense split for clarity (labeled as estimates)
    const stayEst = Math.round(d.estimatedCost * 0.38);
    const transportEst = Math.round(d.estimatedCost * 0.28);
    const foodEst = Math.round(d.estimatedCost * 0.18);
    const actEst = Math.max(0, d.estimatedCost - stayEst - transportEst - foodEst);

    container.innerHTML = `
      <div class="container section page-enter">
        <div style="margin-bottom:22px;font-size:0.86rem;color:var(--muted);">
          <a href="/index.html">Home</a> &nbsp;/&nbsp;
          <a href="${d.country === 'India' ? '/explore-india.html' : '/explore-world.html'}">${
      d.country === 'India' ? 'Explore India' : 'Explore World'
    }</a> &nbsp;/&nbsp;
          <span style="color:var(--navy);font-weight:600;">${escapeHtml(d.name)}</span>
        </div>

        <div class="detail-hero">
          <div class="detail-photo">
            <img src="${escapeHtml(safeUrl(d.image))}" alt="${escapeHtml(d.name)}" referrerpolicy="no-referrer" />
          </div>
          <div class="detail-summary">
            <div>
              <div class="dest-meta-line" style="margin-bottom:10px;">
                <span>${escapeHtml(locationText)}</span>
                <span>&middot;</span>
                <span>${escapeHtml(d.category)}</span>
              </div>
              <h1 class="section-title" style="margin-bottom:14px;">${escapeHtml(d.name)}</h1>
              <p style="margin:0;color:var(--muted);line-height:1.7;">${escapeHtml(d.description)}</p>
            </div>

            <div class="detail-specs">
              <div>
                <span class="spec-label">Estimated Starting Budget</span>
                <span class="spec-val tabular">${formatINR(d.estimatedCost)} <small style="font-weight:400;color:var(--muted);">(Est.)</small></span>
              </div>
              <div>
                <span class="spec-label">Recommended Duration</span>
                <span class="spec-val">${escapeHtml(d.duration)}</span>
              </div>
              <div>
                <span class="spec-label">Best Season to Visit</span>
                <span class="spec-val">${escapeHtml(d.bestSeason)}</span>
              </div>
              <div>
                <span class="spec-label">Travel Category</span>
                <span class="spec-val">${escapeHtml(d.category)}</span>
              </div>
            </div>

            <div style="display:flex;gap:12px;flex-wrap:wrap;">
              <a href="/planner.html?destination=${encodeURIComponent(d._id)}" class="btn btn-primary">Plan a Trip to ${escapeHtml(d.name)}</a>
              <button type="button" class="btn btn-outline" id="detail-wishlist-btn" data-wishlist-btn="${escapeHtml(d._id)}">
                ${isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>
              <a href="/destination.html" class="btn btn-ghost">Browse All 104 Destinations</a>
            </div>
          </div>
        </div>

        <div class="detail-columns">
          <div style="display:flex;flex-direction:column;gap:28px;">
            <section class="surface-card">
              <span class="section-kicker">Must-See Places</span>
              <h2 class="section-title" style="font-size:1.6rem;margin-bottom:18px;">Popular Attractions in ${escapeHtml(d.name)}</h2>
              <ul class="attraction-list">
                ${(d.attractions || [])
                  .map((a) => `<li>${escapeHtml(a)}</li>`)
                  .join('')}
              </ul>
            </section>

            <section class="surface-card">
              <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px;">
                <div>
                  <span class="section-kicker">Curated Accommodation Guide</span>
                  <h2 class="section-title" style="font-size:1.6rem;margin-bottom:4px;">Best Hotels &amp; Stays in ${escapeHtml(d.name)}</h2>
                  <p style="margin:0;font-size:0.86rem;color:var(--muted);">Handpicked stays across Budget, Mid-Range, and Luxury tiers with indicative nightly INR rates.</p>
                </div>
                <a href="/planner.html?destination=${encodeURIComponent(d._id)}#accommodation-studio" class="btn btn-outline btn-sm">Compare Room-Sharing &amp; Tempo</a>
              </div>
              <div class="hotel-tier-grid">
                ${getHotelsForDestination(d)
                  .map(
                    (h) => `
                  <article class="hotel-option-card" style="cursor:default;">
                    <div>
                      <div class="hotel-card-meta">
                        <span>${escapeHtml(h.tier)}</span>
                        <span class="tabular">★ ${escapeHtml(h.rating)}</span>
                      </div>
                      <h3 class="hotel-card-name" style="margin-top:6px;">${escapeHtml(h.name)}</h3>
                      <div class="hotel-card-area" style="margin-top:3px;">${escapeHtml(h.area)}</div>
                      <div class="hotel-card-amenities" style="margin-top:8px;">${escapeHtml(h.amenities)}</div>
                    </div>
                    <div>
                      <div class="hotel-card-price-row" style="margin-bottom:10px;">
                        <span class="tabular" style="font-weight:600;color:var(--navy);">${formatINR(h.nightlyRate)} / night</span>
                        <span style="font-size:0.74rem;color:var(--muted);">Est. double room</span>
                      </div>
                      <a
                        href="/planner.html?destination=${encodeURIComponent(d._id)}&tier=${encodeURIComponent(h.tier)}&hotel=${encodeURIComponent(h.name)}"
                        class="btn btn-ocean btn-sm"
                        style="width:100%;"
                      >Plan Trip with This Stay</a>
                    </div>
                  </article>
                `
                  )
                  .join('')}
              </div>
            </section>

            <section class="surface-card">
              <span class="section-kicker">Traveler Feedback</span>
              <h2 class="section-title" style="font-size:1.6rem;margin-bottom:16px;">Community Reviews</h2>
              <div id="reviews-list" style="margin-bottom:24px;">Loading reviews...</div>

              <form id="review-form" class="form-stack" style="padding-top:20px;border-top:1px solid var(--border);">
                <h3 style="margin:0;font-family:var(--font-display);font-size:1.2rem;">Share Your Experience</h3>
                <div style="display:grid;grid-template-columns:160px 1fr;gap:14px;">
                  <div class="field-group">
                    <label class="field-label" for="review-rating">Rating</label>
                    <select id="review-rating" class="select">
                      <option value="5">5 / 5 — Extraordinary</option>
                      <option value="4">4 / 5 — Great</option>
                      <option value="3">3 / 5 — Good</option>
                      <option value="2">2 / 5 — Fair</option>
                      <option value="1">1 / 5 — Needs work</option>
                    </select>
                  </div>
                  <div class="field-group">
                    <label class="field-label" for="review-comment">Your Review</label>
                    <input type="text" id="review-comment" class="input" placeholder="Share tips, best time, or favourite spot..." required minlength="3" maxlength="1000" />
                  </div>
                </div>
                <div>
                  <button type="submit" class="btn btn-navy btn-sm" id="review-submit-btn">Post Review</button>
                  ${
                    !state.user
                      ? '<span style="margin-left:12px;font-size:0.82rem;color:var(--muted);">Sign in required to publish a review.</span>'
                      : ''
                  }
                </div>
              </form>
            </section>
          </div>

          <aside style="display:flex;flex-direction:column;gap:24px;">
            <section class="surface-card">
              <span class="section-kicker">Indicative Estimate (INR)</span>
              <h2 class="section-title" style="font-size:1.4rem;margin-bottom:8px;">Estimated Expense Split</h2>
              <p style="margin:0 0 18px;font-size:0.84rem;color:var(--muted);">Indicative per-person estimate for ${escapeHtml(d.duration)}. Customize exact figures in the Budget Calculator.</p>
              <div style="display:flex;flex-direction:column;gap:12px;font-size:0.9rem;">
                <div style="display:flex;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--border);">
                  <span>Accommodation</span><strong class="tabular">${formatINR(stayEst)}</strong>
                </div>
                <div style="display:flex;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--border);">
                  <span>Transportation</span><strong class="tabular">${formatINR(transportEst)}</strong>
                </div>
                <div style="display:flex;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--border);">
                  <span>Food &amp; Dining</span><strong class="tabular">${formatINR(foodEst)}</strong>
                </div>
                <div style="display:flex;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--border);">
                  <span>Activities &amp; Local Entry</span><strong class="tabular">${formatINR(actEst)}</strong>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:1rem;color:var(--navy);">
                  <strong>Estimated Total</strong><strong class="tabular">${formatINR(d.estimatedCost)}</strong>
                </div>
              </div>
              <a href="/planner.html?destination=${encodeURIComponent(d._id)}#budget-calculator" class="btn btn-ocean btn-sm" style="width:100%;margin-top:18px;">Open Smart Budget Calculator</a>
            </section>

            <section class="weather-box" id="weather-widget">
              <span class="section-kicker">Destination Weather</span>
              <h2 class="section-title" style="font-size:1.35rem;margin-bottom:12px;">Current Conditions</h2>
              <div id="weather-content" style="font-size:0.88rem;color:var(--muted);">Checking live weather service...</div>
            </section>
          </aside>
        </div>
      </div>
    `;

    // Bind wishlist button text toggle
    const wBtn = document.getElementById('detail-wishlist-btn');
    wBtn?.addEventListener('click', async () => {
      const { toggleWishlistDestination } = await import('./app.js');
      const saved = await toggleWishlistDestination(d._id);
      wBtn.textContent = saved ? 'Saved in Wishlist' : 'Save to Wishlist';
    });

    // Load Weather (truthful live API or explicit unavailable state)
    loadWeather(d.name.replace(/\s*\(.*?\)\s*/g, '').trim());
    // Load Reviews
    loadReviews(d._id);

    document.getElementById('review-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.user) {
        showToast('Please log in to publish a review.', 'error');
        window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        return;
      }
      const rating = Number(document.getElementById('review-rating').value);
      const comment = document.getElementById('review-comment').value.trim();
      if (comment.length < 3) return;
      try {
        await apiRequest(`/api/reviews/${encodeURIComponent(d._id)}`, {
          method: 'POST',
          body: { rating, comment },
        });
        document.getElementById('review-comment').value = '';
        showToast('Review published.', 'success');
        await loadReviews(d._id);
      } catch (err) {
        showToast(err.message || 'Could not post review.', 'error');
      }
    });
  } catch (err) {
    container.innerHTML = `
      <div class="container section">
        <div class="empty-state">
          <h3>Destination not found</h3>
          <p>${escapeHtml(err.message)}</p>
          <a href="/destination.html" class="btn btn-navy">Open Destination Explorer</a>
        </div>
      </div>
    `;
  }
}

async function loadWeather(city) {
  const target = document.getElementById('weather-content');
  if (!target) return;
  try {
    const data = await apiRequest(`/api/weather?city=${encodeURIComponent(city)}`);
    if (!data.available) {
      target.innerHTML = `<div class="weather-unavailable">${escapeHtml(
        data.message || 'Live weather is currently unavailable.'
      )}</div>`;
      return;
    }
    target.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;">
        <div>
          <div class="tabular" style="font-size:2rem;font-weight:600;color:var(--navy);line-height:1;">${escapeHtml(
            data.temperatureC
          )}&deg;C</div>
          <div style="font-size:0.9rem;color:var(--navy);margin-top:4px;text-transform:capitalize;">${escapeHtml(
            data.description || data.condition
          )}</div>
        </div>
        <div style="text-align:right;font-size:0.84rem;color:var(--muted);">
          <div>Feels like <span class="tabular">${escapeHtml(data.feelsLikeC)}&deg;C</span></div>
          <div>Humidity <span class="tabular">${escapeHtml(data.humidity)}%</span></div>
          <div>Wind <span class="tabular">${escapeHtml(data.windKmh)} km/h</span></div>
        </div>
      </div>
    `;
  } catch {
    target.innerHTML = `<div class="weather-unavailable">Live weather data is currently unavailable.</div>`;
  }
}

async function loadReviews(destinationId) {
  const listEl = document.getElementById('reviews-list');
  if (!listEl) return;
  try {
    const { reviews } = await apiRequest(`/api/reviews/${encodeURIComponent(destinationId)}`);
    if (!reviews.length) {
      listEl.innerHTML = `<p style="margin:0;color:var(--muted);font-size:0.9rem;">No traveler reviews yet. Be the first to share a note on this destination.</p>`;
      return;
    }
    listEl.innerHTML = reviews
      .map(
        (r) => `
        <div style="padding:14px 0;border-bottom:1px solid var(--border);">
          <div style="display:flex;justify-content:space-between;gap:12px;font-size:0.86rem;margin-bottom:4px;">
            <strong>${escapeHtml(r.userName || 'Traveler')}</strong>
            <span class="tabular" style="color:var(--ocean);font-weight:600;">${escapeHtml(r.rating)} / 5</span>
          </div>
          <p style="margin:0;color:var(--muted);font-size:0.92rem;">${escapeHtml(r.comment)}</p>
        </div>
      `
      )
      .join('');
  } catch {
    listEl.innerHTML = `<p style="margin:0;color:var(--muted);">Unable to load reviews right now.</p>`;
  }
}

async function initFullExplorer(params) {
  const grid = document.getElementById('explorer-grid');
  const countEl = document.getElementById('explorer-count');
  const searchInput = document.getElementById('exp-search');
  const locSelect = document.getElementById('exp-location');
  const catSelect = document.getElementById('exp-category');
  const budgetSelect = document.getElementById('exp-budget');
  const sortSelect = document.getElementById('exp-sort');

  renderSkeletons(grid, 9);

  try {
    const all = await fetchDestinations();

    // Populate combined India states + World countries dropdown
    const indiaStates = [...new Set(all.filter((d) => d.country === 'India').map((d) => d.state))].sort();
    const worldCountries = [...new Set(all.filter((d) => d.country !== 'India').map((d) => d.country))].sort();

    if (locSelect) {
      locSelect.innerHTML = `
        <option value="">All India &amp; World</option>
        <option value="scope:india">All India (${all.filter((d) => d.country === 'India').length})</option>
        <option value="scope:world">All International (${all.filter((d) => d.country !== 'India').length})</option>
        <optgroup label="Indian States &amp; UTs">
          ${indiaStates.map((s) => `<option value="state:${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
        </optgroup>
        <optgroup label="Countries">
          ${worldCountries.map((c) => `<option value="country:${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
        </optgroup>
      `;
    }

    if (params.get('search') && searchInput) searchInput.value = params.get('search');
    if (params.get('category') && catSelect) catSelect.value = params.get('category');

    function apply() {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const loc = locSelect?.value || '';
      const cat = catSelect?.value || '';
      const bud = budgetSelect?.value || '';
      const srt = sortSelect?.value || 'popularity';

      let list = all.filter((d) => {
        if (loc === 'scope:india' && d.country !== 'India') return false;
        if (loc === 'scope:world' && d.country === 'India') return false;
        if (loc.startsWith('state:') && d.state !== loc.slice(6)) return false;
        if (loc.startsWith('country:') && d.country !== loc.slice(8)) return false;
        if (cat && d.category !== cat) return false;
        if (bud === 'under15k' && d.estimatedCost > 15000) return false;
        if (bud === '15k-40k' && (d.estimatedCost < 15000 || d.estimatedCost > 40000)) return false;
        if (bud === '40k-120k' && (d.estimatedCost < 40000 || d.estimatedCost > 120000)) return false;
        if (bud === 'above120k' && d.estimatedCost <= 120000) return false;
        if (q) {
          const hay = `${d.name} ${d.state} ${d.country} ${d.category} ${d.description} ${(d.attractions || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (srt === 'budget_asc') list.sort((a, b) => a.estimatedCost - b.estimatedCost);
      else if (srt === 'budget_desc') list.sort((a, b) => b.estimatedCost - a.estimatedCost);
      else if (srt === 'name_asc') list.sort((a, b) => a.name.localeCompare(b.name));
      else list.sort((a, b) => (b.popularity || 80) - (a.popularity || 80));

      if (countEl) {
        countEl.textContent = `Showing ${list.length} of ${all.length} curated destinations · All INR budgets are estimates`;
      }

      if (!list.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>No destinations found</h3><p>Try broadening your search keyword, region, or budget filter.</p></div>`;
        return;
      }

      grid.innerHTML = list
        .map((d) => renderDestinationCard(d, { showPlanBtn: true, showAttractions: true }))
        .join('');
      bindWishlistButtons(grid);
    }

    searchInput?.addEventListener('input', apply);
    locSelect?.addEventListener('change', apply);
    catSelect?.addEventListener('change', apply);
    budgetSelect?.addEventListener('change', apply);
    sortSelect?.addEventListener('change', apply);
    document.getElementById('exp-reset-btn')?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (locSelect) locSelect.value = '';
      if (catSelect) catSelect.value = '';
      if (budgetSelect) budgetSelect.value = '';
      if (sortSelect) sortSelect.value = 'popularity';
      apply();
    });

    apply();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>Could not load destinations</h3><p>${escapeHtml(
      err.message
    )}</p></div>`;
  }
}

const page = document.body.dataset.page;
if (page === 'home') initHomepage();
else if (page === 'india') initExploreIndia();
else if (page === 'world') initExploreWorld();
else if (page === 'destination') initDestinationPage();
