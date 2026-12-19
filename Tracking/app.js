const initialMenuItems = [
  { id: 'paneer-tikka', name: 'Tandoori Paneer Tikka', category: 'Starters', vegetarian: true, image: 'assets/images/paneer-tikka.png', description: 'Smoky paneer, mint chutney, pickled onion.' },
  { id: 'chicken-tikka', name: 'Murgh Malai Tikka', category: 'Starters', vegetarian: false, image: 'assets/images/chicken-tikka.png', description: 'Cream-marinated chicken, charcoal grilled.' },
  { id: 'butter-chicken', name: 'Butter Chicken', category: 'Mains', vegetarian: false, image: 'assets/images/butter-chicken.png', description: 'Slow-cooked tomato gravy, cream, kasuri methi.' },
  { id: 'dal-makhani', name: 'Dal Baadshahi', category: 'Mains', vegetarian: true, image: 'assets/images/dal-makhani.png', description: 'Black lentils simmered overnight, finished with butter.' },
  { id: 'biryani', name: 'Dum Gosht Biryani', category: 'Mains', vegetarian: false, image: 'assets/images/biryani.png', description: 'Fragrant basmati, slow-cooked lamb, saffron.' },
  { id: 'gulab-jamun', name: 'Gulab Jamun', category: 'Desserts', vegetarian: true, image: 'assets/images/gulab-jamun.png', description: 'Warm khoya dumplings, rose syrup, pistachio.' },
  { id: 'masala-soda', name: 'House Masala Soda', category: 'Drinks', vegetarian: true, image: 'assets/images/masala-soda.png', description: 'Fresh lime, sparkling soda, house spice blend.' },
  { id: 'naan', name: 'Garlic Butter Naan', category: 'Sides', vegetarian: true, image: 'assets/images/naan.png', description: 'Tandoor-baked, brushed with garlic butter.' },
  { id: 'still-water', name: 'Mineral Water', category: 'Drinks', type: 'Non-alcoholic', vegetarian: true, image: 'assets/images/mineral-water.png', description: 'Chilled bottled mineral water.' },
  { id: 'sparkling-water', name: 'Sparkling Water', category: 'Drinks', type: 'Non-alcoholic', vegetarian: true, image: 'assets/images/sparkling-water.png', description: 'Chilled, lightly sparkling bottled water.' },
  { id: 'red-bull', name: 'Red Bull Energy Drink', category: 'Drinks', type: 'Non-alcoholic', vegetarian: true, image: 'assets/images/red-bull.png', description: 'Chilled energy drink, served by the can.' },
  { id: 'cola', name: 'Cola & Soft Drinks', category: 'Drinks', type: 'Non-alcoholic', vegetarian: true, image: 'assets/images/soft-drinks.png', description: 'Cola, lemon-lime soda, and assorted soft drinks.' },
  { id: 'fresh-juice', name: 'Fresh Orange Juice', category: 'Drinks', type: 'Non-alcoholic', vegetarian: true, image: 'assets/images/fresh-juice.png', description: 'Chilled freshly squeezed orange juice.' },
  { id: 'house-beer', name: 'House Lager Beer', category: 'Alcoholic drinks', type: 'Alcoholic', vegetarian: false, image: 'assets/images/beer.png', description: 'Chilled house lager. Serve responsibly; age checks apply.' },
  { id: 'red-wine', name: 'House Red Wine', category: 'Alcoholic drinks', type: 'Alcoholic', vegetarian: false, image: 'assets/images/red-wine.png', description: 'House red wine, served by the glass. Age checks apply.' },
  { id: 'whisky', name: 'House Whisky', category: 'Alcoholic drinks', type: 'Alcoholic', vegetarian: false, image: 'assets/images/whisky.png', description: 'House whisky, served neat or with a mixer. Age checks apply.' },
  { id: 'gin-tonic', name: 'Gin & Tonic', category: 'Alcoholic drinks', type: 'Alcoholic', vegetarian: false, image: 'assets/images/gin-tonic.png', description: 'Gin, tonic, and fresh lime. Age checks apply.' }
];

const initialTables = [
  { id: 1, status: 'occupied', duration: '42 min' },
  { id: 2, status: 'occupied', duration: '28 min' },
  { id: 3, status: 'available' },
  { id: 4, status: 'occupied', duration: '1h 12m' },
  { id: 5, status: 'available' },
  { id: 6, status: 'occupied', duration: '19 min' },
  { id: 7, status: 'occupied', duration: '56 min' },
  { id: 8, status: 'available' },
  { id: 9, status: 'occupied', duration: '35 min' },
  { id: 10, status: 'occupied', duration: '1h 05m' },
  { id: 11, status: 'available' },
  { id: 12, status: 'occupied', duration: '23 min' },
  { id: 13, status: 'occupied', duration: '47 min' },
  { id: 14, status: 'available' },
  { id: 15, status: 'occupied', duration: '31 min' },
  { id: 16, status: 'available' },
  { id: 17, status: 'occupied', duration: '1h 22m' },
  { id: 18, status: 'occupied', duration: '16 min' }
].map(({ duration, ...table }) => ({
  ...table,
  staffName: '',
  staffId: '',
  staffRole: '',
  ...(duration ? { seatedAt: Date.now() - durationMinutes(duration) * 60000 } : {})
}));

const initialOrders = [
  { id: 'BD-1042', table: 4, guest: 'Kabir Shah', items: [{ id: 'chicken-tikka', qty: 1 }, { id: 'butter-chicken', qty: 2 }, { id: 'naan', qty: 3 }], status: 'preparing', created: Date.now() - 13 * 60000, note: 'One butter chicken, medium spice' },
  { id: 'BD-1041', table: 9, guest: 'Anika Rao', items: [{ id: 'paneer-tikka', qty: 1 }, { id: 'biryani', qty: 1 }], status: 'ready', created: Date.now() - 11 * 60000, note: 'Extra mint chutney' },
  { id: 'BD-1040', table: 2, guest: 'Priya Kapoor', items: [{ id: 'dal-makhani', qty: 1 }, { id: 'naan', qty: 4 }], status: 'preparing', created: Date.now() - 8 * 60000, note: 'Gluten-free naan for one' },
  { id: 'BD-1039', table: 12, guest: 'Simran Gill', items: [{ id: 'biryani', qty: 2 }, { id: 'masala-soda', qty: 2 }], status: 'preparing', created: Date.now() - 7 * 60000, note: '' },
  { id: 'BD-1038', table: 1, guest: 'Aarav Mehta', items: [{ id: 'butter-chicken', qty: 1 }, { id: 'gulab-jamun', qty: 2 }], status: 'served', created: Date.now() - 29 * 60000, note: '' },
  { id: 'BD-1037', table: 6, guest: 'Mira Patel', items: [{ id: 'paneer-tikka', qty: 2 }, { id: 'dal-makhani', qty: 1 }], status: 'ready', created: Date.now() - 5 * 60000, note: 'No onion or garlic' },
  { id: 'BD-1036', table: 7, guest: 'Dev Malhotra', items: [{ id: 'chicken-tikka', qty: 2 }, { id: 'biryani', qty: 1 }], status: 'served', created: Date.now() - 50 * 60000, note: '' },
  { id: 'BD-1035', table: 10, guest: 'Rohan Desai', items: [{ id: 'butter-chicken', qty: 2 }, { id: 'naan', qty: 3 }], status: 'served', created: Date.now() - 44 * 60000, note: '' }
].map(order => ({
  ...order,
  guestId: `DEMO-G-${String(70000 + order.table).padStart(6, '0')}`,
  staffName: '',
  staffId: '',
  staffRole: '',
  kitchenActions: []
}));

const initialActivity = [
  { initials: 'FT', name: 'Floor team', action: 'opened service at', target: 'Table 2', time: '2 min ago' },
  { initials: 'KT', name: 'Kitchen team', action: 'marked order', target: '#BD-1041 ready', time: '5 min ago' },
  { initials: 'FT', name: 'Floor team', action: 'started a new table at', target: 'Table 6', time: '11 min ago' }
];

function structuredCloneSafe(value) { return JSON.parse(JSON.stringify(value)); }
let menuItems = structuredCloneSafe(initialMenuItems);

function normalizeRestaurantState(value) {
  const guestRecords = new Map();
  const addGuest = (id, name) => {
    if (typeof id !== 'string' || !id.trim() || typeof name !== 'string' || !name.trim()) return;
    const guestId = id.trim();
    const key = guestId.toLowerCase();
    if (!guestRecords.has(key)) guestRecords.set(key, { id: guestId, name: name.trim() });
  };
  (Array.isArray(value.guests) ? value.guests : []).forEach(guest => {
    addGuest(guest?.id || guest?.guestId, guest?.name);
  });
  (Array.isArray(value.tables) ? value.tables : []).forEach(table => {
    addGuest(table.guestId, table.guest);
  });
  const tables = (Array.isArray(value.tables) ? value.tables : []).map(table => {
    const { guests, guest, guestId, memberNumber, ...savedTable } = table;
    return { ...savedTable, status: table.status === 'occupied' ? 'occupied' : 'available' };
  });
  const orders = (Array.isArray(value.orders) ? value.orders : []).map(order => {
    const { memberNumber, ...savedOrder } = order;
    addGuest(savedOrder.guestId, savedOrder.guest);
    return savedOrder;
  });
  return { ...value, tables, orders, guests: [...guestRecords.values()] };
}

const defaultState = () => normalizeRestaurantState({
  tables: structuredCloneSafe(initialTables),
  orders: structuredCloneSafe(initialOrders),
  activity: structuredCloneSafe(initialActivity),
  guests: initialOrders.map(order => ({ id: order.guestId, name: order.guest })),
  menu: structuredCloneSafe(initialMenuItems)
});

function readState() {
  try {
    const saved = localStorage.getItem('baadshah-restaurant-v1');
    if (!saved) return defaultState();
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.tables) || !Array.isArray(parsed.orders)) return defaultState();
    const normalized = normalizeRestaurantState({
      ...defaultState(),
      ...parsed,
      guests: Array.isArray(parsed.guests) ? parsed.guests : [],
    });
    normalized.menu = Array.isArray(parsed.menu)
      ? parsed.menu.filter(item => item && typeof item.id === 'string').map(item => ({ ...item, active: item.active !== false }))
      : structuredCloneSafe(initialMenuItems);
    normalized.orders = normalized.orders.map(order => ({
      ...order,
      staffName: typeof order.staffName === 'string' ? order.staffName : '',
      staffId: typeof order.staffId === 'string' ? order.staffId : '',
      kitchenActions: Array.isArray(order.kitchenActions) ? order.kitchenActions.filter(action => action && ['started', 'ready'].includes(action.type) && typeof action.staffId === 'string' && typeof action.staffName === 'string' && Number.isFinite(action.at)) : [],
      servedBy: order.servedBy && typeof order.servedBy.staffId === 'string' && typeof order.servedBy.staffName === 'string' ? order.servedBy : null,
      staffRole: order.staffRole === 'Captain' || order.staffRole === 'Waiter' || order.staffRole === 'Admin' ? order.staffRole : ''
    }));
    return normalized;
  } catch (error) {
    console.error('Unable to load saved restaurant service data.', error);
    return defaultState();
  }
}

function removeLegacyLocalState() {
  try {
    localStorage.removeItem('baadshah-restaurant-v1');
  } catch (error) {
    console.error('Unable to remove the legacy browser copy of restaurant data.', error);
  }
}

let state = readState();
menuItems = state.menu;
function readAuthToken() {
  try {
    return sessionStorage.getItem('baadshah-auth-token-v2') || '';
  } catch (error) {
    console.error('Unable to read the staff session for this tab.', error);
    return '';
  }
}

let authToken = readAuthToken();
let currentStaff = null;
let localDevelopmentMode = false;
let stateRevision = null;
let stateWritePending = false;
let syncRequestInProgress = false;
let activeView = currentStaff?.role === 'Kitchen staff' ? 'kitchen' : 'captain';
let liveOrderFilter = 'all';
let kitchenFilter = 'all';
let menuFilter = 'All';
let toastTimeout;
let tableLayoutsDatabase;
const tableLayoutUrls = new Map();

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const itemById = id => menuItems.find(item => item.id === id);
const tableLayoutTypes = ['round', 'square', 'booth'];
const defaultTableLayoutType = tableId => tableLayoutTypes[(Number(tableId) - 1) % tableLayoutTypes.length];
const tableLayoutPath = layout => {
  return `assets/images/table-layouts/${layout}-table.png`;
};
const tableDisplayName = table => `Table ${table.displayNumber || table.id}${typeof table.name === 'string' && table.name.trim() ? ` · ${table.name.trim()}` : ''}`;
const elapsedMinutes = order => Math.max(0, Math.floor((Date.now() - order.created) / 60000));
function durationMinutes(duration) {
  const hours = Number(String(duration || '').match(/(\d+)\s*h/i)?.[1] || 0);
  const minutes = Number(String(duration || '').match(/(\d+)\s*m(?:in)?/i)?.[1] || 0);
  return hours * 60 + minutes;
}
function elapsedLabel(timestamp) {
  const minutes = Math.max(0, Math.floor((Date.now() - Number(timestamp || Date.now())) / 60000));
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m` : `${minutes} min`;
}
const initialsFor = name => name.split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase();
const statusLabel = status => status === 'preparing' ? 'PREPARING' : status === 'ready' ? 'READY' : status === 'cancelled' ? 'CANCELLED' : 'SERVED';
const tableStatusLabel = status => status === 'occupied' ? 'Occupied' : 'Available';

async function apiRequest(url, options = {}) {
  const headers = { Accept: 'application/json', ...(options.headers || {}) };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  const response = await fetch(url, { ...options, headers });
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error('The server returned an invalid response.');
  }
  if (!response.ok) {
    const error = new Error(payload.error || `The server returned HTTP ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

function applyServerState(payload, render = true) {
  if (!payload || !payload.state) return false;
  const identityChanged = payload.staff && currentStaff && payload.staff.id === currentStaff.id &&
    (payload.staff.name !== currentStaff.name || payload.staff.role !== currentStaff.role);
  state = normalizeRestaurantState(payload.state);
  state.menu = Array.isArray(state.menu) ? state.menu.map(item => ({ ...item, active: item.active !== false })) : structuredCloneSafe(initialMenuItems);
  state.guests = Array.isArray(state.guests) ? state.guests : [];
  state.activity = Array.isArray(state.activity) ? state.activity : [];
  menuItems = state.menu;
  stateRevision = payload.revision;
  if (payload.staff && currentStaff && payload.staff.id === currentStaff.id) currentStaff = payload.staff;
  if (identityChanged) {
    activeView = defaultViewForStaff();
    applyStaffWorkspace();
    navigate(activeView);
  }
  if (render && currentStaff) renderAll();
  return true;
}

function clearAuthSession(message) {
  try {
    sessionStorage.removeItem('baadshah-auth-token-v2');
  } catch (error) {
    console.error('Unable to clear the staff session for this tab.', error);
  }
  authToken = '';
  currentStaff = null;
  stateRevision = null;
  $('#modal-root').innerHTML = '';
  renderStaffLogin(false, message);
}

async function saveState(previousState) {
  if (!authToken || !currentStaff || !Number.isInteger(stateRevision)) {
    throw new Error('Sign in before saving restaurant changes.');
  }
  stateWritePending = true;
  try {
    const response = await apiRequest('/api/state', {
      method: 'PUT',
      body: JSON.stringify({ revision: stateRevision, state })
    });
    applyServerState(response, false);
  } catch (error) {
    if (error.status === 401) {
      clearAuthSession('Your sign-in expired. Sign in again to continue.');
      throw error;
    }
    if (error.status === 409) {
      try {
        const latest = await apiRequest('/api/state');
        applyServerState(latest);
      } catch (refreshError) {
        console.error('Unable to refresh restaurant data after a concurrent update.', refreshError);
      }
      const conflict = new Error('Another staff member changed this data. The latest version was loaded. Reopen the editor and try again.');
      conflict.status = 409;
      throw conflict;
    }
    state = previousState;
    menuItems = state.menu;
    renderAll();
    console.error('Unable to save restaurant changes to the server.', error);
    throw new Error(error.message || 'Could not save changes to the restaurant server.');
  } finally {
    stateWritePending = false;
  }
}

async function syncServerState() {
  if (!authToken || !currentStaff || stateWritePending || syncRequestInProgress || $('#modal-root').childElementCount > 0) return;
  syncRequestInProgress = true;
  try {
    const latest = await apiRequest('/api/state');
    const identityChanged = latest.staff && currentStaff &&
      (latest.staff.name !== currentStaff.name || latest.staff.role !== currentStaff.role);
    if (latest.revision !== stateRevision || identityChanged) applyServerState(latest);
  } catch (error) {
    if (error.status === 401) clearAuthSession('Your sign-in expired. Sign in again to continue.');
    else console.error('Unable to refresh shared restaurant data.', error);
  } finally {
    syncRequestInProgress = false;
  }
}

function openTableLayoutsDatabase() {
  if (tableLayoutsDatabase) return tableLayoutsDatabase;
  tableLayoutsDatabase = new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('This browser does not support table-layout image storage.'));
      return;
    }
    const request = window.indexedDB.open('baadshah-restaurant-table-layouts', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('layouts')) {
        request.result.createObjectStore('layouts', { keyPath: 'tableId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open table-layout image storage.'));
  });
  return tableLayoutsDatabase;
}

function getSavedTableLayouts() {
  return openTableLayoutsDatabase().then(database => new Promise((resolve, reject) => {
    const transaction = database.transaction('layouts', 'readonly');
    const request = transaction.objectStore('layouts').getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not read saved table layouts.'));
  }));
}

function writeSavedTableLayout(tableId, image) {
  return openTableLayoutsDatabase().then(database => new Promise((resolve, reject) => {
    const transaction = database.transaction('layouts', 'readwrite');
    transaction.objectStore('layouts').put({ tableId, image });
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Could not save this table layout.'));
    transaction.onabort = () => reject(transaction.error || new Error('Saving this table layout was cancelled.'));
  }));
}

function deleteSavedTableLayout(tableId) {
  return openTableLayoutsDatabase().then(database => new Promise((resolve, reject) => {
    const transaction = database.transaction('layouts', 'readwrite');
    transaction.objectStore('layouts').delete(tableId);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Could not restore the default table layout.'));
    transaction.onabort = () => reject(transaction.error || new Error('Restoring the default table layout was cancelled.'));
  }));
}

function loadSavedTableLayouts() {
  return getSavedTableLayouts().then(layouts => {
    layouts.forEach(({ tableId, image }) => {
      if (image instanceof Blob) tableLayoutUrls.set(tableId, URL.createObjectURL(image));
    });
    renderTables();
    if (activeView === 'floor') renderFloor();
  });
}

function inspectTableImage(file) {
  const maxBytes = 4 * 1024 * 1024;
  const supportedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];
  if (file.size > maxBytes) return Promise.reject(new Error('Choose an image smaller than 4 MB.'));
  if (file.type && !supportedTypes.includes(file.type)) return Promise.reject(new Error('Use a PNG, JPG, WebP, GIF, or AVIF image.'));
  return new Promise((resolve, reject) => {
    const temporaryUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(temporaryUrl);
      if (image.naturalWidth > 3000 || image.naturalHeight > 3000) {
        reject(new Error('Choose an image with dimensions no larger than 3000 × 3000.'));
        return;
      }
      resolve();
    };
    image.onerror = () => {
      URL.revokeObjectURL(temporaryUrl);
      reject(new Error('The selected image could not be opened.'));
    };
    image.src = temporaryUrl;
  });
}

function inspectPngImage(file) {
  if (file.type && file.type !== 'image/png') return Promise.reject(new Error('Menu images must be PNG files.'));
  return file.slice(0, 8).arrayBuffer().then(buffer => {
    const signature = Array.from(new Uint8Array(buffer));
    if (signature.join(',') !== '137,80,78,71,13,10,26,10') throw new Error('This file is not a valid PNG image.');
    return inspectTableImage(file);
  });
}

async function commitState(previousState) {
  try {
    await saveState(previousState);
    renderAll();
    return true;
  } catch (error) {
    console.error('Restaurant changes were not saved.', error);
    if (error.status === 409) $('#modal-root').innerHTML = '';
    showToast(error.message || 'Could not save changes to the restaurant server.');
    return false;
  }
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2600);
}

function isKitchenStaff() {
  return currentStaff?.role === 'Kitchen staff';
}

function defaultViewForStaff(staff = currentStaff) {
  return staff?.role === 'Admin' ? 'admin' : staff?.role === 'Kitchen staff' ? 'kitchen' : 'captain';
}

function hasAccessToView(view) {
  if (!currentStaff) return false;
  if (isKitchenStaff()) return view === 'kitchen';
  if (view === 'admin') return currentStaff.role === 'Admin';
  return view !== 'kitchen' || currentStaff.role === 'Admin';
}

function recordStaffActivity(staff, action, target) {
  state.activity.unshift({
    initials: initialsFor(staff.name),
    name: staff.name,
    staffId: staff.id,
    role: staff.role,
    action,
    target,
    time: 'Just now'
  });
  state.activity = state.activity.slice(0, 100);
}

function renderStaffLogin(setupRequired = false, errorMessage = '') {
  const loginRoot = $('#staff-login-root');
  $('#app-shell').hidden = true;
  const form = setupRequired
    ? `<h1>Set up administrator</h1><p class="staff-login-intro">Create the first administrator. The one-time setup key comes from the server administrator.</p><form class="staff-login-form" id="admin-setup-form"><label class="staff-login-field" for="setup-key">One-time setup key<input id="setup-key" type="password" autocomplete="one-time-code" required></label><label class="staff-login-field" for="setup-staff-id">Administrator staff ID<input id="setup-staff-id" type="text" inputmode="numeric" pattern="[0-9]{1,32}" maxlength="32" placeholder="Enter your assigned number" autocomplete="username" required></label><label class="staff-login-field" for="setup-staff-name">Administrator name<input id="setup-staff-name" type="text" maxlength="60" autocomplete="name" required></label><label class="staff-login-field" for="setup-password">Password<input id="setup-password" type="password" maxlength="128" autocomplete="new-password" required></label><button class="staff-login-submit" type="submit">Create administrator</button></form>`
    : `<h1>Staff sign in</h1><p class="staff-login-intro">Use the staff ID number and password assigned by your administrator.</p><form class="staff-login-form" id="staff-login-form"><label class="staff-login-field" for="staff-login-id">Staff ID number<input id="staff-login-id" name="staffId" type="text" inputmode="numeric" maxlength="32" placeholder="e.g. 101" autocomplete="username" required></label><label class="staff-login-field" for="staff-login-password">Password<input id="staff-login-password" name="password" type="password" autocomplete="current-password" required></label><button class="staff-login-submit" type="submit">Sign in to dashboard</button></form>`;
  loginRoot.innerHTML = `<main class="staff-login-screen"><section class="staff-login-card"><div class="staff-login-brand"><img src="assets/images/baadshah-mark.png" alt=""><span><strong>BAADSHAH CASINO</strong><small>RESTAURANT OPERATIONS</small></span></div>${form}${errorMessage ? `<p class="staff-login-error" role="alert">${escapeHtml(errorMessage)}</p>` : ''}<p class="staff-login-note">Staff passwords are verified by the restaurant server. Keep your password private and sign out when you finish.</p></section></main>`;
  if (setupRequired) {
    $('#admin-setup-form').addEventListener('submit', async event => {
      event.preventDefault();
      const body = {
        setupKey: $('#setup-key').value,
        id: $('#setup-staff-id').value.trim(),
        name: $('#setup-staff-name').value.trim(),
        password: $('#setup-password').value
      };
      try {
        const session = await apiRequest('/api/setup', { method: 'POST', body: JSON.stringify(body) });
        await establishAuthSession(session);
      } catch (error) {
        console.error('Unable to create the first administrator.', error);
        renderStaffLogin(true, error.message);
      }
    });
    return;
  }
  $('#staff-login-form').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const session = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          staffId: $('#staff-login-id').value.trim(),
          password: $('#staff-login-password').value
        })
      });
      await establishAuthSession(session);
    } catch (error) {
      console.error('Staff sign-in failed.', error);
      renderStaffLogin(false, error.message);
    }
  });
}

async function establishAuthSession(session) {
  authToken = session.token;
  currentStaff = session.staff;
  try {
    sessionStorage.setItem('baadshah-auth-token-v2', authToken);
  } catch (error) {
    authToken = '';
    currentStaff = null;
    console.error('Unable to save this staff session in the current browser tab.', error);
    throw new Error('Could not keep this sign-in in the current browser tab.');
  }
  const remoteState = await apiRequest('/api/state');
  if (remoteState.state) {
    applyServerState(remoteState, false);
  } else if (currentStaff.role === 'Admin') {
    state = readState();
    menuItems = state.menu;
    stateRevision = 0;
    await saveState(structuredCloneSafe(state));
    try {
      localStorage.removeItem('baadshah-restaurant-v1');
    } catch (error) {
      console.error('Unable to remove the legacy browser copy of restaurant data.', error);
    }
  } else {
    throw new Error('An administrator must initialize restaurant data before staff can continue.');
  }
  removeLegacyLocalState();
  activeView = defaultViewForStaff();
  applyStaffWorkspace();
  navigate(activeView);
  renderAll();
  loadSavedTableLayouts().catch(error => {
    console.error('Unable to load saved restaurant table layouts.', error);
    showToast('Saved table-layout images could not be loaded in this browser.');
  });
  showToast(`Signed in as ${currentStaff.name} · ${currentStaff.role}.`);
}

async function initializeApplication() {
  try {
    const setup = await apiRequest('/api/setup/status');
    localDevelopmentMode = setup.localDevelopment === true;
    if (setup.setupRequired) {
      renderStaffLogin(true);
      return;
    }
    if (!localDevelopmentMode && !authToken) {
      renderStaffLogin();
      return;
    }
    if (localDevelopmentMode) {
      authToken = '';
      currentStaff = { id: 'local-dev', name: 'Local developer', role: 'Admin' };
    } else {
      const session = await apiRequest('/api/auth/session');
      currentStaff = session.staff;
    }
    const remoteState = await apiRequest('/api/state');
    if (!remoteState.state) {
      if (currentStaff.role !== 'Admin') throw new Error('An administrator must initialize restaurant data.');
      state = readState();
      menuItems = state.menu;
      stateRevision = 0;
      await saveState(structuredCloneSafe(state));
    } else {
      applyServerState(remoteState, false);
    }
    removeLegacyLocalState();
    activeView = defaultViewForStaff();
    applyStaffWorkspace();
    navigate(activeView);
    renderAll();
    loadSavedTableLayouts().catch(error => {
      console.error('Unable to load saved restaurant table layouts.', error);
      showToast('Saved table-layout images could not be loaded in this browser.');
    });
  } catch (error) {
    console.error('Unable to connect to the restaurant server.', error);
    clearAuthSession(error.message || 'The restaurant server could not be reached.');
  }
}

function applyStaffWorkspace() {
  if (!currentStaff) {
    renderStaffLogin();
    return;
  }
  $('#staff-login-root').innerHTML = '';
  $('#app-shell').hidden = false;
  const kitchenOnly = isKitchenStaff();
  const isAdmin = currentStaff.role === 'Admin';
  $$('[data-view]').forEach(button => {
    if (button.classList.contains('nav-item')) {
      button.hidden = button.dataset.view === 'admin'
        ? !isAdmin
        : button.dataset.view === 'kitchen'
          ? !(kitchenOnly || isAdmin)
          : kitchenOnly;
    } else if (button.dataset.view === 'kitchen') {
      button.hidden = !(kitchenOnly || isAdmin);
    }
  });
  $('#menu-add-item').hidden = !['Admin', 'Captain'].includes(currentStaff.role);
  $('#reset-demo').hidden = currentStaff.role !== 'Admin';
  $('#staff-avatar').textContent = initialsFor(currentStaff.name);
  $('#staff-name-label').textContent = currentStaff.name;
  $('#staff-role-label').textContent = localDevelopmentMode
    ? 'Local development · Admin access'
    : `${currentStaff.role} · ID ${currentStaff.id}`;
  $('#staff-logout').hidden = localDevelopmentMode;
  if (currentStaff.role === 'Admin') renderStaffManagement();
}

async function renderStaffManagement() {
  if (!currentStaff || currentStaff.role !== 'Admin') return;
  const list = $('#staff-list');
  try {
    const response = await apiRequest('/api/staff');
    $('#admin-active-staff-total').textContent = response.staff.filter(staff => staff.active).length;
    list.innerHTML = response.staff.map(staff => `<div class="staff-account-row"><span><strong>${escapeHtml(staff.name)}</strong><small>${escapeHtml(staff.role)} · ID ${escapeHtml(staff.id)} · ${staff.active ? 'Active' : 'Disabled'}</small></span><button class="row-edit-button" type="button" data-manage-staff="${escapeHtml(staff.id)}">Manage</button></div>`).join('') || '<p class="form-help">No staff accounts were found.</p>';
    $$('[data-manage-staff]').forEach(button => button.addEventListener('click', () => openStaffEditor(response.staff.find(staff => staff.id === button.dataset.manageStaff))));
  } catch (error) {
    console.error('Unable to load staff accounts.', error);
    if (error.status === 401) clearAuthSession('Your sign-in expired. Sign in again to continue.');
    else showToast(error.message || 'Could not load staff accounts.');
  }
}

function openStaffEditor(staff = null) {
  if (!currentStaff || currentStaff.role !== 'Admin') {
    showToast('Administrator access is required to manage staff accounts.');
    return;
  }
  const modal = $('#modal-root');
  const roles = ['Admin', 'Captain', 'Waiter', 'Kitchen staff'];
  modal.innerHTML = `<div class="modal-backdrop" data-close-modal><form class="modal-card" id="staff-edit-form"><div class="modal-heading"><div><h2>${staff ? 'Manage staff account' : 'Add staff account'}</h2><p>${staff ? 'Change the assigned ID, access, role, or password.' : 'Enter this staff member’s manually assigned numeric ID.'}</p></div><button class="modal-close" type="button" aria-label="Close dialog">×</button></div><div class="form-grid"><div class="form-field"><label for="staff-edit-id">Staff ID number</label><input id="staff-edit-id" inputmode="numeric" pattern="[0-9]{1,32}" maxlength="32" placeholder="e.g. 101" required value="${escapeHtml(staff?.id || '')}"></div><div class="form-field"><label for="staff-edit-name">Name</label><input id="staff-edit-name" maxlength="60" required value="${escapeHtml(staff?.name || '')}"></div><div class="form-field"><label for="staff-edit-role">Role</label><select id="staff-edit-role">${roles.map(role => `<option value="${role}" ${staff?.role === role ? 'selected' : ''}>${role}</option>`).join('')}</select></div>${staff ? `<div class="form-field"><label for="staff-edit-active">Account status</label><select id="staff-edit-active"><option value="true" ${staff.active ? 'selected' : ''}>Active</option><option value="false" ${staff.active ? '' : 'selected'}>Disabled</option></select></div>` : ''}<div class="form-field wide"><label for="staff-edit-password">${staff ? 'New password (optional)' : 'Password'}</label><input id="staff-edit-password" type="password" maxlength="128" autocomplete="new-password" ${staff ? '' : 'required'}><small class="form-help">Short passwords are allowed (up to 128 characters). Passwords are never displayed after saving.</small></div></div><div class="modal-actions"><button class="modal-cancel" type="button">Cancel</button><button class="modal-submit" type="submit">${staff ? 'Save account' : 'Create staff account'}</button></div></form></div>`;
  const close = () => { modal.innerHTML = ''; };
  $('.modal-close', modal).addEventListener('click', close);
  $('.modal-cancel', modal).addEventListener('click', close);
  $('.modal-backdrop', modal).addEventListener('click', event => { if (event.target === event.currentTarget) close(); });
  $('#staff-edit-form', modal).addEventListener('submit', async event => {
    event.preventDefault();
    const body = {
      id: $('#staff-edit-id', modal).value.trim(),
      name: $('#staff-edit-name', modal).value.trim(),
      role: $('#staff-edit-role', modal).value,
      password: $('#staff-edit-password', modal).value
    };
    if (staff) {
      body.active = $('#staff-edit-active', modal).value === 'true';
      if (!body.password) delete body.password;
    }
    try {
      const saved = await apiRequest(staff ? `/api/staff/${encodeURIComponent(staff.id)}` : '/api/staff', {
        method: staff ? 'PUT' : 'POST',
        body: JSON.stringify(body)
      });
      close();
      if (staff && staff.id === currentStaff.id) {
        if (!saved.staff.active || body.password || body.id !== staff.id) {
          clearAuthSession('Your account was updated. Sign in again to continue.');
          return;
        }
        currentStaff = saved.staff;
        activeView = defaultViewForStaff();
        applyStaffWorkspace();
        navigate(activeView);
        renderAll();
      }
      await renderStaffManagement();
      showToast(staff ? 'Staff account updated.' : 'Staff account created.');
    } catch (error) {
      console.error('Unable to save the staff account.', error);
      if (error.status === 401) clearAuthSession('Your sign-in expired. Sign in again to continue.');
      else showToast(error.message || 'Could not save this staff account.');
    }
  });
}

async function signOutStaff() {
  const token = authToken;
  try {
    if (token) await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch (error) {
    if (error.status !== 401) console.error('Unable to revoke the server staff session.', error);
  }
  clearAuthSession();
  showToast('Signed out.');
}

function navigate(view) {
  if (!$('#view-' + view)) return;
  if (!hasAccessToView(view)) {
    showToast(isKitchenStaff() ? 'Kitchen staff can only open the kitchen dashboard.' : 'Administrator access is required for the admin dashboard.');
    return;
  }
  activeView = view;
  $$('.view-panel').forEach(panel => panel.classList.toggle('active', panel.id === 'view-' + view));
  $$('.nav-item[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('#breadcrumb-current').textContent = ({ admin: 'Admin dashboard', captain: 'Captain dashboard', kitchen: 'Kitchen display', floor: 'Floor & tables', guests: 'Guests', menu: 'Menu', settings: 'Settings' })[view];
  $('#sidebar').classList.remove('open');
  $('.app-shell').classList.remove('sidebar-open');
  if (view === 'kitchen') renderKitchen();
  if (view === 'admin') renderAdminDashboard();
  if (view === 'floor') renderFloor();
  if (view === 'guests') renderGuests();
  if (view === 'menu') renderMenu();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStats() {
  const occupied = state.tables.filter(table => table.status === 'occupied').length;
  const available = state.tables.filter(table => table.status === 'available').length;
  const activeOrders = state.orders.filter(order => order.status === 'preparing' || order.status === 'ready').length;
  const attention = state.orders.filter(order => order.status === 'preparing' && elapsedMinutes(order) >= 10).length;
  const complimentaryItems = state.orders.filter(order => order.status !== 'cancelled').reduce((total, order) => total + order.items.reduce((orderTotal, item) => orderTotal + item.qty, 0), 0);
  $('#active-table-total').textContent = occupied;
  $('#guest-total').textContent = state.guests.length;
  $('#open-order-total').textContent = String(activeOrders).padStart(2, '0');
  $('#complimentary-total').textContent = String(complimentaryItems).padStart(2, '0');
  $('#legend-occupied').textContent = occupied;
  $('#legend-available').textContent = available;
  $('#floor-occupied').textContent = occupied;
  $('#floor-available').textContent = available;
  $('#sidebar-kitchen-count').textContent = state.orders.filter(order => order.status === 'preparing').length;
  const openCount = state.orders.filter(order => order.status === 'preparing' || order.status === 'ready').length;
  const allCount = $('#filter-all-count');
  if (allCount) allCount.textContent = openCount;
  $('#filter-preparing-count').textContent = state.orders.filter(order => order.status === 'preparing').length;
  $('#filter-ready-count').textContent = state.orders.filter(order => order.status === 'ready').length;
  const subtitle = $('.eyebrow');
  if (subtitle) subtitle.dataset.attention = attention;
}

function renderAdminDashboard() {
  const occupied = state.tables.filter(table => table.status === 'occupied').length;
  const openOrders = state.orders.filter(order => order.status === 'preparing' || order.status === 'ready').length;
  $('#admin-occupied-table-total').textContent = occupied;
  $('#admin-open-order-total').textContent = openOrders;
  $('#admin-menu-item-total').textContent = state.menu.filter(item => item.active !== false).length;
  $('#admin-server-status').textContent = Number.isInteger(stateRevision)
    ? `Connected · shared data revision ${stateRevision}`
    : 'Waiting for server data';
  $('#admin-recent-activity').innerHTML = state.activity.slice(0, 8).map(item =>
    `<div class="activity-item"><span class="activity-avatar">${escapeHtml(item.initials)}</span><div class="activity-copy"><strong>${item.role ? `${escapeHtml(item.role)} · ` : ''}${escapeHtml(item.name)}</strong>${item.staffId ? ` · ID ${escapeHtml(item.staffId)}` : ''} ${escapeHtml(item.action)} <strong>${escapeHtml(item.target)}</strong><small>${escapeHtml(item.time)}</small></div></div>`
  ).join('') || '<p class="empty-state">No restaurant activity has been recorded yet.</p>';
}

function tableTile(table) {
  const guestText = tableStatusLabel(table.status);
  const tableTime = table.status === 'occupied' ? elapsedLabel(table.seatedAt) : 'Available';
  const staff = table.staffName ? `${table.staffRole || 'Staff'} · ${table.staffName} · ID ${table.staffId || 'not recorded'}` : 'Staff not assigned';
  const tableImage = tableLayoutUrls.get(table.id) || tableLayoutPath(table.layoutType || defaultTableLayoutType(table.id));
  const displayName = tableDisplayName(table);
  return `<button class="table-tile ${table.status}" data-table-id="${table.id}" aria-label="${escapeHtml(displayName)}, ${tableStatusLabel(table.status)}"><span class="table-number"><span>${escapeHtml(displayName)}</span><span class="table-number-trailing"><img class="table-layout-thumb" src="${tableImage}" alt="" title="${escapeHtml(displayName)} layout"><i class="status-mini"></i></span></span><span class="table-meta">${escapeHtml(guestText)}</span><span class="table-timer">${escapeHtml(tableTime)}</span><span class="table-staff">${escapeHtml(staff)}</span></button>`;
}

function renderTables() {
  const tiles = state.tables.map(tableTile).join('');
  $('#table-grid').innerHTML = tiles;
}

function renderLiveOrders() {
  const active = state.orders.filter(order => order.status === 'preparing' || order.status === 'ready');
  const filtered = liveOrderFilter === 'all' ? active : active.filter(order => order.status === liveOrderFilter);
  const latest = filtered.slice().sort((a, b) => b.created - a.created).slice(0, 5);
  const container = $('#live-order-list');
  container.innerHTML = latest.length ? latest.map(order => {
    const orderTaker = order.staffName ? `${order.staffRole || 'Staff'} ${order.staffName} · ID ${order.staffId || 'not recorded'}` : 'Order taker not recorded';
    const kitchenAction = order.kitchenActions?.slice(-1)[0];
    const kitchenUpdate = kitchenAction
      ? `${kitchenAction.type === 'ready' ? 'Ready by' : 'Cooking by'} ${kitchenAction.staffName} · ID ${kitchenAction.staffId}`
      : 'Kitchen action not recorded';
    const serveButton = order.status === 'ready' && currentStaff?.role !== 'Kitchen staff' ? `<button class="live-order-serve" data-order-action="served" data-order-id="${escapeHtml(order.id)}">Mark served</button>` : '';
    const cancelButton = `<button class="live-order-serve" data-order-action="cancel" data-order-id="${escapeHtml(order.id)}">Cancel order</button>`;
    return `<div class="live-order"><span class="order-avatar">T${order.table}</span><div class="order-copy"><strong>Table ${order.table} <span style="font-weight:400;color:#9698a6">· ${escapeHtml(order.guest)}</span></strong><small>${order.items.reduce((sum, item) => sum + item.qty, 0)} complimentary items · ${elapsedMinutes(order)} min ago</small><small>Order by ${escapeHtml(orderTaker)}</small><small>${escapeHtml(kitchenUpdate)}</small></div><div class="order-right"><span class="order-id">${escapeHtml(order.id)}</span><span class="order-status ${order.status}">${statusLabel(order.status)}</span>${serveButton}${cancelButton}</div></div>`;
  }).join('') : '<div class="empty-state">No orders in this queue right now.</div>';
}

function renderActivity() {
  $('#activity-list').innerHTML = state.activity.slice(0, 6).map(item => `<div class="activity-item"><span class="activity-avatar">${escapeHtml(item.initials)}</span><div class="activity-copy"><strong>${item.role ? `${escapeHtml(item.role)} · ` : ''}${escapeHtml(item.name)}</strong>${item.staffId ? ` · ID ${escapeHtml(item.staffId)}` : ''} ${escapeHtml(item.action)} <strong>${escapeHtml(item.target)}</strong><small>${escapeHtml(item.time)}</small></div></div>`).join('');
}

function renderAll() {
  renderStats();
  if (currentStaff?.role === 'Admin') renderAdminDashboard();
  renderTables();
  renderLiveOrders();
  renderActivity();
  if (activeView === 'kitchen') renderKitchen();
  if (activeView === 'floor') renderFloor();
  if (activeView === 'guests') renderGuests();
  if (activeView === 'menu') renderMenu();
}

function renderKitchen() {
  if (!isKitchenStaff() && currentStaff?.role !== 'Admin') return;
  const counts = {
    all: state.orders.length,
    preparing: state.orders.filter(order => order.status === 'preparing').length,
    ready: state.orders.filter(order => order.status === 'ready').length,
    served: state.orders.filter(order => order.status === 'served').length,
    cancelled: state.orders.filter(order => order.status === 'cancelled').length
  };
  $('#kitchen-summary').innerHTML = `<article class="kitchen-summary-card"><span class="kitchen-summary-icon">☷</span><div class="kitchen-summary-copy"><strong>${counts.all}</strong><span>Total tickets</span></div></article><article class="kitchen-summary-card"><span class="kitchen-summary-icon">◷</span><div class="kitchen-summary-copy"><strong>${counts.preparing}</strong><span>Preparing</span></div></article><article class="kitchen-summary-card"><span class="kitchen-summary-icon">✓</span><div class="kitchen-summary-copy"><strong>${counts.ready}</strong><span>Ready to serve</span></div></article><article class="kitchen-summary-card"><span class="kitchen-summary-icon">↗</span><div class="kitchen-summary-copy"><strong>${state.orders.filter(order => order.status === 'preparing' && elapsedMinutes(order) >= 10).length}</strong><span>Needs attention</span></div></article>`;
  $$('.kitchen-filters .filter-chip').forEach(button => {
    button.classList.toggle('selected', button.dataset.kitchenFilter === kitchenFilter);
    button.querySelector('span').textContent = counts[button.dataset.kitchenFilter];
  });
  const filtered = kitchenFilter === 'all' ? state.orders : state.orders.filter(order => order.status === kitchenFilter);
  const ordered = filtered.slice().sort((a, b) => a.created - b.created);
  $('#kitchen-order-grid').innerHTML = ordered.length ? ordered.map(order => {
    const age = elapsedMinutes(order);
    const items = order.items.map(item => `<li class="ticket-item"><span class="ticket-qty">${item.qty}×</span><span>${escapeHtml(itemById(item.id)?.name || 'Menu item')}</span></li>`).join('');
    const kitchenActions = order.kitchenActions || [];
    const lastStart = kitchenActions.filter(action => action.type === 'started').slice(-1)[0];
    const assignedStaff = order.staffName ? `${order.staffRole || 'Staff'}: ${order.staffName} · ID ${order.staffId || 'not recorded'}` : 'Order taker: not recorded';
    const actionHistory = kitchenActions.length
      ? kitchenActions.map(action => `<span>${action.type === 'ready' ? 'Marked ready' : 'Started cooking'} · ${escapeHtml(action.staffName)} · ID ${escapeHtml(action.staffId)} · ${new Date(action.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>`).join('')
      : '<span>Cooking action not recorded yet.</span>';
    const button = order.status === 'preparing'
      ? lastStart?.staffId === currentStaff.id
        ? `<button class="ticket-button" data-order-action="ready" data-order-id="${escapeHtml(order.id)}">✓ &nbsp; Mark ready for pickup</button>`
        : `<button class="ticket-button" data-order-action="start" data-order-id="${escapeHtml(order.id)}">${lastStart ? '↻ &nbsp; Take over cooking' : '▶ &nbsp; Start cooking'}</button>`
      : order.status === 'ready'
        ? '<span class="ticket-handoff">Ready for pickup · captain or waiter will mark it served.</span>'
        : order.status === 'cancelled'
          ? `<span class="ticket-handoff">Cancelled by ${escapeHtml(order.cancelledBy?.name || 'staff member')} · retained in history.</span>`
          : `<span class="ticket-handoff">Served by ${escapeHtml(order.servedBy?.staffName || 'staff member')} · ID ${escapeHtml(order.servedBy?.staffId || 'not recorded')}</span>`;
    const identity = order.guestId || '';
    const ageCheck = order.ageVerified ? ' · alcohol eligibility checked' : '';
    return `<article class="kitchen-ticket"><div class="ticket-head"><div class="ticket-table"><strong>Table ${order.table}</strong>${escapeHtml(order.id)} · ${escapeHtml(order.guest)}<small class="ticket-identity">${escapeHtml(identity)} · Order by ${escapeHtml(assignedStaff + ageCheck)}</small></div><div class="ticket-timing"><span class="order-status ${order.status}">${statusLabel(order.status)}</span><span class="ticket-age ${order.status === 'preparing' && age >= 10 ? 'overdue' : ''}">◷ &nbsp;${age} min</span></div></div><ul class="ticket-items">${items}</ul>${order.note ? `<p class="ticket-note">✦ &nbsp; ${escapeHtml(order.note)}</p>` : ''}<div class="kitchen-action-history">${actionHistory}</div><div class="ticket-actions">${button}</div></article>`;
  }).join('') : '<div class="empty-state">Nothing in this queue yet.</div>';
}

function renderFloor() {
  $('#floor-large-grid').innerHTML = state.tables.map(tableTile).join('');
}

function guestRows() {
  return state.guests.map(guest => {
    const order = state.orders.find(entry => entry.guestId?.toLowerCase() === guest.id.toLowerCase());
    const table = order ? state.tables.find(entry => entry.id === order.table) : null;
    return { guest, order, table };
  });
}

function renderGuests() {
  const guests = guestRows();
  const occupied = state.tables.filter(table => table.status === 'occupied').length;
  const activeOrders = state.orders.filter(order => order.status === 'preparing' || order.status === 'ready').length;
  $('#guest-stats').innerHTML = `<div class="guest-stat"><span class="stat-icon icon-peach">♙</span><div class="guest-stat-copy"><strong>${guests.length}</strong><span>Guest IDs saved</span></div></div><div class="guest-stat"><span class="stat-icon icon-lilac">⌗</span><div class="guest-stat-copy"><strong>${occupied}</strong><span>Occupied tables</span></div></div><div class="guest-stat"><span class="stat-icon icon-mint">◷</span><div class="guest-stat-copy"><strong>${activeOrders}</strong><span>Active orders</span></div></div>`;
  const query = ($('#guest-search').value || '').trim().toLowerCase();
  const filtered = guests.filter(({ guest, order, table }) => [guest.name, guest.id, table ? tableDisplayName(table) : '', order?.id].join(' ').toLowerCase().includes(query));
  $('#guest-table-subtitle').textContent = `${guests.length} guest records · guest history is shared with the server`;
  $('#guest-table-body').innerHTML = filtered.length ? filtered.map(({ guest, order, table }) => `<tr><td><div class="guest-cell"><span class="activity-avatar">${initialsFor(guest.name)}</span><span><strong>${escapeHtml(guest.name)}</strong><small>Guest history record</small></span></div></td><td>${escapeHtml(guest.id)}</td><td>${table ? `<span class="table-badge">${escapeHtml(tableDisplayName(table))}</span>` : '—'}</td><td><span class="guest-status ${order?.status === 'ready' ? 'ready' : order?.status === 'cancelled' ? 'cancelled' : ''}">${order ? statusLabel(order.status) : 'NO ORDERS'}</span></td><td>${escapeHtml(order?.note || '—')}</td><td>${currentStaff && !isKitchenStaff() ? `<button class="row-edit-button" type="button" data-edit-guest="${escapeHtml(guest.id)}">Edit</button>` : '—'}</td></tr>`).join('') : '<tr><td colspan="6" class="empty-state">No guests match that search.</td></tr>';
  $$('[data-edit-guest]').forEach(button => button.addEventListener('click', () => openGuestEditor(button.dataset.editGuest)));
}

function renderMenu() {
  const categories = ['All', ...new Set(menuItems.map(item => item.category))];
  $('#menu-category-row').innerHTML = categories.map(category => `<button class="menu-category-button ${menuFilter === category ? 'active' : ''}" data-menu-filter="${escapeHtml(category)}">${escapeHtml(category)}</button>`).join('');
  const visible = menuFilter === 'All' ? menuItems : menuItems.filter(item => item.category === menuFilter);
  const canEdit = currentStaff && ['Admin', 'Captain'].includes(currentStaff.role);
  $('#menu-grid').innerHTML = visible.map(item => `<article class="menu-card ${item.active === false ? 'menu-card-unavailable' : ''}"><img class="menu-image" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy"><div class="menu-card-body"><span class="menu-category-label">${escapeHtml(item.category)}${item.active === false ? ' · Unavailable' : ''}</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.description)}</p><div class="menu-card-foot"><span class="menu-free-label">Complimentary</span><span class="food-label ${item.type === 'Alcoholic' ? 'alcohol-label' : item.type === 'Non-alcoholic' ? 'beverage-label' : item.vegetarian ? '' : 'nonveg'}">${escapeHtml(item.type || (item.vegetarian ? 'Veg' : 'Non-veg'))}</span></div>${canEdit ? `<button class="row-edit-button menu-edit-button" type="button" data-menu-edit="${escapeHtml(item.id)}">${item.active === false ? 'Edit / restore' : 'Edit item'}</button>` : ''}</div></article>`).join('');
  $$('[data-menu-edit]').forEach(button => button.addEventListener('click', () => openMenuEditor(button.dataset.menuEdit)));
}

function openGuestEditor(guestId = '') {
  if (!currentStaff || isKitchenStaff()) {
    showToast('Only captain-side staff or administrators can manage guest IDs.');
    return;
  }
  const guest = state.guests.find(entry => entry.id === guestId);
  if (guestId && !guest) return;
  const modal = $('#modal-root');
  modal.innerHTML = `<div class="modal-backdrop" data-close-modal><form class="modal-card" id="guest-edit-form"><div class="modal-heading"><div><h2>${guest ? 'Edit guest record' : 'Add guest ID'}</h2><p>Guest records are shared and available when creating future orders.</p></div><button class="modal-close" type="button" aria-label="Close dialog">×</button></div><div class="form-grid"><div class="form-field wide"><label for="guest-edit-name">Guest name</label><input id="guest-edit-name" maxlength="60" required value="${escapeHtml(guest?.name || '')}"></div><div class="form-field wide"><label for="guest-edit-id">Guest ID</label><input id="guest-edit-id" maxlength="40" required value="${escapeHtml(guest?.id || '')}" ${guest ? 'readonly' : ''}></div></div><div class="modal-actions"><button class="modal-cancel" type="button">Cancel</button><button class="modal-submit" type="submit">${guest ? 'Save guest' : 'Add guest'}</button></div></form></div>`;
  const close = () => { modal.innerHTML = ''; };
  $('.modal-close', modal).addEventListener('click', close);
  $('.modal-cancel', modal).addEventListener('click', close);
  $('.modal-backdrop', modal).addEventListener('click', event => { if (event.target === event.currentTarget) close(); });
  $('#guest-edit-form', modal).addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('#guest-edit-name', modal).value.trim();
    const updatedGuestId = $('#guest-edit-id', modal).value.trim();
    if (!name || !updatedGuestId) {
      showToast('Enter the guest name and guest ID.');
      return;
    }
    if (!guest && state.guests.some(entry => entry.id.toLowerCase() === updatedGuestId.toLowerCase())) {
      showToast('That guest ID is already in the guest history.');
      return;
    }
    const previousState = structuredCloneSafe(state);
    if (guest) {
      guest.name = name;
      recordStaffActivity(currentStaff, 'updated guest ID', updatedGuestId);
    } else {
      state.guests.push({ id: updatedGuestId, name });
      recordStaffActivity(currentStaff, 'added guest ID', updatedGuestId);
    }
    if (!await commitState(previousState)) return;
    close();
    showToast(guest ? `Guest ID ${updatedGuestId} updated.` : `Guest ID ${updatedGuestId} added to guest history.`);
  });
}

function openMenuEditor(itemId = '') {
  if (!currentStaff || !['Admin', 'Captain'].includes(currentStaff.role)) {
    showToast('Only captains and administrators can edit menu items.');
    return;
  }
  const item = menuItems.find(entry => entry.id === itemId);
  if (itemId && !item) return;
  const modal = $('#modal-root');
  const existing = item || { id: '', name: '', category: 'Food', description: '', image: 'assets/images/naan.png', type: 'Food', vegetarian: false, active: true };
  modal.innerHTML = `<div class="modal-backdrop" data-close-modal><form class="modal-card" id="menu-edit-form"><div class="modal-heading"><div><h2>${item ? 'Edit menu item' : 'Add menu item'}</h2><p>Food and drinks remain complimentary. Use a PNG image (maximum 2 MB).</p></div><button class="modal-close" type="button" aria-label="Close dialog">×</button></div><div class="form-grid"><div class="form-field"><label for="menu-edit-name">Name</label><input id="menu-edit-name" maxlength="80" required value="${escapeHtml(existing.name)}"></div><div class="form-field"><label for="menu-edit-category">Category</label><input id="menu-edit-category" maxlength="40" required value="${escapeHtml(existing.category)}"></div><div class="form-field wide"><label for="menu-edit-description">Description</label><textarea id="menu-edit-description" maxlength="240">${escapeHtml(existing.description)}</textarea></div><div class="form-field"><label for="menu-edit-type">Type</label><select id="menu-edit-type"><option value="Food" ${existing.type === 'Food' ? 'selected' : ''}>Food</option><option value="Alcoholic" ${existing.type === 'Alcoholic' ? 'selected' : ''}>Alcoholic drink</option><option value="Non-alcoholic" ${existing.type === 'Non-alcoholic' ? 'selected' : ''}>Non-alcoholic drink</option></select></div><div class="form-field"><label for="menu-edit-image">PNG image</label><input id="menu-edit-image" type="file" accept="image/png,.png"><small class="form-help">${item ? 'Leave blank to keep the current image.' : 'Upload an image or use the included naan image.'}</small></div><label class="form-field menu-availability-field"><span>Availability</span><span><input id="menu-edit-active" type="checkbox" ${existing.active !== false ? 'checked' : ''}> Available to order</span></label></div><div class="modal-actions"><button class="modal-cancel" type="button">Cancel</button><button class="modal-submit" type="submit">Save menu item</button></div></form></div>`;
  let selectedImage = '';
  const preview = document.createElement('img');
  preview.className = 'menu-editor-preview';
  preview.src = existing.image;
  preview.alt = `Current image for ${existing.name || 'new menu item'}`;
  $('#menu-edit-image', modal).insertAdjacentElement('afterend', preview);
  $('#menu-edit-image', modal).addEventListener('change', async event => {
    const input = event.currentTarget;
    const file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('Choose a PNG smaller than 2 MB.');
      await inspectPngImage(file);
      selectedImage = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the PNG image.'));
        reader.onerror = () => reject(new Error('Could not read the PNG image.'));
        reader.readAsDataURL(file);
      });
      preview.src = selectedImage;
      preview.alt = `Selected image for ${$('#menu-edit-name', modal).value || 'new menu item'}`;
    } catch (error) {
      selectedImage = '';
      input.value = '';
      preview.src = existing.image;
      showToast(error.message || 'The selected PNG image could not be opened.');
    }
  });
  const close = () => { modal.innerHTML = ''; };
  $('.modal-close', modal).addEventListener('click', close);
  $('.modal-cancel', modal).addEventListener('click', close);
  $('.modal-backdrop', modal).addEventListener('click', event => { if (event.target === event.currentTarget) close(); });
  $('#menu-edit-form', modal).addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('#menu-edit-name', modal).value.trim();
    const category = $('#menu-edit-category', modal).value.trim();
    const description = $('#menu-edit-description', modal).value.trim();
    const type = $('#menu-edit-type', modal).value;
    if (!name || !category) {
      showToast('Enter a menu item name and category.');
      return;
    }
    const image = selectedImage || existing.image;
    const previousState = structuredCloneSafe(state);
    const updated = {
      ...existing,
      id: existing.id || `menu-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      category,
      description,
      image,
      type,
      active: $('#menu-edit-active', modal).checked
    };
    if (!item) state.menu.push(updated);
    else state.menu = state.menu.map(entry => entry.id === item.id ? updated : entry);
    menuItems = state.menu;
    if (!await commitState(previousState)) return;
    close();
    showToast(`Menu item "${name}" saved.`);
  });
}

function openOrderModal(preselectedTable) {
  if (!currentStaff || isKitchenStaff()) {
    showToast('Sign in as a captain or waiter to create an order.');
    return;
  }
  if (!state.tables.length) {
    showToast('No tables are configured for this restaurant.');
    return;
  }
  const defaultTable = state.tables.find(table => table.status === 'available') || state.tables[0];
  const selectedTableId = Number(preselectedTable) || defaultTable.id;
  const tableOptions = state.tables.map(table => `<option value="${table.id}" ${table.id === selectedTableId ? 'selected' : ''}>${escapeHtml(tableDisplayName(table))} · ${tableStatusLabel(table.status)}</option>`).join('');
  const guestOptions = state.guests.map((guest, index) => `<option value="${index}">${escapeHtml(guest.name)} · ID ${escapeHtml(guest.id)}</option>`).join('');
  const menuOptions = menuItems.filter(item => item.active !== false).map(item => `<label class="modal-item-row"><span>${escapeHtml(item.name)} <small class="complimentary-tag">Complimentary</small></span><input type="number" min="0" max="20" value="0" data-order-qty="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.name)} quantity"></label>`).join('');
  $('#modal-root').innerHTML = `<div class="modal-backdrop" data-close-modal><form class="modal-card" id="new-order-form"><div class="modal-heading"><div><h2>Start a new order</h2><p>Select a returning guest or add a new guest ID. Orders are recorded separately even at the same table.</p></div><button class="modal-close" type="button" aria-label="Close dialog">×</button></div><div class="form-grid"><div class="form-field"><label for="order-table">Table</label><select id="order-table" required>${tableOptions}</select></div><div class="form-field"><label for="order-existing-guest">Guest record</label><select id="order-existing-guest"><option value="new">＋ Add a new guest</option>${guestOptions}</select></div><div class="form-field"><label for="order-guest">Guest name</label><input id="order-guest" name="guest" placeholder="e.g. Ananya Shah" required maxlength="60"></div><div class="form-field"><label for="order-guest-id">Guest ID</label><input id="order-guest-id" name="guestId" placeholder="Guest ID" required maxlength="40"></div><div class="form-field wide"><label>Complimentary menu items · set quantity</label><div class="modal-items">${menuOptions}</div></div><div class="form-field wide age-verify-field"><label for="order-age-verified"><input id="order-age-verified" type="checkbox"> If this order includes alcohol, I have confirmed the guest is legally permitted to receive it.</label></div><div class="form-field wide"><label for="order-note">Kitchen note <span style="font-weight:400;color:#a1a2af">(optional)</span></label><textarea id="order-note" maxlength="160" placeholder="Allergies, spice preference, or special requests"></textarea></div></div><div class="modal-actions"><button class="modal-cancel" type="button">Cancel</button><button class="modal-submit" type="submit">Send complimentary order →</button></div></form></div>`;
  const modal = $('#modal-root');
  const close = () => { modal.innerHTML = ''; };
  $('.modal-close', modal).addEventListener('click', close);
  $('.modal-cancel', modal).addEventListener('click', close);
  $('.modal-backdrop', modal).addEventListener('click', event => { if (event.target === event.currentTarget) close(); });
  $('#order-existing-guest', modal).addEventListener('change', event => {
    const selected = event.currentTarget.value;
    const guest = selected === 'new' ? null : state.guests[Number(selected)];
    $('#order-guest', modal).value = guest?.name || '';
    $('#order-guest-id', modal).value = guest?.id || '';
    $('#order-guest', modal).readOnly = Boolean(guest);
    $('#order-guest-id', modal).readOnly = Boolean(guest);
  });
  $('#new-order-form', modal).addEventListener('submit', async event => {
    event.preventDefault();
    const tableId = Number($('#order-table', modal).value);
    const guest = $('#order-guest', modal).value.trim();
    const guestId = $('#order-guest-id', modal).value.trim();
    const staffName = currentStaff.name;
    const staffId = currentStaff.id;
    const staffRole = currentStaff.role;
    const items = $$('[data-order-qty]', modal).map(input => ({ id: input.dataset.orderQty, qty: Number(input.value) })).filter(item => Number.isInteger(item.qty) && item.qty > 0);
    const alcoholicItems = items.some(item => itemById(item.id)?.type === 'Alcoholic');
    const ageVerified = $('#order-age-verified', modal).checked;
    if (!guest || !guestId || !items.length) { showToast('Enter the guest name and ID, and select at least one item.'); return; }
    if (alcoholicItems && !ageVerified) { showToast('Confirm the guest is legally permitted to receive alcohol before submitting this order.'); return; }
    const table = state.tables.find(entry => entry.id === tableId);
    if (!table) { showToast('That table is no longer available.'); close(); return; }
    const previousState = structuredCloneSafe(state);
    const selectedGuestIndex = $('#order-existing-guest', modal).value;
    let guestRecord = selectedGuestIndex === 'new' ? null : state.guests[Number(selectedGuestIndex)];
    if (guestRecord) {
      if (guestRecord.id !== guestId || guestRecord.name !== guest) {
        showToast('Choose a guest ID from the list or add a new guest.');
        return;
      }
    } else {
      guestRecord = state.guests.find(entry => entry.id.toLowerCase() === guestId.toLowerCase());
      if (guestRecord) {
        showToast('That guest ID already exists. Select it from the guest record list.');
        return;
      }
      guestRecord = { id: guestId, name: guest };
      state.guests.push(guestRecord);
    }
    if (table.status === 'available') {
      table.status = 'occupied';
      table.seatedAt = Date.now();
    }
    table.staffName = staffName;
    table.staffId = staffId;
    table.staffRole = staffRole;
    const sequence = Math.max(1042, ...state.orders.map(order => Number(order.id.replace(/\D/g, '')) || 0)) + 1;
    const order = { id: `BD-${sequence}`, table: tableId, guest: guestRecord.name, guestId: guestRecord.id, staffName, staffId, staffRole, ageVerified, items, status: 'preparing', created: Date.now(), note: $('#order-note', modal).value.trim(), kitchenActions: [], servedBy: null };
    state.orders.unshift(order);
    if (selectedGuestIndex === 'new') recordStaffActivity(currentStaff, 'added guest ID', guestRecord.id);
    recordStaffActivity(currentStaff, 'sent a complimentary order to the kitchen for', `Table ${tableId}`);
    if (!await commitState(previousState)) return;
    close();
    showToast(`Complimentary order #${order.id} sent to the kitchen.`);
  });
}

function openTableDetails(tableId) {
  const table = state.tables.find(entry => entry.id === Number(tableId));
  if (!table) return;
  const orders = state.orders.filter(order => order.table === table.id);
  const modal = $('#modal-root');
  const action = table.status === 'occupied'
    ? `<button class="modal-cancel" type="button" data-clear-table="${table.id}">Mark available</button><button class="modal-submit" type="button" data-add-order="${table.id}">＋ Add order</button>`
    : `<button class="modal-submit" type="button" data-add-order="${table.id}">Start order</button>`;
  const layoutImage = tableLayoutUrls.get(table.id) || tableLayoutPath(table.layoutType || defaultTableLayoutType(table.id));
  const selectedLayoutType = table.layoutType || defaultTableLayoutType(table.id);
  const hasCustomLayout = tableLayoutUrls.has(table.id);
  modal.innerHTML = `<div class="modal-backdrop" data-close-modal><section class="modal-card"><div class="modal-heading"><div><h2>${escapeHtml(tableDisplayName(table))}</h2><p>${tableStatusLabel(table.status)} · ${escapeHtml(table.staffRole ? `${table.staffRole} ${table.staffName} · ID ${table.staffId || 'not recorded'}` : 'Staff not assigned')}</p></div><button class="modal-close" type="button" aria-label="Close dialog">×</button></div><div class="table-detail"><div class="form-grid table-settings-form"><div class="form-field"><label for="table-display-number">Displayed table number</label><input id="table-display-number" inputmode="numeric" pattern="[0-9]{1,12}" maxlength="12" value="${escapeHtml(table.displayNumber || table.id)}" required></div><div class="form-field"><label for="table-display-name">Table name (optional)</label><input id="table-display-name" maxlength="60" placeholder="e.g. Garden patio" value="${escapeHtml(table.name || '')}"></div><div class="form-field"><label for="table-layout-type">Table type</label><select id="table-layout-type">${tableLayoutTypes.map(type => `<option value="${type}" ${selectedLayoutType === type ? 'selected' : ''}>${type[0].toUpperCase()}${type.slice(1)}</option>`).join('')}</select></div><div class="form-field wide"><button class="secondary-button" type="button" data-save-table-settings="${table.id}">Save table details</button><small class="form-help">The displayed number and name are editable. A stable internal ID keeps order history linked.</small></div></div><div class="detail-row"><span>Time at table</span><strong>${table.status === 'occupied' ? escapeHtml(elapsedLabel(table.seatedAt)) : '—'}</strong></div><div class="detail-row"><span>Order history</span><strong>${orders.length} orders</strong></div>${orders.length ? `<ul class="detail-list">${orders.map(order => `<li><span>#${escapeHtml(order.id)} · ${escapeHtml(order.guest)} · ${statusLabel(order.status)}</span><strong>${order.items.reduce((sum, item) => sum + item.qty, 0)} items</strong>${order.status === 'ready' ? `<button class="table-order-serve" type="button" data-order-action="served" data-order-id="${escapeHtml(order.id)}">Mark served</button>` : ''}${['preparing', 'ready'].includes(order.status) ? `<button class="table-order-serve" type="button" data-order-action="cancel" data-order-id="${escapeHtml(order.id)}">Cancel</button>` : ''}</li>`).join('')}</ul>` : '<p style="margin:0;color:#9a9caa;font-size:12px">No order history for this table.</p>'}<section class="table-layout-editor" aria-label="Table layout image"><div class="table-layout-heading"><div><strong>Table layout photo</strong><small>Choose a built-in type or upload a custom image.</small></div><img class="table-layout-preview" src="${layoutImage}" alt="${escapeHtml(tableDisplayName(table))} layout"></div><div class="table-layout-actions"><label class="layout-upload-button" for="table-layout-upload-${table.id}">Upload image</label><input id="table-layout-upload-${table.id}" class="table-layout-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" data-table-layout="${table.id}" aria-label="Upload a layout image for ${escapeHtml(tableDisplayName(table))}"><button class="layout-reset-button" type="button" data-reset-table-layout="${table.id}" ${hasCustomLayout ? '' : 'hidden'}>Use selected type</button></div><small class="table-layout-hint">PNG, JPG, WebP, GIF, or AVIF · maximum 4 MB · custom images are saved in this browser</small></section></div><div class="modal-actions"><button class="modal-cancel" type="button">Close</button>${action}</div></section></div>`;
  const close = () => { modal.innerHTML = ''; };
  $('.modal-close', modal).addEventListener('click', close);
  $('.modal-cancel', modal).addEventListener('click', close);
  $('.modal-backdrop', modal).addEventListener('click', event => { if (event.target === event.currentTarget) close(); });
  $('[data-add-order]', modal)?.addEventListener('click', () => { close(); openOrderModal(table.id); });
  $('[data-clear-table]', modal)?.addEventListener('click', async () => {
    if (!window.confirm(`Mark ${tableDisplayName(table)} available? Guest and order history will be kept.`)) return;
    const previousState = structuredCloneSafe(state);
    table.status = 'available';
    table.staffName = '';
    table.staffId = '';
    table.staffRole = '';
    delete table.seatedAt;
    recordStaffActivity(currentStaff, 'marked the table available at', tableDisplayName(table));
    if (!await commitState(previousState)) return;
    close();
    showToast(`${tableDisplayName(table)} is available.`);
  });
  $('[data-save-table-settings]', modal).addEventListener('click', async () => {
    const displayNumber = $('#table-display-number', modal).value.trim();
    if (!/^\d{1,12}$/.test(displayNumber)) {
      showToast('Enter a displayed table number using 1–12 digits.');
      return;
    }
    if (state.tables.some(entry => entry.id !== table.id && (entry.displayNumber || String(entry.id)) === displayNumber)) {
      showToast('That displayed table number is already in use.');
      return;
    }
    const previousState = structuredCloneSafe(state);
    const previousLayoutType = table.layoutType || defaultTableLayoutType(table.id);
    table.displayNumber = displayNumber;
    table.name = $('#table-display-name', modal).value.trim();
    table.layoutType = $('#table-layout-type', modal).value;
    if (!await commitState(previousState)) return;
    if (previousLayoutType !== table.layoutType && tableLayoutUrls.has(table.id)) {
      try {
        await deleteSavedTableLayout(table.id);
      } catch (error) {
        console.error(`Unable to remove the custom layout for Table ${table.id}.`, error);
        showToast(error.message || 'The table details were saved, but the custom image could not be removed.');
        return;
      }
      const previousUrl = tableLayoutUrls.get(table.id);
      if (previousUrl?.startsWith('blob:')) URL.revokeObjectURL(previousUrl);
      tableLayoutUrls.delete(table.id);
    }
    openTableDetails(table.id);
    showToast(`${tableDisplayName(table)} details saved.`);
  });
  $('[data-table-layout]', modal).addEventListener('change', event => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    inspectTableImage(file)
      .then(() => writeSavedTableLayout(table.id, file))
      .then(() => {
        const previousUrl = tableLayoutUrls.get(table.id);
        if (previousUrl?.startsWith('blob:')) URL.revokeObjectURL(previousUrl);
        tableLayoutUrls.set(table.id, URL.createObjectURL(file));
        renderAll();
        const preview = $('.table-layout-preview', modal);
        if (preview) preview.src = tableLayoutUrls.get(table.id);
        const resetButton = $('[data-reset-table-layout]', modal);
        if (resetButton) resetButton.hidden = false;
        input.value = '';
        showToast(`${tableDisplayName(table)} image saved in this browser.`);
      })
      .catch(error => {
        console.error(`Unable to load or save the layout image for Table ${table.id}.`, error);
        showToast(error.message || 'Could not save this table layout.');
        input.value = '';
      });
  });
  $('[data-reset-table-layout]', modal).addEventListener('click', () => {
    deleteSavedTableLayout(table.id)
      .then(() => {
        const previousUrl = tableLayoutUrls.get(table.id);
        if (previousUrl?.startsWith('blob:')) URL.revokeObjectURL(previousUrl);
        tableLayoutUrls.delete(table.id);
        renderAll();
        openTableDetails(table.id);
        showToast(`${tableDisplayName(table)} is using its selected type.`);
      })
      .catch(error => {
        console.error(`Unable to restore the default layout for Table ${table.id}.`, error);
        showToast(error.message || 'Could not restore the default table layout.');
      });
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

$$('.nav-item[data-view]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.view)));
$$('[data-view]').filter(button => !button.classList.contains('nav-item')).forEach(button => button.addEventListener('click', () => navigate(button.dataset.view)));
$('#staff-logout').addEventListener('click', signOutStaff);
$('#menu-add-item').addEventListener('click', () => openMenuEditor());
$('#staff-add-button').addEventListener('click', () => openStaffEditor());
$('#new-order-button').addEventListener('click', () => openOrderModal());
$('#new-guest-button').addEventListener('click', () => openGuestEditor());
$('#guest-add-button').addEventListener('click', () => openGuestEditor());
$('#floor-new-order').addEventListener('click', () => openOrderModal());
$('#mobile-menu').addEventListener('click', () => {
  $('#sidebar').classList.toggle('open');
  $('.app-shell').classList.toggle('sidebar-open');
});
$('#activity-see-all').addEventListener('click', () => showToast('Showing the latest floor updates.'));

$$('[data-order-filter]').forEach(button => button.addEventListener('click', () => {
  liveOrderFilter = button.dataset.orderFilter;
  $$('[data-order-filter]').forEach(chip => chip.classList.toggle('selected', chip === button));
  renderLiveOrders();
}));

$$('[data-kitchen-filter]').forEach(button => button.addEventListener('click', () => {
  kitchenFilter = button.dataset.kitchenFilter;
  renderKitchen();
}));

document.addEventListener('click', async event => {
  const tableButton = event.target.closest('[data-table-id]');
  if (tableButton) openTableDetails(tableButton.dataset.tableId);
  const orderButton = event.target.closest('[data-order-action]');
  if (orderButton) {
    const order = state.orders.find(entry => entry.id === orderButton.dataset.orderId);
    if (!order) return;
    const action = orderButton.dataset.orderAction;
    const actionInModal = Boolean(orderButton.closest('#modal-root'));
    const previousState = structuredCloneSafe(state);
    if (action === 'start' || action === 'ready') {
      if (!isKitchenStaff() && currentStaff?.role !== 'Admin') {
        showToast('Only kitchen staff can update cooking progress.');
        return;
      }
      if (order.status !== 'preparing') {
        showToast('This order is no longer being prepared.');
        return;
      }
      const lastStart = (order.kitchenActions || []).filter(entry => entry.type === 'started').slice(-1)[0];
      if (action === 'ready' && lastStart?.staffId !== currentStaff.id) {
        showToast('Start or take over this order before marking it ready.');
        return;
      }
      order.kitchenActions = order.kitchenActions || [];
      order.kitchenActions.push({ type: action === 'ready' ? 'ready' : 'started', staffId: currentStaff.id, staffName: currentStaff.name, at: Date.now() });
      order.kitchenActions = order.kitchenActions.slice(-100);
      if (action === 'ready') order.status = 'ready';
      recordStaffActivity(currentStaff, action === 'ready' ? 'marked the order ready for pickup at' : 'started cooking the order for', `Table ${order.table}`);
    } else if (action === 'served') {
      if (!currentStaff || isKitchenStaff()) {
        showToast('Only a captain or waiter can mark an order served.');
        return;
      }
      if (order.status !== 'ready') {
        showToast('Only ready orders can be marked served.');
        return;
      }
      order.status = 'served';
      order.servedBy = { staffId: currentStaff.id, staffName: currentStaff.name, role: currentStaff.role, at: Date.now() };
      recordStaffActivity(currentStaff, 'served the order at', `Table ${order.table}`);
    } else if (action === 'cancel') {
      if (!currentStaff || isKitchenStaff()) {
        showToast('Only captain-side staff or administrators can cancel orders.');
        return;
      }
      if (!['preparing', 'ready'].includes(order.status)) {
        showToast('Only preparing or ready orders can be cancelled.');
        return;
      }
      if (!window.confirm(`Cancel order #${order.id}? It will remain in order history.`)) return;
      order.status = 'cancelled';
      order.cancelledBy = { id: currentStaff.id, name: currentStaff.name, role: currentStaff.role, at: Date.now() };
      recordStaffActivity(currentStaff, 'cancelled order', `#${order.id} · Table ${order.table}`);
    } else {
      return;
    }
    if (!await commitState(previousState)) return;
    if (actionInModal) $('#modal-root').innerHTML = '';
    showToast(action === 'start' ? `Cooking started for order #${order.id}.` : action === 'ready' ? `Order #${order.id} is ready for pickup.` : action === 'served' ? `Order #${order.id} marked as served.` : `Order #${order.id} cancelled and retained in history.`);
  }
  const menuButton = event.target.closest('[data-menu-filter]');
  if (menuButton) {
    menuFilter = menuButton.dataset.menuFilter;
    renderMenu();
  }
});

$('#guest-search').addEventListener('input', renderGuests);
$('#export-guests').addEventListener('click', () => {
  const headers = ['Guest', 'Guest ID', 'Last table', 'Latest order status', 'Notes'];
  const lines = guestRows().map(({ guest, order, table }) => [guest.name, guest.id, table ? tableDisplayName(table) : '', order ? statusLabel(order.status) : 'No orders', order?.note || '']);
  const csv = [headers, ...lines].map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.download = 'baadshah-guests.csv';
  link.click();
  URL.revokeObjectURL(link.href);
  showToast('Guest list exported as CSV.');
});

$('#reset-demo').addEventListener('click', async () => {
  if (!window.confirm('Reset shared restaurant service data to the original sample tables and orders?')) return;
  const previousState = structuredCloneSafe(state);
  state = defaultState();
  menuItems = state.menu;
  if (!await commitState(previousState)) return;
  showToast('Sample service data has been restored.');
});

let deferredInstallPrompt = null;
const installAppButton = $('#install-app-button');

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  installAppButton.hidden = true;
  showToast('Baadshah Restaurant has been installed.');
});

installAppButton.hidden = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
installAppButton.addEventListener('click', async () => {
  if (!deferredInstallPrompt) {
    const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    showToast(isAppleMobile
      ? 'In Safari, tap Share, then choose Add to Home Screen.'
      : 'Open your browser menu and choose Install app or Add to Home Screen.');
    return;
  }

  const installPrompt = deferredInstallPrompt;
  deferredInstallPrompt = null;
  try {
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    showToast(choice.outcome === 'accepted' ? 'Baadshah Restaurant has been installed.' : 'App installation was dismissed.');
  } catch (error) {
    console.error('Unable to show the app installation prompt.', error);
    showToast('The install prompt could not be opened. Use your browser menu to install the app.');
  }
});

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js?v=8').catch(error => {
    console.error('Unable to register the restaurant app service worker.', error);
    showToast('Offline app support could not be started in this browser.');
  });
}

function updateClock() {
  $('#current-time').textContent = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' }).format(new Date());
}

updateClock();
initializeApplication();
setInterval(() => {
  updateClock();
  renderTables();
  if (activeView === 'floor') renderFloor();
  if (activeView === 'kitchen') renderKitchen();
}, 30000);
setInterval(syncServerState, 5000);
