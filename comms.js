// comms.js — Firebase auth + Firestore chat. Loaded on demand by script.js so
// the ~300 KB Firebase bundle never blocks first paint on the public page.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    signOut
} from "https://www.gstatic.com/firebasejs/10.11.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.11.1/firebase-firestore.js";



// Firebase Configuration
// Production: The Netlify build replaces "FIREBASE_KEY_PLACEHOLDER" with real env var.
const firebaseConfig = {
    apiKey: "FIREBASE_KEY_PLACEHOLDER",
    authDomain: "portfolio-messaging-53591.firebaseapp.com",
    projectId: "portfolio-messaging-53591",
    storageBucket: "portfolio-messaging-53591.firebasestorage.app",
    messagingSenderId: "96342758934",
    appId: "1:96342758934:web:0ebcf941b940a7a20d4737",
    measurementId: "G-5F0794MX11"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();




// UI Elements
const chatState = document.getElementById('chat-state');
const chatContainer = document.getElementById('chat-container');
const userDisplay = document.getElementById('user-display');
const commsLog = document.getElementById('comms-log');
const commsInput = document.getElementById('comms-input');
const sendBtn = document.getElementById('comms-send-btn');

// Debugging

// Auth Inputs
const emailInput = document.getElementById('auth-email');
const passInput = document.getElementById('auth-password');
const btnLogin = document.getElementById('btn-login');
const btnRegister = document.getElementById('btn-register');
const btnGoogle = document.getElementById('btn-google');
const btnLogout = document.getElementById('btn-logout');


let currentUser = null;
let unsubscribeChat = null;

// --- AUTH EVENT LISTENERS ---

// Page State Helper
const isDashboard = document.body.hasAttribute('data-dashboard');

// Auth State Observer
onAuthStateChanged(auth, (user) => {
    currentUser = user;
    if (chatContainer) chatContainer.hidden = !user;
    if (chatState) chatState.hidden = Boolean(user);

    if (user) {
        // User is Logged In
        if (!isDashboard) {
            // Redirect to Dashboard if on Index
            window.location.href = '/dashboard.html';
        } else {
            // We are on Dashboard, Init Chat
            if (userDisplay) userDisplay.textContent = user.email || 'Signed in';
            loadMessages(user);
        }
    } else {
        // User is Logged Out
        if (isDashboard) {
            // Redirect to Index if on Dashboard
            window.location.href = '/#comms-uplink';
        }
        // On Index, just show login (which is default in HTML now)
        if (userDisplay) userDisplay.textContent = 'USER: DISCONNECTED';

        if (unsubscribeChat) unsubscribeChat();
        if (commsLog) commsLog.innerHTML = `<div class="comms-message system-message">> TERMINAL LOCKED. LOGIN REQUIRED.</div>`;
    }
});

// Login (Form Submit)
const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            await signInWithEmailAndPassword(auth, emailInput.value, passInput.value);
        } catch (error) {
            console.error("Login Error", error);
            alert(`LOGIN FAILED: ${error.message}`);
        }
    });
}

// Register
if (btnRegister) {
    btnRegister.addEventListener('click', async () => {
        try {
            await createUserWithEmailAndPassword(auth, emailInput.value, passInput.value);
        } catch (error) {
            console.error("Register Error", error);
            alert(`REGISTRATION FAILED: ${error.message}`);
        }
    });
}

// Google Sign In
if (btnGoogle) {
    btnGoogle.addEventListener('click', async () => {
        try {
            await signInWithPopup(auth, googleProvider);
        } catch (error) {
            console.error(error);
            alert(`GOOGLE SIGN-IN FAILED: ${error.message}`);
        }
    });
}

// Logout
if (btnLogout) {
    btnLogout.addEventListener('click', () => signOut(auth));
}

// --- CHAT LOGIC ---

async function loadMessages(user) {
    if (!commsLog) return;
    commsLog.innerHTML = `<div class="comms-message system-message">> ESTABLISHING SECURE CHANNEL...</div>`;

    // Messaging Logic:
    // conversationId is ALWAYS the Visitor's UID.
    // Visitor queries for conversationId == their IDs.
    // Admin replies by sending a message with conversationId == the specific Visitor's UID.

    const q = query(
        collection(db, "messages"),
        where("conversationId", "==", user.uid),
        orderBy("timestamp", "asc")
    );

    unsubscribeChat = onSnapshot(q, (snapshot) => {
        commsLog.innerHTML = '';

        if (snapshot.empty) {
            commsLog.innerHTML = `<div class="comms-message system-message">> SECURE CHANNEL ESTABLISHED. NO HISTORY.</div>`;
        }

        snapshot.forEach((doc) => {
            const data = doc.data();
            if (data.text) {
                const role = data.role || (data.senderId === user.uid ? 'visitor' : 'admin');
                const className = role === 'visitor' ? 'user-message' : 'system-message';
                const senderLabel = role === 'admin'
                    ? (data.senderEmail || 'ADMIN')
                    : (data.senderEmail || 'YOU');

                appendLog(`${senderLabel}: ${data.text}`, className);
            }
        });

        commsLog.scrollTop = commsLog.scrollHeight;
    }, (error) => {
        console.error("Chat Error:", error);
        commsLog.textContent = 'Unable to load messages. Please use email instead.';
    });
}

// Send Message
if (sendBtn && commsInput) {
    const handleSend = async () => {
        const text = commsInput.value.trim();
        if (!text || !currentUser) return;

        commsInput.value = '';

        try {
            await addDoc(collection(db, "messages"), {
                text: text,
                conversationId: currentUser.uid, // The channel ID
                senderId: currentUser.uid,       // Who sent this specific message
                senderEmail: currentUser.email || 'visitor',
                role: 'visitor',
                timestamp: serverTimestamp(),
            });
        } catch (e) {
            console.error("Send Error:", e);
            appendLog(`> TRANSMISSION ERROR`, 'system-message');
        }
    };

    sendBtn.addEventListener('click', handleSend);
    commsInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSend();
    });
}

function appendLog(message, className) {
    if (!commsLog) return;
    const div = document.createElement('div');
    div.className = `comms-message ${className || ''}`;
    div.textContent = `> ${message}`;
    commsLog.appendChild(div);
}
