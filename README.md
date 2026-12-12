# Trip Expense Tracker

A beautiful and comprehensive web application for tracking and splitting trip expenses among friends. Perfect for group trips like your Bali adventure!

## Features

### Core Functionality
- **Multi-Trip Support**: Manage multiple trips simultaneously
- **Friend Management**: Add and remove friends from each trip
- **Expense Tracking**: Log expenses with descriptions, amounts, dates, and categories
- **Flexible Splitting**: Split expenses equally or use custom ratios
- **Settlement Calculator**: Automatically calculates who owes whom

### Currency Support
- **Built-in Currencies**: USD ($), INR (₹), and NPR (रू)
- **Custom Currencies**: Add any foreign currency with custom exchange rates
- **Exchange Rate Management**: Set and update exchange rates in the settings
- **Local Currency**: NPR (Nepali Rupee) set as local currency

### Summary & Reports
- **Day-wise Summary**: View expenses grouped by day
- **Category Summary**: Breakdown by expense categories (Food, Transport, Accommodation, etc.)
- **Person Summary**: See how much each person paid vs. their share
- **Settlement Overview**: Clear view of pending settlements

### Data Management
- **Auto-save**: Data automatically saved to IndexedDB, with localStorage fallback if IndexedDB cannot be opened
- **JSON Backup**: Export complete app data as JSON
- **Excel Export**: Export a trip report as XLSX (Excel-compatible)
- **Restore**: Replace the current app data with a validated JSON backup
- **Clear Data**: Option to clear all data and start fresh

## Getting Started

1. From the repository, run `python3 -m http.server 8000` and open `http://localhost:8000` in your browser
2. Create your first trip by clicking "New Trip"
3. Add friends to your trip
4. Start adding expenses!

## How to Use

### Creating a Trip
1. Click "New Trip" button
2. Enter trip name (e.g., "Bali Trip 2024")
3. Enter destination (e.g., "Bali, Indonesia")
4. Set start and end dates
5. Choose default currency
6. Click "Create Trip"

### Adding Friends
1. Select your trip from the dropdown
2. Go to "Friends" section
3. Click "Add Friend"
4. Enter friend's name and optional email
5. Click "Add Friend"

### Adding Expenses
1. Go to "Expenses" section
2. Click "Add Expense"
3. Fill in expense details:
   - Description (e.g., "Dinner at restaurant")
   - Amount and currency
   - Date
   - Category (Food, Transport, etc.)
   - Who paid
   - Split type (Equal or Custom)
4. Select which friends to split among
5. If custom split, enter individual amounts
6. Click "Add Expense"

### Viewing Settlements
1. Go to "Settlement" section
2. See who owes whom and how much
3. Use this to settle up at the end of the trip

### Managing Currencies
1. Go to "Settings" section
2. View available currencies
3. Add custom currencies with exchange rates
4. Update exchange rates as needed

### Backup & Restore
- **Backup**: Click "Backup" in sidebar or export JSON from settings
- **Restore**: Click "Restore" in sidebar and select your JSON file. Restoring replaces all current data; export a backup first. Inconsistent backups are rejected.
- **Export to Excel**: Go to Summary section and click "Export Excel"

## Expense Categories

- Food & Dining
- Transportation
- Accommodation
- Activities & Entertainment
- Shopping
- Other

## Currency Exchange

All calculations are performed in NPR (Nepali Rupee) as the base currency. Exchange rates are used to convert foreign currencies to NPR for accurate calculations.

Rates are manual, not live. Changing a rate recalculates past expenses in that currency; payments are recorded at the rate in effect when paid.

Default exchange rates (can be updated in settings):
- 1 USD = 133.50 NPR
- 1 INR = 1.60 NPR
- 1 NPR = 1 NPR

## Technical Details

- **Pure HTML/CSS/JavaScript**: No frameworks required
- **Storage**: Data persists in IndexedDB, or in localStorage if IndexedDB cannot be opened. Browser storage can be cleared or evicted; keep JSON backups.
- **Responsive Design**: Works on desktop and mobile
- **Modern UI**: Clean, intuitive interface with smooth animations

## Development and tests

No build step is required. Serve the repository over HTTP as above. Run the core regression tests with Node.js 18 or newer:

```sh
node --test tests/core.test.js
```

Excel exports contain participants and custom splits for re-import. Import matches friends by name; use unique names. Older Excel files without participant data can only be safely imported as equal splits. JSON backups are the preferred full-fidelity backup, including receipts and payment history.

## Browser Compatibility

Works on all modern browsers:
- Chrome/Edge
- Firefox
- Safari
- Opera

## Tips for Your Bali Trip

1. **Set up before you go**: Create your trip and add friends before leaving
2. **Track daily**: Add expenses each day to avoid forgetting
3. **Use categories**: Helps with budget analysis
4. **Custom splits**: Perfect for when someone doesn't participate in an activity
5. **Backup regularly**: Export JSON backup before clearing browser data

## Privacy

- Trip data is stored locally in your browser and is not intentionally uploaded by the application.
- On page load, your browser requests fonts, icons, and JavaScript libraries from Google Fonts, cdnjs, and Flaticon. These services can receive normal request metadata such as your IP address. PDF and Excel features require the external libraries to load.
- There is no service worker or guaranteed offline support. To reduce third-party requests and support offline use, bundle these dependencies locally.

## License

Free to use for personal trips.

---

Happy travels! 🌴✈️
