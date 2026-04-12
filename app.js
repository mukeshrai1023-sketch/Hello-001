'use strict';

// ── Config ────────────────────────────────────────────────────────────────────
const CARDS = [
  { key: 'ICICI',    cls: 'icici'    },
  { key: 'SBI',      cls: 'sbi'      },
  { key: 'IndusInd', cls: 'indusind' },
  { key: 'Axis',     cls: 'axis'     },
  { key: 'ODICICI',  cls: 'odicici'  },
];

const STORAGE_KEY = 'cc_spendv2';

// ── Storage ───────────────────────────────────────────────────────────────────
// Shape: { ICICI: [ { id, amount, note, date }, … ], SBI: […], … }
function loadData() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && typeof raw === 'object') return raw;
  } catch { /* */ }
  const empty = {};
  CARDS.forEach(c => { empty[c.key] = []; });
  return empty;
}
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function formatINR(n) {
  return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function cardTotal(txns) {
  return txns.reduce((s, t) => s + t.amount, 0);
}
function lastDate(txns) {
  if (!txns.length) return null;
  return txns.map(t => t.date).sort().at(-1);
}

// ── State ─────────────────────────────────────────────────────────────────────
let activeCard = null;

// ── Render tiles ──────────────────────────────────────────────────────────────
function renderTiles() {
  const data  = loadData();
  const grid  = document.getElementById('cards-grid');
  grid.innerHTML = '';

  let grand = 0;
  CARDS.forEach(({ key, cls }) => {
    const txns  = data[key] || [];
    const total = cardTotal(txns);
    grand += total;

    const tile = document.createElement('div');
    tile.className   = `card-tile ${cls}${activeCard === key ? ' active' : ''}`;
    tile.dataset.key = key;
    tile.innerHTML   = `
      <div class="tile-bank">${key}</div>
      <div class="tile-spent">${formatINR(total)}</div>
      <div class="tile-label">Total Spent</div>
      <div class="tile-date">Updated: ${formatDate(lastDate(txns))}</div>
      <div class="tile-count">${txns.length} transaction${txns.length !== 1 ? 's' : ''}</div>
    `;
    tile.addEventListener('click', () => togglePanel(key));
    grid.appendChild(tile);
  });

  document.getElementById('grand-total').textContent = formatINR(grand);
}

// ── Panel ─────────────────────────────────────────────────────────────────────
function togglePanel(key) {
  if (activeCard === key) {
    closePanel();
  } else {
    activeCard = key;
    renderTiles();
    openPanel(key);
  }
}

function openPanel(key) {
  const data  = loadData();
  const txns  = (data[key] || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const panel = document.getElementById('panel');
  const card  = CARDS.find(c => c.key === key);

  document.getElementById('panel-title').textContent = key + ' — Transactions';

  // colour the panel header to match the card
  panel.querySelector('.panel-header').style.borderLeft = `4px solid var(--${card.cls}-accent, #4f46e5)`;

  // Reset form
  document.getElementById('f-amount').value = '';
  document.getElementById('f-note').value   = '';
  document.getElementById('f-date').value   = todayISO();

  // Transaction rows
  const list = document.getElementById('txn-list');
  list.innerHTML = '';

  if (txns.length === 0) {
    list.innerHTML = '<div class="txn-empty">No transactions yet. Add one above.</div>';
  } else {
    txns.forEach(t => {
      const row = document.createElement('div');
      row.className = 'txn-row';
      row.innerHTML = `
        <span class="txn-date">${formatDate(t.date)}</span>
        <span class="txn-note${t.note ? '' : ' empty'}">${t.note || 'No note'}</span>
        <span class="txn-amount">${formatINR(t.amount)}</span>
        <button class="txn-del" data-id="${t.id}" title="Delete">&#10005;</button>
      `;
      list.appendChild(row);
    });
  }

  // Footer
  const total = cardTotal(data[key] || []);
  document.getElementById('panel-count').textContent =
    `${txns.length} transaction${txns.length !== 1 ? 's' : ''}`;
  document.getElementById('panel-total').innerHTML =
    `Total: <strong>${formatINR(total)}</strong>`;

  panel.hidden = false;
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closePanel() {
  activeCard = null;
  document.getElementById('panel').hidden = true;
  renderTiles();
}

// ── Add transaction ───────────────────────────────────────────────────────────
document.getElementById('add-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!activeCard) return;

  const amount = parseFloat(document.getElementById('f-amount').value);
  const note   = document.getElementById('f-note').value.trim();
  const date   = document.getElementById('f-date').value;

  if (!amount || amount <= 0 || !date) return;

  const data = loadData();
  if (!data[activeCard]) data[activeCard] = [];
  data[activeCard].push({ id: uid(), amount, note, date });
  saveData(data);

  renderTiles();
  openPanel(activeCard);
});

// ── Delete transaction ────────────────────────────────────────────────────────
document.getElementById('txn-list').addEventListener('click', e => {
  const btn = e.target.closest('.txn-del');
  if (!btn || !activeCard) return;

  const id   = btn.dataset.id;
  const data = loadData();
  data[activeCard] = (data[activeCard] || []).filter(t => t.id !== id);
  saveData(data);

  renderTiles();
  openPanel(activeCard);
});

// ── Close button ──────────────────────────────────────────────────────────────
document.getElementById('panel-close').addEventListener('click', closePanel);

// ── Init ──────────────────────────────────────────────────────────────────────
renderTiles();
