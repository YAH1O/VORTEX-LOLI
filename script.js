
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

// ======================================
// 1. VORTEX ADMIN SETTINGS
// ======================================

const ADMIN_NAME = "ADMIN-YAHYO";
const ADMIN_EMAIL = "pdpgimkit@gmail.com";

// ======================================
// 2. FIREBASE CONFIG
// ======================================

// Firebase Console'dagi haqiqiy Config'ni qo'y.

const firebaseConfig = {
  apiKey: "SENING_API_KEY",
  authDomain: "SENING_PROJECT.firebaseapp.com",
  projectId: "SENING_PROJECT",
  storageBucket: "SENING_PROJECT.firebasestorage.app",
  messagingSenderId: "SENING_SENDER_ID",
  appId: "SENING_APP_ID"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ======================================
// 3. VARIABLES
// ======================================

let currentUser = null;
let isAdmin = false;
let products = [];

let cart = JSON.parse(
  localStorage.getItem("vortexCart") || "[]"
);

// ======================================
// 4. HTML ELEMENTS
// ======================================

const productGrid = document.getElementById("productGrid");
const adminPanel = document.getElementById("adminPanel");
const loginModal = document.getElementById("loginModal");
const cartModal = document.getElementById("cartModal");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

// ======================================
// 5. SECURITY HELPERS
// ======================================

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function safeImageURL(value) {
  try {
    const url = new URL(value);

    return ["https:", "http:"].includes(url.protocol)
      ? url.href
      : "";
  } catch {
    return "";
  }
}

// ======================================
// 6. PRICE FORMAT
// ======================================

function formatPrice(price) {
  return Number(price || 0).toLocaleString("uz-UZ");
}

// ======================================
// 7. LOAD PRODUCTS
// ======================================

onSnapshot(
  collection(db, "products"),

  snapshot => {
    products = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    renderProducts();
    renderAdminProducts();
  },

  error => {
    console.error("Firebase products error:", error);

    productGrid.innerHTML =
      "<p>Mahsulotlarni yuklashda xatolik!</p>";
  }
);

// ======================================
// 8. DISPLAY PRODUCTS
// ======================================

function renderProducts(category = "all") {

  const filteredProducts = category === "all"
    ? products
    : products.filter(product =>
        product.category === category
      );

  if (!filteredProducts.length) {
    productGrid.innerHTML =
      '<p class="loading">Hozircha mahsulot mavjud emas.</p>';
    return;
  }

  productGrid.innerHTML = filteredProducts.map(product => {

    const image = safeImageURL(product.image);

    return `
      <article class="product-card">

        <div class="product-image">
          <img
            src="${escapeHTML(image || "https://placehold.co/400x300/191919/FFFFFF?text=VORTEX")}"
            alt="${escapeHTML(product.name)}"
            loading="lazy"
          >
        </div>

        <div class="product-info">

          <p class="product-category">
            ${escapeHTML(product.category)}
          </p>

          <h3>${escapeHTML(product.name)}</h3>

          <p class="product-description">
            ${escapeHTML(product.description || "")}
          </p>

          <p class="product-price">
            ${formatPrice(product.price)} so‘m
          </p>

          <button
            class="add-cart"
            data-add="${escapeHTML(product.id)}"
          >
            SAVATCHAGA QO‘SHISH +
          </button>

        </div>
      </article>
    `;
  }).join("");
}

// ======================================
// 9. CATEGORY FILTER
// ======================================

document.querySelectorAll(".category-button").forEach(button => {

  button.addEventListener("click", () => {

    document.querySelectorAll(".category-button")
      .forEach(item => item.classList.remove("active"));

    button.classList.add("active");

    renderProducts(button.dataset.category);

  });

});

// ======================================
// 10. CART SAVE
// ======================================

function saveCart() {

  localStorage.setItem(
    "vortexCart",
    JSON.stringify(cart)
  );

  renderCart();
}

// ======================================
// 11. ADD TO CART
// ======================================

function addToCart(id) {

  const product = products.find(item => item.id === id);

  if (!product) return;

  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      quantity: 1
    });
  }

  saveCart();

  alert("VORTEX: Mahsulot savatchaga qo‘shildi!");
}

// ======================================
// 12. DISPLAY CART
// ======================================

function renderCart() {

  const count = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  document.getElementById("cartCount").textContent = count;

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  document.getElementById("cartTotal").textContent =
    formatPrice(total);

  const cartItems = document.getElementById("cartItems");

  if (!cart.length) {
    cartItems.innerHTML = "<p>Savatcha bo‘sh.</p>";
    return;
  }

  cartItems.innerHTML = cart.map(item => `

    <div class="cart-item">

      <span>
        ${escapeHTML(item.name)} × ${item.quantity}
      </span>

      <strong>
        ${formatPrice(item.price * item.quantity)} so‘m
      </strong>

      <button data-remove="${escapeHTML(item.id)}">
        ✕
      </button>

    </div>

  `).join("");
}

// ======================================
// 13. CART BUTTONS
// ======================================

document.getElementById("cartButton").onclick = () => {
  cartModal.classList.add("active");
  renderCart();
};

document.addEventListener("click", event => {

  const addButton = event.target.closest("[data-add]");
  const removeButton = event.target.closest("[data-remove]");

  if (addButton) {
    addToCart(addButton.dataset.add);
  }

  if (removeButton) {
    cart = cart.filter(
      item => item.id !== removeButton.dataset.remove
    );

    saveCart();
  }

});

// ======================================
// 14. ADMIN BUTTON
// ======================================

document.getElementById("adminButton").onclick = () => {

  if (isAdmin) {

    adminPanel.classList.toggle("visible");

    if (adminPanel.classList.contains("visible")) {
      adminPanel.scrollIntoView({
        behavior: "smooth"
      });
    }

  } else {
    loginModal.classList.add("active");
  }

};

// ======================================
// 15. ADMIN LOGIN
// ======================================

loginForm.addEventListener("submit", async event => {

  event.preventDefault();

  const username = document.getElementById("Admin-yahyo")
    .value.trim();

  const password = document.getElementById("A9638686a")
    .value;

  if (username !== ADMIN_NAME) {
    loginMessage.textContent = "Admin nomi noto‘g‘ri!";
    return;
  }

  loginMessage.textContent = "Tekshirilmoqda...";

  try {

    const result = await signInWithEmailAndPassword(
      auth,
      ADMIN_EMAIL,
      password
    );

    const adminDoc = await getDoc(
      doc(db, "admins", result.user.uid)
    );

    if (
      !adminDoc.exists() ||
      adminDoc.data().role !== "admin"
    ) {

      await signOut(auth);

      loginMessage.textContent = "Bu akkaunt admin emas!";
      return;
    }

    currentUser = result.user;
    isAdmin = true;

    loginModal.classList.remove("active");
    adminPanel.classList.add("visible");

    loginMessage.textContent = "";
    event.target.reset();

    alert("VORTEX ADMIN PANELGA XUSH KELIBSIZ!");

  } catch (error) {

    console.error("Firebase login:", error.code);

    loginMessage.textContent =
      "Kirish xatosi: " + error.code;

  }

});

// ======================================
// 16. CHECK ADMIN AUTHENTICATION
// ======================================

onAuthStateChanged(auth, async user => {

  currentUser = user;
  isAdmin = false;

  adminPanel.classList.remove("visible");

  if (!user) return;

  try {

    const adminDoc = await getDoc(
      doc(db, "admins", user.uid)
    );

    if (
      adminDoc.exists() &&
      adminDoc.data().role === "admin"
    ) {

      isAdmin = true;

    } else {

      await signOut(auth);

    }

  } catch (error) {

    console.error("Admin tekshirish xatosi:", error);

  }

});

// ======================================
// 17. ADD PRODUCT
// ======================================

document.getElementById("productForm")
.addEventListener("submit", async event => {

  event.preventDefault();

  if (!isAdmin) {
    alert("Admin ruxsati kerak!");
    return;
  }

  const product = {

    name: document.getElementById("productName")
      .value.trim(),

    price: Number(
      document.getElementById("productPrice").value
    ),

    image: document.getElementById("productImage")
      .value.trim(),

    category: document.getElementById("productCategory")
      .value,

    description: document.getElementById("productDescription")
      .value.trim(),

    createdAt: serverTimestamp()

  };

  if (
    !product.name ||
    !product.category ||
    !safeImageURL(product.image) ||
    !Number.isFinite(product.price) ||
    product.price <= 0
  ) {
    alert("Ma'lumotlarni to‘g‘ri kiriting!");
    return;
  }

  try {

    await addDoc(
      collection(db, "products"),
      product
    );

    event.target.reset();

    alert("VORTEX: Mahsulot qo‘shildi!");

  } catch (error) {

    console.error(error);

    alert("Mahsulot qo‘shilmadi. Firebase Rulesni tekshiring!");

  }

});

// ======================================
// 18. ADMIN PRODUCTS
// ======================================

function renderAdminProducts() {

  const container = document.getElementById("adminProducts");

  if (!products.length) {
    container.innerHTML = "<p>Mahsulotlar mavjud emas.</p>";
    return;
  }

  container.innerHTML = products.map(product => `

    <div class="admin-product">

      <div>
        <strong>${escapeHTML(product.name)}</strong>
        <p>${formatPrice(product.price)} so‘m</p>
      </div>

      <button
        class="delete-btn"
        data-delete="${escapeHTML(product.id)}"
      >
        O‘CHIRISH
      </button>

    </div>

  `).join("");

}

// ======================================
// 19. DELETE PRODUCT
// ======================================

document.getElementById("adminProducts")
.addEventListener("click", async event => {

  const button = event.target.closest("[data-delete]");

  if (!button) return;

  if (!isAdmin) {
    alert("Admin ruxsati yo‘q!");
    return;
  }

  if (!confirm("Mahsulotni o‘chirmoqchimisiz?")) return;

  try {

    await deleteDoc(
      doc(db, "products", button.dataset.delete)
    );

    alert("Mahsulot o‘chirildi!");

  } catch (error) {

    console.error(error);

    alert("O‘chirishda xatolik!");

  }

});

// ======================================
// 20. ORDER SYSTEM
// ======================================

document.getElementById("orderForm")
.addEventListener("submit", async event => {

  event.preventDefault();

  if (!cart.length) {
    alert("Savatcha bo‘sh!");
    return;
  }

  const name = document.getElementById("customerName")
    .value.trim();

  const phone = document.getElementById("customerPhone")
    .value.trim();

  const address = document.getElementById("customerAddress")
    .value.trim();

  if (!name || !phone || !address) return;

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const order = {

    customerName: name,
    customerPhone: phone,
    customerAddress: address,

    items: cart.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity
    })),

    total,
    status: "Yangi",
    createdAt: serverTimestamp()

  };

  try {

    await addDoc(
      collection(db, "orders"),
      order
    );

    cart = [];
    saveCart();

    event.target.reset();
    cartModal.classList.remove("active");

    alert("VORTEX: Buyurtmangiz qabul qilindi!");

  } catch (error) {

    console.error(error);

    alert("Buyurtma yuborilmadi. Firebase Rulesni tekshiring!");

  }

});

// ======================================
// 21. ADMIN LOGOUT
// ======================================

document.getElementById("logoutButton").onclick = async () => {

  try {

    await signOut(auth);

    isAdmin = false;
    adminPanel.classList.remove("visible");

    alert("Admin akkauntdan chiqildi!");

  } catch (error) {

    console.error(error);

    alert("Chiqishda xatolik!");

  }

};

// ======================================
// 22. MOBILE MENU
// ======================================

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.querySelector(".nav-links");

menuToggle.onclick = () => {
  navLinks.classList.toggle("open");
};

navLinks.querySelectorAll("a").forEach(link => {

  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
  });

});

// ======================================
// 23. CLOSE MODALS
// ======================================

document.querySelectorAll("[data-close]").forEach(button => {

  button.onclick = () => {

    const modal = document.getElementById(
      button.dataset.close
    );

    modal.classList.remove("active");

  };

});

document.querySelectorAll(".modal").forEach(modal => {

  modal.addEventListener("click", event => {

    if (event.target === modal) {
      modal.classList.remove("active");
    }

  });

});

// ======================================
// 24. INITIALIZE
// ======================================

renderCart();

console.log("VORTEX GAMING STORE READY!");
