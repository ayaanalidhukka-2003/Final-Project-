const multer = require("multer");
const path = require("path");

// Profile picture uploads folder
const profileStorage = multer.diskStorage({
  destination: path.join(__dirname, "..", "uploads", "profiles"),
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const profileUpload = multer({ storage: profileStorage });



const express = require('express');
const router = express.Router();

const {
  createUser,
  findUserByEmail,
  validatePassword
} = require('../models/User');

// Sprint 1 "SSO-ish" rule: only @mylaurier.ca or @wlu.ca emails are allowed.
function isValidLaurierEmail(email) {
  return (
    email.endsWith('@mylaurier.ca') ||
    email.endsWith('@wlu.ca')
  );
}

// REGISTER
router.post('/register', async (req, res) => {
  try {
    const { fullName, studentEmail, studentId, password } = req.body;

    // 1. basic validation
    if (!fullName || !studentEmail || !studentId || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // 2. Laurier-only restriction
    if (!isValidLaurierEmail(studentEmail)) {
      return res.status(403).json({
        error: 'Email must be a valid Laurier student email'
      });
    }

    // 3. already exists?
    const existing = findUserByEmail(studentEmail);
    if (existing) {
      return res.status(409).json({ error: 'User already registered' });
    }

    // 4. create + "verify"
    const user = await createUser({
      fullName,
      studentEmail,
      studentId,
      password
    });

    // 5. return safe user data (don’t send passwordHash)
    res.status(201).json({
      message: 'Registration successful',
      user: {
        id: user.id,
        fullName: user.fullName,
        studentEmail: user.studentEmail,
        studentId: user.studentId,
        verified: user.verified
      }
    });
  } catch (err) {
    console.error('REGISTER ERROR:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { studentEmail, password } = req.body;

    if (!studentEmail || !password) {
      return res.status(400).json({ error: 'Missing credentials' });
    }

    // find user
    const user = findUserByEmail(studentEmail);
    if (!user) {
      return res
        .status(401)
        .json({ error: 'Invalid email or password' });
    }

    // check password
    const ok = await validatePassword(user, password);
    if (!ok) {
      return res
        .status(401)
        .json({ error: 'Invalid email or password' });
    }

    if (!user.verified) {
      return res
        .status(403)
        .json({ error: 'Account not verified yet' });
    }

    // sprint 1: just return user data (no JWT/session yet)
    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        fullName: user.fullName,
        studentEmail: user.studentEmail,
        studentId: user.studentId
      }
    });
  } catch (err) {
    console.error('LOGIN ERROR:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;

const { updateUser } = require('../models/User');

// UPDATE PROFILE
router.post('/update', profileUpload.single("profilePic"), (req, res) => {
  const { userId, bio } = req.body;

  const updates = { bio };

  if (req.file) {
    updates.profilePic = `/uploads/profiles/${req.file.filename}`;
  }

  const updated = updateUser(userId, updates);
  if (!updated) {
    return res.status(404).json({ error: "User not found" });
  }

  // Return updated user (no passwordHash)
  res.json({
    message: "Profile updated",
    user: {
      id: updated.id,
      fullName: updated.fullName,
      studentEmail: updated.studentEmail,
      studentId: updated.studentId,
      bio: updated.bio,
      profilePic: updated.profilePic
    }
  });
});
