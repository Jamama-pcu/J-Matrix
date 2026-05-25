import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your Firebase configuration keys
const firebaseConfig = {
  apiKey: "AIzaSyBl3K2B8SZSV7z_esfmW9eGI027teFw9cc",
  authDomain: "j-matrix-49712.firebaseapp.com",
  projectId: "j-matrix-49712",
  storageBucket: "j-matrix-49712.firebasestorage.app",
  messagingSenderId: "359276767669",
  appId: "1:359276767669:web:5db6dc3c1f7fc3ea5f91fc",
  measurementId: "G-DJ72J00RR3"
};

// Initialize Firebase services
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Grab HTML Elements
const loginScreen = document.getElementById('login-screen');
const appInterface = document.getElementById('app-interface');
const userDisplayEmail = document.getElementById('user-display-email');
const loginForm = document.getElementById('login-form');

// 1. Email/Password Custom Login Logic
loginForm.addEventListener('submit', (e) => {
    e.preventDefault(); // Prevents page from reloading

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    // Call Firebase Auth to sign in
    signInWithEmailAndPassword(auth, email, password)
        .then((result) => {
            console.log("Logged in successfully:", result.user.email);
        })
        .catch((error) => {
            console.error(error.code);
            // Present a clean error message to the user
            if (error.code === 'auth/invalid-credential') {
                alert("Incorrect email or password. Please try again.");
            } else {
                alert("Login Error: " + error.message);
            }
        });
});

// 2. Logout Logic
document.getElementById('btn-logout').addEventListener('click', () => {
    signOut(auth);
});

// 3. Track Authentication State
onAuthStateChanged(auth, (user) => {
    if (user) {
        // Active session found -> Show Dashboard
        loginScreen.style.display = 'none';
        appInterface.style.display = 'block';
        userDisplayEmail.textContent = user.email;
    } else {
        // No session found -> Show Login Form
        loginScreen.style.display = 'block';
        appInterface.style.display = 'none';
    }
});