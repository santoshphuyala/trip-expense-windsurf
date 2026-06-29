// IndexedDB Setup
const DB_NAME = 'TripExpenseTrackerDB';
const DB_VERSION = 1;
const STORE_NAME = 'appState';

let db;

function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };
        
        request.onupgradeneeded = (event) => {
            const database = event.target.result;
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                database.createObjectStore(STORE_NAME);
            }
        };
    });
}

function saveToIndexedDB(data) {
    if (!db) return;
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    store.put(data, 'state');
}

function loadFromIndexedDB() {
    return new Promise((resolve, reject) => {
        if (!db) {
            resolve(null);
            return;
        }
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get('state');
        
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Global State
let appState = {
    trips: [],
    currentTripId: null,
    currencies: {
        USD: { name: 'US Dollar', symbol: '$', rate: 133.50 },
        INR: { name: 'Indian Rupee', symbol: '₹', rate: 1.60 },
        NPR: { name: 'Nepali Rupee', symbol: 'रू', rate: 1 },
        IDR: { name: 'Indonesian Rupiah', symbol: 'Rp', rate: 0.0085 }
    },
    settings: {
        localCurrency: 'NPR'
    },
    categories: [
        { id: 'food', name: 'Food & Dining', icon: 'fa-utensils' },
        { id: 'transport', name: 'Transportation', icon: 'fa-car' },
        { id: 'accommodation', name: 'Accommodation', icon: 'fa-bed' },
        { id: 'activities', name: 'Activities & Entertainment', icon: 'fa-ticket' },
        { id: 'shopping', name: 'Shopping', icon: 'fa-shopping-bag' },
        { id: 'other', name: 'Other', icon: 'fa-heart' }
    ],
    templates: [],
    currentReceipt: null,
    currentEditReceipt: null
};

// Smart Defaults
let smartDefaults = {
    lastCategory: 'food',
    lastCurrency: 'USD',
    lastPaidBy: null,
    lastSplitType: 'equal'
};

function loadSmartDefaults() {
    const saved = localStorage.getItem('tripExpenseTrackerSmartDefaults');
    if (saved) {
        smartDefaults = JSON.parse(saved);
    }
}

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await initDB();
        await loadState();
        initializeNavigation();
        initializeModals();
        initializeKeyboardShortcuts();
        initializeMobileNavigation();
        renderAll();
        setDefaultDates();
        loadSmartDefaults();
    } catch (error) {
        console.error('Error initializing app:', error);
        // Fallback to localStorage if IndexedDB fails
        const localStorageData = localStorage.getItem('tripExpenseTracker');
        if (localStorageData) {
            appState = JSON.parse(localStorageData);
        }
        initializeNavigation();
        initializeModals();
        initializeKeyboardShortcuts();
        initializeMobileNavigation();
        renderAll();
        setDefaultDates();
        loadSmartDefaults();
    }
});

// State Management
function saveState() {
    saveToIndexedDB(appState);
}

async function loadState() {
    try {
        const saved = await loadFromIndexedDB();
        if (saved) {
            appState = saved;
        } else {
            // Fallback to localStorage if IndexedDB is empty
            const localStorageData = localStorage.getItem('tripExpenseTracker');
            if (localStorageData) {
                appState = JSON.parse(localStorageData);
                // Migrate to IndexedDB
                saveToIndexedDB(appState);
            }
        }
    } catch (error) {
        console.error('Error loading from IndexedDB:', error);
        // Fallback to localStorage
        const localStorageData = localStorage.getItem('tripExpenseTracker');
        if (localStorageData) {
            appState = JSON.parse(localStorageData);
        }
    }
}

function getCurrentTrip() {
    return appState.trips.find(t => t.id === appState.currentTripId);
}

// Navigation
function initializeNavigation() {
    const navBtns = document.querySelectorAll('.nav-btn');
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const section = btn.dataset.section;
            switchSection(section);
        });
    });
}

function initializeMobileNavigation() {
    // Mobile navigation
    const mobileNavItems = document.querySelectorAll('.mobile-nav-item');
    mobileNavItems.forEach(item => {
        item.addEventListener('click', () => {
            const section = item.dataset.section;
            if (section) {
                switchSection(section);
            }
        });
    });
    
    // Mobile quick add button
    const mobileAddBtn = document.getElementById('mobileQuickAddBtn');
    if (mobileAddBtn) {
        mobileAddBtn.addEventListener('click', function() {
            populateMobileExpenseForm();
            showModal('mobileExpenseModal');
        });
    }
}

function switchSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.mobile-nav-item').forEach(b => b.classList.remove('active'));
    
    document.getElementById(sectionId).classList.add('active');
    
    const desktopNav = document.querySelector(`.nav-btn[data-section="${sectionId}"]`);
    if (desktopNav) desktopNav.classList.add('active');
    
    const mobileNav = document.querySelector(`.mobile-nav-item[data-section="${sectionId}"]`);
    if (mobileNav) mobileNav.classList.add('active');
    
    renderAll();
}

// Modals
function initializeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                hideModal(modal.id);
            }
        });
    });
}

function showModal(modalId) {
    document.getElementById(modalId).classList.add('active');
    if (modalId === 'expenseModal') {
        populateExpenseForm();
    }
    if (modalId === 'editExpenseModal') {
        populateEditExpenseForm();
    }
}

function hideModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    const form = document.getElementById(modalId).querySelector('form');
    if (form) {
        form.reset();
        // Reset quick friend form mode
        if (modalId === 'friendModal') {
            const quickInput = document.getElementById('quickFriendNames');
            const singleForm = document.getElementById('singleFriendForm');
            const friendName = document.getElementById('friendName');
            if (quickInput) quickInput.value = '';
            if (singleForm) singleForm.style.display = 'block';
            if (friendName) friendName.required = true;
        }
        // Reset receipt previews
        if (modalId === 'expenseModal') {
            const preview = document.getElementById('receiptPreview');
            if (preview) {
                preview.innerHTML = '';
                preview.classList.remove('has-image');
            }
            appState.currentReceipt = null;
        }
        if (modalId === 'editExpenseModal') {
            const preview = document.getElementById('editReceiptPreview');
            if (preview) {
                preview.innerHTML = '';
                preview.classList.remove('has-image');
            }
            appState.currentEditReceipt = null;
        }
        if (modalId === 'mobileExpenseModal') {
            const preview = document.getElementById('mobileReceiptPreview');
            if (preview) {
                preview.innerHTML = '';
                preview.classList.remove('has-image');
            }
            appState.currentReceipt = null;
        }
    }
}

// Set Default Dates
function setDefaultDates() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('tripStartDate').value = today;
    document.getElementById('tripEndDate').value = today;
    document.getElementById('expenseDate').value = today;
}

// Render Functions
function renderAll() {
    renderTripSelector();
    renderTripsList();
    renderDashboard();
    renderExpenses();
    renderFriends();
    renderSummary();
    renderSettlement();
    renderSettings();
    renderCategories();
    renderTemplates();
    populateCategorySelects();
    populateTemplateSelect();
    populateSettlementCurrencySelect();
    populateDashboardCurrencySelect();
}

function renderTripSelector() {
    const select = document.getElementById('currentTripSelect');
    select.innerHTML = '<option value="">Select a Trip</option>';
    
    appState.trips.forEach(trip => {
        const option = document.createElement('option');
        option.value = trip.id;
        option.textContent = `${trip.name} (${trip.destination})`;
        if (trip.id === appState.currentTripId) {
            option.selected = true;
        }
        select.appendChild(option);
    });
}

function renderTripsList() {
    const container = document.getElementById('tripsList');
    container.innerHTML = '';
    
    if (appState.trips.length === 0) {
        container.innerHTML = `
            <div class="no-trip-selected">
                <i class="fas fa-suitcase-rolling"></i>
                <h3>No Trips Yet</h3>
                <p>Create your first trip to get started</p>
            </div>
        `;
        return;
    }
    
    appState.trips.forEach(trip => {
        const total = calculateTripTotal(trip);
        const card = document.createElement('div');
        card.className = `trip-card ${trip.id === appState.currentTripId ? 'active' : ''}`;
        card.onclick = (e) => {
            if (!e.target.closest('.trip-card-actions')) {
                switchTrip(trip.id);
            }
        };
        
        card.innerHTML = `
            <div class="trip-card-header">
                <div>
                    <div class="trip-card-title">${trip.name}</div>
                    <div class="trip-card-destination">${trip.destination}</div>
                </div>
                <div class="trip-card-actions">
                    <button onclick="editTrip('${trip.id}')"><i class="fas fa-edit"></i></button>
                    <button class="delete" onclick="deleteTrip('${trip.id}')"><i class="fas fa-trash"></i></button>
                </div>
            </div>
            <div class="trip-card-dates">
                <i class="fas fa-calendar"></i> ${formatDate(trip.startDate)} - ${formatDate(trip.endDate)}
            </div>
            <div class="trip-card-stats">
                <div class="trip-card-stat"><strong>${trip.friends.length}</strong> Friends</div>
                <div class="trip-card-stat"><strong>${trip.expenses.length}</strong> Expenses</div>
                <div class="trip-card-stat"><strong>${formatCurrency(total, trip.currency)}</strong> Total</div>
            </div>
        `;
        container.appendChild(card);
    });
}

function renderDashboard() {
    const container = document.getElementById('dashboardContent');
    const trip = getCurrentTrip();
    
    if (!trip) {
        container.innerHTML = `
            <div class="no-trip-selected">
                <i class="fas fa-suitcase-rolling"></i>
                <h3>No Trip Selected</h3>
                <p>Select a trip or create a new one to get started</p>
            </div>
        `;
        return;
    }
    
    const totalInNPR = calculateTripTotal(trip);
    const expensesByCategory = calculateExpensesByCategory(trip);
    const topCategoryAmountInNPR = getTopCategoryAmount(expensesByCategory);
    
    // Get selected display currency
    const dashboardCurrencySelect = document.getElementById('dashboardCurrency');
    const dashboardCurrency = dashboardCurrencySelect?.value || 'trip';
    
    // Determine target currency
    let targetCurrency = trip.currency;
    if (dashboardCurrency !== 'trip') {
        targetCurrency = dashboardCurrency;
    }
    
    // Convert amounts to target currency
    const targetRate = appState.currencies[targetCurrency]?.rate || 1;
    const totalInTargetCurrency = totalInNPR / targetRate;
    const perPerson = trip.friends.length > 0 ? totalInTargetCurrency / trip.friends.length : 0;
    const topCategoryAmountInTargetCurrency = topCategoryAmountInNPR / targetRate;
    
    container.innerHTML = `
        <div class="stat-card">
            <h3>Total Expenses</h3>
            <div class="value">${formatCurrency(totalInTargetCurrency, targetCurrency)}</div>
            <div class="subtext">${trip.expenses.length} expenses</div>
        </div>
        <div class="stat-card">
            <h3>Per Person</h3>
            <div class="value">${formatCurrency(perPerson, targetCurrency)}</div>
            <div class="subtext">${trip.friends.length} friends</div>
        </div>
        <div class="stat-card">
            <h3>Days</h3>
            <div class="value">${calculateTripDays(trip)}</div>
            <div class="subtext">${formatDate(trip.startDate)} - ${formatDate(trip.endDate)}</div>
        </div>
        <div class="stat-card">
            <h3>Top Category</h3>
            <div class="value">${getTopCategory(expensesByCategory)}</div>
            <div class="subtext">${formatCurrency(topCategoryAmountInTargetCurrency, targetCurrency)}</div>
        </div>
    `;
}

function renderExpenses() {
    const container = document.getElementById('expensesContent');
    const trip = getCurrentTrip();
    
    if (!trip) {
        container.innerHTML = `
            <div class="no-trip-selected">
                <i class="fas fa-receipt"></i>
                <h3>Select a Trip First</h3>
                <p>Go to Dashboard and select a trip to manage expenses</p>
            </div>
        `;
        return;
    }
    
    if (trip.expenses.length === 0) {
        container.innerHTML = `
            <div class="no-trip-selected">
                <i class="fas fa-receipt"></i>
                <h3>No Expenses Yet</h3>
                <p>Add your first expense to start tracking</p>
            </div>
        `;
        return;
    }
    
    let filteredExpenses = filterAndSortExpenses(trip.expenses);
    
    container.innerHTML = `<div class="expenses-list">`;
    const list = container.querySelector('.expenses-list');
    
    filteredExpenses.forEach(expense => {
        const paidBy = trip.friends.find(f => f.id === expense.paidBy);
        const category = appState.categories.find(c => c.id === expense.category);
        const item = document.createElement('div');
        item.className = 'expense-item';
        
        let metaHtml = `
            <span class="category-badge category-${expense.category}">${category ? category.name : expense.category}</span>
            <span><i class="fas fa-user"></i> ${paidBy ? paidBy.name : 'Unknown'}</span>
            <span><i class="fas fa-calendar"></i> ${formatDate(expense.date)}</span>
            <span><i class="fas fa-users"></i> Split ${expense.splitType}</span>
        `;
        
        if (expense.receipt) {
            metaHtml += `<span><i class="fas fa-receipt"></i> Receipt</span>`;
        }
        
        if (expense.notes) {
            metaHtml += `<span><i class="fas fa-sticky-note"></i> Notes</span>`;
        }
        
        item.innerHTML = `
            <div class="expense-info">
                <div class="expense-description">${expense.description}</div>
                <div class="expense-meta">${metaHtml}</div>
                ${expense.notes ? `<div class="expense-notes">${expense.notes}</div>` : ''}
            </div>
            <div class="expense-amount">${formatCurrency(expense.amount, expense.currency)}</div>
            <div class="expense-actions">
                <button class="btn-sm btn-secondary" onclick="duplicateExpense('${expense.id}')" title="Duplicate">
                    <i class="fas fa-copy"></i>
                </button>
                <button class="btn-sm btn-secondary" onclick="editExpense('${expense.id}')">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-sm btn-danger" onclick="deleteExpense('${expense.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        list.appendChild(item);
    });
    
    // Initialize swipe gestures after rendering
    setTimeout(() => initializeSwipeGestures(), 100);
}

function filterAndSortExpenses(expenses) {
    let filtered = [...expenses];
    
    // Search filter
    const searchTerm = document.getElementById('expenseSearch')?.value.toLowerCase();
    if (searchTerm) {
        filtered = filtered.filter(e => 
            e.description.toLowerCase().includes(searchTerm) ||
            e.category.toLowerCase().includes(searchTerm)
        );
    }
    
    // Category filter
    const categoryFilter = document.getElementById('expenseFilterCategory')?.value;
    if (categoryFilter) {
        filtered = filtered.filter(e => e.category === categoryFilter);
    }
    
    // Sort
    const sortBy = document.getElementById('expenseSort')?.value || 'date-desc';
    const trip = getCurrentTrip();
    
    filtered.sort((a, b) => {
        switch (sortBy) {
            case 'date-desc':
                return new Date(b.date) - new Date(a.date);
            case 'date-asc':
                return new Date(a.date) - new Date(b.date);
            case 'amount-desc':
                return b.amount - a.amount;
            case 'amount-asc':
                return a.amount - b.amount;
            case 'category':
                return a.category.localeCompare(b.category);
            case 'person':
                const personA = trip.friends.find(f => f.id === a.paidBy)?.name || '';
                const personB = trip.friends.find(f => f.id === b.paidBy)?.name || '';
                return personA.localeCompare(personB);
            default:
                return 0;
        }
    });
    
    return filtered;
}

function filterExpenses() {
    renderExpenses();
}

function renderFriends() {
    const container = document.getElementById('friendsContent');
    const trip = getCurrentTrip();
    
    if (!trip) {
        container.innerHTML = `
            <div class="no-trip-selected">
                <i class="fas fa-users"></i>
                <h3>Select a Trip First</h3>
                <p>Go to Dashboard and select a trip to manage friends</p>
            </div>
        `;
        return;
    }
    
    // Show trip info at the top
    let html = `
        <div class="trip-info-banner">
            <div class="trip-info-item">
                <i class="fas fa-suitcase"></i>
                <span><strong>${trip.name}</strong> (${trip.destination})</span>
            </div>
            <div class="trip-info-item">
                <i class="fas fa-users"></i>
                <span>${trip.friends.length} friend(s)</span>
            </div>
        </div>
    `;
    
    if (trip.friends.length === 0) {
        html += `
            <div class="no-trip-selected">
                <i class="fas fa-users"></i>
                <h3>No Friends Yet</h3>
                <p>Add friends to start splitting expenses</p>
            </div>
        `;
        container.innerHTML = html;
        return;
    }
    
    html += `<div class="friends-list">`;
    container.innerHTML = html;
    const list = container.querySelector('.friends-list');
    
    trip.friends.forEach((friend, index) => {
        const card = document.createElement('div');
        card.className = 'friend-card';
        
        // Calculate friend's total contribution
        const friendExpenses = trip.expenses.filter(e => e.paidBy === friend.id);
        const totalPaid = friendExpenses.reduce((sum, e) => sum + convertToNPR(e.amount, e.currency), 0);
        
        card.innerHTML = `
            <div class="friend-avatar">${friend.name.charAt(0).toUpperCase()}</div>
            <div class="friend-info">
                <div class="friend-name">${friend.name}</div>
                <div class="friend-email">${friend.email || 'No email'}</div>
                <div class="friend-stats">
                    <span class="friend-stat"><i class="fas fa-receipt"></i> ${friendExpenses.length} expenses</span>
                    <span class="friend-stat"><i class="fas fa-coins"></i> ${formatCurrency(totalPaid, trip.currency)}</span>
                </div>
            </div>
            <div class="friend-actions">
                <button onclick="deleteFriend('${friend.id}')" title="Remove friend">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        list.appendChild(card);
    });
}

function renderSummary() {
    const container = document.getElementById('summaryContent');
    const trip = getCurrentTrip();
    
    if (!trip) {
        container.innerHTML = `
            <div class="no-trip-selected">
                <i class="fas fa-chart-pie"></i>
                <h3>Select a Trip First</h3>
                <p>Go to Dashboard and select a trip to view summary</p>
            </div>
        `;
        return;
    }
    
    const dayGroups = groupExpensesByDay(trip);
    
    container.innerHTML = `
        <div class="summary-tabs">
            <button class="summary-tab active" onclick="showSummaryTab('daywise')">Day-wise</button>
            <button class="summary-tab" onclick="showSummaryTab('category')">Category</button>
            <button class="summary-tab" onclick="showSummaryTab('person')">Person</button>
        </div>
        <div class="summary-content" id="summaryTabContent">
            ${renderDaywiseSummary(dayGroups, trip)}
        </div>
    `;
}

function renderDaywiseSummary(dayGroups, trip) {
    let html = '';
    
    Object.keys(dayGroups).sort((a, b) => new Date(b) - new Date(a)).forEach(date => {
        const expenses = dayGroups[date];
        const dayTotal = expenses.reduce((sum, e) => sum + convertToNPR(e.amount, e.currency), 0);
        
        // Convert day total to trip currency
        const dayTotalInTripCurrency = dayTotal / (appState.currencies[trip.currency]?.rate || 1);
        
        html += `
            <div class="day-summary">
                <div class="day-summary-header">
                    <div class="day-summary-date">${formatDate(date)}</div>
                    <div class="day-summary-total">${formatCurrency(dayTotalInTripCurrency, trip.currency)}</div>
                </div>
                <div class="day-expenses">
                    ${expenses.map(e => {
                        // Convert expense to trip currency and show original
                        const amountInNPR = convertToNPR(e.amount, e.currency);
                        const amountInTripCurrency = amountInNPR / (appState.currencies[trip.currency]?.rate || 1);
                        const rate = appState.currencies[e.currency]?.rate;
                        const rateInfo = rate ? ` (1 NPR = ${rate.toFixed(2)} ${e.currency})` : '';
                        
                        return `
                        <div class="day-expense">
                            <span>${e.description}</span>
                            <div class="day-expense-amount">
                                <span>${formatCurrency(e.amount, e.currency)}</span>
                                ${e.currency !== trip.currency ? `<small class="conversion-info">≈ ${formatCurrency(amountInTripCurrency, trip.currency)}${rateInfo}</small>` : ''}
                            </div>
                        </div>
                    `}).join('')}
                </div>
            </div>
        `;
    });
    
    return html || '<p>No expenses to show</p>';
}

function renderSettlement() {
    const container = document.getElementById('settlementContent');
    const trip = getCurrentTrip();
    
    if (!trip) {
        container.innerHTML = `
            <div class="no-trip-selected">
                <i class="fas fa-handshake"></i>
                <h3>Select a Trip First</h3>
                <p>Go to Dashboard and select a trip to view settlements</p>
            </div>
        `;
        return;
    }
    
    const settlements = calculateSettlements(trip);
    const settlementCurrencySelect = document.getElementById('settlementCurrency');
    const settlementCurrency = settlementCurrencySelect?.value || 'trip';
    
    if (settlements.length === 0) {
        container.innerHTML = `
            <div class="no-trip-selected">
                <i class="fas fa-check-circle"></i>
                <h3>All Settled Up!</h3>
                <p>No pending settlements</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `<div class="settlement-list">`;
    const list = container.querySelector('.settlement-list');
    
    settlements.forEach(settlement => {
        const from = trip.friends.find(f => f.id === settlement.from);
        const to = trip.friends.find(f => f.id === settlement.to);
        
        // Settlement amounts are in NPR (internal calculation currency)
        let displayAmount = settlement.amount;
        let displayCurrency = 'NPR';
        let exchangeRateInfo = '';
        
        // Determine target currency
        let targetCurrency = trip.currency;
        if (settlementCurrency !== 'trip') {
            targetCurrency = settlementCurrency;
        }
        
        // Convert from NPR to target currency
        if (targetCurrency !== 'NPR') {
            const targetRate = appState.currencies[targetCurrency]?.rate;
            if (targetRate && targetRate > 0) {
                displayAmount = settlement.amount / targetRate;
                displayCurrency = targetCurrency;
                const today = new Date().toLocaleDateString();
                exchangeRateInfo = `Rate: 1 NPR = ${targetRate.toFixed(2)} ${targetCurrency} (as of ${today})`;
            }
        }
        
        const item = document.createElement('div');
        item.className = 'settlement-item';
        
        const existingSettlement = trip.settlementHistory?.find(s => 
            s.from === settlement.from && s.to === settlement.to && !s.completed
        );
        
        const paidAmount = existingSettlement?.paidAmount || 0;
        const remainingAmount = displayAmount - paidAmount;
        
        item.innerHTML = `
            <div class="settlement-from">${from ? from.name : 'Unknown'}</div>
            <div class="settlement-arrow"><i class="fas fa-arrow-right"></i></div>
            <div class="settlement-to">${to ? to.name : 'Unknown'}</div>
            <div class="settlement-amount">
                ${formatCurrency(displayAmount, displayCurrency)}
                ${exchangeRateInfo ? `<small style="display: block; color: var(--gray); font-size: 0.75rem;">${exchangeRateInfo}</small>` : ''}
                ${paidAmount > 0 ? `<small style="display: block; color: var(--secondary);">${formatCurrency(paidAmount, displayCurrency)} paid</small>` : ''}
            </div>
            <div class="settlement-status ${paidAmount > 0 && paidAmount < displayAmount ? 'partial' : 'pending'}">
                ${paidAmount >= displayAmount ? 'Settled' : paidAmount > 0 ? 'Partial' : 'Pending'}
            </div>
            <div class="settlement-actions">
                ${paidAmount < displayAmount ? `
                    <button class="btn-sm btn-secondary" onclick="recordPartialPayment('${settlement.from}', '${settlement.to}', ${displayAmount}, '${displayCurrency}')">
                        <i class="fas fa-plus"></i> Pay
                    </button>
                ` : ''}
            </div>
        `;
        list.appendChild(item);
    });
}

function renderSettings() {
    renderCurrenciesList();
    renderExchangeRatesList();
}

function renderCurrenciesList() {
    const container = document.getElementById('currenciesList');
    container.innerHTML = '';
    
    Object.entries(appState.currencies).forEach(([code, currency]) => {
        const item = document.createElement('div');
        item.className = 'currency-item';
        item.innerHTML = `
            <span>${code} - ${currency.name} (${currency.symbol})</span>
            ${code !== 'USD' && code !== 'INR' && code !== 'NPR' ? 
                `<button onclick="deleteCurrency('${code}')"><i class="fas fa-trash"></i></button>` : ''}
        `;
        container.appendChild(item);
    });
}

function renderExchangeRatesList() {
    const container = document.getElementById('exchangeRatesList');
    container.innerHTML = '';
    
    Object.entries(appState.currencies).forEach(([code, currency]) => {
        if (code === 'NPR') return;
        
        const item = document.createElement('div');
        item.className = 'exchange-rate-item';
        item.innerHTML = `
            <span>${code} to NPR</span>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                <input type="number" value="${currency.rate}" step="0.0001" min="0" 
                    onchange="updateExchangeRate('${code}', this.value)" style="width: 100px; padding: 0.5rem;">
                <span>रू</span>
            </div>
        `;
        container.appendChild(item);
    });
}

function renderCategories() {
    const container = document.getElementById('categoriesList');
    container.innerHTML = '';
    
    appState.categories.forEach(category => {
        const item = document.createElement('div');
        item.className = 'category-item';
        item.innerHTML = `
            <span><i class="fas ${category.icon}"></i> ${category.name}</span>
            ${category.id !== 'food' && category.id !== 'transport' && category.id !== 'accommodation' && 
              category.id !== 'activities' && category.id !== 'shopping' && category.id !== 'other' ? 
                `<button onclick="deleteCategory('${category.id}')"><i class="fas fa-trash"></i></button>` : ''}
        `;
        container.appendChild(item);
    });
}

function renderTemplates() {
    const container = document.getElementById('templatesList');
    container.innerHTML = '';
    
    if (appState.templates.length === 0) {
        container.innerHTML = '<p style="color: var(--gray); font-size: 0.875rem;">No templates yet</p>';
        return;
    }
    
    appState.templates.forEach(template => {
        const item = document.createElement('div');
        item.className = 'template-item';
        item.innerHTML = `
            <span>${template.name} (${formatCurrency(template.amount, 'USD')})</span>
            <button onclick="deleteTemplate('${template.id}')"><i class="fas fa-trash"></i></button>
        `;
        container.appendChild(item);
    });
}

function populateCategorySelects() {
    const selects = ['expenseCategory', 'editExpenseCategory', 'templateCategory', 'expenseFilterCategory'];
    
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;
        
        const currentValue = select.value;
        select.innerHTML = selectId === 'expenseFilterCategory' ? '<option value="">All Categories</option>' : '';
        
        appState.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            select.appendChild(option);
        });
        
        if (currentValue) select.value = currentValue;
    });
}

function populateTemplateSelect() {
    const select = document.getElementById('expenseTemplate');
    if (!select) return;
    
    select.innerHTML = '<option value="">Select Template</option>';
    
    appState.templates.forEach(template => {
        const option = document.createElement('option');
        option.value = template.id;
        option.textContent = template.name;
        select.appendChild(option);
    });
}

function populateSettlementCurrencySelect() {
    const select = document.getElementById('settlementCurrency');
    if (!select) return;
    
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const currentValue = select.value;
    
    select.innerHTML = `<option value="trip" selected>Trip Currency (${trip.currency})</option>`;
    
    Object.entries(appState.currencies).forEach(([code, currency]) => {
        if (code === trip.currency) return;
        const option = document.createElement('option');
        option.value = code;
        option.textContent = `${code} - ${currency.name}`;
        select.appendChild(option);
    });
    
    // Keep previous selection if it's still valid
    if (currentValue && (currentValue === 'trip' || appState.currencies[currentValue])) {
        select.value = currentValue;
    }
}

function populateDashboardCurrencySelect() {
    const select = document.getElementById('dashboardCurrency');
    if (!select) return;
    
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const currentValue = select.value;
    
    select.innerHTML = `<option value="trip" selected>Trip Currency (${trip.currency})</option>`;
    
    Object.entries(appState.currencies).forEach(([code, currency]) => {
        if (code === trip.currency) return;
        const option = document.createElement('option');
        option.value = code;
        option.textContent = `${code} - ${currency.name}`;
        select.appendChild(option);
    });
    
    // Keep previous selection if it's still valid
    if (currentValue && (currentValue === 'trip' || appState.currencies[currentValue])) {
        select.value = currentValue;
    }
}

// Trip Functions
function saveTrip(e) {
    e.preventDefault();
    
    const trip = {
        id: generateId(),
        name: document.getElementById('tripName').value,
        destination: document.getElementById('tripDestination').value,
        startDate: document.getElementById('tripStartDate').value,
        endDate: document.getElementById('tripEndDate').value,
        currency: document.getElementById('tripCurrency').value,
        friends: [],
        expenses: [],
        settlementHistory: []
    };
    
    appState.trips.push(trip);
    appState.currentTripId = trip.id;
    saveState();
    hideModal('tripModal');
    renderAll();
}

function switchTrip(tripId) {
    appState.currentTripId = tripId;
    saveState();
    renderAll();
}

function deleteTrip(tripId) {
    if (confirm('Are you sure you want to delete this trip?')) {
        appState.trips = appState.trips.filter(t => t.id !== tripId);
        if (appState.currentTripId === tripId) {
            appState.currentTripId = null;
        }
        saveState();
        renderAll();
    }
}

function editTrip(tripId) {
    const trip = appState.trips.find(t => t.id === tripId);
    if (!trip) return;
    
    document.getElementById('tripName').value = trip.name;
    document.getElementById('tripDestination').value = trip.destination;
    document.getElementById('tripStartDate').value = trip.startDate;
    document.getElementById('tripEndDate').value = trip.endDate;
    document.getElementById('tripCurrency').value = trip.currency;
    
    // Delete old trip and create new one
    appState.trips = appState.trips.filter(t => t.id !== tripId);
    showModal('tripModal');
}

// Friend Functions
function toggleFriendFormMode() {
    const quickInput = document.getElementById('quickFriendNames');
    const singleForm = document.getElementById('singleFriendForm');
    const friendName = document.getElementById('friendName');
    
    if (quickInput.value.trim()) {
        // Quick add mode (single or multiple)
        singleForm.style.display = 'none';
        friendName.required = false;
    } else {
        // Traditional mode
        singleForm.style.display = 'block';
        friendName.required = true;
    }
}

function saveFriend(e) {
    e.preventDefault();
    
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const quickNames = document.getElementById('quickFriendNames').value.trim();
    const friendName = document.getElementById('friendName').value.trim();
    
    if (quickNames && quickNames.includes(',')) {
        // Quick add multiple friends
        const names = quickNames.split(',').map(name => name.trim()).filter(name => name);
        
        if (names.length === 0) {
            alert('Please enter at least one friend name');
            return;
        }
        
        names.forEach(name => {
            const friend = {
                id: generateId(),
                name: name,
                email: ''
            };
            trip.friends.push(friend);
        });
    } else if (quickNames) {
        // Quick add single friend
        const friend = {
            id: generateId(),
            name: quickNames,
            email: ''
        };
        trip.friends.push(friend);
    } else if (friendName) {
        // Traditional single friend add with email
        const friend = {
            id: generateId(),
            name: friendName,
            email: document.getElementById('friendEmail').value
        };
        trip.friends.push(friend);
    } else {
        alert('Please enter a friend name');
        return;
    }
    
    saveState();
    hideModal('friendModal');
    renderAll();
}

function deleteFriend(friendId) {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    if (confirm('Are you sure you want to remove this friend?')) {
        trip.friends = trip.friends.filter(f => f.id !== friendId);
        saveState();
        renderAll();
    }
}

// Expense Functions
function saveExpense(e) {
    e.preventDefault();
    
    const trip = getCurrentTrip();
    if (!trip) {
        alert('Please select a trip first');
        return;
    }
    
    if (trip.friends.length === 0) {
        alert('Please add friends to the trip first');
        return;
    }
    
    // Save smart defaults
    smartDefaults.lastCategory = document.getElementById('expenseCategory').value;
    smartDefaults.lastCurrency = document.getElementById('expenseCurrency').value;
    smartDefaults.lastPaidBy = document.getElementById('expensePaidBy').value;
    smartDefaults.lastSplitType = document.getElementById('splitType').value;
    saveSmartDefaults();
    
    const splitType = document.getElementById('splitType').value;
    let splitAmong = [];
    let customSplits = {};
    
    trip.friends.forEach(friend => {
        const checkbox = document.getElementById(`split_${friend.id}`);
        if (checkbox && checkbox.checked) {
            splitAmong.push(friend.id);
            if (splitType === 'custom') {
                const customInput = document.getElementById(`custom_${friend.id}`);
                customSplits[friend.id] = parseFloat(customInput.value) || 0;
            }
        }
    });
    
    // Validate that at least one friend is selected
    if (splitAmong.length === 0) {
        alert('Please select at least one friend to split the expense');
        return;
    }
    
    const description = document.getElementById('expenseDescription').value;
    const category = document.getElementById('expenseCategory').value;
    
    // Auto-suggest category if still "other"
    if (category === 'other') {
        const suggestedCategory = suggestCategory(description);
        if (suggestedCategory !== 'other') {
            document.getElementById('expenseCategory').value = suggestedCategory;
        }
    }
    
    const expense = {
        id: generateId(),
        description: description,
        amount: parseFloat(document.getElementById('expenseAmount').value),
        currency: document.getElementById('expenseCurrency').value,
        date: document.getElementById('expenseDate').value,
        category: document.getElementById('expenseCategory').value,
        paidBy: document.getElementById('expensePaidBy').value,
        splitType: splitType,
        splitAmong: splitAmong,
        customSplits: customSplits,
        receipt: appState.currentReceipt,
        notes: document.getElementById('expenseNotes').value
    };
    
    trip.expenses.push(expense);
    appState.currentReceipt = null;
    saveState();
    hideModal('expenseModal');
    document.getElementById('receiptPreview').innerHTML = '';
    document.getElementById('receiptPreview').classList.remove('has-image');
    renderAll();
}

function populateExpenseForm() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    // Set today's date as default
    const dateInput = document.getElementById('expenseDate');
    if (dateInput && !dateInput.value) {
        dateInput.value = new Date().toISOString().split('T')[0];
    }
    
    const currencySelect = document.getElementById('expenseCurrency');
    currencySelect.innerHTML = '';
    Object.entries(appState.currencies).forEach(([code, currency]) => {
        const option = document.createElement('option');
        option.value = code;
        option.textContent = `${code} - ${currency.name}`;
        if (code === trip.currency) option.selected = true;
        currencySelect.appendChild(option);
    });
    
    const paidBySelect = document.getElementById('expensePaidBy');
    paidBySelect.innerHTML = '';
    trip.friends.forEach(friend => {
        const option = document.createElement('option');
        option.value = friend.id;
        option.textContent = friend.name;
        paidBySelect.appendChild(option);
    });
    
    updateSplitUI();
}

function populateEditExpenseForm() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const currencySelect = document.getElementById('editExpenseCurrency');
    currencySelect.innerHTML = '';
    Object.entries(appState.currencies).forEach(([code, currency]) => {
        const option = document.createElement('option');
        option.value = code;
        option.textContent = `${code} - ${currency.name}`;
        currencySelect.appendChild(option);
    });
    
    const paidBySelect = document.getElementById('editExpensePaidBy');
    paidBySelect.innerHTML = '';
    trip.friends.forEach(friend => {
        const option = document.createElement('option');
        option.value = friend.id;
        option.textContent = friend.name;
        paidBySelect.appendChild(option);
    });
    
    updateEditSplitUI();
}

function updateSplitUI() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const splitType = document.getElementById('splitType').value;
    const splitAmongList = document.getElementById('splitAmongList');
    const customSplitSection = document.getElementById('customSplitSection');
    
    splitAmongList.innerHTML = '';
    trip.friends.forEach(friend => {
        const checkbox = document.createElement('div');
        checkbox.className = 'split-checkbox';
        checkbox.innerHTML = `
            <input type="checkbox" id="split_${friend.id}" value="${friend.id}" checked onchange="updateCustomSplitUI()">
            <label for="split_${friend.id}">${friend.name}</label>
        `;
        splitAmongList.appendChild(checkbox);
    });
    
    customSplitSection.style.display = splitType === 'custom' ? 'block' : 'none';
    if (splitType === 'custom') {
        updateCustomSplitUI();
    }
}

function updateCustomSplitUI() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const customSplitList = document.getElementById('customSplitList');
    customSplitList.innerHTML = '';
    
    trip.friends.forEach(friend => {
        const checkbox = document.getElementById(`split_${friend.id}`);
        if (checkbox && checkbox.checked) {
            const item = document.createElement('div');
            item.className = 'custom-split-item';
            item.innerHTML = `
                <label>${friend.name}</label>
                <input type="number" id="custom_${friend.id}" step="0.01" min="0" placeholder="0.00">
            `;
            customSplitList.appendChild(item);
        }
    });
}

function updateEditSplitUI() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const splitType = document.getElementById('editSplitType').value;
    const splitAmongList = document.getElementById('editSplitAmongList');
    const customSplitSection = document.getElementById('editCustomSplitSection');
    
    splitAmongList.innerHTML = '';
    trip.friends.forEach(friend => {
        const checkbox = document.createElement('div');
        checkbox.className = 'split-checkbox';
        checkbox.innerHTML = `
            <input type="checkbox" id="editSplit_${friend.id}" value="${friend.id}" checked onchange="updateEditCustomSplitUI()">
            <label for="editSplit_${friend.id}">${friend.name}</label>
        `;
        splitAmongList.appendChild(checkbox);
    });
    
    customSplitSection.style.display = splitType === 'custom' ? 'block' : 'none';
    if (splitType === 'custom') {
        updateEditCustomSplitUI();
    }
}

function updateEditCustomSplitUI() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const customSplitList = document.getElementById('editCustomSplitList');
    customSplitList.innerHTML = '';
    
    trip.friends.forEach(friend => {
        const checkbox = document.getElementById(`editSplit_${friend.id}`);
        if (checkbox && checkbox.checked) {
            const item = document.createElement('div');
            item.className = 'custom-split-item';
            item.innerHTML = `
                <label>${friend.name}</label>
                <input type="number" id="editCustom_${friend.id}" step="0.01" min="0" placeholder="0.00">
            `;
            customSplitList.appendChild(item);
        }
    });
}

function editExpense(expenseId) {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const expense = trip.expenses.find(e => e.id === expenseId);
    if (!expense) return;
    
    document.getElementById('editExpenseId').value = expense.id;
    document.getElementById('editExpenseDescription').value = expense.description;
    document.getElementById('editExpenseAmount').value = expense.amount;
    document.getElementById('editExpenseCurrency').value = expense.currency;
    document.getElementById('editExpenseDate').value = expense.date;
    document.getElementById('editExpenseCategory').value = expense.category;
    document.getElementById('editExpensePaidBy').value = expense.paidBy;
    document.getElementById('editSplitType').value = expense.splitType;
    document.getElementById('editExpenseNotes').value = expense.notes || '';
    
    if (expense.receipt) {
        const preview = document.getElementById('editReceiptPreview');
        preview.innerHTML = `<img src="${expense.receipt}" alt="Receipt">`;
        preview.classList.add('has-image');
    }
    
    showModal('editExpenseModal');
    
    // Set split checkboxes
    setTimeout(() => {
        trip.friends.forEach(friend => {
            const checkbox = document.getElementById(`editSplit_${friend.id}`);
            if (checkbox) {
                checkbox.checked = expense.splitAmong.includes(friend.id);
            }
            if (expense.splitType === 'custom' && expense.splitAmong.includes(friend.id)) {
                const customInput = document.getElementById(`editCustom_${friend.id}`);
                if (customInput) {
                    customInput.value = expense.customSplits[friend.id] || 0;
                }
            }
        });
        updateEditSplitUI();
    }, 100);
}

function deleteExpense(expenseId) {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    if (confirm('Are you sure you want to delete this expense?')) {
        trip.expenses = trip.expenses.filter(e => e.id !== expenseId);
        saveState();
        renderAll();
    }
}

function updateExpense(e) {
    e.preventDefault();
    
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const expenseId = document.getElementById('editExpenseId').value;
    const expenseIndex = trip.expenses.findIndex(e => e.id === expenseId);
    
    if (expenseIndex === -1) return;
    
    const splitType = document.getElementById('editSplitType').value;
    let splitAmong = [];
    let customSplits = {};
    
    trip.friends.forEach(friend => {
        const checkbox = document.getElementById(`editSplit_${friend.id}`);
        if (checkbox && checkbox.checked) {
            splitAmong.push(friend.id);
            if (splitType === 'custom') {
                const customInput = document.getElementById(`editCustom_${friend.id}`);
                customSplits[friend.id] = parseFloat(customInput.value) || 0;
            }
        }
    });
    
    trip.expenses[expenseIndex] = {
        ...trip.expenses[expenseIndex],
        description: document.getElementById('editExpenseDescription').value,
        amount: parseFloat(document.getElementById('editExpenseAmount').value),
        currency: document.getElementById('editExpenseCurrency').value,
        date: document.getElementById('editExpenseDate').value,
        category: document.getElementById('editExpenseCategory').value,
        paidBy: document.getElementById('editExpensePaidBy').value,
        splitType: splitType,
        splitAmong: splitAmong,
        customSplits: customSplits,
        receipt: appState.currentEditReceipt || trip.expenses[expenseIndex].receipt,
        notes: document.getElementById('editExpenseNotes').value
    };
    
    appState.currentEditReceipt = null;
    saveState();
    hideModal('editExpenseModal');
    document.getElementById('editReceiptPreview').innerHTML = '';
    document.getElementById('editReceiptPreview').classList.remove('has-image');
    renderAll();
}

// Currency Functions
function saveCustomCurrency(e) {
    e.preventDefault();
    
    const code = document.getElementById('currencyCode').value.toUpperCase();
    const name = document.getElementById('currencyName').value;
    const symbol = document.getElementById('currencySymbol').value;
    const rate = parseFloat(document.getElementById('currencyRate').value);
    
    if (appState.currencies[code]) {
        alert('Currency already exists!');
        return;
    }
    
    appState.currencies[code] = { name, symbol, rate };
    saveState();
    hideModal('currencyModal');
    renderSettings();
}

function deleteCurrency(code) {
    if (confirm('Are you sure you want to delete this currency?')) {
        delete appState.currencies[code];
        saveState();
        renderSettings();
    }
}

function updateExchangeRate(code, rate) {
    if (appState.currencies[code]) {
        appState.currencies[code].rate = parseFloat(rate);
        saveState();
    }
}

function saveSettings() {
    appState.settings.localCurrency = document.getElementById('localCurrency').value;
    saveState();
}

// Backup/Restore Functions
function exportData(format) {
    const trip = getCurrentTrip();
    const data = format === 'json' ? appState : trip;
    
    if (format === 'json') {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `trip-expense-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    } else if (format === 'excel') {
        if (!trip) {
            alert('Please select a trip first');
            return;
        }
        exportToExcel(trip);
    }
}

function exportToExcel(trip) {
    // Create workbook
    const wb = XLSX.utils.book_new();
    
    // Expenses sheet
    const expensesData = trip.expenses.map(expense => {
        const paidBy = trip.friends.find(f => f.id === expense.paidBy);
        return {
            'Description': expense.description,
            'Amount': expense.amount,
            'Currency': expense.currency,
            'Date': expense.date,
            'Category': expense.category,
            'Paid By': paidBy ? paidBy.name : 'Unknown',
            'Split Type': expense.splitType,
            'Notes': expense.notes || ''
        };
    });
    
    const expensesSheet = XLSX.utils.json_to_sheet(expensesData);
    XLSX.utils.book_append_sheet(wb, expensesSheet, 'Expenses');
    
    // Friends sheet
    const friendsData = trip.friends.map(friend => ({
        'Name': friend.name,
        'Email': friend.email || ''
    }));
    
    const friendsSheet = XLSX.utils.json_to_sheet(friendsData);
    XLSX.utils.book_append_sheet(wb, friendsSheet, 'Friends');
    
    // Settlement sheet
    const settlements = calculateSettlements(trip);
    const settlementData = settlements.map(settlement => {
        const from = trip.friends.find(f => f.id === settlement.from);
        const to = trip.friends.find(f => f.id === settlement.to);
        return {
            'From': from ? from.name : 'Unknown',
            'To': to ? to.name : 'Unknown',
            'Amount': settlement.amount,
            'Currency': trip.currency
        };
    });
    
    const settlementSheet = XLSX.utils.json_to_sheet(settlementData);
    XLSX.utils.book_append_sheet(wb, settlementSheet, 'Settlements');
    
    // Trip info sheet
    const tripInfo = [{
        'Trip Name': trip.name,
        'Destination': trip.destination,
        'Start Date': trip.startDate,
        'End Date': trip.endDate,
        'Currency': trip.currency,
        'Total Friends': trip.friends.length,
        'Total Expenses': trip.expenses.length
    }];
    
    const tripSheet = XLSX.utils.json_to_sheet(tripInfo);
    XLSX.utils.book_append_sheet(wb, tripSheet, 'Trip Info');
    
    // Download
    XLSX.writeFile(wb, `${trip.name}-expense-report-${new Date().toISOString().split('T')[0]}.xlsx`);
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const importedData = JSON.parse(e.target.result);
            
            // Merge trips - add trips that don't exist by ID
            let importedTrips = 0;
            let skippedTrips = 0;
            
            if (importedData.trips && Array.isArray(importedData.trips)) {
                importedData.trips.forEach(importedTrip => {
                    const existingTrip = appState.trips.find(t => t.id === importedTrip.id);
                    if (!existingTrip) {
                        appState.trips.push(importedTrip);
                        importedTrips++;
                    } else {
                        skippedTrips++;
                    }
                });
            }
            
            // Merge currencies if they don't exist
            if (importedData.currencies) {
                Object.entries(importedData.currencies).forEach(([code, currency]) => {
                    if (!appState.currencies[code]) {
                        appState.currencies[code] = currency;
                    }
                });
            }
            
            // Merge categories if they don't exist
            if (importedData.categories && Array.isArray(importedData.categories)) {
                importedData.categories.forEach(category => {
                    if (!appState.categories.find(c => c.id === category.id)) {
                        appState.categories.push(category);
                    }
                });
            }
            
            // Merge templates if they don't exist
            if (importedData.templates && Array.isArray(importedData.templates)) {
                importedData.templates.forEach(template => {
                    if (!appState.templates.find(t => t.id === template.id)) {
                        appState.templates.push(template);
                    }
                });
            }
            
            saveState();
            renderAll();
            
            let message = `Successfully imported ${importedTrips} trips!`;
            if (skippedTrips > 0) {
                message += ` Skipped ${skippedTrips} duplicate trips.`;
            }
            alert(message);
        } catch (error) {
            alert('Invalid file format');
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function importFromExcel(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const trip = getCurrentTrip();
    if (!trip) {
        alert('Please select a trip first');
        event.target.value = '';
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            // Check if Expenses sheet exists
            if (!workbook.Sheets['Expenses']) {
                alert('Invalid Excel file. Missing Expenses sheet.');
                return;
            }
            
            // Import expenses
            const expensesSheet = workbook.Sheets['Expenses'];
            const expensesData = XLSX.utils.sheet_to_json(expensesSheet);
            
            let importedCount = 0;
            let duplicateCount = 0;
            expensesData.forEach(row => {
                // Find friend by name
                const paidByFriend = trip.friends.find(f => f.name === row['Paid By']);
                
                if (paidByFriend && row['Description'] && row['Amount']) {
                    // Check for duplicate expense
                    const isDuplicate = trip.expenses.some(existing => 
                        existing.description === row['Description'] &&
                        existing.amount === parseFloat(row['Amount']) &&
                        existing.date === (row['Date'] || new Date().toISOString().split('T')[0]) &&
                        existing.paidBy === paidByFriend.id
                    );
                    
                    if (!isDuplicate) {
                        const expense = {
                            id: generateId(),
                            description: row['Description'],
                            amount: parseFloat(row['Amount']) || 0,
                            currency: row['Currency'] || trip.currency,
                            date: row['Date'] || new Date().toISOString().split('T')[0],
                            category: row['Category'] || 'other',
                            paidBy: paidByFriend.id,
                            splitType: row['Split Type'] || 'equal',
                            splitAmong: trip.friends.map(f => f.id),
                            customSplits: {},
                            receipt: null,
                            notes: row['Notes'] || ''
                        };
                        
                        trip.expenses.push(expense);
                        importedCount++;
                    } else {
                        duplicateCount++;
                    }
                }
            });
            
            // Import friends if Friends sheet exists
            if (workbook.Sheets['Friends']) {
                const friendsSheet = workbook.Sheets['Friends'];
                const friendsData = XLSX.utils.sheet_to_json(friendsSheet);
                
                friendsData.forEach(row => {
                    if (row['Name'] && !trip.friends.find(f => f.name === row['Name'])) {
                        const friend = {
                            id: generateId(),
                            name: row['Name'],
                            email: row['Email'] || ''
                        };
                        trip.friends.push(friend);
                    }
                });
            }
            
            saveState();
            renderAll();
            let message = `Successfully imported ${importedCount} expenses!`;
            if (duplicateCount > 0) {
                message += ` Skipped ${duplicateCount} duplicates.`;
            }
            alert(message);
        } catch (error) {
            console.error('Import error:', error);
            alert('Error importing Excel file. Please check the format.');
        }
    };
    
    reader.readAsArrayBuffer(file);
    event.target.value = '';
}

function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        localStorage.removeItem('tripExpenseTracker');
        appState = {
            trips: [],
            currentTripId: null,
            currencies: {
                USD: { name: 'US Dollar', symbol: '$', rate: 133.50 },
                INR: { name: 'Indian Rupee', symbol: '₹', rate: 1.60 },
                NPR: { name: 'Nepali Rupee', symbol: 'रू', rate: 1 }
            },
            settings: {
                localCurrency: 'NPR'
            },
            categories: [
                { id: 'food', name: 'Food & Dining', icon: 'fa-utensils' },
                { id: 'transport', name: 'Transportation', icon: 'fa-car' },
                { id: 'accommodation', name: 'Accommodation', icon: 'fa-bed' },
                { id: 'activities', name: 'Activities & Entertainment', icon: 'fa-ticket' },
                { id: 'shopping', name: 'Shopping', icon: 'fa-shopping-bag' },
                { id: 'other', name: 'Other', icon: 'fa-heart' }
            ],
            templates: [],
            currentReceipt: null,
            currentEditReceipt: null
        };
        renderAll();
    }
}

// Summary Tabs
function showSummaryTab(tab) {
    const container = document.getElementById('summaryTabContent');
    const trip = getCurrentTrip();
    if (!trip) return;
    
    document.querySelectorAll('.summary-tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    
    if (tab === 'daywise') {
        const dayGroups = groupExpensesByDay(trip);
        container.innerHTML = renderDaywiseSummary(dayGroups, trip);
    } else if (tab === 'category') {
        container.innerHTML = renderCategorySummary(trip);
    } else if (tab === 'person') {
        container.innerHTML = renderPersonSummary(trip);
    }
}

function renderCategorySummary(trip) {
    const expensesByCategory = calculateExpensesByCategory(trip);
    let html = '';
    
    Object.entries(expensesByCategory).forEach(([category, amount]) => {
        // Convert amount from NPR to trip currency
        const amountInTripCurrency = amount / (appState.currencies[trip.currency]?.rate || 1);
        
        html += `
            <div class="day-summary">
                <div class="day-summary-header">
                    <div class="day-summary-date" style="text-transform: capitalize;">${category}</div>
                    <div class="day-summary-total">${formatCurrency(amountInTripCurrency, trip.currency)}</div>
                </div>
            </div>
        `;
    });
    
    return html || '<p>No expenses to show</p>';
}

function renderPersonSummary(trip) {
    const expensesByPerson = calculateExpensesByPerson(trip);
    let html = '';
    
    Object.entries(expensesByPerson).forEach(([personId, data]) => {
        const person = trip.friends.find(f => f.id === personId);
        // Convert amounts from NPR to trip currency
        const paidInTripCurrency = data.paid / (appState.currencies[trip.currency]?.rate || 1);
        const shareInTripCurrency = data.share / (appState.currencies[trip.currency]?.rate || 1);
        const balanceInTripCurrency = (data.paid - data.share) / (appState.currencies[trip.currency]?.rate || 1);
        
        html += `
            <div class="day-summary">
                <div class="day-summary-header">
                    <div class="day-summary-date">${person ? person.name : 'Unknown'}</div>
                    <div class="day-summary-total">${formatCurrency(paidInTripCurrency, trip.currency)} paid</div>
                </div>
                <div class="day-expenses">
                    <div class="day-expense">
                        <span>Share: ${formatCurrency(shareInTripCurrency, trip.currency)}</span>
                    </div>
                    <div class="day-expense">
                        <span>Balance: ${formatCurrency(balanceInTripCurrency, trip.currency)}</span>
                    </div>
                </div>
            </div>
        `;
    });
    
    return html || '<p>No expenses to show</p>';
}

// Calculation Functions
function calculateTripTotal(trip) {
    return trip.expenses.reduce((sum, expense) => {
        return sum + convertToNPR(expense.amount, expense.currency);
    }, 0);
}

function calculateTripDays(trip) {
    const start = new Date(trip.startDate);
    const end = new Date(trip.endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
}

function calculateExpensesByCategory(trip) {
    const categories = {};
    trip.expenses.forEach(expense => {
        const amount = convertToNPR(expense.amount, expense.currency);
        categories[expense.category] = (categories[expense.category] || 0) + amount;
    });
    return categories;
}

function calculateExpensesByPerson(trip) {
    const personData = {};
    
    trip.friends.forEach(friend => {
        personData[friend.id] = { paid: 0, share: 0 };
    });
    
    trip.expenses.forEach(expense => {
        const amountNPR = convertToNPR(expense.amount, expense.currency);
        
        // Add to paid by
        if (personData[expense.paidBy]) {
            personData[expense.paidBy].paid += amountNPR;
        }
        
        // Calculate share
        if (expense.splitType === 'equal') {
            // Prevent division by zero
            if (expense.splitAmong && expense.splitAmong.length > 0) {
                const sharePerPerson = amountNPR / expense.splitAmong.length;
                expense.splitAmong.forEach(personId => {
                    if (personData[personId]) {
                        personData[personId].share += sharePerPerson;
                    }
                });
            }
        } else {
            expense.splitAmong.forEach(personId => {
                const customAmount = expense.customSplits[personId] || 0;
                const customAmountNPR = convertToNPR(customAmount, expense.currency);
                if (personData[personId]) {
                    personData[personId].share += customAmountNPR;
                }
            });
        }
    });
    
    return personData;
}

function calculateSettlements(trip) {
    const personData = calculateExpensesByPerson(trip);
    const settlements = [];
    
    const debtors = [];
    const creditors = [];
    
    Object.entries(personData).forEach(([personId, data]) => {
        const balance = data.paid - data.share;
        if (balance < -0.01) {
            debtors.push({ personId, amount: -balance });
        } else if (balance > 0.01) {
            creditors.push({ personId, amount: balance });
        }
    });
    
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);
    
    while (debtors.length > 0 && creditors.length > 0) {
        const debtor = debtors[0];
        const creditor = creditors[0];
        
        const amount = Math.min(debtor.amount, creditor.amount);
        
        if (amount > 0.01) {
            settlements.push({
                from: debtor.personId,
                to: creditor.personId,
                amount: amount
            });
        }
        
        debtor.amount -= amount;
        creditor.amount -= amount;
        
        if (debtor.amount < 0.01) debtors.shift();
        if (creditor.amount < 0.01) creditors.shift();
    }
    
    return settlements;
}

function groupExpensesByDay(trip) {
    const groups = {};
    trip.expenses.forEach(expense => {
        if (!groups[expense.date]) {
            groups[expense.date] = [];
        }
        groups[expense.date].push(expense);
    });
    return groups;
}

function getTopCategory(categories) {
    const entries = Object.entries(categories);
    if (entries.length === 0) return 'N/A';
    return entries.sort((a, b) => b[1] - a[1])[0][0];
}

function getTopCategoryAmount(categories) {
    const entries = Object.entries(categories);
    if (entries.length === 0) return 0;
    return entries.sort((a, b) => b[1] - a[1])[0][1];
}

// Utility Functions
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCurrency(amount, currencyCode) {
    const currency = appState.currencies[currencyCode];
    if (!currency) {
        // Fallback to USD if currency not found
        const fallback = appState.currencies['USD'];
        return `${fallback.symbol}${amount.toFixed(2)}`;
    }
    return `${currency.symbol}${amount.toFixed(2)}`;
}

function convertToNPR(amount, fromCurrency) {
    const rate = appState.currencies[fromCurrency]?.rate || 1;
    return amount * rate;
}

// Receipt Upload Functions
function handleReceiptUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        appState.currentReceipt = e.target.result;
        const preview = document.getElementById('receiptPreview');
        preview.innerHTML = `<img src="${e.target.result}" alt="Receipt">`;
        preview.classList.add('has-image');
    };
    reader.readAsDataURL(file);
}

function handleEditReceiptUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        appState.currentEditReceipt = e.target.result;
        const preview = document.getElementById('editReceiptPreview');
        preview.innerHTML = `<img src="${e.target.result}" alt="Receipt">`;
        preview.classList.add('has-image');
    };
    reader.readAsDataURL(file);
}

// Template Functions
function saveTemplate(e) {
    e.preventDefault();
    
    const template = {
        id: generateId(),
        name: document.getElementById('templateName').value,
        amount: parseFloat(document.getElementById('templateAmount').value) || 0,
        category: document.getElementById('templateCategory').value,
        splitType: document.getElementById('templateSplitType').value
    };
    
    appState.templates.push(template);
    saveState();
    hideModal('templateModal');
    renderTemplates();
    populateTemplateSelect();
}

function deleteTemplate(templateId) {
    if (confirm('Are you sure you want to delete this template?')) {
        appState.templates = appState.templates.filter(t => t.id !== templateId);
        saveState();
        renderTemplates();
        populateTemplateSelect();
    }
}

function applyTemplate() {
    const templateId = document.getElementById('expenseTemplate').value;
    if (!templateId) return;
    
    const template = appState.templates.find(t => t.id === templateId);
    if (!template) return;
    
    document.getElementById('expenseAmount').value = template.amount;
    document.getElementById('expenseCategory').value = template.category;
    document.getElementById('splitType').value = template.splitType;
    updateSplitUI();
}

// Category Functions
function saveCategory(e) {
    e.preventDefault();
    
    const category = {
        id: generateId(),
        name: document.getElementById('categoryName').value,
        icon: document.getElementById('categoryIcon').value
    };
    
    appState.categories.push(category);
    saveState();
    hideModal('categoryModal');
    renderCategories();
    populateCategorySelects();
}

function deleteCategory(categoryId) {
    if (confirm('Are you sure you want to delete this category?')) {
        appState.categories = appState.categories.filter(c => c.id !== categoryId);
        saveState();
        renderCategories();
        populateCategorySelects();
    }
}

// Partial Settlement Functions
function recordPartialPayment(from, to, totalAmount, currency) {
    const amount = prompt(`Enter payment amount (max: ${formatCurrency(totalAmount, currency)}):`);
    if (!amount) return;
    
    const paymentAmount = parseFloat(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
        alert('Please enter a valid amount');
        return;
    }
    
    if (paymentAmount > totalAmount) {
        alert('Payment amount cannot exceed total amount');
        return;
    }
    
    const trip = getCurrentTrip();
    if (!trip) return;
    
    if (!trip.settlementHistory) {
        trip.settlementHistory = [];
    }
    
    const existingSettlement = trip.settlementHistory.find(s => 
        s.from === from && s.to === to && !s.completed
    );
    
    if (existingSettlement) {
        existingSettlement.paidAmount += paymentAmount;
        existingSettlement.completed = existingSettlement.paidAmount >= totalAmount;
    } else {
        trip.settlementHistory.push({
            from,
            to,
            totalAmount,
            paidAmount: paymentAmount,
            completed: paymentAmount >= totalAmount,
            currency,
            date: new Date().toISOString()
        });
    }
    
    saveState();
    renderSettlement();
}

// PDF Export Function
function exportToPDF(trip) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(20);
    doc.text(`${trip.name} - Expense Report`, 14, 20);
    
    // Trip info
    doc.setFontSize(12);
    doc.text(`Destination: ${trip.destination}`, 14, 30);
    doc.text(`Dates: ${formatDate(trip.startDate)} - ${formatDate(trip.endDate)}`, 14, 38);
    doc.text(`Total Expenses: ${formatCurrency(calculateTripTotal(trip), trip.currency)}`, 14, 46);
    
    // Expenses table
    const tableData = trip.expenses.map(expense => {
        const paidBy = trip.friends.find(f => f.id === expense.paidBy);
        return [
            expense.description,
            formatCurrency(expense.amount, expense.currency),
            formatDate(expense.date),
            expense.category,
            paidBy ? paidBy.name : 'Unknown'
        ];
    });
    
    doc.autoTable({
        startY: 55,
        head: [['Description', 'Amount', 'Date', 'Category', 'Paid By']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [99, 102, 241] }
    });
    
    // Settlements
    const settlements = calculateSettlements(trip);
    if (settlements.length > 0) {
        const settlementData = settlements.map(s => {
            const from = trip.friends.find(f => f.id === s.from);
            const to = trip.friends.find(f => f.id === s.to);
            return [
                from ? from.name : 'Unknown',
                to ? to.name : 'Unknown',
                formatCurrency(s.amount, trip.currency)
            ];
        });
        
        doc.text('Settlements', 14, doc.lastAutoTable.finalY + 15);
        doc.autoTable({
            startY: doc.lastAutoTable.finalY + 20,
            head: [['From', 'To', 'Amount']],
            body: settlementData,
            theme: 'grid',
            headStyles: { fillColor: [99, 102, 241] }
        });
    }
    
    doc.save(`${trip.name}-expense-report.pdf`);
}

// Print Function
function printSummary() {
    window.print();
}

// Update exportData to handle PDF
const originalExportData = exportData;
exportData = function(format) {
    const trip = getCurrentTrip();
    const data = format === 'json' ? appState : trip;
    
    if (format === 'json') {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `trip-expense-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
    } else if (format === 'excel') {
        if (!trip) {
            alert('Please select a trip first');
            return;
        }
        exportToExcel(trip);
    } else if (format === 'pdf') {
        if (!trip) {
            alert('Please select a trip first');
            return;
        }
        exportToPDF(trip);
    }
};

// Keyboard Shortcuts
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + N: New expense
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            showModal('expenseModal');
        }
        
        // Ctrl/Cmd + S: Save (if modal is open)
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            const activeModal = document.querySelector('.modal.active');
            if (activeModal) {
                e.preventDefault();
                const form = activeModal.querySelector('form');
                if (form) form.dispatchEvent(new Event('submit'));
            }
        }
        
        // Escape: Close modal
        if (e.key === 'Escape') {
            const activeModal = document.querySelector('.modal.active');
            if (activeModal) {
                hideModal(activeModal.id);
            }
        }
        
        // Ctrl/Cmd + F: Focus search
        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            e.preventDefault();
            const searchInput = document.getElementById('expenseSearch');
            if (searchInput) searchInput.focus();
        }
    });
}


function saveSmartDefaults() {
    localStorage.setItem('tripExpenseTrackerSmartDefaults', JSON.stringify(smartDefaults));
}

function applySmartDefaults() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    // Set last used category
    const categorySelect = document.getElementById('expenseCategory');
    if (categorySelect && smartDefaults.lastCategory) {
        categorySelect.value = smartDefaults.lastCategory;
    }
    
    // Set last used currency
    const currencySelect = document.getElementById('expenseCurrency');
    if (currencySelect && smartDefaults.lastCurrency) {
        currencySelect.value = smartDefaults.lastCurrency;
    }
    
    // Set last paid by
    const paidBySelect = document.getElementById('expensePaidBy');
    if (paidBySelect && smartDefaults.lastPaidBy) {
        const friendExists = trip.friends.find(f => f.id === smartDefaults.lastPaidBy);
        if (friendExists) paidBySelect.value = smartDefaults.lastPaidBy;
    }
    
    // Set last split type
    const splitTypeSelect = document.getElementById('splitType');
    if (splitTypeSelect && smartDefaults.lastSplitType) {
        splitTypeSelect.value = smartDefaults.lastSplitType;
    }
}

// Auto-fill Suggestions
function showExpenseSuggestions() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const input = document.getElementById('expenseDescription');
    const datalist = document.getElementById('expenseSuggestions');
    const value = input.value.toLowerCase();
    
    if (value.length < 2) {
        datalist.innerHTML = '';
        return;
    }
    
    // Get unique descriptions from expenses
    const descriptions = [...new Set(trip.expenses.map(e => e.description))];
    const matches = descriptions.filter(d => d.toLowerCase().includes(value));
    
    datalist.innerHTML = matches.slice(0, 10).map(d => `<option value="${d}">`).join('');
}

// Amount Presets
function setAmount(amount) {
    document.getElementById('expenseAmount').value = amount;
}

function applyExpensePreset(preset) {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const presets = {
        lunch: { description: 'Lunch', amount: 15, category: 'food' },
        taxi: { description: 'Taxi ride', amount: 10, category: 'transport' },
        hotel: { description: 'Hotel stay', amount: 80, category: 'accommodation' },
        coffee: { description: 'Coffee', amount: 5, category: 'food' }
    };
    
    const presetData = presets[preset];
    if (presetData) {
        document.getElementById('expenseDescription').value = presetData.description;
        document.getElementById('expenseAmount').value = presetData.amount;
        document.getElementById('expenseCategory').value = presetData.category;
    }
}

// Select All Friends
function selectAllFriends() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    trip.friends.forEach(friend => {
        const checkbox = document.getElementById(`split_${friend.id}`);
        if (checkbox) checkbox.checked = true;
    });
    
    updateCustomSplitUI();
}

// Duplicate Expense
function duplicateExpense(expenseId) {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const expense = trip.expenses.find(e => e.id === expenseId);
    if (!expense) return;
    
    const newExpense = {
        ...expense,
        id: generateId(),
        description: expense.description + ' (copy)',
        date: new Date().toISOString().split('T')[0]
    };
    
    trip.expenses.push(newExpense);
    saveState();
    renderExpenses();
}

// Mobile Quick Add Functions
function setMobileAmount(amount) {
    document.getElementById('mobileExpenseAmount').value = amount;
}

// Voice Input Functions
let recognition = null;

function startVoiceInput(inputId) {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert('Voice input is not supported in your browser. Please use Chrome or Safari.');
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (recognition) {
        recognition.stop();
    }

    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    const input = document.getElementById(inputId);
    const iconBtn = input.parentElement.querySelector('.icon-btn');
    
    iconBtn.classList.add('listening');

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        
        if (inputId === 'mobileExpenseAmount') {
            // Extract number from speech
            const numberMatch = transcript.match(/[\d.]+/);
            if (numberMatch) {
                input.value = numberMatch[0];
            }
        } else {
            input.value = transcript;
        }
        
        iconBtn.classList.remove('listening');
        
        // Trigger smart category suggestion for description
        if (inputId === 'mobileExpenseDescription') {
            const category = suggestCategory(transcript);
            if (category !== 'other') {
                document.getElementById('mobileExpenseCategory').value = category;
            }
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        iconBtn.classList.remove('listening');
        
        if (event.error === 'not-allowed') {
            alert('Microphone access denied. Please allow microphone access to use voice input.');
        }
    };

    recognition.onend = () => {
        iconBtn.classList.remove('listening');
    };

    recognition.start();
}

// Mobile Receipt Upload
function handleMobileReceiptUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        appState.currentReceipt = e.target.result;
        const preview = document.getElementById('mobileReceiptPreview');
        preview.innerHTML = `<img src="${e.target.result}" alt="Receipt">`;
        preview.classList.add('has-image');
    };
    reader.readAsDataURL(file);
}

// Recent Expenses Quick Copy
function renderRecentExpensesQuick() {
    const container = document.getElementById('recentExpensesQuick');
    if (!container) return;
    
    const trip = getCurrentTrip();
    if (!trip || trip.expenses.length === 0) {
        container.innerHTML = '<p style="color: var(--gray); font-size: 0.875rem;">No recent expenses</p>';
        return;
    }
    
    const recentExpenses = trip.expenses.slice(-5).reverse();
    container.innerHTML = '';
    
    recentExpenses.forEach(expense => {
        const category = appState.categories.find(c => c.id === expense.category);
        const item = document.createElement('div');
        item.className = 'recent-expense-item';
        item.innerHTML = `
            <div class="recent-expense-info">
                <div class="recent-expense-desc">${expense.description}</div>
                <div class="recent-expense-meta">${formatCurrency(expense.amount, expense.currency)} • ${category ? category.name : expense.category}</div>
            </div>
            <button class="recent-expense-copy" onclick="copyRecentExpense('${expense.id}')" title="Copy this expense">
                <i class="fas fa-copy"></i>
            </button>
        `;
        container.appendChild(item);
    });
}

function copyRecentExpense(expenseId) {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const expense = trip.expenses.find(e => e.id === expenseId);
    if (!expense) return;
    
    document.getElementById('mobileExpenseAmount').value = expense.amount;
    document.getElementById('mobileExpenseDescription').value = expense.description;
    document.getElementById('mobileExpenseCategory').value = expense.category;
    document.getElementById('mobileExpensePaidBy').value = expense.paidBy;
}

// Swipe Gestures for Mobile
let touchStartX = 0;
let touchEndX = 0;
let currentSwipeItem = null;

function initializeSwipeGestures() {
    const expenseItems = document.querySelectorAll('.expense-item');
    
    expenseItems.forEach(item => {
        item.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
            currentSwipeItem = item;
        }, { passive: true });
        
        item.addEventListener('touchmove', (e) => {
            if (!currentSwipeItem) return;
            
            const touchX = e.changedTouches[0].screenX;
            const diff = touchStartX - touchX;
            
            if (diff > 0 && diff < 200) {
                currentSwipeItem.style.transform = `translateX(-${diff}px)`;
            }
        }, { passive: true });
        
        item.addEventListener('touchend', (e) => {
            if (!currentSwipeItem) return;
            
            touchEndX = e.changedTouches[0].screenX;
            const diff = touchStartX - touchEndX;
            
            if (diff > 100) {
                // Swipe left - show actions
                currentSwipeItem.classList.add('swipe-left');
                currentSwipeItem.style.transform = '';
                addSwipeActions(currentSwipeItem);
            } else {
                // Reset
                currentSwipeItem.classList.remove('swipe-left');
                currentSwipeItem.style.transform = '';
                removeSwipeActions(currentSwipeItem);
            }
            
            currentSwipeItem = null;
        }, { passive: true });
    });
}

function addSwipeActions(item) {
    if (item.querySelector('.swipe-actions')) return;
    
    const expenseId = item.querySelector('.expense-actions button[onclick*="deleteExpense"]')?.getAttribute('onclick')?.match(/'([^']+)'/)?.[1];
    if (!expenseId) return;
    
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'swipe-actions';
    actionsDiv.innerHTML = `
        <button class="swipe-action-btn duplicate" onclick="duplicateExpense('${expenseId}')">
            <i class="fas fa-copy"></i>
        </button>
        <button class="swipe-action-btn edit" onclick="editExpense('${expenseId}')">
            <i class="fas fa-edit"></i>
        </button>
        <button class="swipe-action-btn delete" onclick="deleteExpense('${expenseId}')">
            <i class="fas fa-trash"></i>
        </button>
    `;
    item.appendChild(actionsDiv);
}

function removeSwipeActions(item) {
    const actions = item.querySelector('.swipe-actions');
    if (actions) {
        actions.remove();
    }
}

// Close swipe actions when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.closest('.expense-item')) {
        document.querySelectorAll('.expense-item.swipe-left').forEach(item => {
            item.classList.remove('swipe-left');
            removeSwipeActions(item);
        });
    }
});

function populateMobileExpenseForm() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const paidBySelect = document.getElementById('mobileExpensePaidBy');
    paidBySelect.innerHTML = '';
    trip.friends.forEach(friend => {
        const option = document.createElement('option');
        option.value = friend.id;
        option.textContent = friend.name;
        paidBySelect.appendChild(option);
    });
    
    // Apply smart defaults
    if (smartDefaults.lastCategory) {
        document.getElementById('mobileExpenseCategory').value = smartDefaults.lastCategory;
    }
    if (smartDefaults.lastPaidBy) {
        const friendExists = trip.friends.find(f => f.id === smartDefaults.lastPaidBy);
        if (friendExists) paidBySelect.value = smartDefaults.lastPaidBy;
    }
    
    // Setup suggestions
    const descriptionInput = document.getElementById('mobileExpenseDescription');
    descriptionInput.addEventListener('input', showMobileExpenseSuggestions);
    
    // Render recent expenses for quick copy
    renderRecentExpensesQuick();
}

function showMobileExpenseSuggestions() {
    const trip = getCurrentTrip();
    if (!trip) return;
    
    const input = document.getElementById('mobileExpenseDescription');
    const datalist = document.getElementById('mobileExpenseSuggestions');
    const value = input.value.toLowerCase();
    
    if (value.length < 2) {
        datalist.innerHTML = '';
        return;
    }
    
    const descriptions = [...new Set(trip.expenses.map(e => e.description))];
    const matches = descriptions.filter(d => d.toLowerCase().includes(value));
    
    datalist.innerHTML = matches.slice(0, 10).map(d => `<option value="${d}">`).join('');
}

function saveMobileExpense(e) {
    e.preventDefault();
    
    const trip = getCurrentTrip();
    if (!trip) {
        alert('Please select a trip first');
        return;
    }
    
    if (trip.friends.length === 0) {
        alert('Please add friends to the trip first');
        return;
    }
    
    // Save smart defaults
    smartDefaults.lastCategory = document.getElementById('mobileExpenseCategory').value;
    smartDefaults.lastPaidBy = document.getElementById('mobileExpensePaidBy').value;
    saveSmartDefaults();
    
    const description = document.getElementById('mobileExpenseDescription').value;
    const category = document.getElementById('mobileExpenseCategory').value;
    
    // Auto-suggest category if still "other"
    if (category === 'other') {
        const suggestedCategory = suggestCategory(description);
        if (suggestedCategory !== 'other') {
            document.getElementById('mobileExpenseCategory').value = suggestedCategory;
        }
    }
    
    const expense = {
        id: generateId(),
        description: description,
        amount: parseFloat(document.getElementById('mobileExpenseAmount').value),
        currency: trip.currency,
        date: new Date().toISOString().split('T')[0],
        category: document.getElementById('mobileExpenseCategory').value,
        paidBy: document.getElementById('mobileExpensePaidBy').value,
        splitType: 'equal',
        splitAmong: trip.friends.map(f => f.id),
        customSplits: {},
        receipt: appState.currentReceipt,
        notes: ''
    };
    
    trip.expenses.push(expense);
    appState.currentReceipt = null;
    saveState();
    hideModal('mobileExpenseModal');
    document.getElementById('mobileExpenseForm').reset();
    document.getElementById('mobileReceiptPreview').innerHTML = '';
    document.getElementById('mobileReceiptPreview').classList.remove('has-image');
    renderAll();
}

// Smart Category Suggestions
function suggestCategory(description) {
    const keywords = {
        food: ['food', 'dinner', 'lunch', 'breakfast', 'restaurant', 'cafe', 'coffee', 'meal', 'eat', 'drink', 'bar', 'snack'],
        transport: ['taxi', 'uber', 'grab', 'bus', 'train', 'flight', 'airport', 'gas', 'fuel', 'parking', 'rental', 'car', 'bike', 'scooter'],
        accommodation: ['hotel', 'hostel', 'airbnb', 'room', 'stay', 'lodging', 'resort', 'booking'],
        activities: ['tour', 'ticket', 'museum', 'park', 'beach', 'hike', 'activity', 'excursion', 'adventure', 'show', 'concert', 'movie'],
        shopping: ['shop', 'store', 'mall', 'market', 'buy', 'purchase', 'souvenir', 'gift', 'clothes', 'shopping']
    };
    
    const desc = description.toLowerCase();
    
    for (const [category, words] of Object.entries(keywords)) {
        if (words.some(word => desc.includes(word))) {
            return category;
        }
    }
    
    return 'other';
}

// Override populateExpenseForm to apply smart defaults and auto-suggest
const originalPopulateExpenseForm = populateExpenseForm;
populateExpenseForm = function() {
    originalPopulateExpenseForm();
    applySmartDefaults();
};
