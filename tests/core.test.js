const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function app() {
  const elements = {};
  const storage = {};
  const ctx = {console, setTimeout, clearTimeout, alert() {}, confirm: () => true,
    localStorage: {getItem: key => storage[key] ?? null, setItem: (key, val) => storage[key] = val, removeItem: key => delete storage[key]},
    document: {addEventListener() {}, getElementById: id => elements[id] ||= {value: '', classList: {add(){}, remove(){}}, querySelector: () => null}},
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('app.js', 'utf8'), ctx);
  return {ctx, elements, storage, run: code => vm.runInContext(code, ctx)};
}

test('split validation rejects missing and unbalanced shares', () => {
  const {run} = app();
  assert.equal(run("validateSplit(10, 'custom', ['a','b'], {a: 4, b: 6})"), true);
  assert.equal(run("validateSplit(10, 'custom', ['a','b'], {a: 4, b: 5})"), false);
  assert.equal(run("validateSplit(10, 'equal', [], {})"), false);
  assert.equal(run("validateSplit(10, 'custom', ['a'], {a: NaN})"), false);
});

test('settlements account for full and partial payments in base currency', () => {
  const {run} = app();
  run(`var trip = {friends:[{id:'a',name:'A'}, {id:'b',name:'B'}], expenses:[{amount:100,currency:'NPR',paidBy:'a',splitType:'equal',splitAmong:['a','b']}], settlementHistory:[]}`);
  assert.equal(run('calculateSettlements(trip)[0].amount'), 50);
  run("trip.settlementHistory.push({from:'b', to:'a', amountNPR:20})");
  assert.equal(run('calculateSettlements(trip)[0].amount'), 30);
  run("trip.settlementHistory.push({from:'b', to:'a', paidAmount:30, currency:'NPR', completed:true})");
  assert.equal(run('calculateSettlements(trip).length'), 0);
});

test('editing a trip preserves children and cancel does not remove it', () => {
  const {run, elements, storage} = app();
  run(`appState.trips = [{id:'t', name:'Old',destination:'D',startDate:'2026-01-01',endDate:'2026-01-02',currency:'USD',friends:[{id:'a'}],expenses:[{id:'e'}],settlementHistory:[]}]; appState.currentTripId='t'; renderAll = () => {};`);
  run("editTrip('t'); hideModal('tripModal')");
  assert.equal(run('appState.trips.length'), 1);
  run("editTrip('t')");
  elements.tripName.value = 'New';
  run('saveTrip({preventDefault(){}})');
  assert.equal(run('appState.trips[0].name'), 'New');
  assert.equal(run('appState.trips[0].expenses[0].id'), 'e');
  assert.ok(storage.tripExpenseTracker);
});

test('backup validation rejects broken references and unsafe inline IDs', () => {
  const {run} = app();
  run(`var backup = JSON.parse(JSON.stringify(appState)); backup.trips = [{id:'t',name:'Trip',destination:'D',startDate:'2026-01-01',endDate:'2026-01-02',currency:'USD',friends:[{id:'a',name:'A'}],expenses:[{id:'e',description:'x',amount:10,currency:'USD',date:'2026-01-01',category:'food',paidBy:'a',splitType:'equal',splitAmong:['a'],customSplits:{}}]}];`);
  assert.equal(run('validateBackup(backup)'), true);
  run("backup.trips[0].expenses[0].paidBy = 'missing'");
  assert.equal(run('validateBackup(backup)'), false);
  run("backup.trips[0].expenses[0].paidBy = 'a'; backup.trips[0].id = \"x');alert(1)//\"");
  assert.equal(run('validateBackup(backup)'), false);
});

test('HTML escaping and currency conversions', () => {
  const {run} = app();
  assert.equal(run(`escapeHtml('<img src=x onerror="x">')`), '&lt;img src=x onerror=&quot;x&quot;&gt;');
  assert.equal(run("convertToNPR(2, 'USD')"), 267);
});
