const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const protect = require('../middleware/auth');
const router = express.Router();

function makeToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

router.post('/register', async (req, res) => {
  try {
    const { name, username, email, password } = req.body;
    if (!name || !username || !email || !password) return res.status(400).json({ message: 'All fields are required.' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must contain at least 6 characters.' });
    const cleanUsername = username.toLowerCase().trim();
    const cleanEmail = email.toLowerCase().trim();
    const exists = await User.findOne({ $or: [{ email: cleanEmail }, { username: cleanUsername }] });
    if (exists) return res.status(409).json({ message: 'Email or username is already registered.' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), username: cleanUsername, email: cleanEmail, password: hashed });
    const safeUser = await User.findById(user._id).select('-password');
    res.status(201).json({ token: makeToken(user._id), user: safeUser });
  } catch (error) { res.status(500).json({ message: 'Could not create account.' }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Invalid email or password.' });
    const safeUser = await User.findById(user._id).select('-password');
    res.json({ token: makeToken(user._id), user: safeUser });
  } catch (error) { res.status(500).json({ message: 'Could not log in.' }); }
});

router.get('/me', protect, async (req, res) => res.json({ user: req.user }));

module.exports = router;
