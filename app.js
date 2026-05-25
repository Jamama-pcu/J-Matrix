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

import { 
    collection, 
    addDoc, 
    getDocs, 
    onSnapshot, 
    doc, 
    updateDoc, 
    increment 
} from "firebase/firestore";

// Elements
const partForm = document.getElementById('part-form');
const salesForm = document.getElementById('sales-form');
const inventoryTableBody = document.getElementById('inventory-table-body');
const salePartSelect = document.getElementById('sale-part-select');

// --- 1. ADD NEW PART TO INVENTORY COLLECTION ---
partForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('part-name').value;
    const category = document.getElementById('part-category').value;
    const qty = parseInt(document.getElementById('part-qty').value);

    try {
        await addDoc(collection(db, "parts_inventory"), {
            name: name,
            category: category,
            stock_quantity: qty
        });
        alert(`Successfully added ${name} to stock!`);
        partForm.reset();
    } catch (err) {
        alert("Error saving part: " + err.message);
    }
});

// --- 2. LISTEN TO LIVE INVENTORY UPDATES ---
// This hooks up a real-time stream. When data changes in Firestore, your screen updates instantly!
onAuthStateChanged(auth, (user) => {
    if (user) {
        onSnapshot(collection(db, "parts_inventory"), (snapshot) => {
            inventoryTableBody.innerHTML = ""; // Clear old rows
            salePartSelect.innerHTML = '<option value="">-- Select Component --</option>'; // Clear dropdown

            snapshot.forEach((docSnap) => {
                const part = docSnap.data();
                const partId = docSnap.id;

                // A. Inject into Live Stock Table View
                const row = `
                    <tr>
                        <td style="padding: 10px; border: 1px solid #ddd;">${part.name}</td>
                        <td style="padding: 10px; border: 1px solid #ddd;">${part.category}</td>
                        <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; color: ${part.stock_quantity < 3 ? 'red' : 'green'};">
                            ${part.stock_quantity} units
                        </td>
                    </tr>
                `;
                inventoryTableBody.innerHTML += row;

                // B. Inject into the Sales Dropdown menu selection
                if(part.stock_quantity > 0) {
                    const option = `<option value="${partId}" data-name="${part.name}">${part.name} (Stock: ${part.stock_quantity})</option>`;
                    salePartSelect.innerHTML += option;
                }
            });
        });
    }
});

// --- 3. RECORD A DAILY SALE & DEDUCT STOCK AT THE SAME TIME ---
salesForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const selectedOption = salePartSelect.options[salePartSelect.selectedIndex];
    const partId = salePartSelect.value;
    const partName = selectedOption.getAttribute('data-name');
    const qtySold = parseInt(document.getElementById('sale-qty').value);
    const totalPrice = parseFloat(document.getElementById('sale-price').value);

    try {
        // A. Record the action inside the "daily_sales" collection history
        await addDoc(collection(db, "daily_sales"), {
            date: new Date().toISOString().split('T')[0], // YYYY-MM-DD
            part_id: partId,
            part_name: partName,
            quantity_sold: qtySold,
            revenue: totalPrice,
            technician: auth.currentUser.email
        });

        // B. Atomic update: Subtract that quantity directly from the inventory item document
        const partDocRef = doc(db, "parts_inventory", partId);
        await updateDoc(partDocRef, {
            stock_quantity: increment(-qtySold) // Safely decrements database count
        });

        alert("Sale recorded and inventory updated automatically!");
        salesForm.reset();
    } catch (err) {
        alert("Transaction execution failed: " + err.message);
    }
});