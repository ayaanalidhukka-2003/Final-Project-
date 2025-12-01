const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const { findUserByEmail } = require("../models/User");

// Save profile pics into /uploads/profiles
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads", "profiles"));
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, unique + ext);
  }
});

const upload = multer({ storage });

// Update profile (bio + picture)
router.post("/update", upload.single("profilePic"), (req, res) => {
  try {
    const { studentEmail, bio } = req.body;

    if (!studentEmail) {
      return res.status(400).json({ error: "Missing student email" });
    }

    const user = findUserByEmail(studentEmail);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Update bio
    if (bio !== undefined) {
      user.bio = bio;
    }

    // Update profile picture
    if (req.file) {
      user.profilePic = `/uploads/profiles/${req.file.filename}`;
    }

    return res.json({
      message: "Profile updated",
      bio: user.bio || "",
      profilePic: user.profilePic || null
    });

  } catch (err) {
    console.error("PROFILE UPDATE ERROR:", err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

module.exports = router;
