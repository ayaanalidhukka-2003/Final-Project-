const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");

const DB_FILE = path.join(__dirname, "..", "database.json");

// Helpers
function readDB() {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}



//   GET all comments for a listing
//   GET /comments/:listingId

router.get("/:listingId", (req, res) => {
    const listingId = req.params.listingId;

    const db = readDB();
    db.comments = db.comments || {};  // ensure exists

    const comments = db.comments[listingId] || [];
    res.json(comments);
});



//   ADD a new comment to a listing
//   POST /comments/:listingId

router.post("/:listingId", (req, res) => {
    const listingId = req.params.listingId;
    const { text, authorId, authorName } = req.body;

    if (!text || !authorId) {
        return res.status(400).json({ error: "Missing text or author" });
    }

    const db = readDB();
    db.comments = db.comments || {}; // ensure exists

    if (!db.comments[listingId]) {
        db.comments[listingId] = [];
    }

    const comment = {
        id: "cmt_" + Date.now(),
        text,
        authorId,
        authorName,
        time: new Date().toISOString()
    };

    db.comments[listingId].push(comment);

    writeDB(db);

    res.json({ success: true, comment });
});

module.exports = router;
