/* ===== browse.js: public product preview for guests ===== */

const user = currentUser();

const stage = document.getElementById("previewStage");
const infoBox = document.getElementById("productInfo");
const previewTitle = document.getElementById("previewTitle");
const priceEach = document.getElementById("priceEach");
const designInput = document.getElementById("design");
const cardsBox = document.getElementById("productCards");
const swatchBox = document.getElementById("swatches");
const orderBtn = document.getElementById("orderBtn");
const orderNote = document.getElementById("orderNote");

// Current choices
let selectedProduct = "T-shirt";
let selectedColor = "Black";

// The product with the most pieces ordered (cancelled orders don't count)
const soldByProduct = {};
orders.forEach(function (o) {
  if (o.status !== "Cancelled") soldByProduct[o.product] = (soldByProduct[o.product] || 0) + o.qty;
});
const bestSeller = Object.keys(soldByProduct).sort(function (a, b) {
  return soldByProduct[b] - soldByProduct[a];
})[0];

// Build the product picture cards
Object.keys(PRICES).forEach(function (name) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "product-card";
  btn.dataset.product = name;

  const badge = name === bestSeller ? '<span class="best-badge">Best seller</span>' : "";
  btn.innerHTML =
    badge +
    '<div class="product-thumb">' + productSvg(name, "Black", "") + '</div>' +
    '<span>' + name + '</span>' +
    '<small>RM ' + PRICES[name] + '</small>';
  btn.addEventListener("click", function () {
    selectedProduct = name;
    updatePreview();
  });
  cardsBox.appendChild(btn);
});

// Build the colour swatches
Object.keys(COLORS).forEach(function (name) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "swatch";
  btn.dataset.color = name;
  btn.title = name;
  btn.setAttribute("aria-label", name);
  btn.style.background = COLORS[name].hex;
  btn.addEventListener("click", function () {
    selectedColor = name;
    updatePreview();
  });
  swatchBox.appendChild(btn);
});

// Product description panel
function renderInfo() {
  const info = PRODUCT_INFO[selectedProduct];

  const specs = info.specs.map(function (s) {
    return '<li><span>' + s[0] + '</span>' + s[1] + '</li>';
  }).join("");

  const seller = selectedProduct === bestSeller
    ? '<p class="info-seller">Our best seller right now</p>'
    : "";

  infoBox.innerHTML =
    seller +
    '<p class="info-tagline">' + info.tagline + '</p>' +
    '<p class="info-text">' + info.description + '</p>' +
    '<ul class="info-specs">' + specs + '</ul>' +
    '<p class="info-best"><strong>Great for:</strong> ' + info.best + '</p>';
}

// Refresh the picture, the description and the highlighted choices
function updatePreview() {
  stage.innerHTML = productSvg(selectedProduct, selectedColor, designInput.value.trim());
  renderInfo();

  document.querySelectorAll(".product-card").forEach(function (b) {
    b.classList.toggle("active", b.dataset.product === selectedProduct);
  });
  document.querySelectorAll(".swatch").forEach(function (b) {
    b.classList.toggle("active", b.dataset.color === selectedColor);
  });

  previewTitle.textContent = selectedProduct + " \u00B7 " + selectedColor;
  priceEach.textContent = "RM " + PRICES[selectedProduct] + " each";
}

designInput.addEventListener("input", updatePreview);
updatePreview();

// ---------- Order button depends on who is looking ----------
if (user) {
  // Someone is logged in: hide the guest banner
  document.getElementById("guestBanner").classList.add("d-none");
}

if (!user) {
  orderBtn.textContent = "Sign in to order";
} else if (user.role === "customer") {
  orderBtn.textContent = "Continue to order";
  orderNote.textContent = "Your choices will be filled in on the order form.";
} else {
  orderBtn.textContent = "Staff accounts cannot place orders";
  orderBtn.disabled = true;
  orderNote.textContent = "Log in as a customer to place an order.";
}

orderBtn.addEventListener("click", function () {
  // Remember the choices so the order form can fill them in after sign in
  sessionStorage.setItem("guestDraft", JSON.stringify({
    product: selectedProduct,
    color: selectedColor,
    design: designInput.value.trim()
  }));

  window.location.href = user ? "new-order.html" : "index.html?view=customer";
});