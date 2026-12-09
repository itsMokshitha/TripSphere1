import bcrypt from 'bcryptjs';
import { UserRepo } from '../config/store.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../middleware/authMiddleware.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeUser(u) {
  return {
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await UserRepo.findByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await UserRepo.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });

    const token = signToken(created);
    setAuthCookie(res, token);

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: sanitizeUser(created),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'Please enter your password.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check env-configured admin credentials (overrides fallback admin hash when configured)
    const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envAdminPass = (process.env.ADMIN_PASSWORD || '').trim();
    if (envAdminEmail && envAdminPass && normalizedEmail === envAdminEmail) {
      if (password !== envAdminPass) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      let adminUser = await UserRepo.findByEmail(normalizedEmail);
      if (!adminUser) {
        const passwordHash = await bcrypt.hash(envAdminPass, 10);
        adminUser = await UserRepo.create({
          name: 'TripSphere Admin',
          email: normalizedEmail,
          passwordHash,
          role: 'admin',
        });
      }
      const token = signToken({ ...adminUser, role: 'admin' });
      setAuthCookie(res, token);
      return res.json({
        message: 'Signed in as administrator.',
        token,
        user: sanitizeUser({ ...adminUser, role: 'admin' }),
      });
    }

    const user = await UserRepo.findByEmail(normalizedEmail);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.json({
      message: 'Signed in successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  return res.json({ message: 'Signed out successfully.' });
}

export async function me(req, res) {
  return res.json({ user: req.user });
}

export async function adminStatus(_req, res, next) {
  try {
    const envConfigured = Boolean(
      (process.env.ADMIN_EMAIL || '').trim() && (process.env.ADMIN_PASSWORD || '').trim()
    );
    const adminCount = await UserRepo.countAdmins();
    return res.json({
      adminConfigured: envConfigured || adminCount > 0,
    });
  } catch (err) {
    next(err);
  }
}

// One-time atomic first-run admin setup when no admin exists and ADMIN_PASSWORD is unset
export async function claimAdmin(req, res, next) {
  try {
    const envConfigured = Boolean(
      (process.env.ADMIN_EMAIL || '').trim() && (process.env.ADMIN_PASSWORD || '').trim()
    );
    const adminCount = await UserRepo.countAdmins();
    if (envConfigured || adminCount > 0) {
      return res.status(403).json({
        error: 'An administrator account is already configured. Please log in normally.',
      });
    }

    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'Admin name must be at least 2 characters.' });
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ error: 'Please provide a valid admin email address.' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await UserRepo.findByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'This email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await UserRepo.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'admin',
    });

    const token = signToken(created);
    setAuthCookie(res, token);

    return res.status(201).json({
      message: 'Initial administrator account created and locked.',
      token,
      user: sanitizeUser(created),
    });
  } catch (err) {
    next(err);
  }
}
