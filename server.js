const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const listingRoutes = require('./routes/listings');
const profileRoutes = require("./routes/profile");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded images (so frontend can show them)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// uploaded profile pictures
app.use('/uploads/profiles', express.static(path.join(__dirname, 'uploads/profiles')));

// messages 
const messageRoutes = require("./routes/messages");

// Routes
app.use('/auth', authRoutes);
app.use('/listings', listingRoutes);
app.use("/profile", profileRoutes);
app.use("/messages", messageRoutes);
app.use("/comments", require("./routes/comments"));
app.use("/reports", require("./routes/reports"));



// Start server
const PORT = 4000;
app.listen(PORT, () => {
  console.log('🚀 Server running at http://localhost:' + PORT);
  console.log('⚠️ Running in NO-DATABASE mode (data resets on restart)');
});