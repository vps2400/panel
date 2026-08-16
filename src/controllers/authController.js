import { prisma } from '../lib/prisma.js';
import { hashPassword, comparePassword, generateToken } from '../utils/security.js';
import { logAudit } from '../utils/logger.js';

export const register = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const hashedPassword = await hashPassword(password);
    const assignedRole = role === 'ADMIN' ? 'ADMIN' : 'USER';

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: assignedRole,
      },
      select: { id: true, email: true, role: true, createdAt: true },
    });

    await logAudit(user.id, 'USER_REGISTERED', `Account created with role ${user.role}`);

    const token = generateToken({ userId: user.id, role: user.role });

    res.status(201).json({ user, token });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = generateToken({ userId: user.id, role: user.role });

    await logAudit(user.id, 'USER_LOGIN', 'User logged in successfully');

    res.json({
      user: { id: user.id, email: user.email, role: user.role },
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, role: true, createdAt: true, updatedAt: true },
    });

    res.json({ user });
  } catch (error) {
    next(error);
  }
};
