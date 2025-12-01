

// This will live in memory while the server is running
// Each user object will look like:
// {
//   id: 'u_1',
//   fullName: 'John Doe',
//   studentEmail: 'jdoe@mylaurier.ca',
//   studentId: '123456789',
//   passwordHash: '...',
//   verified: true
// }

const bcrypt = require("bcrypt");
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

// Create User 
async function createUser({ fullName, studentEmail, studentId, password }) {
    const db = readDB();
    db.users = db.users || [];

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const newUser = {
        id: "u_" + (db.users.length + 1),
        fullName,
        studentEmail,
        studentId,
        passwordHash,
        verified: true,
        bio: "",
        profilePic: null
    };

    db.users.push(newUser);
    writeDB(db);

    return newUser;
}

// User by email
function findUserByEmail(studentEmail) {
    const db = readDB();
    return db.users.find(u => u.studentEmail === studentEmail);
}

// validate pass
async function validatePassword(user, plainPassword) {
    return bcrypt.compare(plainPassword, user.passwordHash);
}

// update user
function updateUser(id, updates) {
    const db = readDB();
    const user = db.users.find(u => u.id === id);
    if (!user) return null;

    Object.assign(user, updates);
    writeDB(db);

    return user;
}

module.exports = {
    createUser,
    findUserByEmail,
    validatePassword,
    updateUser
};
