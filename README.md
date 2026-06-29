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
- **Auto-save**: All data automatically saved to browser localStorage
- **JSON Backup**: Export complete app data as JSON
- **Excel Export**: Export trip expenses to CSV (Excel-compatible)
- **Restore**: Import JSON backups to restore data
- **Clear Data**: Option to clear all data and start fresh

## Getting Started

1. Open `index.html` in your web browser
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
- **Restore**: Click "Restore" in sidebar and select your JSON file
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

Default exchange rates (can be updated in settings):
- 1 USD = 133.50 NPR
- 1 INR = 1.60 NPR
- 1 NPR = 1 NPR

## Technical Details

- **Pure HTML/CSS/JavaScript**: No frameworks required
- **LocalStorage**: Data persists in browser
- **Responsive Design**: Works on desktop and mobile
- **Modern UI**: Clean, intuitive interface with smooth animations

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

- All data is stored locally in your browser
- No data is sent to any server
- You have full control over your data

## License

Free to use for personal trips.

---

Happy travels! 🌴✈️
