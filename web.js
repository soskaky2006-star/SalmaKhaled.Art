/* ============================================================
   CONFIG
   ============================================================ */

// Use the same server that is serving the website.
// This works locally and also after deployment.
const API_BASE = window.location.origin;


/* ============================================================
   STATE
   ============================================================ */

const wishlist = [];
const cart = [];

let currentDetailsId = null;
let products = [];
let productDetails = {};


/* ============================================================
   STARTER PAINTINGS
   ============================================================ */

const defaultProducts = [
  {
    id: "p1",
    name: "Evening Calm",
    category: "nature",
    price: "850",
    oldPrice: null,
    rating: 5,
    reviews: 12,
    badge: "New",
    image: null,
    emoji: "🌿",
    medium: "Acrylic on canvas",
    dimensions: "60 × 80 cm",
    description:
      "A quiet landscape painted in soft, layered brushstrokes, capturing the last light of the day settling over open fields.",
    colors: [
      { hex: "#4A5D3A", name: "Moss Green" },
      { hex: "#8C9B6E", name: "Sage" },
      { hex: "#D9C08A", name: "Wheat Gold" },
      { hex: "#E8A857", name: "Amber" },
      { hex: "#2E3A28", name: "Deep Pine" }
    ]
  },

  {
    id: "p2",
    name: "A Glance",
    category: "portrait",
    price: "1,200",
    oldPrice: null,
    rating: 5,
    reviews: 8,
    badge: null,
    image: null,
    emoji: "👩🏻",
    medium: "Oil on canvas",
    dimensions: "50 × 70 cm",
    description:
      "An intimate portrait built up in warm skin tones and soft shadow, focused on a single fleeting expression.",
    colors: [
      { hex: "#E8C4A0", name: "Warm Sand" },
      { hex: "#B8785A", name: "Terracotta" },
      { hex: "#3D2B24", name: "Umber" },
      { hex: "#6B4A3A", name: "Walnut" },
      { hex: "#F2E4D5", name: "Ivory Highlight" }
    ]
  },

  {
    id: "p3",
    name: "Colors of the Soul",
    category: "abstract",
    price: "950",
    oldPrice: "1,100",
    rating: 5,
    reviews: 15,
    badge: "Sale",
    image: null,
    emoji: "🌀",
    medium: "Mixed media on canvas",
    dimensions: "70 × 90 cm",
    description:
      "A layered abstract piece built through instinct rather than plan, moving through deep blues, sudden gold, and bursts of coral.",
    colors: [
      { hex: "#1E2233", name: "Ink Navy" },
      { hex: "#B7893F", name: "Antique Gold" },
      { hex: "#D9705C", name: "Coral Clay" },
      { hex: "#7A8FA6", name: "Dusty Blue" },
      { hex: "#F1EADC", name: "Soft Ivory" }
    ]
  }
];


/* ============================================================
   HELPERS
   ============================================================ */

function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}


function capitalize(str) {
  return str
    ? String(str).charAt(0).toUpperCase() + String(str).slice(1)
    : "";
}


function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toast._timer);

  toast._timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}


/* ============================================================
   NORMALIZE PRODUCT
   ============================================================ */

function normalizeProduct(raw) {
  return {
    id: String(
      raw.id ||
      raw._id ||
      "local-" +
        Date.now() +
        "-" +
        Math.random().toString(36).slice(2, 7)
    ),

    name: raw.name || "Untitled Painting",

    category: (raw.category || "nature").toLowerCase(),

    price: raw.price != null ? String(raw.price) : "0",

    oldPrice: raw.oldPrice ? String(raw.oldPrice) : null,

    rating: Number(raw.rating) || 5,

    reviews: Number(raw.reviews) || 0,

    badge: raw.badge || "New",

    image: raw.image || raw.imageUrl || raw.url || null,

    emoji: raw.emoji || "🎨",

    medium: raw.medium || "—",

    dimensions: raw.dimensions || "—",

    description: raw.description || "",

    colors: Array.isArray(raw.colors) ? raw.colors : []
  };
}


/* ============================================================
   LOAD PRODUCTS
   ============================================================ */

async function loadProducts() {

  // Show starter products first.
  products = [...defaultProducts];

  renderProducts();

  try {

    const response = await fetch(`${API_BASE}/api/products`);

    if (!response.ok) {
      throw new Error("Bad response from /api/products");
    }

    const remote = await response.json();

    const list = Array.isArray(remote)
      ? remote
      : remote.products || [];

    const remoteProducts = list.map(normalizeProduct);


    // If backend has products, show them.
    // Otherwise show starter products.
    products = remoteProducts.length
      ? remoteProducts
      : [...defaultProducts];

    renderProducts();

  } catch (error) {

    console.warn(
      "Could not load paintings from backend. Showing starter gallery.",
      error
    );

  }
}


/* ============================================================
   PRODUCT CARD
   ============================================================ */

function cardHTML(p) {

  const mediaHTML = p.image
    ? `<img src="${escapeHTML(p.image)}"
             alt="${escapeHTML(p.name)}"
             loading="lazy">`
    : escapeHTML(p.emoji || "🎨");


  const badgeHTML = p.badge
    ? `<span class="badge${
        p.badge.toLowerCase() === "sale" ? " sale" : ""
      }">${escapeHTML(p.badge)}</span>`
    : "";


  const oldPriceHTML = p.oldPrice
    ? `<del>${escapeHTML(p.oldPrice)}</del>`
    : "";


  const filledStars = Math.max(
    0,
    Math.min(5, Math.round(p.rating || 5))
  );

  const stars =
    "★".repeat(filledStars) +
    "☆".repeat(5 - filledStars);


  return `
    <div
      class="product-card"
      data-category="${escapeHTML(p.category)}"
      data-id="${escapeHTML(p.id)}"
      data-name="${escapeHTML(p.name)}"
      data-price="${escapeHTML(p.price)}"
      data-emoji="${escapeHTML(p.emoji || "")}"
      data-image="${escapeHTML(p.image || "")}"
      onclick="openDetails('${p.id}')"
    >

      <div class="product-image">

        ${badgeHTML}

        <button
          class="favorite"
          aria-label="Add to wishlist"
          onclick="event.stopPropagation(); toggleWishlist(this)"
        >
          ♡
        </button>

        <button
          class="delete-btn"
          aria-label="Remove this painting"
          onclick="event.stopPropagation(); deleteProduct('${p.id}')"
        >
          🗑
        </button>

        <div class="art-fill">
          ${mediaHTML}
        </div>

      </div>


      <div class="product-info">

        <span class="category">
          ${escapeHTML(capitalize(p.category))}
        </span>

        <h3>${escapeHTML(p.name)}</h3>

        <div class="rating">
          ${stars}
          <small>(${p.reviews || 0})</small>
        </div>

        <div class="price">
          <strong>${escapeHTML(p.price)}</strong>
          <span>EGP</span>
          ${oldPriceHTML}
        </div>

        <button
          class="add-cart"
          onclick="event.stopPropagation(); addToCart(this)"
        >
          Add to Cart
        </button>

      </div>

    </div>
  `;
}


/* ============================================================
   RENDER PRODUCTS
   ============================================================ */

function renderProducts() {

  productDetails = {};

  products.forEach((p) => {
    productDetails[p.id] = p;
  });


  const grid = document.getElementById("productsGrid");

  grid.innerHTML = products.length
    ? products.map(cardHTML).join("")
    : `<div class="products-empty">
         No paintings yet — be the first to add one 🎨
       </div>`;


  syncFavoriteStates();

  applyActiveFilter();
}


/* ============================================================
   WISHLIST STATES
   ============================================================ */

function syncFavoriteStates() {

  document.querySelectorAll(".product-card").forEach((card) => {

    const id = card.dataset.id;

    const heart = card.querySelector(".favorite");

    const inWishlist = wishlist.some(
      (item) => item.id === id
    );

    heart.classList.toggle("active", inWishlist);

    heart.textContent = inWishlist
      ? "♥"
      : "♡";

  });
}


/* ============================================================
   FILTER
   ============================================================ */

function applyActiveFilter() {

  const activeBtn =
    document.querySelector(".cat-btn.active");

  const category =
    activeBtn
      ? activeBtn.dataset.filter
      : "all";


  document
    .querySelectorAll(".product-card")
    .forEach((card) => {

      const match =
        category === "all" ||
        card.dataset.category === category;

      card.style.display =
        match ? "" : "none";

    });
}


/* ============================================================
   GET PRODUCT DATA
   ============================================================ */

function getProductData(el) {

  const card =
    el.closest(".product-card");

  return {

    id: card.dataset.id,

    name: card.dataset.name,

    price: card.dataset.price,

    emoji: card.dataset.emoji,

    image: card.dataset.image || null

  };
}


/* ============================================================
   DETAILS MODAL
   ============================================================ */

function openDetails(id) {

  const data = productDetails[id];

  if (!data) return;


  currentDetailsId = id;


  const canvas =
    document.getElementById("detailsCanvas");


  canvas.innerHTML = data.image
    ? `<img src="${escapeHTML(data.image)}"
             alt="${escapeHTML(data.name)}">`
    : escapeHTML(data.emoji || "🎨");


  document.getElementById("detailsCategory")
    .textContent = capitalize(data.category);


  document.getElementById("detailsTitle")
    .textContent = data.name;


  const filledStars = Math.max(
    0,
    Math.min(5, Math.round(data.rating || 5))
  );


  document.getElementById("detailsRating")
    .innerHTML =
      "★".repeat(filledStars) +
      "☆".repeat(5 - filledStars) +
      ` <small>(${data.reviews || 0})</small>`;


  document.getElementById("detailsPrice")
    .textContent = data.price;


  document.getElementById("detailsDescription")
    .textContent =
      data.description ||
      "No description provided yet.";


  document.getElementById("detailsMedium")
    .textContent = data.medium || "—";


  document.getElementById("detailsDimensions")
    .textContent = data.dimensions || "—";


  const oldPriceEl =
    document.getElementById("detailsOldPrice");


  if (data.oldPrice) {

    oldPriceEl.textContent =
      data.oldPrice + " EGP";

    oldPriceEl.style.display = "inline";

  } else {

    oldPriceEl.style.display = "none";

  }


  const badgeEl =
    document.getElementById("detailsBadge");


  if (data.badge) {

    badgeEl.textContent = data.badge;

    badgeEl.style.display = "inline-block";

  } else {

    badgeEl.style.display = "none";

  }


  const paletteBlock =
    document.getElementById(
      "detailsPaletteBlock"
    );


  if (
    data.colors &&
    data.colors.length
  ) {

    paletteBlock.style.display = "";

    document.getElementById(
      "detailsPalette"
    ).innerHTML = data.colors
      .map(
        (c) => `
          <div class="swatch">
            <div
              class="chip"
              style="background:${escapeHTML(c.hex)}"
            ></div>

            <span class="hex">
              ${escapeHTML(c.name)}
              <br>
              ${escapeHTML(c.hex)}
            </span>
          </div>
        `
      )
      .join("");

  } else {

    paletteBlock.style.display = "none";

  }


  const favBtn =
    document.getElementById(
      "detailsFavorite"
    );


  const inWishlist =
    wishlist.some(
      (item) => item.id === id
    );


  favBtn.classList.toggle(
    "active",
    inWishlist
  );


  favBtn.textContent =
    inWishlist ? "♥" : "♡";


  document
    .getElementById("detailsModal")
    .classList.add("open");
}


function closeDetails() {

  document
    .getElementById("detailsModal")
    .classList.remove("open");

  currentDetailsId = null;
}


/* ============================================================
   CART FROM DETAILS
   ============================================================ */

function addToCartFromDetails() {

  if (!currentDetailsId) return;


  const card =
    document.querySelector(
      `.product-card[data-id="${currentDetailsId}"]`
    );


  if (!card) return;


  const btn =
    card.querySelector(".add-cart");


  addToCart(btn);
}


/* ============================================================
   WISHLIST FROM DETAILS
   ============================================================ */

function toggleWishlistFromDetails() {

  if (!currentDetailsId) return;


  const card =
    document.querySelector(
      `.product-card[data-id="${currentDetailsId}"]`
    );


  if (!card) return;


  const btn =
    card.querySelector(".favorite");


  toggleWishlist(btn);


  const favBtn =
    document.getElementById(
      "detailsFavorite"
    );


  const inWishlist =
    wishlist.some(
      (item) =>
        item.id === currentDetailsId
    );


  favBtn.classList.toggle(
    "active",
    inWishlist
  );


  favBtn.textContent =
    inWishlist ? "♥" : "♡";
}


/* ============================================================
   DELETE PRODUCT
   ============================================================ */

async function deleteProduct(id) {

  if (
    !confirm(
      "Remove this painting from the gallery? This can't be undone."
    )
  ) {
    return;
  }


  const isLocalOnly =
    id.startsWith("local-") ||
    defaultProducts.some(
      (p) => p.id === id
    );


  if (!isLocalOnly) {

    try {

      const response =
        await fetch(
          `${API_BASE}/api/products/${id}`,
          {
            method: "DELETE"
          }
        );


      if (
        !response.ok &&
        response.status !== 404
      ) {
        throw new Error(
          `Server responded with ${response.status}`
        );
      }


    } catch (error) {

      console.error(
        "Delete failed:",
        error
      );


      showToast(
        "Could not reach the server"
      );

    }
  }


  products =
    products.filter(
      (p) => p.id !== id
    );


  wishlist.splice(
    0,
    wishlist.length,
    ...wishlist.filter(
      (item) => item.id !== id
    )
  );


  cart.splice(
    0,
    cart.length,
    ...cart.filter(
      (item) => item.id !== id
    )
  );


  if (currentDetailsId === id) {
    closeDetails();
  }


  renderProducts();

  renderPanel("wishlist");

  renderPanel("cart");

  showToast(
    "Painting removed"
  );
}


function deleteProductFromDetails() {

  if (!currentDetailsId) return;

  deleteProduct(
    currentDetailsId
  );
}


/* ============================================================
   WISHLIST
   ============================================================ */

function toggleWishlist(btn) {

  const product =
    getProductData(btn);


  const index =
    wishlist.findIndex(
      (item) =>
        item.id === product.id
    );


  if (index === -1) {

    wishlist.push(product);

    btn.classList.add("active");

    btn.textContent = "♥";

    showToast(
      "Added to wishlist"
    );

  } else {

    wishlist.splice(index, 1);

    btn.classList.remove("active");

    btn.textContent = "♡";

    showToast(
      "Removed from wishlist"
    );
  }


  renderPanel("wishlist");
}


function removeFromWishlist(id) {

  const index =
    wishlist.findIndex(
      (item) =>
        item.id === id
    );


  if (index !== -1) {
    wishlist.splice(index, 1);
  }


  const card =
    document.querySelector(
      `.product-card[data-id="${id}"]`
    );


  if (card) {

    const heart =
      card.querySelector(".favorite");

    heart.classList.remove("active");

    heart.textContent = "♡";

  }


  renderPanel("wishlist");
}


/* ============================================================
   CART
   ============================================================ */

function addToCart(btn) {

  const product =
    getProductData(btn);


  const existing =
    cart.find(
      (item) =>
        item.id === product.id
    );


  if (existing) {

    existing.qty++;

  } else {

    cart.push({
      ...product,
      qty: 1
    });

  }


  showToast(
    "Added to cart"
  );


  renderPanel("cart");
}


function removeFromCart(id) {

  const index =
    cart.findIndex(
      (item) =>
        item.id === id
    );


  if (index !== -1) {
    cart.splice(index, 1);
  }


  renderPanel("cart");
}


/* ============================================================
   PANELS
   ============================================================ */

function renderPanel(type) {

  const data =
    type === "wishlist"
      ? wishlist
      : cart;


  const list =
    document.getElementById(
      type + "List"
    );


  const badge =
    document.getElementById(
      type + "Count"
    );


  const panelCount =
    document.getElementById(
      type + "PanelCount"
    );


  const icon =
    document.getElementById(
      type + "Btn"
    );


  const totalCount =
    type === "cart"
      ? cart.reduce(
          (sum, item) =>
            sum + item.qty,
          0
        )
      : data.length;


  badge.textContent =
    totalCount;


  badge.style.display =
    totalCount > 0
      ? "flex"
      : "none";


  panelCount.textContent =
    totalCount +
    (totalCount === 1
      ? " item"
      : " items");


  icon.classList.toggle(
    "filled",
    totalCount > 0
  );


  if (data.length === 0) {

    list.innerHTML =
      `<div class="panel-empty">
        ${
          type === "wishlist"
            ? "Your wishlist is empty."
            : "Your cart is empty."
        }
      </div>`;

    return;
  }


  list.innerHTML =
    data
      .map(
        (item) => `
          <div class="panel-item">

            <div class="thumb">
              ${
                item.image
                  ? `<img
                       src="${escapeHTML(item.image)}"
                       alt=""
                     >`
                  : escapeHTML(
                      item.emoji || "🎨"
                    )
              }
            </div>

            <div class="info">

              <h5>
                ${escapeHTML(item.name)}
                ${
                  type === "cart" &&
                  item.qty > 1
                    ? ` × ${item.qty}`
                    : ""
                }
              </h5>

              <p>
                ${escapeHTML(item.price)} EGP
              </p>

            </div>

            <button
              class="remove"
              aria-label="Remove"
              onclick="removeFrom${
                type === "wishlist"
                  ? "Wishlist"
                  : "Cart"
              }('${item.id}')"
            >
              ×
            </button>

          </div>
        `
      )
      .join("");
}


/* ============================================================
   TOGGLE PANELS
   ============================================================ */

function togglePanel(type) {

  const panel =
    document.getElementById(
      type + "Panel"
    );


  const otherType =
    type === "wishlist"
      ? "cart"
      : "wishlist";


  const otherPanel =
    document.getElementById(
      otherType + "Panel"
    );


  otherPanel.classList.remove(
    "open"
  );


  panel.classList.toggle(
    "open"
  );
}


document.addEventListener(
  "click",
  (e) => {

    const withinWishlist =
      e.target.closest(
        "#wishlistPanel, #wishlistBtn"
      );


    const withinCart =
      e.target.closest(
        "#cartPanel, #cartBtn"
      );


    if (!withinWishlist) {

      document
        .getElementById(
          "wishlistPanel"
        )
        .classList.remove("open");

    }


    if (!withinCart) {

      document
        .getElementById(
          "cartPanel"
        )
        .classList.remove("open");

    }

  }
);


/* ============================================================
   LOGIN
   ============================================================ */

function openLogin() {

  document
    .getElementById("loginModal")
    .classList.add("open");
}


function closeLogin() {

  document
    .getElementById("loginModal")
    .classList.remove("open");
}


function login(e) {

  e.preventDefault();

  showToast(
    "Signed in successfully"
  );

  closeLogin();
}


/* ============================================================
   ADD PAINTING MODAL
   ============================================================ */

function openAddModal() {

  document
    .getElementById("addModal")
    .classList.add("open");
}


function closeAddModal() {

  document
    .getElementById("addModal")
    .classList.remove("open");


  document
    .getElementById("addFormError")
    .classList.remove("show");
}


function showFormError(message) {

  const el =
    document.getElementById(
      "addFormError"
    );


  el.textContent = message;

  el.classList.add("show");
}


function resetAddForm() {

  document
    .getElementById("addForm")
    .reset();


  document
    .getElementById("addPreview")
    .src = "";


  document
    .getElementById("addDropZone")
    .classList.remove(
      "has-image"
    );


  document
    .getElementById("addFormError")
    .classList.remove(
      "show"
    );
}


/* ============================================================
   ADD PAINTING FORM
   ============================================================ */

function initAddPaintingForm() {

  const form =
    document.getElementById(
      "addForm"
    );


  const imageInput =
    document.getElementById(
      "addImage"
    );


  const dropZone =
    document.getElementById(
      "addDropZone"
    );


  const preview =
    document.getElementById(
      "addPreview"
    );


  const submitBtn =
    document.getElementById(
      "addSubmitBtn"
    );


  imageInput.addEventListener(
    "change",
    () => {

      const file =
        imageInput.files[0];


      if (!file) return;


      const reader =
        new FileReader();


      reader.onload =
        (e) => {

          preview.src =
            e.target.result;

          dropZone.classList.add(
            "has-image"
          );

        };


      reader.readAsDataURL(
        file
      );
    }
  );


  form.addEventListener(
    "submit",
    async (e) => {

      e.preventDefault();


      document
        .getElementById(
          "addFormError"
        )
        .classList.remove(
          "show"
        );


      const file =
        imageInput.files[0];


      const name =
        document
          .getElementById(
            "addTitle"
          )
          .value
          .trim();


      const category =
        document.getElementById(
          "addCategory"
        ).value;


      const price =
        document
          .getElementById(
            "addPrice"
          )
          .value
          .trim();


      const medium =
        document
          .getElementById(
            "addMedium"
          )
          .value
          .trim();


      const dimensions =
        document
          .getElementById(
            "addDimensions"
          )
          .value
          .trim();


      const description =
        document
          .getElementById(
            "addDescription"
          )
          .value
          .trim();


      if (!file) {

        showFormError(
          "Please choose a photo of the painting."
        );

        return;
      }


      if (!name || !price) {

        showFormError(
          "Please fill in at least the title and the price."
        );

        return;
      }


      const formData =
        new FormData();


      formData.append(
        "image",
        file
      );


      formData.append(
        "name",
        name
      );


      formData.append(
        "category",
        category
      );


      formData.append(
        "price",
        price
      );


      formData.append(
        "medium",
        medium
      );


      formData.append(
        "dimensions",
        dimensions
      );


      formData.append(
        "description",
        description
      );


      submitBtn.disabled = true;

      submitBtn.textContent =
        "Publishing…";


      try {

        const response =
          await fetch(
            `${API_BASE}/api/products`,
            {
              method: "POST",
              body: formData
            }
          );


        if (!response.ok) {

          const errBody =
            await response
              .json()
              .catch(
                () => ({})
              );


          throw new Error(
            errBody.message ||
              `Server responded with ${response.status}`
          );
        }


        const created =
          await response.json();


        const newProduct =
          normalizeProduct(
            created
          );


        products.push(
          newProduct
        );


        renderProducts();


        closeAddModal();

        resetAddForm();


        showToast(
          "Painting published!"
        );


        document
          .getElementById(
            "paintings"
          )
          .scrollIntoView({
            behavior: "smooth"
          });


        setTimeout(
          () =>
            openDetails(
              newProduct.id
            ),
          350
        );


      } catch (error) {

        console.error(
          "Upload failed:",
          error
        );


        showFormError(
          "Could not reach the server. Make sure your backend is running and Cloudinary is configured correctly."
        );

      } finally {

        submitBtn.disabled =
          false;

        submitBtn.textContent =
          "Publish Painting";

      }

    }
  );


  document
    .getElementById(
      "addModal"
    )
    .addEventListener(
      "click",
      (e) => {

        if (
          e.target.id ===
          "addModal"
        ) {

          closeAddModal();

        }

      }
    );
}


/* ============================================================
   FILTER / SEARCH
   ============================================================ */

function scrollToPaintings() {

  document
    .getElementById(
      "paintings"
    )
    .scrollIntoView({
      behavior: "smooth"
    });
}


function filterProducts(
  category,
  btn
) {

  if (btn) {

    document
      .querySelectorAll(
        ".cat-btn"
      )
      .forEach(
        (b) =>
          b.classList.remove(
            "active"
          )
      );


    btn.classList.add(
      "active"
    );

  } else {

    document
      .querySelectorAll(
        ".cat-btn"
      )
      .forEach(
        (b) =>
          b.classList.remove(
            "active"
          )
      );


    const allBtn =
      document.querySelector(
        '.cat-btn[data-filter="all"]'
      );


    if (allBtn) {

      allBtn.classList.add(
        "active"
      );

    }
  }


  applyActiveFilter();


  document
    .getElementById(
      "paintings"
    )
    .scrollIntoView({
      behavior: "smooth"
    });
}


function searchProducts() {

  const query =
    document
      .getElementById(
        "searchInput"
      )
      .value
      .trim()
      .toLowerCase();


  document
    .querySelectorAll(
      ".product-card"
    )
    .forEach(
      (card) => {

        const title =
          card
            .querySelector("h3")
            .textContent
            .toLowerCase();


        card.style.display =
          title.includes(query)
            ? ""
            : "none";

      }
    );
}


/* ============================================================
   INITIALIZATION
   ============================================================ */

document.addEventListener(
  "DOMContentLoaded",
  () => {

    loadProducts();

    renderPanel(
      "wishlist"
    );

    renderPanel(
      "cart"
    );

    initAddPaintingForm();


    document
      .getElementById(
        "searchInput"
      )
      .addEventListener(
        "keydown",
        (e) => {

          if (
            e.key === "Enter"
          ) {
            searchProducts();
          }

        }
      );


    document
      .getElementById(
        "loginModal"
      )
      .addEventListener(
        "click",
        (e) => {

          if (
            e.target.id ===
            "loginModal"
          ) {
            closeLogin();
          }

        }
      );


    document
      .getElementById(
        "detailsModal"
      )
      .addEventListener(
        "click",
        (e) => {

          if (
            e.target.id ===
            "detailsModal"
          ) {
            closeDetails();
          }

        }
      );


    document.addEventListener(
      "keydown",
      (e) => {

        if (
          e.key === "Escape"
        ) {

          closeLogin();

          closeDetails();

          closeAddModal();

        }

      }
    );

  }
);