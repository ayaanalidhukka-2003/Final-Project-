// -------------------------
// CONFIG (Works locally + deployment)
// -------------------------

const API_BASE = "http://localhost:4000"; 
// empty string = same domain as backend (recommended for deployment)

let ALL_LISTINGS = [];

// Navigation

const navLinks = document.querySelectorAll(".nav-link");
const pages = document.querySelectorAll(".page");

navLinks.forEach(link => {
    link.addEventListener("click", () => {
        

        const target = link.getAttribute("data-target");

        // Check if user is logged in to visit sell form
        const user = JSON.parse(localStorage.getItem("user"));
        if (target === "sell" && !user) {
            alert("You must be logged in to create a listing.");
            return; // Stop navigation
        }

        if (target === "my-listings" ) {
            if (!user){
                alert("You must be logged in to view your listings.");
                return;
            }else{
                loadMyListings();
            }
        }
        if (target === "messages") {
            loadConversationList();   
        }
        

        navLinks.forEach(l => l.classList.remove("active"));
        link.classList.add("active");

        pages.forEach(page => page.classList.toggle("active", page.id === target));
    });
});

function goHome() {
    pages.forEach(p => p.classList.remove("active"));
    document.getElementById("home").classList.add("active");

    navLinks.forEach(l => {
        l.classList.toggle("active", l.getAttribute("data-target") === "home");
    });
}


// Listing Functions

const listingsGrid = document.getElementById("listingGrid");

// Load listings from backend
async function loadListings() {
    const res = await fetch(`${API_BASE}/listings/all`);
    ALL_LISTINGS = await res.json();
    applyFilters();
}

function applyFilters() {
    let results = [...ALL_LISTINGS];

    const search = document.getElementById("searchInput").value.toLowerCase();
    const category = document.getElementById("categoryFilter").value;
    const sort = document.getElementById("sortFilter").value;

    // search (title)
    if (search.trim() !== "") {
        results = results.filter(item =>
            item.title.toLowerCase().includes(search)
        );
    }

    // category
    if (category !== "") {
        results = results.filter(item => item.category === category);
    }

    // sort
    if (sort === "newest") {
        results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    else if (sort === "priceLow") {
        results.sort((a, b) => a.price - b.price);
    }
    else if (sort === "priceHigh") {
        results.sort((a, b) => b.price - a.price);
    }

    renderListings(results);
}
//listeners
document.getElementById("searchInput").addEventListener("input", applyFilters);
document.getElementById("categoryFilter").addEventListener("change", applyFilters);
document.getElementById("sortFilter").addEventListener("change", applyFilters);


function renderListings(listings) {
    listingsGrid.innerHTML = "";

    listings.forEach(item => {
        const card = document.createElement("div");
        card.className = "listing-card";

        const imagePath = item.imageUrl 
            ? `${API_BASE}${item.imageUrl}` 
            : "default.jpg";

        card.innerHTML = `
            <div class="card-img">
                <img src="${imagePath}" alt="${item.title}">
            </div>
            <div class="card-body">
                <h3>${item.title}</h3>
                <p class="price">$${item.price}</p>
                <p class="category">${item.category || "Misc"}</p>
                <button class="view-btn" onclick="openListingDetails('${item.id}')">View</button>
                
            </div>
        `;

        listingsGrid.appendChild(card);
    });
}


loadListings();

async function loadMyListings() {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) {
        alert("You must be logged in to view your listings.");
        return;
    }

    const res = await fetch(`${API_BASE}/listings/mine/${user.id}`);
    const data = await res.json();

    const grid = document.getElementById("myListingsGrid");
    grid.innerHTML = "";

    if (data.length === 0) {
        grid.innerHTML = "<p>You haven't posted any listings yet.</p>";
        return;
    }

    data.forEach(item => {
        const imagePath = item.imageUrl ? `${API_BASE}${item.imageUrl}` : "default.jpg";

        const card = document.createElement("div");
        card.className = "listing-card";

        card.innerHTML = `
            <div class="card-img">
                <img src="${imagePath}" alt="${item.title}">
            </div>
            <div class="card-body">
                <h3>${item.title}</h3>
                <p class="price">$${item.price}</p>
                <button class="danger-btn" onclick="deleteListing('${item.id}')">Delete</button>
            </div>
        `;

        grid.appendChild(card);
    });
}

async function deleteListing(id) {
    if (!confirm("Are you sure you want to delete this listing?")) return;

    const res = await fetch(`${API_BASE}/listings/delete/${id}`, {
        method: "DELETE"
    });

    if (res.ok) {
        alert("Listing deleted.");
        loadMyListings();
        loadListings(); // refresh main feed too
    } else {
        alert("Error deleting listing.");
    }
}



// Sell Form

const sellForm = document.getElementById("sellForm");
sellForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData();
    const user = JSON.parse(localStorage.getItem("user"));
    formData.append("sellerId", user.id);
    formData.append("title", document.getElementById("sellTitle").value);
    formData.append("price", document.getElementById("sellPrice").value);
    formData.append("description", document.getElementById("sellDescription").value);
    formData.append("category", document.getElementById("sellCategory").value);
    formData.append("image", document.getElementById("sellImage").files[0]);

    const res = await fetch(`${API_BASE}/listings/create`, {
        method: "POST",
        body: formData
    });

    if (res.ok) {
        alert("Listing created successfully!");
        loadListings();
        goHome();
        sellForm.reset();
    } else {
        alert("Error creating listing.");
    }
});


// Listing Details View


async function openListingDetails(id) {
    try {
        const res = await fetch(`${API_BASE}/listings/all`);
        const listings = await res.json();

        const item = listings.find(l => l.id === id);
        if (!item) return alert("Listing not found");

        // Fill the page
        document.getElementById("detailTitle").textContent = item.title;
        document.getElementById("detailPrice").textContent = `$${item.price}`;
        document.getElementById("detailSeller").textContent = item.sellerName;
        document.getElementById("detailDescription").textContent = item.description;
        
        const imgEl = document.getElementById("detailImage");
        imgEl.src = item.imageUrl ? `${API_BASE}${item.imageUrl}` : "default.jpg";

        // Message seller button
        const msgBtn = document.getElementById("messageSellerBtn");
        msgBtn.onclick = () => messageSeller(item.sellerId, item.title, item.id);

        //Report listing button
        document.getElementById("reportListingBtn").onclick = () =>
            reportListing(item.id, item.title);

        loadComments(item.id);

        document.getElementById("commentForm").onsubmit = (e) => {
            e.preventDefault();
            const text = document.getElementById("commentInput").value.trim();
            if (!text) return;
        
            addComment(item.id, text);

            document.getElementById("commentInput").value = ""; // clear box
        };
        

        // Navigation
        pages.forEach(p => p.classList.remove("active"));
        document.getElementById("listing-details").classList.add("active");

    } catch (err) {
        console.error(err);
        alert("Failed to load listing details");
    }
}

// load comments function
async function loadComments(listingId) {
    const res = await fetch(`${API_BASE}/comments/${listingId}`);
    const comments = await res.json();

    const list = document.getElementById("commentList");
    list.innerHTML = "";

    if (comments.length === 0) {
        list.innerHTML = "<li>No comments yet.</li>";
        return;
    }

    comments.forEach(c => {
        const li = document.createElement("li");
        li.innerHTML = `<strong>${c.authorName}:</strong> ${c.text}`;
        list.appendChild(li);
    });
}

// add comment
async function addComment(listingId, text) {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return alert("You must be logged in to comment.");

    await fetch(`${API_BASE}/comments/${listingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            text,
            authorId: user.id,
            authorName: user.fullName
        })
    });

    loadComments(listingId); // refresh list
}



//Auth

function updateUI() {
    const user = JSON.parse(localStorage.getItem("user"));

    const authSection = document.getElementById("authSection");
    const profileSection = document.getElementById("profileSection");

    if (!user) {
        authSection.style.display = "block";
        profileSection.style.display = "none";
        return;
    }

    authSection.style.display = "none";
    profileSection.style.display = "block";

    document.getElementById("profileName").textContent = user.fullName;
    document.getElementById("profileEmail").textContent = user.studentEmail;
    document.getElementById("profileStudent").textContent = user.studentId;
    if (user.profilePic) profilePic.src = `${API_BASE}${user.profilePic}`;
    if (user.bio) profileBio.value = user.bio;

}

// Login
const loginForm = document.getElementById("loginForm");
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const studentEmail = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ studentEmail, password })
    });

    const data = await res.json();

    if (res.ok) {
        localStorage.setItem("user", JSON.stringify(data.user));
        alert("Login successful!");
        activeConversation = null;
        document.getElementById("conversationList").innerHTML = "";
        document.getElementById("chatMessages").innerHTML = "";
        document.getElementById("chatHeader").textContent = "Select a conversation";
        updateUI();
        loadConversationList();
    } else {
        alert(data.error || "Login failed.");
    }
});

// Register
const registerForm = document.getElementById("registerForm");
registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const fullName = document.getElementById("regName").value;
    const studentEmail = document.getElementById("regEmail").value;
    const studentId = document.getElementById("regId").value;
    const password = document.getElementById("regPassword").value;

    const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ fullName, studentEmail, studentId, password })
    });

    const data = await res.json();

    if (res.ok) {
        alert("Account created! Please log in.");
    } else {
        alert(data.error || "Registration failed.");
    }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("user");

    activeConversation = null;

    document.getElementById("conversationList").innerHTML = "";
    document.getElementById("chatMessages").innerHTML = "";
    document.getElementById("chatHeader").textContent = "Select a conversation";

    updateUI();
});

// Run on page load
updateUI();

// messaging system

let activeConversation = null;

const chatMessages = document.getElementById("chatMessages");
const chatHeader = document.getElementById("chatHeader");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const convoList = document.getElementById("conversationList");


// open messages page
function openMessagesPage() {
    pages.forEach(p => p.classList.remove("active"));
    document.getElementById("messages").classList.add("active");

    navLinks.forEach(n => n.classList.remove("active"));
    document.querySelector("[data-target='messages']").classList.add("active");

    loadConversationList();
}

// start conversation from listing
async function messageSeller(sellerId, listingTitle, listingId) {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return alert("Login first.");

    if (user.id === sellerId) {
        alert("You cannot message yourself.");
        return;
    }

    const res = await fetch(`${API_BASE}/messages/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            buyerId: user.id,
            sellerId,
            listingTitle,
            listingId
        })
    });

    const convo = await res.json();
    activeConversation = convo;

    openMessagesPage();
    loadConversation(convo);
}

// load sidebar
async function loadConversationList() {
    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return;

    const res = await fetch(`${API_BASE}/messages/user/${user.id}`);
    const convos = await res.json();

    convoList.innerHTML = "";

    convos.forEach(convo => {
        const li = document.createElement("li");
        li.classList.add("conversation");

        // Show listing + other user

        
        const otherUserName = convo.user1 === user.id ? convo.user2Name : convo.user1Name;
            
        li.textContent = `${convo.listingTitle} - ${otherUserName}`;
            

        li.onclick = () => {
            activeConversation = convo;
            loadConversation(convo);
        };

        convoList.appendChild(li);
    });
}


// Show messages from convo

function formatTime(isoString) {
    const d = new Date(isoString);

    return d.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        hour12: true
    });
}


function loadConversation(convo) {
    chatHeader.textContent = `Chat: ${convo.listingTitle}`;
    chatMessages.innerHTML = "";

    const user = JSON.parse(localStorage.getItem("user"));

    convo.messages.forEach(m => {
        const div = document.createElement("div");
        div.className = (m.sender === user.id) ? "message sent" : "message received";

        div.innerHTML = `
            <p>${m.text}</p>
            <span class="time">${formatTime(m.time)}</span>
        `;
        chatMessages.appendChild(div);
    });

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Prevent navigation click from firing when clicking inside chat
chatForm.addEventListener("click", (e) => e.stopPropagation());

// Send Message
chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();     // prevents page refresh
    e.stopPropagation();    // prevents nav interference

    if (!activeConversation) return;

    const text = chatInput.value.trim();
    if (!text) return;

    const user = JSON.parse(localStorage.getItem("user"));

    try {
        const res = await fetch(`${API_BASE}/messages/${activeConversation.id}/send`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                sender: user.id,
                text
            })
        });

        const updated = await res.json();
        activeConversation = updated;

        chatInput.value = "";
        loadConversation(updated);

    } catch (err) {
        console.error("Send message error:", err);
    }
});


// Profile pic and bio update

// Elements
const changePicBtn = document.getElementById("changePicBtn");
const profilePicInput = document.getElementById("profilePicInput");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const profilePicEl = document.getElementById("profilePic");
const profileBioEl = document.getElementById("profileBio");

let selectedProfilePic = null;
let currentUser = JSON.parse(localStorage.getItem("user"));

// Open file picker
if (changePicBtn) {
    changePicBtn.addEventListener("click", () => {
        profilePicInput.click();
    });
}

// Preview on select
if (profilePicInput) {
    profilePicInput.addEventListener("change", () => {
        selectedProfilePic = profilePicInput.files[0];

        if (selectedProfilePic) {
            profilePicEl.src = URL.createObjectURL(selectedProfilePic);
        }
    });
}

// Save Profile info
if (saveProfileBtn) {
    saveProfileBtn.addEventListener("click", async () => {
        if (!currentUser) return alert("You must be logged in.");

        const formData = new FormData();
        formData.append("studentEmail", currentUser.studentEmail);
        formData.append("bio", profileBioEl.value);

        if (selectedProfilePic) {
            formData.append("profilePic", selectedProfilePic);
        }

        const res = await fetch(`${API_BASE}/profile/update`, {
            method: "POST",
            body: formData
        });

        const data = await res.json();

        if (res.ok) {
            alert("Profile updated!");

            // Update local storage
            const updated = {
                ...currentUser,
                bio: data.bio,
                profilePic: data.profilePic
            };

            localStorage.setItem("user", JSON.stringify(updated));
            currentUser = updated;

        } else {
            alert(data.error || "Error saving profile");
        }
    });
}

//Report Listing

function reportListing(id, title) {
    document.getElementById("reportListingTitle").textContent = `Listing: ${title}`;
    document.getElementById("submitReportBtn").setAttribute("data-id", id);

    document.getElementById("reportPopup").style.display = "flex";
}

document.getElementById("closeReportBtn").onclick = () => {
    document.getElementById("reportPopup").style.display = "none";
};

document.getElementById("submitReportBtn").onclick = async () => {
    const listingId = document.getElementById("submitReportBtn").getAttribute("data-id");
    const reason = document.getElementById("reportReason").value;
    const description = document.getElementById("reportDescription").value.trim();

    const user = JSON.parse(localStorage.getItem("user"));
    if (!user) return alert("You must be logged in to report.");

    if (!reason) return alert("Please select a reason.");

    await fetch(`${API_BASE}/reports/${listingId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            reporterId: user.id,
            reason,
            description
        })
    });

    alert("Report submitted. Thank you!");
    document.getElementById("reportPopup").style.display = "none";
};
