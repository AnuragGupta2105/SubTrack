const { signToken } = require('../utils/jwt');
const User = require('../models/User');

/**
 * POST /api/auth/register
 * Register a new user
 * Body: { name, email, password }
 */
const register = async (req, res) => {
  const { name, email, password } = req.body;

  // Prevent duplicate registration
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }
  } catch (error) {
    return res.status(500).json({ error: 'Server error checking existing user' });
  }

  // Create new user (pre-save hook will hash password)
  try {
    const user = new User({ name, email, password });
    await user.save();

    // Generate JWT
    const token = signToken(user);

    // Return user info WITHOUT password
    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Email already registered' });
    if (error.name === 'ValidationError') return res.status(400).json({ error: 'Invalid user' });
    return res.status(500).json({ error: 'Server error creating user' });
  }
};

/**
 * POST /api/auth/login
 * Login user and return JWT
 * Body: { email, password }
 */
const login = async (req, res) => {
  const { email, password } = req.body;

  // Find user
  try {
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate JWT
    const token = signToken(user);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Server error during login' });
  }
};

/**
 * GET /api/auth/me
 * Get current user profile (authenticated route)
 */
const me = async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error fetching user profile' });
  }
};

module.exports = { register, login, me };
