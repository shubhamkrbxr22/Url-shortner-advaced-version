const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { success, error } = require('../utils/response');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return error(res, 'Email already registered', 409);

    const user = await User.create({ name, email, password });
    const token = signToken(user._id);

    return success(res, { token, user }, 201, 'Account created successfully');
  } catch (err) { next(err); }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return error(res, 'Invalid email or password', 401);
    }

    const token = signToken(user._id);
    return success(res, { token, user }, 200, 'Login successful');
  } catch (err) { next(err); }
};

const me = async (req, res) => {
  return success(res, { user: req.user });
};

module.exports = { register, login, me };
