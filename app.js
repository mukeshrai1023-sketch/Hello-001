'use strict';

// ─── Constants ────────────────────────────────────────────────────────────────
const CARDS = ['ICICI', 'SBI', 'IndusInd', 'Axis', 'ODICICI'];
const STORAGE_KEY = 'cc_transactions';

const CARD_CLASS = {
  ICICI:    'icici',
  SBI:      'sbi',
  IndusInd: 'indusind',
  Axis:     'axis',
  ODICICI:  'odicici',
};

const CAT_ICONS = {
  'Food & Dining': '🍽️',
  'Shopping':      '🛍️',
  'Travel':        '✈️',
  'Fuel':          '⛽',
  'Entertainment': '🎬',
  'Healthcare':    '🏥',
  'Utilities':     '💡',
  'Groceries':     '🛒',
  'Education':     '📚',
  'Other':         '📌',
};

const CHART_PALETTE = ['#f96b1b', '#005b99', '#1a6b3c', '#8b1a1a', '#7c3aed'];
const CAT_PALETTE   = [
  '#6366f1','#f59e0b','#10b981','#ef4444','#3b82f6',
  '#ec4899','#14b8a6','#f97316','#8b5cf6','#64748b',
];

// ─── State ────────────────────────────────────────────────────────────────────
let transactions = [];
let deleteTarget = null;
let cardChart    = null;
let catChart     = null;

// ─── Persistence ──────────────────────────────────────────────────────────────
function load() {
  try {
    transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    transactions = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatINR(n) {
  return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = `toast show ${type}`;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.className = 'toast'; }, 2800);
}

// ─── Card Tiles ───────────────────────────────────────────────────────────────
function renderCardTiles() {
  const grid = document.getElementById('cards-grid');
  grid.innerHTML = '';

  const totals = {};
  const counts = {};
  CARDS.forEach(c => { totals[c] = 0; counts[c] = 0; });
  transactions.forEach(t => { totals[t.card] += t.amount; counts[t.card]++; });

  CARDS.forEach(card => {
    const cls  = CARD_CLASS[card];
    const tile = document.createElement('div');
    tile.className = `card-tile ${cls}`;
    tile.innerHTML = `
      <div class="card-bank">${card}</div>
      <div class="card-spent">${formatINR(totals[card])}</div>
      <div class="card-label">Total Spent</div>
      <div class="card-txns">${counts[card]} transaction${counts[card] !== 1 ? 's' : ''}</div>
    `;
    grid.appendChild(tile);
  });
}

// ─── Charts ───────────────────────────────────────────────────────────────────
function renderCharts() {
  // --- Spending by card ---
  const cardTotals = {};
  CARDS.forEach(c => { cardTotals[c] = 0; });
  transactions.forEach(t => { cardTotals[t.card] += t.amount; });

  if (cardChart) cardChart.destroy();
  const ctx1 = document.getElementById('cardChart').getContext('2d');
  cardChart = new Chart(ctx1, {
    type: 'doughnut',
    data: {
      labels: CARDS,
      datasets: [{
        data:            CARDS.map(c => cardTotals[c]),
        backgroundColor: CHART_PALETTE,
        borderWidth:     2,
        borderColor:     '#fff',
        hoverOffset:     6,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { padding: 14, font: { size: 12 } } },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${formatINR(ctx.parsed)}`,
          },
        },
      },
    },
  });

  // --- Spending by category ---
  const catTotals = {};
  transactions.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });
  const cats   = Object.keys(catTotals);
  const catAmt = cats.map(c => catTotals[c]);

  if (catChart) catChart.destroy();
  const ctx2 = document.getElementById('categoryChart').getContext('2d');
  catChart = new Chart(ctx2, {
    type: 'bar',
    data: {
      labels: cats.map(c => (CAT_ICONS[c] ? CAT_ICONS[c] + ' ' : '') + c),
      datasets: [{
        label:           'Amount (₹)',
        data:            catAmt,
        backgroundColor: CAT_PALETTE.slice(0, cats.length),
        borderRadius:    6,
        borderSkipped:   false,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${formatINR(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: v => '₹' + Number(v).toLocaleString('en-IN'),
          },
          grid: { color: '#f0f4f8' },
        },
        x: { grid: { display: false } },
      },
    },
  });
}

// ─── Table ────────────────────────────────────────────────────────────────────
function getFiltered() {
  const fc = document.getElementById('filter-card').value;
  const ff = document.getElementById('filter-category').value;
  const fm = document.getElementById('filter-month').value; // "YYYY-MM"

  return transactions.filter(t => {
    if (fc !== 'all' && t.card !== fc)            return false;
    if (ff !== 'all' && t.category !== ff)        return false;
    if (fm && !t.date.startsWith(fm))             return false;
    return true;
  });
}

function renderTable() {
  const filtered = getFiltered();
  const tbody    = document.getElementById('txn-tbody');
  const emptyMsg = document.getElementById('empty-msg');
  const count    = document.getElementById('txn-count');
  const totalEl  = document.getElementById('filtered-total');

  tbody.innerHTML = '';

  if (filtered.length === 0) {
    emptyMsg.style.display = 'block';
    count.textContent      = '0 transactions';
    totalEl.textContent    = '₹0.00';
    return;
  }

  emptyMsg.style.display = 'none';
  let total = 0;

  // Sort newest first
  const sorted = [...filtered].sort((a, b) => (a.date < b.date ? 1 : -1));

  sorted.forEach((t, i) => {
    total += t.amount;
    const cls  = CARD_CLASS[t.card];
    const icon = CAT_ICONS[t.category] || '';
    const tr   = document.createElement('tr');
    tr.dataset.id = t.id;
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${formatDate(t.date)}</td>
      <td><span class="badge badge-${cls}">${t.card}</span></td>
      <td><span class="cat-badge">${icon} ${t.category}</span></td>
      <td>${t.description || '—'}</td>
      <td class="amount">${formatINR(t.amount)}</td>
      <td><button class="btn-icon del-btn" data-id="${t.id}" title="Delete">&#128465;</button></td>
    `;
    tbody.appendChild(tr);
  });

  count.textContent   = `${filtered.length} transaction${filtered.length !== 1 ? 's' : ''}`;
  totalEl.textContent = formatINR(total);
}

function renderAll() {
  renderCardTiles();
  renderCharts();
  renderTable();
}

// ─── Add Transaction ──────────────────────────────────────────────────────────
document.getElementById('txn-form').addEventListener('submit', e => {
  e.preventDefault();
  const card     = document.getElementById('txn-card').value;
  const amount   = parseFloat(document.getElementById('txn-amount').value);
  const date     = document.getElementById('txn-date').value;
  const category = document.getElementById('txn-category').value;
  const desc     = document.getElementById('txn-desc').value.trim();

  if (!card || !amount || !date || !category) {
    showToast('Please fill all required fields.', 'error');
    return;
  }

  transactions.push({ id: uid(), card, amount, date, category, description: desc });
  save();
  renderAll();
  showToast(`Added ₹${amount.toLocaleString('en-IN')} on ${card}`, 'success');
  e.target.reset();

  // Reset date to today
  document.getElementById('txn-date').value = todayISO();
});

// ─── Delete ───────────────────────────────────────────────────────────────────
document.getElementById('txn-tbody').addEventListener('click', e => {
  const btn = e.target.closest('.del-btn');
  if (!btn) return;
  deleteTarget = btn.dataset.id;
  document.getElementById('modal-overlay').classList.add('active');
});

document.getElementById('modal-cancel').addEventListener('click', () => {
  deleteTarget = null;
  document.getElementById('modal-overlay').classList.remove('active');
});

document.getElementById('modal-confirm').addEventListener('click', () => {
  if (deleteTarget) {
    transactions = transactions.filter(t => t.id !== deleteTarget);
    save();
    renderAll();
    showToast('Transaction deleted.', 'error');
    deleteTarget = null;
  }
  document.getElementById('modal-overlay').classList.remove('active');
});

// Close modal on overlay click
document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) {
    deleteTarget = null;
    document.getElementById('modal-overlay').classList.remove('active');
  }
});

// ─── Filters ──────────────────────────────────────────────────────────────────
['filter-card', 'filter-category', 'filter-month'].forEach(id => {
  document.getElementById(id).addEventListener('change', renderTable);
});

document.getElementById('clear-filters').addEventListener('click', () => {
  document.getElementById('filter-card').value     = 'all';
  document.getElementById('filter-category').value = 'all';
  document.getElementById('filter-month').value    = '';
  renderTable();
});

// ─── Clear All ────────────────────────────────────────────────────────────────
document.getElementById('clear-all-btn').addEventListener('click', () => {
  if (transactions.length === 0) { showToast('No transactions to clear.', 'error'); return; }
  if (!confirm('Delete ALL transactions? This cannot be undone.')) return;
  transactions = [];
  save();
  renderAll();
  showToast('All transactions cleared.', 'error');
});

// ─── Init ─────────────────────────────────────────────────────────────────────
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function init() {
  load();
  document.getElementById('txn-date').value = todayISO();

  // Seed demo data if empty
  if (transactions.length === 0) {
    const demo = [
      { id: uid(), card: 'ICICI',    amount: 2450,  date: '2026-04-10', category: 'Food & Dining',  description: 'Swiggy Order' },
      { id: uid(), card: 'SBI',      amount: 8900,  date: '2026-04-09', category: 'Shopping',       description: 'Amazon Purchase' },
      { id: uid(), card: 'IndusInd', amount: 3200,  date: '2026-04-08', category: 'Fuel',           description: 'HP Petrol' },
      { id: uid(), card: 'Axis',     amount: 15000, date: '2026-04-07', category: 'Travel',         description: 'IndiGo Ticket' },
      { id: uid(), card: 'ODICICI',  amount: 5500,  date: '2026-04-06', category: 'Entertainment',  description: 'BookMyShow' },
      { id: uid(), card: 'ICICI',    amount: 1200,  date: '2026-04-05', category: 'Groceries',      description: 'BigBasket' },
      { id: uid(), card: 'SBI',      amount: 6800,  date: '2026-04-04', category: 'Healthcare',     description: 'Apollo Pharmacy' },
      { id: uid(), card: 'Axis',     amount: 9500,  date: '2026-04-03', category: 'Shopping',       description: 'Myntra Sale' },
    ];
    transactions = demo;
    save();
  }

  renderAll();
}

init();
