const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");

const DB_FILE = path.join(__dirname, "..", "database.json");

function readDB() {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

router.post("/:listingId", (req, res) => {
    const listingId = req.params.listingId;
    const { reporterId, reason, description } = req.body;

    const db = readDB();
    db.reports = db.reports || [];

    db.reports.push({
        id: "r_" + Date.now(),
        listingId,
        reporterId,
        reason,
        description,
        time: new Date().toISOString()
    });

    writeDB(db);

    res.json({ success: true });
});

module.exports = router;
