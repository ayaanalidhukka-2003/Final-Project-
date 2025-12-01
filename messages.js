const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");

const { users } = require("../models/User");

const DB_FILE = path.join(__dirname, "..", "database.json");



// Read DB
function readDB() {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}

// Write DB
function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}
// Start a convo for a user
router.post("/start", (req, res) => {
    const { buyerId, sellerId, listingId, listingTitle } = req.body;

    if (buyerId === sellerId) {
        return res.status(400).json({ error: "Cannot message yourself." });
    }

    const db = readDB();
    db.messages = db.messages || [];
    db.users = db.users || [];

    // Get names from the database
    const buyer = db.users.find(u => u.id === buyerId);
    const seller = db.users.find(u => u.id === sellerId);

    const buyerNameFromDB = buyer ? buyer.fullName : "Unknown Buyer";
    const sellerNameFromDB = seller ? seller.fullName : "Unknown Seller";

    // Find existing convo FOR THIS LISTING
    let convo = db.messages.find(
        c =>
            c.listingId === listingId &&
            (
                (c.user1 === buyerId && c.user2 === sellerId) ||
                (c.user1 === sellerId && c.user2 === buyerId)
            )
    );

    // Create new conversation
    if (!convo) {
        convo = {
            id: "c_" + Date.now(),
            user1: buyerId,
            user2: sellerId,
            user1Name: buyerNameFromDB,
            user2Name: sellerNameFromDB,
            listingId,
            listingTitle,
            messages: []
        };

        db.messages.push(convo);
        writeDB(db);
    }

    res.json(convo);
});







//   GET all conversations for a user
//   GET /messages/user/:id

router.get("/user/:id", (req, res) => {
    const userId = req.params.id;

    const db = readDB();
    db.messages = db.messages || [];

    const convos = db.messages.filter(
        c => c.user1 === userId || c.user2 === userId
    );

    res.json(convos);
});


//   GET conversation by ID
//   GET /messages/:id

router.get("/:id", (req, res) => {
    const db = readDB();
    const convo = db.messages.find(c => c.id === req.params.id);

    if (!convo) return res.status(404).json({ error: "Conversation not found" });

    res.json(convo);
});


//   SEND message to a conversation
//   POST /messages/:id/send

router.post("/:id/send", (req, res) => {
    const { sender, text } = req.body;

    const db = readDB();
    const convo = db.messages.find(c => c.id === req.params.id);

    if (!convo) return res.status(404).json({ error: "Conversation not found" });

    convo.messages.push({
        sender,
        text,
        time: new Date().toISOString()
    });

    writeDB(db);
    res.json(convo);  // return updated convo
});

module.exports = router;
