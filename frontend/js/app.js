// TRiPSPHERE — Shared UI Shell, Safe Escaping, Navigation, Toasts, Modals & Scroll Reveals
import { apiRequest, clearMemoryToken } from './api.js';

export const state = {
  user: null,
  wishlistIds: new Set(),
  authLoaded: false,
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(url, fallback = '/src/assets/images/hero_himalayan_vista_1796840548871.jpg') {
  if (typeof url !== 'string' || !url.trim()) return fallback;
  const t = url.trim();
  if (t.startsWith('/')) return t;
  try {
    const u = new URL(t);
    if (u.protocol === 'https:' || u.protocol === 'http:') return t;
  } catch {
    return fallback;
  }
  return fallback;
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return '₹' + Math.round(num).toLocaleString('en-IN');
}

export function showToast(message, type = 'default') {
  let stack = document.getElementById('ts-toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'ts-toast-stack';
    stack.className = 'toast-stack';
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  const el = document.createElement('div');
  el.className = `toast ${type === 'success' ? 'toast--success' : type === 'error' ? 'toast--error' : ''}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'opacity 180ms ease, transform 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, 3400);
}

export function brandLogoSvg() {
  return `
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="15.5" stroke="#167D9A" stroke-width="2"/>
      <ellipse cx="18" cy="18" rx="7.5" ry="15.5" stroke="#102A43" stroke-width="1.5"/>
      <path d="M3.5 18H32.5" stroke="#102A43" stroke-width="1.5"/>
      <path d="M18 8.5C14.7 8.5 12 11.1 12 14.4C12 18.8 18 25.5 18 25.5C18 25.5 24 18.8 24 14.4C24 11.1 21.3 8.5 18 8.5Z" fill="#FF8066" stroke="#102A43" stroke-width="1.4"/>
      <circle cx="18" cy="14.2" r="2.2" fill="#FFFFFF"/>
      <path d="M25.5 9.5L31 6.5L28.5 12.2L27.3 10.3L25.5 9.5Z" fill="#167D9A"/>
    </svg>
  `;
}

export async function loadSession() {
  try {
    const res = await apiRequest('/api/auth/me');
    state.user = res.user || null;
  } catch {
    state.user = null;
  }

  if (state.user) {
    try {
      const wRes = await apiRequest('/api/wishlist');
      state.wishlistIds = new Set((wRes.wishlist || []).map((item) => item.destinationId));
    } catch {
      state.wishlistIds = new Set();
    }
  } else {
    state.wishlistIds = new Set();
  }

  state.authLoaded = true;
  return state.user;
}

export async function logoutUser() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {
    // proceed to clear client state
  }
  clearMemoryToken();
  state.user = null;
  state.wishlistIds = new Set();
  showToast('Signed out of TripSphere.', 'success');
  window.location.href = '/index.html';
}

export function renderHeader(activeKey = 'home') {
  const header = document.getElementById('site-header');
  if (!header) return;

  const navItems = [
    { key: 'home', label: 'Home', href: '/index.html' },
    { key: 'india', label: 'Explore India', href: '/explore-india.html' },
    { key: 'world', label: 'Explore World', href: '/explore-world.html' },
    { key: 'planner', label: 'Trip Planner', href: '/planner.html' },
    { key: 'trips', label: 'My Trips', href: '/my-trips.html' },
    { key: 'wishlist', label: 'Wishlist', href: '/wishlist.html' },
  ];

  const user = state.user;
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'TS';

  const authDesktopHtml = user
    ? `
      <div class="profile-menu-wrap desktop-auth">
        <button type="button" class="profile-trigger" id="profile-menu-btn" aria-expanded="false" aria-haspopup="true">
          <span class="profile-avatar">${escapeHtml(initials)}</span>
          <span>${escapeHtml(user.name.split(' ')[0])}</span>
        </button>
        <div class="profile-dropdown" id="profile-dropdown" role="menu">
          <div class="profile-dropdown-head">
            <div class="profile-dropdown-name">${escapeHtml(user.name)}</div>
            <div class="profile-dropdown-email">${escapeHtml(user.email)}</div>
          </div>
          <a href="/my-trips.html" class="profile-dropdown-item" role="menuitem">My Trips Dashboard</a>
          <a href="/wishlist.html" class="profile-dropdown-item" role="menuitem">Saved Wishlist</a>
          <a href="/planner.html" class="profile-dropdown-item" role="menuitem">Smart Trip Planner</a>
          <a href="/dashboard.html" class="profile-dropdown-item" role="menuitem">${
            user.role === 'admin' ? 'Admin Dashboard' : 'Admin Portal'
          }</a>
          <button type="button" class="profile-dropdown-item profile-dropdown-item--danger" id="desktop-logout-btn" role="menuitem">Sign Out</button>
        </div>
      </div>
    `
    : `
      <div class="nav-actions desktop-auth">
        <a href="/login.html" class="nav-link ${activeKey === 'login' ? 'is-active' : ''}">Login</a>
        <a href="/register.html" class="btn btn-primary btn-sm">Sign Up</a>
      </div>
    `;

  header.className = 'site-header';
  header.innerHTML = `
    <div class="container nav-inner">
      <a href="/index.html" class="brand-mark" aria-label="TRiPSPHERE Home">
        ${brandLogoSvg()}
        <span>TRiP<span class="brand-accent">SPHERE</span></span>
      </a>
      <nav class="nav-links" aria-label="Primary Navigation">
        ${navItems
          .map(
            (item) =>
              `<a href="${item.href}" class="nav-link ${
                activeKey === item.key ? 'is-active' : ''
              }">${item.label}</a>`
          )
          .join('')}
      </nav>
      <div class="nav-actions">
        ${authDesktopHtml}
        <button type="button" class="hamburger-btn" id="mobile-menu-toggle" aria-label="Toggle Menu" aria-expanded="false">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>
  `;

  let drawer = document.getElementById('mobile-drawer');
  if (!drawer) {
    drawer = document.createElement('div');
    drawer.id = 'mobile-drawer';
    drawer.className = 'mobile-drawer';
    document.body.appendChild(drawer);
  }

  drawer.innerHTML = `
    <nav class="mobile-nav-list" aria-label="Mobile Navigation">
      ${navItems
        .map(
          (item) =>
            `<a href="${item.href}" class="${activeKey === item.key ? 'is-active' : ''}">${item.label}</a>`
        )
        .join('')}
      <a href="/destination.html" class="${activeKey === 'destination' ? 'is-active' : ''}">Destination Explorer</a>
      <a href="/dashboard.html" class="${activeKey === 'dashboard' ? 'is-active' : ''}">Admin Dashboard</a>
    </nav>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${
        user
          ? `
          <div style="font-size:0.88rem;color:var(--muted);padding-bottom:6px;">Signed in as <strong>${escapeHtml(
            user.name
          )}</strong> (${escapeHtml(user.email)})</div>
          <button type="button" class="btn btn-danger" id="mobile-logout-btn">Sign Out</button>
        `
          : `
          <a href="/login.html" class="btn btn-outline">Login</a>
          <a href="/register.html" class="btn btn-primary">Create Account</a>
        `
      }
    </div>
  `;

  const toggleBtn = document.getElementById('mobile-menu-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const open = drawer.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', String(open));
    });
  }

  const profileBtn = document.getElementById('profile-menu-btn');
  const dropdown = document.getElementById('profile-dropdown');
  if (profileBtn && dropdown) {
    profileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dropdown.classList.toggle('is-open');
      profileBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', () => {
      dropdown.classList.remove('is-open');
      profileBtn.setAttribute('aria-expanded', 'false');
    });
  }

  document.getElementById('desktop-logout-btn')?.addEventListener('click', logoutUser);
  document.getElementById('mobile-logout-btn')?.addEventListener('click', logoutUser);

  window.addEventListener(
    'scroll',
    () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    },
    { passive: true }
  );
}

export function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <div class="footer-brand">
            ${brandLogoSvg()}
            <span>TRiPSPHERE</span>
          </div>
          <p style="margin:0 0 12px;font-size:0.9rem;max-width:36ch;color:rgba(255,255,255,0.74);">
            Discover the World. Plan Your Journey. Make Memories. Curated Indian and international destination discovery, personalized itineraries, and transparent INR budget planning.
          </p>
        </div>
        <div>
          <h4 class="footer-heading">Explore</h4>
          <ul class="footer-links">
            <li><a href="/explore-india.html">Explore India (82 Destinations)</a></li>
            <li><a href="/explore-world.html">Explore World (22 Destinations)</a></li>
            <li><a href="/destination.html">Destination Explorer</a></li>
            <li><a href="/planner.html">Smart Trip Planner</a></li>
          </ul>
        </div>
        <div>
          <h4 class="footer-heading">Traveler Tools</h4>
          <ul class="footer-links">
            <li><a href="/planner.html#budget-calculator">INR Budget Calculator</a></li>
            <li><a href="/my-trips.html">My Trips &amp; Packing Checklist</a></li>
            <li><a href="/wishlist.html">Saved Wishlist</a></li>
            <li><a href="/dashboard.html">Admin Dashboard</a></li>
          </ul>
        </div>
        <div>
          <h4 class="footer-heading">Company &amp; Policies</h4>
          <ul class="footer-links">
            <li><button type="button" data-legal-modal="about">About TripSphere</button></li>
            <li><button type="button" data-legal-modal="contact">Contact</button></li>
            <li><button type="button" data-legal-modal="privacy">Privacy Policy</button></li>
            <li><button type="button" data-legal-modal="terms">Terms and Conditions</button></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${new Date().getFullYear()} TRiPSPHERE. All rights reserved. All budgets and itineraries are planning estimates.</span>
        <div style="display:flex;gap:18px;">
          <a href="/explore-india.html">Instagram</a>
          <a href="/explore-world.html">YouTube</a>
          <a href="/planner.html">X / Twitter</a>
        </div>
      </div>
    </div>
  `;

  footer.querySelectorAll('[data-legal-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.getAttribute('data-legal-modal');
      openLegalModal(kind);
    });
  });
}

function openLegalModal(kind) {
  const content = {
    about: {
      title: 'About TRiPSPHERE',
      body: 'TRiPSPHERE is a full-stack travel discovery and planning platform engineered with HTML5, CSS3, Vanilla JavaScript, Node.js, Express, and MongoDB/Mongoose. It helps travelers explore 82 Indian and 22 international destinations, craft 10-day state circuits and multi-stop group itineraries, calculate INR trip expenses, and track packing checklists.',
    },
    contact: {
      title: 'Contact TRiPSPHERE',
      body: 'Have a destination suggestion or project inquiry? Reach our team at hello@tripsphere.travel or visit our Bengaluru studio desk Monday through Friday, 9:30 AM – 6:00 PM IST.',
    },
    privacy: {
      title: 'Privacy Policy',
      body: 'TRiPSPHERE stores only the account details, trips, wishlists, checklists, and reviews you explicitly save. Passwords are encrypted with bcrypt before storage, and authenticated sessions use signed JWT credentials with strict per-user access isolation.',
    },
    terms: {
      title: 'Terms and Conditions',
      body: 'All trip budgets shown in Indian Rupees (₹) are planning estimates, and generated day-wise itineraries are suggestions rather than confirmed flight, hotel, or tour reservations. Always verify seasonal advisories and live booking prices before travel.',
    },
  };
  const info = content[kind] || content.about;
  openInfoModal(info.title, `<p style="margin:0;color:var(--muted);line-height:1.7;">${escapeHtml(info.body)}</p>`);
}

export function openInfoModal(title, innerHtml) {
  let backdrop = document.getElementById('ts-global-modal');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'ts-global-modal';
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.innerHTML = `
      <div class="modal-dialog">
        <div class="modal-head">
          <h3 class="modal-title" id="ts-global-modal-title"></h3>
          <button type="button" class="btn btn-outline btn-sm" id="ts-global-modal-close">Close</button>
        </div>
        <div id="ts-global-modal-body"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('is-open');
    });
    document.getElementById('ts-global-modal-close')?.addEventListener('click', () => {
      backdrop.classList.remove('is-open');
    });
  }

  document.getElementById('ts-global-modal-title').textContent = title;
  document.getElementById('ts-global-modal-body').innerHTML = innerHtml;
  backdrop.classList.add('is-open');
}

export function closeGlobalModal() {
  document.getElementById('ts-global-modal')?.classList.remove('is-open');
}

export function initScrollReveals() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  elements.forEach((el) => io.observe(el));
}

export function animateCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  if (!counters.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  counters.forEach((el) => {
    const target = Number(el.getAttribute('data-counter')) || 0;
    const suffix = el.getAttribute('data-suffix') || '';
    if (reduced) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    const start = performance.now();
    const duration = 700;
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

export async function toggleWishlistDestination(destinationId, buttonEl) {
  if (!state.user) {
    showToast('Please log in to save destinations to your wishlist.', 'error');
    setTimeout(() => {
      window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    }, 650);
    return false;
  }

  const isSaved = state.wishlistIds.has(destinationId);
  try {
    if (isSaved) {
      await apiRequest(`/api/wishlist/${encodeURIComponent(destinationId)}`, { method: 'DELETE' });
      state.wishlistIds.delete(destinationId);
      if (buttonEl) {
        buttonEl.classList.remove('is-saved');
        buttonEl.setAttribute('aria-pressed', 'false');
      }
      showToast('Removed from wishlist.');
      return false;
    } else {
      await apiRequest('/api/wishlist', { method: 'POST', body: { destinationId } });
      state.wishlistIds.add(destinationId);
      if (buttonEl) {
        buttonEl.classList.add('is-saved');
        buttonEl.setAttribute('aria-pressed', 'true');
      }
      showToast('Saved to your wishlist.', 'success');
      return true;
    }
  } catch (err) {
    showToast(err.message || 'Could not update wishlist.', 'error');
    return isSaved;
  }
}

export function renderDestinationCard(dest, options = {}) {
  const isSaved = state.wishlistIds.has(dest._id);
  const showPlanBtn = Boolean(options.showPlanBtn);
  const showAttractions = Boolean(options.showAttractions);
  const imgSrc = safeUrl(dest.image);
  const locationLabel =
    dest.country.toLowerCase() === 'india' ? `${dest.state}, India` : `${dest.country} · ${dest.region || dest.state}`;

  return `
    <article class="dest-card theme-${escapeHtml(dest.visualTheme || 'alpine-snow')}">
      <div class="dest-media">
        <img
          src="${escapeHtml(imgSrc)}"
          alt="${escapeHtml(dest.name)} — ${escapeHtml(locationLabel)}"
          loading="lazy"
          referrerpolicy="no-referrer"
          onerror="this.style.opacity='0'"
        />
        <div class="dest-media-scrim"></div>
        <span class="dest-media-caption">${escapeHtml(locationLabel)}</span>
        <button
          type="button"
          class="wishlist-heart ${isSaved ? 'is-saved' : ''}"
          data-wishlist-btn="${escapeHtml(dest._id)}"
          aria-label="Save ${escapeHtml(dest.name)} to wishlist"
          aria-pressed="${isSaved ? 'true' : 'false'}"
          title="${isSaved ? 'Remove from Wishlist' : 'Save to Wishlist'}"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="dest-body">
        <div class="dest-meta-line">
          <span>${escapeHtml(dest.category)}</span>
          <span aria-hidden="true">&middot;</span>
          <span>${escapeHtml(dest.duration)}</span>
          <span aria-hidden="true">&middot;</span>
          <span>Best: ${escapeHtml(dest.bestSeason)}</span>
        </div>
        <h3 class="dest-name">${escapeHtml(dest.name)}</h3>
        <p class="dest-desc">${escapeHtml(dest.description)}</p>
        ${
          showAttractions && Array.isArray(dest.attractions) && dest.attractions.length
            ? `<p class="dest-attractions-line"><strong>Highlights:</strong> ${escapeHtml(
                dest.attractions.slice(0, 3).join(' · ')
              )}</p>`
            : ''
        }
        <div class="dest-footer">
          <div>
            <span class="dest-price-label">Est. Budget (INR)</span>
            <span class="dest-price-value">${formatINR(dest.estimatedCost)}</span>
          </div>
          <div class="dest-card-actions">
            <a href="/destination.html?id=${encodeURIComponent(dest._id)}" class="btn btn-outline btn-sm">View Details</a>
            ${
              showPlanBtn
                ? `<a href="/planner.html?destination=${encodeURIComponent(dest._id)}" class="btn btn-primary btn-sm">Plan Trip</a>`
                : ''
            }
          </div>
        </div>
      </div>
    </article>
  `;
}

export function bindWishlistButtons(container = document) {
  container.querySelectorAll('[data-wishlist-btn]').forEach((btn) => {
    if (btn.dataset.bound === '1') return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const destId = btn.getAttribute('data-wishlist-btn');
      const saved = await toggleWishlistDestination(destId, btn);
      const svg = btn.querySelector('svg');
      if (svg) svg.setAttribute('fill', saved ? 'currentColor' : 'none');
    });
  });
}

export async function initShell(activeKey) {
  await loadSession();
  renderHeader(activeKey);
  renderFooter();
  initScrollReveals();
}
