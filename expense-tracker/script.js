// Categories
const CATEGORIES = {
  expense: ["Food & Dining", "Transport", "Shopping", "Bills & Utilities", "Health", "Entertainment", "Education", "Other"],
  income: ["Salary", "Freelance", "Investments", "Business", "Gift", "Other"]
};

const STORAGE_KEY = "personal_expense_tracker_data_v1";
const CURRENCY_KEY = "personal_expense_tracker_currency_v1";

// Sample initial data if LocalStorage is empty
const SAMPLE_DATA = [
  { id: "1", title: "Monthly Salary", amount: 55000, type: "income", category: "Salary", date: "2026-12-01" },
  { id: "2", title: "Grocery Shopping", amount: 4250, type: "expense", category: "Food & Dining", date: "2026-12-05" },
  { id: "3", title: "Electricity Bill", amount: 1800, type: "expense", category: "Bills & Utilities", date: "2026-12-10" },
  { id: "4", title: "Freelance UI Project", amount: 12000, type: "income", category: "Freelance", date: "2026-12-14" },
  { id: "5", title: "Metro Pass", amount: 1100, type: "expense", category: "Transport", date: "2026-12-18" },
  { id: "6", title: "Movie & Dinner", amount: 1650, type: "expense", category: "Entertainment", date: "2026-12-22" }
];

// State
let transactions = loadTransactions();
let currency = localStorage.getItem(CURRENCY_KEY) || "₹";
let expenseChart = null;

// DOM Elements
const form = document.getElementById("transaction-form");
const formTitle = document.getElementById("form-title");
const editIdInput = document.getElementById("edit-id");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const dateInput = document.getElementById("date");
const categorySelect = document.getElementById("category");
const typeRadios = document.querySelectorAll('input[name="type"]');
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

const totalBalanceEl = document.getElementById("total-balance");
const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");

const transactionListEl = document.getElementById("transaction-list");
const emptyListMsg = document.getElementById("empty-list-msg");

const searchInput = document.getElementById("search-input");
const filterTypeSelect = document.getElementById("filter-type");
const filterCategorySelect = document.getElementById("filter-category");
const currencySelect = document.getElementById("currency-select");
const clearAllBtn = document.getElementById("clear-all-btn");
const chartEmptyMsg = document.getElementById("chart-empty-msg");
const chartCanvas = document.getElementById("expense-chart");

// Initialization
function init() {
  currencySelect.value = currency;
  dateInput.value = new Date().toISOString().split("T")[0];
  populateFormCategories("expense");
  populateFilterCategories();
  renderAll();
  bindEvents();
}

function loadTransactions() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_DATA));
    return [...SAMPLE_DATA];
  }
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatMoney(amount) {
  return `${currency}${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function populateFormCategories(type) {
  categorySelect.innerHTML = "";
  CATEGORIES[type].forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    categorySelect.appendChild(opt);
  });
}

function populateFilterCategories() {
  const allCats = [...new Set([...CATEGORIES.expense, ...CATEGORIES.income])];
  filterCategorySelect.innerHTML = '<option value="all">All Categories</option>';
  allCats.forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    filterCategorySelect.appendChild(opt);
  });
}

function getSelectedType() {
  const checked = document.querySelector('input[name="type"]:checked');
  return checked ? checked.value : "expense";
}

function bindEvents() {
  typeRadios.forEach(radio => {
    radio.addEventListener("change", () => {
      populateFormCategories(radio.value);
    });
  });

  form.addEventListener("submit", handleFormSubmit);
  cancelEditBtn.addEventListener("click", resetForm);

  searchInput.addEventListener("input", renderTransactions);
  filterTypeSelect.addEventListener("change", renderTransactions);
  filterCategorySelect.addEventListener("change", renderTransactions);

  currencySelect.addEventListener("change", () => {
    currency = currencySelect.value;
    localStorage.setItem(CURRENCY_KEY, currency);
    renderAll();
  });

  clearAllBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to delete all transactions?")) {
      transactions = [];
      saveTransactions();
      resetForm();
      renderAll();
    }
  });
}

function handleFormSubmit(e) {
  e.preventDefault();

  const title = titleInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const date = dateInput.value;
  const type = getSelectedType();
  const category = categorySelect.value;
  const editId = editIdInput.value;

  if (!title || isNaN(amount) || amount <= 0 || !date) return;

  if (editId) {
    const index = transactions.findIndex(tx => tx.id === editId);
    if (index !== -1) {
      transactions[index] = { id: editId, title, amount, type, category, date };
    }
  } else {
    transactions.push({
      id: Date.now().toString(),
      title,
      amount,
      type,
      category,
      date
    });
  }

  saveTransactions();
  resetForm();
  renderAll();
}

function startEdit(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;

  editIdInput.value = tx.id;
  titleInput.value = tx.title;
  amountInput.value = tx.amount;
  dateInput.value = tx.date;

  document.querySelector(`input[name="type"][value="${tx.type}"]`).checked = true;
  populateFormCategories(tx.type);
  categorySelect.value = tx.category;

  formTitle.textContent = "Edit Transaction";
  submitBtn.textContent = "Update Transaction";
  cancelEditBtn.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteTransaction(id) {
  if (confirm("Delete this transaction?")) {
    transactions = transactions.filter(t => t.id !== id);
    saveTransactions();
    if (editIdInput.value === id) resetForm();
    renderAll();
  }
}

function resetForm() {
  editIdInput.value = "";
  form.reset();
  document.querySelector('input[name="type"][value="expense"]').checked = true;
  populateFormCategories("expense");
  dateInput.value = new Date().toISOString().split("T")[0];
  formTitle.textContent = "Add Transaction";
  submitBtn.textContent = "Add Transaction";
  cancelEditBtn.classList.add("hidden");
}

function renderSummary() {
  const income = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expense = transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = income - expense;

  totalIncomeEl.textContent = formatMoney(income);
  totalExpenseEl.textContent = formatMoney(expense);
  totalBalanceEl.textContent = formatMoney(balance);
}

function renderTransactions() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const typeFilter = filterTypeSelect.value;
  const catFilter = filterCategorySelect.value;

  const filtered = transactions
    .filter(tx => {
      const matchesSearch = tx.title.toLowerCase().includes(searchTerm) || tx.category.toLowerCase().includes(searchTerm);
      const matchesType = typeFilter === "all" || tx.type === typeFilter;
      const matchesCat = catFilter === "all" || tx.category === catFilter;
      return matchesSearch && matchesType && matchesCat;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  transactionListEl.innerHTML = "";

  if (filtered.length === 0) {
    emptyListMsg.classList.remove("hidden");
    return;
  }

  emptyListMsg.classList.add("hidden");

  filtered.forEach(tx => {
    const li = document.createElement("li");
    li.className = "transaction-item";

    const sign = tx.type === "income" ? "+" : "-";
    li.innerHTML = `
      <div class="tx-info">
        <span class="tx-title">${escapeHtml(tx.title)}</span>
        <div class="tx-meta">
          <span class="tx-badge">${escapeHtml(tx.category)}</span>
          <span>${tx.date}</span>
        </div>
      </div>
      <div class="tx-right">
        <span class="tx-amount ${tx.type}">${sign}${formatMoney(tx.amount)}</span>
        <div class="tx-actions">
          <button class="icon-btn" onclick="startEdit('${tx.id}')">Edit</button>
          <button class="icon-btn delete" onclick="deleteTransaction('${tx.id}')">Delete</button>
        </div>
      </div>
    `;
    transactionListEl.appendChild(li);
  });
}

function renderChart() {
  const expenses = transactions.filter(t => t.type === "expense");

  if (expenses.length === 0) {
    chartCanvas.classList.add("hidden");
    chartEmptyMsg.classList.remove("hidden");
    if (expenseChart) {
      expenseChart.destroy();
      expenseChart = null;
    }
    return;
  }

  chartCanvas.classList.remove("hidden");
  chartEmptyMsg.classList.add("hidden");

  const totalsByCategory = {};
  expenses.forEach(tx => {
    totalsByCategory[tx.category] = (totalsByCategory[tx.category] || 0) + Number(tx.amount);
  });

  const labels = Object.keys(totalsByCategory);
  const data = Object.values(totalsByCategory);
  const colors = ["#ef4444", "#f97316", "#f59e0b", "#10b981", "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899"];

  if (expenseChart) {
    expenseChart.destroy();
  }

  expenseChart = new Chart(chartCanvas, {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors.slice(0, labels.length),
        borderWidth: 2,
        borderColor: "#ffffff"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: { boxWidth: 12, font: { size: 11 } }
        },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.label}: ${formatMoney(ctx.raw)}`
          }
        }
      },
      cutout: "62%"
    }
  });
}

function renderAll() {
  renderSummary();
  renderTransactions();
  renderChart();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

init();
