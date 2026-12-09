// TRiPSPHERE — Login & Registration Controller
import { apiRequest, setMemoryToken } from './api.js';
import { initShell, showToast } from './app.js';

function getNextUrl() {
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }
  return '/my-trips.html';
}

function setFormMessage(el, msg, type) {
  if (!el) return;
  el.textContent = msg;
  el.className = `form-msg is-visible ${type === 'success' ? 'form-msg--success' : 'form-msg--error'}`;
}

async function initAuthPage() {
  const page = document.body.dataset.page;
  await initShell(page === 'register' ? 'register' : 'login');

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    const msgEl = document.getElementById('auth-message');
    const submitBtn = document.getElementById('login-submit-btn');

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      if (!email || !password) {
        setFormMessage(msgEl, 'Please enter both your email address and password.', 'error');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
      try {
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        setMemoryToken(res.token);
        setFormMessage(msgEl, `Welcome back, ${res.user.name}. Redirecting...`, 'success');
        showToast(`Signed in as ${res.user.name}`, 'success');
        const target = res.user.role === 'admin' && !new URLSearchParams(window.location.search).get('next')
          ? '/dashboard.html'
          : getNextUrl();
        setTimeout(() => {
          window.location.href = target;
        }, 550);
      } catch (err) {
        setFormMessage(msgEl, err.message || 'Invalid credentials.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
      }
    });
  }

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    const msgEl = document.getElementById('auth-message');
    const submitBtn = document.getElementById('register-submit-btn');

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirm = document.getElementById('reg-confirm').value;

      if (name.length < 2) {
        setFormMessage(msgEl, 'Please enter your full name (at least 2 characters).', 'error');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFormMessage(msgEl, 'Please enter a valid email address.', 'error');
        return;
      }
      if (password.length < 8) {
        setFormMessage(msgEl, 'Password must be at least 8 characters long.', 'error');
        return;
      }
      if (password !== confirm) {
        setFormMessage(msgEl, 'Password and confirm password do not match.', 'error');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';
      try {
        const res = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: { name, email, password },
        });
        setMemoryToken(res.token);
        setFormMessage(msgEl, 'Account created successfully! Taking you to your dashboard...', 'success');
        showToast('Welcome to TRiPSPHERE!', 'success');
        setTimeout(() => {
          window.location.href = '/my-trips.html';
        }, 650);
      } catch (err) {
        setFormMessage(msgEl, err.message || 'Registration failed.', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
      }
    });
  }
}

initAuthPage();
