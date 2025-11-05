// routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User'); // Import our User model

// ---
// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
// ---
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Simple Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Please enter all fields.' });
    }

    // 2. Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ error: 'User already exists.' });
    }

    // 3. Create new user instance
    user = new User({
      name,
      email,
      password,
    });

    // 4. Hash the password
    // A "salt" is random data added to the hash to make it unique
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    // 5. Save user to MongoDB
    await user.save();

    // 6. Create and return a JSON Web Token (JWT)
    const payload = {
      user: {
        id: user.id, // This is the unique _id from MongoDB
      },
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '30d' }, // Token expires in 30 days
      (err, token) => {
        if (err) throw err;
       res.status(201).json({ 
      token,
      user: {
        name: user.name,
        resumeFilename: user.resumeFilename
      }
    });// Send the token to the client
      }
    );
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Server Error');
  }
});

// ---
// @route   POST /api/auth/login
// @desc    Authenticate a user and get a token
// @access  Public
// ---
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Simple Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Please enter all fields.' });
    }

    // 2. Check if user exists
    let user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials.' });
    }

    // 3. Validate password
    // We compare the plain-text password (req.body.password)
    // with the hashed password in the database (user.password)
    const isMatch = await bcrypt.compare(password, user.password);
    
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials.' });
    }

    // 4. User is valid, create and return JWT
    const payload = {
      user: {
        id: user.id,
      },
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: '30d' },
      (err, token) => {
        if (err) throw err;
        res.json({ 
          token,
          user: {
            name: user.name,
            resumeFilename: user.resumeFilename
          }
        });
      }
    );
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;