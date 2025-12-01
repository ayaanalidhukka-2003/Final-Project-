const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const {
  createListing,
  getAllListings,
  deleteListing
} = require('../models/listings');

//g
const fs = require("fs");                     
const DB_FILE = path.join(__dirname, "..", "database.json");   

function readDB() {                           
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

// Configure multer to drop uploaded files in /uploads
const upload = multer({
  dest: path.join(__dirname, '..', 'uploads'),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const okTypes = ['image/jpeg', 'image/png'];
    if (!okTypes.includes(file.mimetype)) {
      return cb(new Error('Only JPG/PNG allowed'));
    }
    cb(null, true);
  }
});

// POST /listings/create
// Expects form-data:
// sellerId, title, price, description, image (file)
router.post('/create', upload.single('image'), (req, res) => {
  try {
    const { sellerId, title, price, description, category } = req.body;

    if (!sellerId || !title || !price || !description) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const db = readDB();                                      
    const sellerUser = db.users.find(u => u.id === sellerId); 
    const sellerName = sellerUser ? sellerUser.fullName : "Unknown User";

    const imageUrl = req.file
      ? `/uploads/${req.file.filename}`
      : null;

    const listing = createListing({
      sellerId,
      sellerName,
      title,
      price,
      description,
      category: category || "Misc",
      imageUrl
    });

    res.status(201).json({
      message: 'Listing created successfully',
      listing
    });
  } catch (err) {
    console.error('LISTING CREATE ERROR:', err);
    res.status(500).json({ error: 'Could not create listing' });
  }
});

// GET /listings/all
router.get('/all', (req, res) => {
  try {
    const all = getAllListings();
    res.json(all);
  } catch (err) {
    console.error('LISTING FETCH ERROR:', err);
    res.status(500).json({ error: 'Could not fetch listings' });
  }
});

// GET /listings/mine/:sellerId
router.get('/mine/:sellerId', (req, res) => {
  try {
      const sellerId = req.params.sellerId;
      const all = getAllListings();
      const mine = all.filter(l => l.sellerId === sellerId);
      res.json(mine);
  } catch (err) {
      res.status(500).json({ error: "Could not get user's listings" });
  }
});

router.delete('/delete/:id', (req, res) => {
  try {
      const id = req.params.id;
      const ok = deleteListing(id);

      if (!ok) {
          return res.status(404).json({ error: "Listing not found" });
      }

      res.json({ message: "Listing deleted" });
  } catch (err) {
      res.status(500).json({ error: "Delete failed" });
  }
});


module.exports = router;
