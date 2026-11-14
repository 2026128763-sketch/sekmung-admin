/* ===== materials.js: materials and suppliers (view, filter, add, restock, correct) ===== */

const CATEGORIES = ["Blanks", "Ink", "Labels", "Packaging"];

const tbody = document.getElementById("materialsBody");
const supplierBody = document.getElementById("suppliersBody");
const searchBox = document.getElementById("searchBox");
const chipRow = document.getElementById("chipRow");
const resultCount = document.getElementById("resultCount");
const toast = document.getElementById("stockToast");
const logBox = document.getElementById("stockLogList");

// Current quick filters
let levelValue = "All";      // All, Low or OK
let categoryValue = "All";   // All or one category

// ---------- Dropdowns in the add-material form ----------
CATEGORIES.forEach(function (c) {
  document.getElementById("mCategory").innerHTML += '<option>' + c + '</option>';
});

function fillSupplierSelect() {
  document.getElementById("mSupplier").innerHTML = suppliers.map(function (s) {
    return '<option>' + escapeHtml(s.name) + '</option>';
  }).join("");
}

// ---------- Small helpers ----------
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.remove("d-none");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.classList.add("d-none"); }, 4500);
}

function showBox(id, message) {
  const box = document.getElementById(id);
  box.textContent = message;
  box.classList.remove("d-none");
}

function hideBox(id) {
  document.getElementById(id).classList.add("d-none");
}

// Ink is counted in bottles, everything else in pieces
function unitOf(m) {
  return m.category === "Ink" ? "bottles" : "pcs";
}

// Low stock when stock is at or below the reorder level
function isLow(m) {
  return m.stock <= m.reorder;
}

// ---------- Summary cards ----------
function renderSummary() {
  const low = materials.filter(isLow).length;
  const value = materials.reduce(function (sum, m) { return sum + m.stock * m.unitCost; }, 0);

  document.getElementById("statItems").textContent = materials.length;
  document.getElementById("statLowStock").textContent = low;
  document.getElementById("statValue").textContent = "RM " + Math.round(value).toLocaleString();
  document.getElementById("statSuppliers").textContent = suppliers.length;
}

// ---------- Quick filter chips ----------
function chipHtml(group, value, label, active) {
  return '<button type="button" class="chip' + (active ? " active" : "") + '" data-chip="' + group + '" data-value="' + value + '">' + label + '</button>';
}

function renderChips() {
  const lowCount = materials.filter(isLow).length;

  const levelChips =
    chipHtml("level", "All", "All items", levelValue === "All") +
    chipHtml("level", "Low", "Low stock (" + lowCount + ")", levelValue === "Low") +
    chipHtml("level", "OK", "In stock", levelValue === "OK");

  const categoryChips =
    chipHtml("category", "All", "All categories", categoryValue === "All") +
    CATEGORIES.map(function (cat) {
      const count = materials.filter(function (m) { return m.category === cat; }).length;
      return chipHtml("category", cat, cat + " (" + count + ")", categoryValue === cat);
    }).join("");

  chipRow.innerHTML = levelChips + '<span class="chip-sep"></span>' + categoryChips;
}

// ---------- Materials table ----------
function rowHtml(m) {
  const index = materials.indexOf(m);
  const max = maxStock(m);
  const low = isLow(m);

  const badge = low
    ? '<span class="status-badge status-low">Low stock</span>'
    : '<span class="status-badge status-ok">In stock</span>';

  // Bar shows how full the storage limit is
  const percent = Math.min(100, Math.round((m.stock / max) * 100));

  // Items added by the admin can be deleted
  const custom = m.custom ? '<span class="tag-custom">Custom</span>' : "";
  const deleteBtn = m.custom
    ? '<button type="button" class="link-btn ms-1" data-delete-item="' + index + '">Delete item</button>'
    : "";

  return '<tr class="' + (low ? "row-low" : "") + '">' +
    '<td>' + escapeHtml(m.item) + custom + '</td>' +
    '<td>' + m.category + '</td>' +
    '<td>' + escapeHtml(m.supplier) + '</td>' +
    '<td>' + m.stock + ' <span class="text-muted-custom small">/ ' + max + ' ' + unitOf(m) + '</span>' +
      '<div class="stock-bar ' + (low ? "low" : "") + '"><span style="width:' + percent + '%"></span></div></td>' +
    '<td>' + m.reorder + '</td>' +
    '<td>RM ' + m.unitCost.toFixed(2) + '</td>' +
    '<td>' + badge + '</td>' +
    '<td><div class="restock">' +
      '<input type="number" min="1" value="10" class="form-control form-control-sm restock-qty" id="qty-' + index + '">' +
      '<button type="button" class="btn btn-light btn-sm" data-restock="' + index + '">Add</button>' +
      '<button type="button" class="btn btn-outline-light btn-sm" data-remove="' + index + '">Remove</button>' +
      deleteBtn +
    '</div></td>' +
    '</tr>';
}

function renderMaterials() {
  const text = searchBox.value.toLowerCase().trim();

  const filtered = materials.filter(function (m) {
    const matchText =
      m.item.toLowerCase().includes(text) ||
      m.supplier.toLowerCase().includes(text);
    const matchCategory = categoryValue === "All" || m.category === categoryValue;
    const matchLevel = levelValue === "All" || (levelValue === "Low" && isLow(m)) || (levelValue === "OK" && !isLow(m));
    return matchText && matchCategory && matchLevel;
  });

  // Low stock first (most urgent at the top), then everything else in its normal order
  const ordered = filtered.slice().sort(function (a, b) {
    const aLow = isLow(a);
    const bLow = isLow(b);
    if (aLow !== bLow) return aLow ? -1 : 1;
    if (aLow && bLow) return a.stock / a.reorder - b.stock / b.reorder;
    return materials.indexOf(a) - materials.indexOf(b);
  });

  if (ordered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted-custom py-4">No materials found.</td></tr>';
  } else {
    tbody.innerHTML = ordered.map(rowHtml).join("");
  }

  resultCount.textContent = "Showing " + ordered.length + " of " + materials.length + " items";
  renderLog();
}

// Recent stock activity list
function renderLog() {
  const log = getStockLog().slice(0, 8);

  if (log.length === 0) {
    logBox.innerHTML = '<p class="text-muted-custom small mb-0">No activity yet. Restocks, corrections and materials used by orders will appear here.</p>';
    return;
  }

  logBox.innerHTML = log.map(function (e) {
    const cls = e.change > 0 ? "urgent-green" : (e.change < 0 ? "urgent-red" : "urgent-orange");
    const sign = e.change > 0 ? "+" : "";
    return '<div class="attention-row">' +
      '<div><strong>' + escapeHtml(e.item) + '</strong> <span class="text-muted-custom">' + escapeHtml(e.note) + '</span></div>' +
      '<span class="status-badge ' + cls + '">' + sign + e.change + ' &middot; ' + e.date + '</span>' +
      '</div>';
  }).join("");
}

// ---------- Suppliers table ----------
function renderSuppliers() {
  supplierBody.innerHTML = suppliers.map(function (s, index) {
    const used = materials.filter(function (m) { return m.supplier === s.name; }).length;
    const custom = s.custom ? '<span class="tag-custom">Custom</span>' : "";

    // Only suppliers you added, and that no item uses, can be removed
    const remove = s.custom && used === 0
      ? '<button type="button" class="btn btn-outline-danger btn-sm" data-remove-supplier="' + index + '">Remove</button>'
      : '<span class="text-muted-custom small">' + (s.custom ? "In use" : "&mdash;") + '</span>';

    return '<tr>' +
      '<td>' + escapeHtml(s.name) + custom + '</td>' +
      '<td>' + escapeHtml(s.phone) + '</td>' +
      '<td>' + escapeHtml(s.email) + '</td>' +
      '<td>' + used + '</td>' +
      '<td>' + remove + '</td>' +
      '</tr>';
  }).join("");
}

// Refresh everything on the page
function renderAll() {
  renderSummary();
  renderChips();
  renderMaterials();
  renderSuppliers();
}

// ---------- Tabs ----------
document.querySelectorAll(".page-tab").forEach(function (tab) {
  tab.addEventListener("click", function () {
    document.querySelectorAll(".page-tab").forEach(function (t) {
      t.classList.toggle("active", t === tab);
    });
    document.getElementById("panelMaterials").classList.toggle("d-none", tab.dataset.panel !== "panelMaterials");
    document.getElementById("panelSuppliers").classList.toggle("d-none", tab.dataset.panel !== "panelSuppliers");
  });
});

// ---------- Quick filter chips and search ----------
chipRow.addEventListener("click", function (e) {
  const chip = e.target.closest("[data-chip]");
  if (!chip) return;

  if (chip.dataset.chip === "level") levelValue = chip.dataset.value;
  else categoryValue = chip.dataset.value;

  renderChips();
  renderMaterials();
});

searchBox.addEventListener("input", renderMaterials);

// ---------- Table buttons: Add and Remove stock, Delete item ----------
tbody.addEventListener("click", function (e) {
  const d = e.target.dataset;

  // Delete an item you added yourself
  if (d.deleteItem !== undefined) {
    const index = Number(d.deleteItem);
    const m = materials[index];
    if (!m || !m.custom) return;
    if (!confirm("Delete " + m.item + " from the materials list?")) return;

    materials.splice(index, 1);
    saveCustomLists();
    saveStock();
    logStock(m.item, 0, "Item deleted");
    renderAll();
    showToast(m.item + " deleted.");
    return;
  }

  const isAdd = d.restock !== undefined;
  const isRemove = d.remove !== undefined;
  if (!isAdd && !isRemove) return;

  const index = Number(isAdd ? d.restock : d.remove);
  const qty = parseInt(document.getElementById("qty-" + index).value);
  const m = materials[index];

  if (!qty || qty < 1) {
    showToast("Enter a quantity of 1 or more.");
    return;
  }

  if (isAdd) {
    // Stop the stock from going over the storage limit
    const room = maxStock(m) - m.stock;
    if (qty > room) {
      showToast("Over capacity. The limit for " + m.item + " is " + maxStock(m) + ", so you can add up to " + room + ".");
      return;
    }
    m.stock += qty;
    saveStock();
    logStock(m.item, qty, "Restock");
    showToast("Added " + qty + " to " + m.item + ". Stock is now " + m.stock + ".");
  } else {
    // Correction: can't remove more than what is in stock
    if (qty > m.stock) {
      showToast("You can't remove more than the current stock (" + m.stock + ").");
      return;
    }
    const reason = prompt("Reason for removing " + qty + " from " + m.item + "?", "Counting error");
    if (reason === null) return; // cancelled
    m.stock -= qty;
    saveStock();
    logStock(m.item, -qty, "Correction: " + (reason.trim() || "no reason given"));
    showToast("Removed " + qty + " from " + m.item + ". Stock is now " + m.stock + ".");
  }

  renderAll();
});

// ---------- Add material form ----------
const addMaterialCard = document.getElementById("addMaterialCard");

document.getElementById("toggleMaterialForm").addEventListener("click", function () {
  addMaterialCard.classList.toggle("d-none");
  hideBox("materialError");
});

document.getElementById("cancelMaterial").addEventListener("click", function () {
  addMaterialCard.classList.add("d-none");
  document.getElementById("materialForm").reset();
  hideBox("materialError");
});

document.getElementById("materialForm").addEventListener("submit", function (e) {
  e.preventDefault();
  hideBox("materialError");

  const name = document.getElementById("mName").value.trim();
  const category = document.getElementById("mCategory").value;
  const supplier = document.getElementById("mSupplier").value;
  const stock = parseInt(document.getElementById("mStock").value);
  const reorder = parseInt(document.getElementById("mReorder").value);
  const cost = parseFloat(document.getElementById("mCost").value);

  // Validation with clear messages
  if (name.length < 2) { showBox("materialError", "Please enter the item name."); return; }

  const exists = materials.some(function (m) { return m.item.toLowerCase() === name.toLowerCase(); });
  if (exists) { showBox("materialError", "That item already exists. Use a different name."); return; }

  if (!supplier) { showBox("materialError", "Please choose a supplier. Add one on the Suppliers tab first."); return; }
  if (isNaN(reorder) || reorder < 1) { showBox("materialError", "Reorder level must be at least 1."); return; }
  if (isNaN(stock) || stock < 0) { showBox("materialError", "Starting stock cannot be negative."); return; }

  const limit = reorder * 6;
  if (stock > limit) {
    showBox("materialError", "Starting stock is over the storage limit of " + limit + " (6 times the reorder level).");
    return;
  }
  if (isNaN(cost) || cost <= 0) { showBox("materialError", "Unit cost must be more than 0."); return; }

  addMaterial({ item: name, category: category, supplier: supplier, stock: stock, reorder: reorder, unitCost: cost });
  if (stock > 0) logStock(name, stock, "New item added");

  document.getElementById("materialForm").reset();
  addMaterialCard.classList.add("d-none");
  renderAll();
  showToast(name + " added to the materials list.");
});

// ---------- Add supplier form ----------
const addSupplierCard = document.getElementById("addSupplierCard");

document.getElementById("toggleSupplierForm").addEventListener("click", function () {
  addSupplierCard.classList.toggle("d-none");
  hideBox("supplierError");
});

document.getElementById("cancelSupplier").addEventListener("click", function () {
  addSupplierCard.classList.add("d-none");
  document.getElementById("supplierForm").reset();
  hideBox("supplierError");
});

document.getElementById("supplierForm").addEventListener("submit", function (e) {
  e.preventDefault();
  hideBox("supplierError");

  const name = document.getElementById("sName").value.trim();
  const phone = document.getElementById("sPhone").value.trim();
  const email = document.getElementById("sEmail").value.trim().toLowerCase();

  if (name.length < 2) { showBox("supplierError", "Please enter the supplier name."); return; }

  const exists = suppliers.some(function (s) { return s.name.toLowerCase() === name.toLowerCase(); });
  if (exists) { showBox("supplierError", "That supplier is already in the list."); return; }

  if (!/^[0-9+\-\s]{7,15}$/.test(phone)) { showBox("supplierError", "Please enter a valid phone number (digits, spaces and hyphens only)."); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showBox("supplierError", "Please enter a valid email address."); return; }

  addSupplier({ name: name, phone: phone, email: email });

  document.getElementById("supplierForm").reset();
  addSupplierCard.classList.add("d-none");
  fillSupplierSelect();
  renderAll();
  showToast(name + " added to your suppliers.");
});

// ---------- Remove a supplier you added ----------
supplierBody.addEventListener("click", function (e) {
  const idx = e.target.dataset.removeSupplier;
  if (idx === undefined) return;

  const s = suppliers[Number(idx)];
  if (!s || !s.custom) return;

  const used = materials.some(function (m) { return m.supplier === s.name; });
  if (used) { showToast("This supplier is used by some materials, so it can't be removed."); return; }

  if (!confirm("Remove " + s.name + " from your suppliers?")) return;

  suppliers.splice(Number(idx), 1);
  saveCustomLists();
  fillSupplierSelect();
  renderAll();
  showToast(s.name + " removed.");
});

// ---------- Start ----------
fillSupplierSelect();
renderAll();