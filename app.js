'use strict';

const CARDS = [
  { key: 'ICICI',    cls: 'icici'    },
  { key: 'SBI',      cls: 'sbi'      },
  { key: 'IndusInd', cls: 'indusind' },
  { key: 'Axis',     cls: 'axis'     },
  { key: 'ODICICI',  cls: 'odicici'  },
];

const STORAGE_KEY = 'cc_spend';

// Load or initialise data: { ICICI: { spent, date }, ... }
function loadData() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; }
}
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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

// ── Render tiles ──────────────────────────────────────────────────────────────
function render() {
  const data = loadData();
  const grid = document.getElementById('cards-grid');
  grid.innerHTML = '';

  CARDS.forEach(({ key, cls }) => {
    const entry = data[key] || { spent: 0, date: null };
    const tile  = document.createElement('div');
    tile.className  = `card-tile ${cls}`;
    tile.dataset.key = key;
    tile.innerHTML  = `
      <span class="edit-hint">&#9998;</span>
      <div class="tile-bank">${key}</div>
      <div class="tile-spent">${formatINR(entry.spent)}</div>
      <div class="tile-label">Total Spent</div>
      <div class="tile-date">Updated: ${formatDate(entry.date)}</div>
    `;
    tile.addEventListener('click', () => openModal(key, entry.spent));
    grid.appendChild(tile);
  });
}

// ── Modal ─────────────────────────────────────────────────────────────────────
let activeKey = null;

const overlay   = document.getElementById('overlay');
const modalName = document.getElementById('modal-card-name');
const modalInput = document.getElementById('modal-input');

function openModal(key, currentSpent) {
  activeKey = key;
  modalName.textContent = key + ' — Edit Total Spent';
  modalInput.value = currentSpent || '';
  overlay.classList.add('active');
  setTimeout(() => modalInput.focus(), 150);
}

function closeModal() {
  overlay.classList.remove('active');
  activeKey = null;
  modalInput.value = '';
}

function saveModal() {
  if (!activeKey) return;
  const val = parseFloat(modalInput.value);
  if (isNaN(val) || val < 0) { modalInput.focus(); return; }

  const data = loadData();
  data[activeKey] = { spent: val, date: todayISO() };
  saveData(data);
  closeModal();
  render();
}

document.getElementById('btn-cancel').addEventListener('click', closeModal);
document.getElementById('btn-save').addEventListener('click', saveModal);

overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

modalInput.addEventListener('keydown', e => {
  if (e.key === 'Enter')  saveModal();
  if (e.key === 'Escape') closeModal();
});

// ── Init ──────────────────────────────────────────────────────────────────────
render();
