
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";
import {
    getFirestore,
    doc,
    getDoc,
    setDoc
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

// YOUR FIREBASE PROJECT CONFIGURATION
const firebaseConfig = {
  apiKey: "AIzaSyA-a6XRBKP9KSaHfHLNUit14vVmqTMJqw8",
  authDomain: "our-love-savings.firebaseapp.com",
  projectId: "our-love-savings",
  storageBucket: "our-love-savings.firebasestorage.app",
  messagingSenderId: "749178738445",
  appId: "1:749178738445:web:4144053425c6cfeffa0244",
  measurementId: "G-M3DJ725E8C"
};

// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
// ONLY THESE TWO EMAILS CAN USE THE WEBSITE
const approvedEmails = [
    "kamalinivgps@gmail.com",
    "dineshkarthik6961@gmail.com"
];

// LOGIN
window.handleLogin = async function(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "Logging in... ❤️";

    try {
        await signInWithEmailAndPassword(auth, email, password);
        message.textContent = "Login successful! 💗";

    } catch (error) {
        console.error(error);

        const messages = {
            "auth/invalid-credential": "Incorrect email or password. Please try again.",
            "auth/user-not-found": "No account found. Please check your email.",
            "auth/wrong-password": "Incorrect password. Please try again.",
            "auth/invalid-email": "Please enter a valid email address.",
            "auth/network-request-failed": "Please check your internet connection."
        };

        message.textContent =
            messages[error.code] || "Login failed. Please try again.";
    }
};


// FORGOT PASSWORD
window.handleForgotPassword = async function() {
    const email = document.getElementById("loginEmail").value.trim();
    const message = document.getElementById("loginMessage");

    if (!email) {
        message.textContent = "Please enter your email address first. 💌";
        return;
    }

    message.textContent = "Sending password reset email...";

    try {
        await sendPasswordResetEmail(auth, email);
        message.textContent = "Password reset email sent! Please check your inbox. 💗";

    } catch (error) {
        console.error(error);
        message.textContent = "Unable to send reset email. Please check the email address.";
    }
};

// SHOW WEBSITE ONLY AFTER APPROVED LOGIN
onAuthStateChanged(auth, async (user) => {

    const authScreen = document.getElementById("authScreen");

    if (user) {

        const userEmail = (user.email || "").toLowerCase();

        if (!approvedEmails.includes(userEmail)) {

            document.getElementById("loginMessage").textContent =
                "This account is not approved to use our savings website. ❤️";

            await signOut(auth);
            return;
        }

        document.body.classList.add("app-open");
        authScreen.style.display = "none";

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("active");
        });

        document.getElementById("homePage").classList.add("active");

        window.currentFirebaseUser = user;

        if (typeof window.loadUserSavings === "function") {
            await window.loadUserSavings(user.uid);
        }

    } else {

        document.body.classList.remove("app-open");
        authScreen.style.display = "flex";

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("active");
        });

        window.currentFirebaseUser = null;
    }
});
// ========================================
// FIRESTORE SAVINGS STORAGE
// ========================================

// LOAD SAVINGS FROM FIRESTORE
window.loadCloudSavings = async function(uid) {

    const savingsRef = doc(db, "users", uid, "savings", "data");

    const snapshot = await getDoc(savingsRef);

    if (snapshot.exists()) {
        return snapshot.data().entries || {};
    }

    return null;
};


// SAVE SAVINGS TO FIRESTORE
window.saveCloudSavings = async function(uid, savingsData) {

    const savingsRef = doc(db, "users", uid, "savings", "data");

    await setDoc(savingsRef, {
        entries: savingsData,
        updatedAt: Date.now()
    });
};
