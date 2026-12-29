
let savings = {};
let currentUserId = null;


window.loadUserSavings = async function(uid) {

    currentUserId = uid;

    const userSavingsKey = "savings_" + uid;

    try {
        const cloudSavings = await window.loadCloudSavings(uid);

        if (cloudSavings !== null) {
            savings = cloudSavings;
        } else {
            savings = JSON.parse(localStorage.getItem(userSavingsKey)) || {};

            if (Object.keys(savings).length > 0) {
                await window.saveCloudSavings(uid, savings);
            }
        }

        localStorage.setItem(userSavingsKey, JSON.stringify(savings));

        createCalendar();
        updateSummary();

        console.log("Savings loaded successfully! ❤️");

    } catch (error) {
        console.error("Could not load cloud savings:", error);
        alert("Unable to load your savings. Please check your internet connection and try again.");
    }
};

// ACHIEVEMENT POPUP QUEUE
let achievementQueue = [];
let queuedAchievementDays = new Set();
let showingAchievement = false;
let pending365Celebration = false;


// ========================================
// 1. CUSTOM SAVINGS POPUP DESIGN
// ========================================

function addPopupStyles() {
    if (document.getElementById("savings-popup-styles")) return;

    const style = document.createElement("style");
    style.id = "savings-popup-styles";

    style.textContent = `
        .savings-overlay {
            position: fixed;
            inset: 0;
            background: rgba(35, 0, 8, 0.65);
            backdrop-filter: blur(7px);
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 20px;
            z-index: 9999;
        }

        .savings-popup {
            background: #ffffff;
            color: #333333;
            width: 100%;
            max-width: 360px;
            padding: 28px 22px;
            border-radius: 24px;
            text-align: center;
            box-shadow: 0 15px 45px rgba(0,0,0,0.2);
            animation: popupAppear 0.3s ease;
        }

        @keyframes popupAppear {
            from { opacity: 0; transform: scale(0.85); }
            to { opacity: 1; transform: scale(1); }
        }

        .popup-heart {
            font-size: 35px;
            margin-bottom: 8px;
        }

        .popup-title {
            color: #b51232;
            font-size: 23px;
            margin: 5px 0 12px;
        }

        .popup-message {
            color: #555555;
            font-size: 15px;
            line-height: 1.6;
            margin-bottom: 20px;
        }

        .popup-extra-button {
            width: 100%;
            padding: 14px;
            background: #fff5f6;
            color: #b51232;
            border: 1px solid #edc5ce;
            border-radius: 13px;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
            margin-bottom: 12px;
        }

        .popup-extra-area {
            display: none;
            margin-bottom: 15px;
            text-align: left;
        }

        .popup-extra-area.show {
            display: block;
        }

        .popup-extra-area label {
            display: block;
            color: #555;
            font-size: 14px;
            margin-bottom: 8px;
        }

        .popup-extra-area input {
            width: 100%;
            box-sizing: border-box;
            padding: 13px;
            border: 1px solid #d9aab5;
            border-radius: 10px;
            font-size: 16px;
            outline: none;
        }

        .popup-extra-area input:focus {
            border-color: #b51232;
        }

        .popup-save-extra {
            width: 100%;
            padding: 12px;
            background: #fff0f2;
            color: #b51232;
            border: 1px solid #b51232;
            border-radius: 10px;
            font-weight: 600;
            margin-top: 9px;
            cursor: pointer;
        }

        .popup-done {
            width: 100%;
            padding: 14px;
            background: #b51232;
            color: white;
            border: none;
            border-radius: 13px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
        }

        .popup-undo {
            background: transparent;
            color: #999;
            border: none;
            margin-top: 14px;
            cursor: pointer;
            font-size: 13px;
        }

        .popup-balance {
            background: #fff5f6;
            border-radius: 12px;
            padding: 12px;
            margin: 15px 0;
            color: #b51232;
            font-size: 14px;
        }
    `;

    document.head.appendChild(style);
}


// ========================================
// 2. NAVIGATION
// ========================================

function showPage(pageId, button) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");

    document.querySelectorAll(".nav-button").forEach(nav => {
        nav.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    } else {
        const matchingButton = [...document.querySelectorAll(".nav-button")]
            .find(nav => nav.getAttribute("onclick")?.includes(pageId));

        if (matchingButton) {
            matchingButton.classList.add("active");
        }
    }
}


// ========================================
// 3. CREATE 365 DAYS
// ========================================

function createCalendar() {
    const calendar = document.getElementById("calendar");

    if (!calendar) return;

    calendar.innerHTML = "";

    for (let day = 1; day <= 365; day++) {
        const dayBox = document.createElement("button");

        dayBox.className = "day";
        dayBox.type = "button";

        if (savings[day]) {
            dayBox.classList.add("saved");
            dayBox.innerHTML = `${day}<br>✓`;
        } else {
            dayBox.textContent = day;
        }

        dayBox.addEventListener("click", () => manageSavings(day));

        calendar.appendChild(dayBox);
    }
}


// ========================================
// 4. SAVE OR SHOW DAY DETAILS
// ========================================

function manageSavings(day) {
    if (!savings[day]) {
        savings[day] = {
            extra: 0,
            date: new Date().toLocaleDateString("en-CA")
        };

        saveData();
    }

    showSavingsPopup(day);
}


// ========================================
// 5. SAVINGS POPUP
// ========================================

function showSavingsPopup(day) {
    addPopupStyles();

    const oldPopup = document.querySelector(".savings-overlay");

    if (oldPopup) oldPopup.remove();

    const extra = Number(savings[day].extra || 0);
    const total = day + extra;

    const overlay = document.createElement("div");
    overlay.className = "savings-overlay";

    const popup = document.createElement("div");
    popup.className = "savings-popup";

    popup.innerHTML = `
        <div class="popup-heart">❤️🤍❤️</div>

        <h2 class="popup-title">Day ${day}</h2>

        <div class="popup-message">
            <strong>You saved ₹${day} today!</strong><br>
            One little step closer to our beautiful future 🤍
        </div>

        <div class="popup-balance">
            Challenge amount: ₹${day}<br>
            Extra savings: ₹${extra}<br>
            <strong>Total saved: ₹${total}</strong>
        </div>

        <button class="popup-extra-button" id="extraToggle">
            Any extra savings? 🤍 ＋
        </button>

        <div class="popup-extra-area" id="extraArea">
            <label for="extraAmount">Enter your extra amount ❤️</label>

            <input
                type="number"
                id="extraAmount"
                min="0"
                step="0.01"
                placeholder="Enter amount in ₹"
            >

            <button class="popup-save-extra" id="saveExtra">
                Save extra amount ❤️
            </button>
        </div>

        <button class="popup-done" id="popupDone">
            Done ❤️
        </button>

        <button class="popup-undo" id="popupUndo">
            Undo this day
        </button>
    `;

    overlay.appendChild(popup);
    document.body.appendChild(overlay);

    // SHOW EXTRA AMOUNT INPUT

    document.getElementById("extraToggle").addEventListener("click", () => {
        const area = document.getElementById("extraArea");

        area.classList.toggle("show");

        if (area.classList.contains("show")) {
            document.getElementById("extraAmount").focus();
        }
    });

    // SAVE EXTRA AMOUNT

    document.getElementById("saveExtra").addEventListener("click", () => {
        const input = document.getElementById("extraAmount");
        const amount = Number(input.value);

        if (
            input.value.trim() === "" ||
            !Number.isFinite(amount) ||
            amount < 0
        ) {
            alert("Please enter a valid extra amount ❤️");
            return;
        }

        savings[day].extra = Number(savings[day].extra || 0) + amount;

        saveData();

        overlay.remove();

        showSavingsPopup(day);
    });

    // CLOSE POPUP

    document.getElementById("popupDone").addEventListener("click", () => {
        overlay.remove();
    });

    // UNDO SAVED DAY

    document.getElementById("popupUndo").addEventListener("click", () => {
        const remove = confirm(
            `Are you sure you want to undo Day ${day}? ❤️`
        );

        if (remove) {
            delete savings[day];

            saveData();

            overlay.remove();
        }
    });

    // CLOSE WHEN CLICKING OUTSIDE

    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            overlay.remove();
        }
    });
}


// ========================================
// 6. SAVE DATA
// ========================================


function saveData() {

    if (!currentUserId) {
        console.error("No logged-in user. Savings were not saved.");
        return;
    }

    const userSavingsKey = "savings_" + currentUserId;

    // Save a local backup
    localStorage.setItem(userSavingsKey, JSON.stringify(savings));

    // Save to Firebase Firestore
    if (typeof window.saveCloudSavings === "function") {

        window.saveCloudSavings(currentUserId, savings)
            .then(() => {
                console.log("Savings synced with Firebase! 💗");
            })
            .catch(error => {
                console.error("Cloud saving failed:", error);
                alert("Your savings are saved on this device, but cloud sync failed.");
            });
    }

    createCalendar();
    updateSummary();
}



// ========================================
// 7. UPDATE SUMMARY
// ========================================

function updateSummary() {
    const completedDays = Object.keys(savings)
        .filter(day => Number(day) >= 1 && Number(day) <= 365)
        .map(Number);

    const completed = completedDays.length;

    const total = completedDays.reduce((sum, day) => {
        return sum + day + Number(savings[day].extra || 0);
    }, 0);

    const percentage = (completed / 365) * 100;

    document.getElementById("totalSavings").textContent =
        `₹${total.toLocaleString("en-IN")}`;

    document.getElementById("completedDays").textContent =
        `${completed} / 365`;

    document.getElementById("progressText").textContent =
        `${percentage.toFixed(1)}%`;

    updateStreak(completedDays);

    updateAchievements(completed, total);
}


// ========================================
// 8. STREAK CALCULATION
// ========================================

function updateStreak(days) {
    days.sort((a, b) => a - b);

    let longest = 0;
    let current = 0;
    let previous = null;

    days.forEach(day => {
        if (previous !== null && day === previous + 1) {
            current++;
        } else {
            current = 1;
        }

        longest = Math.max(longest, current);
        previous = day;
    });

    document.getElementById("currentStreak").textContent =
        `${current} days`;

    document.getElementById("longestStreak").textContent =
        `${longest} days`;
}


// ========================================
// 9. SMALL ACHIEVEMENT POPUP
// ========================================

function showAchievementPopup(item) {
    showingAchievement = true;

    const overlay = document.createElement("div");

    overlay.className = "achievement-celebration";

    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 9998;
        background: rgba(35, 0, 8, 0.55);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
    `;

    overlay.innerHTML = `
        <div style="
            background: white;
            color: #71313f;
            width: 100%;
            max-width: 330px;
            padding: 28px 22px;
            border-radius: 24px;
            text-align: center;
            box-shadow: 0 12px 35px rgba(0,0,0,0.2);
            animation: popupAppear 0.3s ease;
        ">

            <div style="font-size: 45px;">
                ${item.emoji}
            </div>

            <h2 style="color:#b51232; margin:12px 0;">
                ${item.days} Days Completed!
            </h2>

            <p style="font-size:17px; line-height:1.6;">
                ${item.quote}
            </p>

            <p style="font-size:22px;">
                💕 🧸 ❤️
            </p>

            <button id="achievementClose" style="
                background:#b51232;
                color:white;
                border:none;
                padding:12px 25px;
                border-radius:12px;
                font-size:15px;
                cursor:pointer;
            ">
                Aww, let's continue! ❤️
            </button>
        </div>
    `;

    document.body.appendChild(overlay);

    function closeAchievement() {
        overlay.remove();

        showingAchievement = false;

        showNextAchievementPopup();
    }

    overlay.querySelector("#achievementClose")
        .addEventListener("click", closeAchievement);

    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            closeAchievement();
        }
    });
}


// ========================================
// 10. SHOW ACHIEVEMENTS ONE BY ONE
// ========================================

function showNextAchievementPopup() {
    if (showingAchievement) return;

    if (achievementQueue.length > 0) {
        const item = achievementQueue.shift();

        const key = `achievement_${item.days}_shown`;

        localStorage.setItem(key, "yes");

        showAchievementPopup(item);

        return;
    }

    // Show the special 365-day celebration last

    if (pending365Celebration) {
        pending365Celebration = false;
        celebrate365Days();
    }
}


// ========================================
// 11. ACHIEVEMENTS
// ========================================

function updateAchievements(completed, total) {

    const milestones = [
        {
            days: 1,
            emoji: "🌱",
            title: "First Step",
            message: "Your savings journey has started!",
            quote: "Our little journey begins! 🧸❤️"
        },
        {
            days: 5,
            emoji: "🌷",
            title: "Little Saver",
            message: "Five days of effort!",
            quote: "Little savings, big dreams! 🐰💕"
        },
        {
            days: 10,
            emoji: "🌹",
            title: "Super Saver",
            message: "Ten days completed!",
            quote: "Every little step is for our future! 💗"
        },
        {
            days: 25,
            emoji: "🦋",
            title: "Dream Builder",
            message: "Your dreams are getting closer!",
            quote: "Growing our dreams together! 🦋🤍"
        },
        {
            days: 50,
            emoji: "💎",
            title: "Saving Star",
            message: "Fifty days! Amazing!",
            quote: "50 days closer to our dreams! 🥰"
        },
        {
            days: 100,
            emoji: "👑",
            title: "Ahaa its 100 Days!",
            message: "One hundred days completed!",
            quote: "A hundred little efforts, one beautiful dream! 💞"
        },
        {
            days: 200,
            emoji: "🏅",
            title: "200 Days of our dedication",
            message: "Two hundred days of dedication!",
            quote: "Look how far we've come, my love! 🫶"
        },
        {
            days: 365,
            emoji: "🏆",
            title: "Our Dream of Our Future",
            message: "You completed the entire challenge!",
            quote: "WE DID IT, MY LOVE! ❤️"
        }
    ];

    const list = document.getElementById("achievementList");

    list.innerHTML = "";

    // DISPLAY ACHIEVEMENT CARDS

    milestones.forEach(item => {
        const unlocked = completed >= item.days;

        const card = document.createElement("div");

        card.className =
            `glass-card achievement-card ${unlocked ? "unlocked" : "locked"}`;

        card.innerHTML = `
            <span class="achievement-emoji">${item.emoji}</span>

            <div>
                <h3>${item.title} ${unlocked ? "✓" : "🔒"}</h3>

                <p>${item.message}</p>

                <small>${item.days} days required</small>
            </div>
        `;

        list.appendChild(card);
    });

    // ACHIEVEMENT MESSAGE

    document.getElementById("achievementMessage").textContent =
        completed === 0
            ? "Your first achievement is waiting! 🌱"
            : `${completed} days completed! You've saved ₹${total.toLocaleString("en-IN")}. Keep shining! ❤️`;

    // ADD NEWLY UNLOCKED SMALL ACHIEVEMENTS TO QUEUE

    milestones.forEach(item => {

        if (item.days === 365) return;

        const key = `achievement_${item.days}_shown`;

        const alreadyShown = localStorage.getItem(key) === "yes";

        const alreadyQueued = queuedAchievementDays.has(item.days);

        if (
            completed >= item.days &&
            !alreadyShown &&
            !alreadyQueued
        ) {
            achievementQueue.push(item);

            queuedAchievementDays.add(item.days);
        }
    });

    // CHECK FOR THE 365-DAY CELEBRATION

    if (
        completed === 365 &&
        localStorage.getItem("365CelebrationShown") !== "yes"
    ) {
        pending365Celebration = true;
    }

    showNextAchievementPopup();
}


// ========================================
// 12. 365 DAYS FULL-SCREEN CELEBRATION
// ========================================

function celebrate365Days() {

    if (localStorage.getItem("365CelebrationShown") === "yes") {
        return;
    }

    localStorage.setItem("365CelebrationShown", "yes");

    const style = document.createElement("style");

    style.textContent = `
        .love-celebration {
            position: fixed;
            inset: 0;
            z-index: 10000;
            background: linear-gradient(
                135deg,
                #fff0f3,
                #ffffff,
                #ffe0e7
            );
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            padding: 20px;
            text-align: center;
            animation: celebrationFade 0.7s ease;
        }

        @keyframes celebrationFade {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        .love-celebration-content {
            position: relative;
            z-index: 2;
            max-width: 420px;
            animation: lovePop 1s ease;
        }

        @keyframes lovePop {
            0% {
                transform: scale(0.5);
                opacity: 0;
            }

            70% {
                transform: scale(1.08);
            }

            100% {
                transform: scale(1);
                opacity: 1;
            }
        }

        .love-celebration h1 {
            color: #b51232;
            font-size: 35px;
            margin: 15px 0;
        }

        .love-celebration p {
            color: #71313f;
            font-size: 17px;
            line-height: 1.8;
        }

        .love-big-heart {
            font-size: 75px;
            animation: heartbeat 1s infinite;
        }

        @keyframes heartbeat {
            0%, 100% {
                transform: scale(1);
            }

            50% {
                transform: scale(1.2);
            }
        }

        .falling-heart {
            position: absolute;
            top: -50px;
            animation: heartFall linear forwards;
            pointer-events: none;
        }

        @keyframes heartFall {
            to {
                transform: translateY(110vh) rotate(360deg);
                opacity: 0;
            }
        }

        .celebration-close {
            margin-top: 22px;
            padding: 14px 30px;
            border: none;
            border-radius: 30px;
            background: #b51232;
            color: white;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
        }
    `;

    document.head.appendChild(style);

    const overlay = document.createElement("div");

    overlay.className = "love-celebration";

    overlay.innerHTML = `
        <div class="love-celebration-content">

            <div class="love-big-heart">❤️</div>

            <h1>WE DID IT, MY LOVE! 🥹</h1>

            <p>
                365 DAYS. TWO HEARTS.<br>
                ONE BEAUTIFUL FUTURE. 💍
            </p>

            <p>
                Every little saving brought us closer
                to our dreams. Look how far we've come! 🧸💕
            </p>

            <h2 style="color:#b51232;">
                I'M SO PROUD OF US! ❤️
            </h2>

            <button class="celebration-close">
                Our beautiful journey continues 🤍
            </button>

        </div>
    `;

    document.body.appendChild(overlay);

    // CREATE FALLING HEARTS

    const heartEmojis = [
        "❤️",
        "💕",
        "💗",
        "💖",
        "💘",
        "🤍",
        "💞"
    ];

    for (let i = 0; i < 90; i++) {

        const heart = document.createElement("span");

        heart.className = "falling-heart";

        heart.textContent =
            heartEmojis[Math.floor(Math.random() * heartEmojis.length)];

        heart.style.left = Math.random() * 100 + "%";

        heart.style.fontSize =
            (18 + Math.random() * 25) + "px";

        heart.style.animationDuration =
            (3 + Math.random() * 5) + "s";

        heart.style.animationDelay =
            (Math.random() * 4) + "s";

        overlay.appendChild(heart);
    }

    // CLOSE CELEBRATION

    overlay.querySelector(".celebration-close")
        .addEventListener("click", () => {
            overlay.remove();
        });
}


// ========================================
// 13. START WEBSITE
// ========================================

createCalendar();

updateSummary();

// LOVE LETTER SURPRISE

// ANIMATED LOVE LETTER
let loveHeartInterval;

function openLoveNote() {
    const popup = document.getElementById("loveNotePopup");
    const envelope = document.getElementById("loveEnvelope");
    const letter = document.getElementById("loveLetter");
    const text = document.getElementById("envelopeText");

    popup.style.display = "flex";

    envelope.classList.remove("open");
    letter.classList.remove("show");

    text.style.display = "block";
    text.textContent = "A little letter for you, my love 💕";

    clearInterval(loveHeartInterval);

    setTimeout(() => {
        envelope.classList.add("open");
    }, 700);

    setTimeout(() => {
        letter.classList.add("show");
        text.style.display = "none";
    }, 1700);

    loveHeartInterval = setInterval(createLoveHeart, 300);
}

function createLoveHeart() {
    const popup = document.getElementById("loveNotePopup");

    if (popup.style.display !== "flex") return;

    const heart = document.createElement("div");

    heart.className = "floating-love-heart";

    const emojis = ["❤️", "💕", "💗", "💖", "🩷", "💘"];

    heart.textContent =
        emojis[Math.floor(Math.random() * emojis.length)];

    heart.style.left = Math.random() * 95 + "vw";
    heart.style.fontSize = (18 + Math.random() * 20) + "px";

    document.body.appendChild(heart);

    setTimeout(() => heart.remove(), 4000);
}

function closeLoveNote() {
    document.getElementById("loveNotePopup").style.display = "none";

    clearInterval(loveHeartInterval);
}
function previewApp() {
    document.body.classList.add("app-open");

    document.getElementById("authScreen").style.display = "none";

    document.getElementById("homePage").classList.add("active");

    createCalendar();
    updateSummary();
}

// ========================================
// LOGIN AND SIGNUP PAGE FUNCTIONS
// ========================================

// Switch between Login and Signup
function showAuthPanel(panel) {

    document.getElementById("loginPanel").hidden = panel !== "login";
    document.getElementById("signupPanel").hidden = panel !== "signup";

    document.getElementById("loginMessage").textContent = "";
    document.getElementById("signupMessage").textContent = "";
}


// Temporary login message until Firebase is connected
function handleLogin(event) {
    event.preventDefault();

    document.getElementById("loginMessage").textContent =
        "Firebase login will be connected next! 💗 Your account is not logged in yet.";
}


// Temporary signup message until Firebase is connected
function handleSignup(event) {
    event.preventDefault();

    const password = document.getElementById("signupPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        document.getElementById("signupMessage").textContent =
            "Oops! Your passwords do not match. Please try again. ❤️";
        return;
    }

    document.getElementById("signupMessage").textContent =
        "Your details look good! We'll connect account creation with Firebase next. 💕";
}


// Forgot password
function handleForgotPassword() {
    const email = document.getElementById("loginEmail").value.trim();

    if (!email) {
        document.getElementById("loginMessage").textContent =
            "Please enter your email address first. 💌";
        return;
    }

    document.getElementById("loginMessage").textContent =
        "Password reset will be available after Firebase is connected. 💗";
}


// Temporary website preview
function previewApp() {

    document.body.classList.add("app-open");

    document.getElementById("authScreen").style.display = "none";

    document.getElementById("homePage").classList.add("active");

    
}
