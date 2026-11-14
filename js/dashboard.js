/* ===== dashboard.js: smart overview for the admin ===== */

const user = currentUser();
const ACTIVE = ["Pending", "Printing", "Packed"];

// Same colours as the status badges
const STATUS_COLORS = {
  Pending: "#6b7080", Printing: "#f5a84b", Packed: "#5aa9f0",
  Shipped: "#b48af0", Delivered: "#4cc38a", Cancelled: "#f06a6a"
};

// ---------- Numbers used across the page ----------
// Cancelled orders do not count as sales
const liveOrders = orders.filter(function (o) { return o.status !== "Cancelled"; });
const totalRevenue = liveOrders.reduce(function (sum, o) { return sum + o.price; }, 0);
const avgOrder = liveOrders.length ? Math.round(totalRevenue / liveOrders.length) : 0;

const countBy = {};
statusList.concat(["Cancelled"]).forEach(function (s) {
  countBy[s] = orders.filter(function (o) { return o.status === s; }).length;
});

const overdueCount = orders.filter(function (o) { return isOverdue(o); }).length;
const lowItems = materials.filter(function (m) { return m.stock <= m.reorder; });

// Materials sorted by how close they are to the reorder level
const byUrgency = materials.slice().sort(function (a, b) {
  return a.stock / a.reorder - b.stock / b.reorder;
});

// ---------- Count-up animation ----------
function countUp(el, target, prefix) {
  prefix = prefix || "";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = prefix + Math.round(target).toLocaleString();
    return;
  }
  const start = performance.now();
  const duration = 900;
  function step(now) {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = prefix + Math.round(target * eased).toLocaleString();
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ---------- Greeting and daily summary ----------
const hour = new Date().getHours();
const partOfDay = hour < 12 ? "morning" : (hour < 18 ? "afternoon" : "evening");

document.getElementById("dashDate").textContent = new Date().toLocaleDateString("en-GB", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});
document.getElementById("greeting").textContent = "Good " + partOfDay + (user ? ", " + user.name : "");

const todo = [];
if (countBy.Pending > 0) todo.push(countBy.Pending + " order(s) waiting for approval");
if (overdueCount > 0) todo.push(overdueCount + " overdue");
if (lowItems.length > 0) todo.push(lowItems.length + " item(s) low on stock");

document.getElementById("summaryLine").textContent = todo.length
  ? "Today: " + todo.join(", ") + "."
  : "All caught up. Nothing needs your attention right now.";

// ---------- KPI cards ----------
countUp(document.getElementById("statOrders"), liveOrders.length);
countUp(document.getElementById("statPrinting"), countBy.Printing);
countUp(document.getElementById("statRevenue"), totalRevenue, "RM ");
countUp(document.getElementById("statLow"), lowItems.length);

document.getElementById("subOrders").textContent = countBy.Pending > 0
  ? countBy.Pending + " waiting for approval"
  : "All orders approved";
document.getElementById("subPrinting").textContent = countBy.Packed + " packed, ready to ship";
document.getElementById("subRevenue").textContent = "Average order RM " + avgOrder.toLocaleString();
document.getElementById("subLow").textContent = lowItems.length > 0
  ? "Closest: " + byUrgency[0].item
  : "Everything is well stocked";

// ---------- Production pipeline ----------
document.getElementById("pipeline").innerHTML = statusList
  .filter(function (s) { return countBy[s] > 0; })
  .map(function (s) {
    const showNumber = countBy[s] / liveOrders.length >= 0.07;
    return '<div class="pipe-seg pipe-' + s.toLowerCase() + '" style="flex:' + countBy[s] + '" title="' + s + ': ' + countBy[s] + '">' +
      (showNumber ? countBy[s] : "") + '</div>';
  }).join("");

document.getElementById("pipelineLegend").innerHTML = statusList.map(function (s) {
  return '<span><i style="background:' + STATUS_COLORS[s] + '"></i>' + s + ' ' + countBy[s] + '</span>';
}).join("");

// ---------- Workload: pieces due per period ----------
const bucketLabels = ["Overdue", "This week", "Next week", "In 2 weeks", "In 3 weeks", "Later"];
const bucketQty = [0, 0, 0, 0, 0, 0];

orders.filter(function (o) { return ACTIVE.includes(o.status); }).forEach(function (o) {
  const d = daysUntil(o.deadline);
  const i = d < 0 ? 0 : (d <= 6 ? 1 : (d <= 13 ? 2 : (d <= 20 ? 3 : (d <= 27 ? 4 : 5))));
  bucketQty[i] += o.qty;
});

// ---------- Smart insights ----------
const soldByProduct = {};
liveOrders.forEach(function (o) {
  soldByProduct[o.product] = (soldByProduct[o.product] || 0) + o.qty;
});
const bestProduct = Object.keys(soldByProduct).sort(function (a, b) {
  return soldByProduct[b] - soldByProduct[a];
})[0];

const biggest = liveOrders.slice().sort(function (a, b) { return b.price - a.price; })[0];
const busiestIndex = bucketQty.indexOf(Math.max.apply(null, bucketQty));

const insights = [];
if (bestProduct) insights.push(["Best seller", bestProduct + " \u00B7 " + soldByProduct[bestProduct] + " pcs"]);
if (biggest) insights.push(["Biggest order", biggest.id + " \u00B7 RM " + biggest.price.toLocaleString()]);
if (Math.max.apply(null, bucketQty) > 0) {
  insights.push(["Busiest period", bucketLabels[busiestIndex] + " \u00B7 " + bucketQty[busiestIndex] + " pcs"]);
}

document.getElementById("insights").innerHTML = insights.map(function (i) {
  return '<div class="insight"><span>' + i[0] + '</span>' + i[1] + '</div>';
}).join("");

// ---------- Chart defaults (dark theme) ----------
Chart.defaults.color = "#9aa0ae";
Chart.defaults.font.family = "Inter, sans-serif";
Chart.defaults.borderColor = "#232733";

// ---------- Chart 1: orders by status (doughnut with total in the centre) ----------
const chartLabels = statusList.concat(["Cancelled"]);

// Draws the total number of orders in the middle of the doughnut
const centerText = {
  id: "centerText",
  afterDraw: function (chart) {
    const arc = chart.getDatasetMeta(0).data[0];
    if (!arc) return;
    const ctx = chart.ctx;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 28px Inter, sans-serif";
    ctx.fillText(orders.length, arc.x, arc.y - 6);
    ctx.fillStyle = "#9aa0ae";
    ctx.font = "12px Inter, sans-serif";
    ctx.fillText("orders", arc.x, arc.y + 16);
    ctx.restore();
  }
};

new Chart(document.getElementById("statusChart"), {
  type: "doughnut",
  data: {
    labels: chartLabels,
    datasets: [{
      data: chartLabels.map(function (s) { return countBy[s]; }),
      backgroundColor: chartLabels.map(function (s) { return STATUS_COLORS[s]; }),
      borderColor: "#12151c",
      borderWidth: 3
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "66%",
    plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 12 } } }
  },
  plugins: [centerText]
});

// ---------- Chart 2: revenue by product (bar) ----------
const productTypes = [...new Set(liveOrders.map(function (o) { return o.product; }))];
const revenueByProduct = productTypes.map(function (p) {
  return liveOrders
    .filter(function (o) { return o.product === p; })
    .reduce(function (sum, o) { return sum + o.price; }, 0);
});

new Chart(document.getElementById("productChart"), {
  type: "bar",
  data: {
    labels: productTypes,
    datasets: [{
      label: "Revenue (RM)",
      data: revenueByProduct,
      backgroundColor: "rgba(255, 255, 255, 0.85)",
      borderRadius: 6
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true },
      x: { grid: { display: false } }
    }
  }
});

// ---------- Chart 3: workload, pieces due per period (bar) ----------
new Chart(document.getElementById("workloadChart"), {
  type: "bar",
  data: {
    labels: bucketLabels,
    datasets: [{
      label: "Pieces due",
      data: bucketQty,
      backgroundColor: ["#f06a6a", "#f5a84b", "#5aa9f0", "#b48af0", "#6b7080", "#6b7080"],
      borderRadius: 6
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 } },
      x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: false, font: { size: 10 } } }
    }
  }
});

// ---------- Needs attention list ----------
// Orders still being made, closest deadline first (overdue ones come first)
const openOrders = orders
  .filter(function (o) { return ACTIVE.includes(o.status); })
  .sort(function (a, b) { return daysUntil(a.deadline) - daysUntil(b.deadline); })
  .slice(0, 5);

document.getElementById("attentionList").innerHTML = openOrders.length === 0
  ? '<p class="text-muted-custom small mb-0">Nothing needs attention right now.</p>'
  : openOrders.map(function (o) {
      const days = daysUntil(o.deadline);

      let label, cls;
      if (days < 0) { label = "Overdue by " + Math.abs(days) + " day(s)"; cls = "urgent-red"; }
      else if (days === 0) { label = "Due today"; cls = "urgent-red"; }
      else if (days <= 3) { label = "Due in " + days + " day(s)"; cls = "urgent-red"; }
      else if (days <= 7) { label = "Due in " + days + " day(s)"; cls = "urgent-orange"; }
      else { label = "Due in " + days + " day(s)"; cls = "urgent-green"; }

      return '<div class="attention-row">' +
        '<div><strong>' + o.id + '</strong> <span class="text-muted-custom">' + escapeHtml(o.customer) + ' &middot; ' + o.product + '</span></div>' +
        '<span class="status-badge ' + cls + '">' + label + '</span>' +
        '</div>';
    }).join("");

// ---------- Stock watch ----------
document.getElementById("stockWatch").innerHTML = byUrgency.slice(0, 5).map(function (m) {
  const percent = Math.min(100, Math.round((m.stock / m.reorder) * 100));
  const low = m.stock <= m.reorder;
  return '<div class="watch-row">' +
    '<div class="d-flex justify-content-between"><span>' + escapeHtml(m.item) + '</span>' +
    '<span class="text-muted-custom small">' + m.stock + ' of ' + m.reorder + '</span></div>' +
    '<div class="stock-bar ' + (low ? "low" : "") + '"><span style="width:' + percent + '%"></span></div>' +
    '</div>';
}).join("");

// ---------- Reset demo data ----------
document.getElementById("resetDemo").addEventListener("click", function () {
  if (confirm("Reset all demo data? New orders, status changes, stock changes, archives, added materials and suppliers, and registered customers will be removed.")) {
    resetDemoData();
    window.location.reload();
  }
});