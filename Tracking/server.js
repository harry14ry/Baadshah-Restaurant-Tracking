import { createServer as createHttpServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdir, readFile, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SESSION_LIFETIME_MS = 12 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 16 * 1024 * 1024;
const PASSWORD_MAX_LENGTH = 128;
const TABLE_LAYOUT_TYPES = ['round', 'square', 'booth'];
const STAFF_ROLES = ['Admin', 'Captain', 'Waiter', 'Kitchen staff'];
const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json'
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function constantTimeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function makePasswordRecord(password) {
  if (typeof password !== 'string' || password.length < 1 || password.length > PASSWORD_MAX_LENGTH) {
    throw new HttpError(400, `Passwords must be between 1 and ${PASSWORD_MAX_LENGTH} characters.`);
  }
  const salt = randomBytes(16);
  const digest = scryptSync(password, salt, 64);
  return { salt: salt.toString('base64'), digest: digest.toString('base64') };
}

function verifyPassword(password, salt, expectedDigest) {
  if (typeof password !== 'string' || password.length > PASSWORD_MAX_LENGTH) return false;
  const actual = scryptSync(password, Buffer.from(salt, 'base64'), 64);
  const expected = Buffer.from(expectedDigest, 'base64');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function validateAccount({ id, name, role, password }) {
  const staffId = typeof id === 'string' ? id.trim() : '';
  const staffName = typeof name === 'string' ? name.trim() : '';
  if (!/^\d{1,32}$/.test(staffId)) {
    throw new HttpError(400, 'Enter the staff ID you assigned using 1–32 digits.');
  }
  if (!staffName || staffName.length > 60) throw new HttpError(400, 'Enter a staff name up to 60 characters.');
  if (!STAFF_ROLES.includes(role)) throw new HttpError(400, 'Choose a valid staff role.');
  return { id: staffId, name: staffName, role, ...makePasswordRecord(password) };
}

function initials(name) {
  return String(name || '').split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase();
}

function activityFor(staff, action, target) {
  return {
    initials: initials(staff.name),
    name: staff.name,
    staffId: staff.id,
    role: staff.role,
    action,
    target,
    time: 'Just now'
  };
}

function isKitchenMenuItem(item) {
  if (!item) return false;
  const type = String(item.type || '').toLowerCase();
  const category = String(item.category || '').toLowerCase();
  const nonKitchenLabelPattern = /(alcohol|drink|beverage|liquor|water|ice|beer|wine|spirit|whisk|vodka|rum|gin|tequila|brandy|cocktail|juice|soda|coffee|tea)/;
  return !nonKitchenLabelPattern.test(type) && !nonKitchenLabelPattern.test(category);
}

function orderHasKitchenItems(order, menuItemsById) {
  return Array.isArray(order?.items) &&
    order.items.some(orderItem => isKitchenMenuItem(menuItemsById.get(orderItem.id)));
}

function newlyAddedActivities(previous, next) {
  const previousActivities = Array.isArray(previous) ? previous : [];
  const nextActivities = Array.isArray(next) ? next : [];
  if (isDeepStrictEqual(previousActivities, nextActivities)) return [];
  if (!previousActivities.length) return nextActivities;
  const maxRetained = Math.min(previousActivities.length, nextActivities.length);
  for (let retained = maxRetained; retained > 0; retained -= 1) {
    const nextSuffix = nextActivities.slice(-retained);
    if (nextSuffix.every((activity, index) => isDeepStrictEqual(activity, previousActivities[index]))) {
      return nextActivities.slice(0, nextActivities.length - retained);
    }
  }
  return [];
}

function requestJson(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let length = 0;
    request.on('data', chunk => {
      length += chunk.length;
      if (length > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Request is too large.'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new HttpError(400, 'Request body must be valid JSON.'));
      }
    });
    request.on('error', reject);
  });
}

function requireObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }
  return value;
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  });
  response.end(JSON.stringify(payload));
}

function createTransaction(database, operation) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function validateStateShape(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, 'Restaurant state must be an object.');
  }
  for (const key of ['tables', 'orders', 'menu', 'activity', 'guests']) {
    if (!Array.isArray(value[key])) throw new HttpError(400, `Restaurant state is missing its ${key} list.`);
  }
  if (value.tables.length > 200 || value.orders.length > 10000 || value.menu.length > 1000 || value.activity.length > 500 || value.guests.length > 10000) {
    throw new HttpError(400, 'Restaurant state exceeds the supported record limits.');
  }
  const tableIds = new Set();
  const tableDisplayIdentities = new Set();
  for (const table of value.tables) {
    if (!table || !Number.isInteger(table.id) || table.id < 1 || tableIds.has(table.id)) throw new HttpError(400, 'Table records must have unique positive IDs.');
    tableIds.add(table.id);
    for (const key of ['status', 'seatedAt', 'staffName', 'staffId', 'staffRole']) delete table[key];
    const displayNumber = table.displayNumber === undefined ? String(table.id) : table.displayNumber;
    if (typeof displayNumber !== 'string' || (displayNumber !== '' && !/^\d{1,12}$/.test(displayNumber))) {
      throw new HttpError(400, 'Displayed table numbers must contain 1–12 digits.');
    }
    if (table.name !== undefined && (typeof table.name !== 'string' || table.name.length > 60)) {
      throw new HttpError(400, `Table ${table.id} names must be no more than 60 characters.`);
    }
    const displayName = typeof table.name === 'string' ? table.name.trim().toLowerCase() : '';
    const displayIdentity = JSON.stringify([displayName || 'table', displayNumber]);
    if (tableDisplayIdentities.has(displayIdentity)) {
      throw new HttpError(400, 'Table name and displayed number combinations must be unique.');
    }
    tableDisplayIdentities.add(displayIdentity);
    if (table.layoutType !== undefined && !TABLE_LAYOUT_TYPES.includes(table.layoutType)) {
      throw new HttpError(400, `Table ${table.id} has an invalid layout type.`);
    }
  }
  const guestIds = new Set();
  for (const guest of value.guests) {
    if (!guest || typeof guest.id !== 'string' || !guest.id.trim() || guest.id.length > 40 ||
        typeof guest.name !== 'string' || !guest.name.trim() || guest.name.length > 60) {
      throw new HttpError(400, 'Guest records need a name and a guest ID (maximum 40 characters).');
    }
    const guestId = guest.id.trim().toLowerCase();
    if (guestIds.has(guestId)) throw new HttpError(400, 'Guest IDs must be unique.');
    guestIds.add(guestId);
  }
  const orderIds = new Set();
  for (const order of value.orders) {
    if (!order || typeof order.id !== 'string' || !order.id || orderIds.has(order.id)) throw new HttpError(400, 'Order records must have unique IDs.');
    orderIds.add(order.id);
    if (!tableIds.has(order.table) || !['preparing', 'ready', 'served', 'cancelled'].includes(order.status) || !Array.isArray(order.items)) {
      throw new HttpError(400, `Order ${order.id} is invalid.`);
    }
    if (order.guestId !== undefined && (typeof order.guestId !== 'string' || order.guestId.length > 40)) {
      throw new HttpError(400, `Order ${order.id} has an invalid guest ID.`);
    }
    if (order.status === 'cancelled' && (!order.cancelledBy || typeof order.cancelledBy.id !== 'string' ||
        typeof order.cancelledBy.name !== 'string' || !Number.isFinite(order.cancelledBy.at))) {
      throw new HttpError(400, `Cancelled order ${order.id} needs a cancellation record.`);
    }
    for (const item of order.items) {
      if (!item || typeof item.id !== 'string' || !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 20) {
        throw new HttpError(400, `Order ${order.id} contains an invalid menu item.`);
      }
    }
    if (!Array.isArray(order.kitchenActions)) order.kitchenActions = [];
  }
  const menuIds = new Set();
  for (const item of value.menu) {
    if (!item || typeof item.id !== 'string' || !item.id || menuIds.has(item.id)) throw new HttpError(400, 'Menu items must have unique IDs.');
    menuIds.add(item.id);
    if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 80) throw new HttpError(400, 'Menu item names must be 1–80 characters.');
    if (typeof item.category !== 'string' || !item.category.trim() || item.category.length > 40) throw new HttpError(400, `Menu item ${item.name} needs a category.`);
    if (typeof item.description !== 'string' || item.description.length > 240) throw new HttpError(400, `Menu item ${item.name} has an invalid description.`);
    if (typeof item.image !== 'string' || item.image.length > 7 * 1024 * 1024 ||
        (!item.image.startsWith('assets/images/') && !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(item.image))) {
      throw new HttpError(400, `Menu item ${item.name} needs a local or PNG image.`);
    }
    if (!['Food', 'Alcoholic', 'Non-alcoholic', undefined].includes(item.type)) throw new HttpError(400, `Menu item ${item.name} has an invalid type.`);
  }
  for (const order of value.orders) {
    for (const orderItem of order.items) {
      if (!menuIds.has(orderItem.id)) throw new HttpError(400, `Order ${order.id} references an unknown menu item.`);
    }
  }
}

function stripOrderFields(order, fields) {
  const copy = { ...order };
  fields.forEach(field => delete copy[field]);
  return copy;
}

function hasKitchenActionChanges(previous, next) {
  const previousOrders = new Map(previous.orders.map(order => [order.id, order]));
  return next.orders.some(order => {
    const oldOrder = previousOrders.get(order.id);
    return oldOrder && !isDeepStrictEqual(oldOrder.kitchenActions || [], order.kitchenActions || []);
  });
}

function migrateRestaurantStatePayload(payload) {
  const state = JSON.parse(payload);
  if (!state || !Array.isArray(state.tables) || !Array.isArray(state.orders)) return payload;
  const guestRecords = new Map();
  const addGuest = (id, name) => {
    if (typeof id !== 'string' || !id.trim() || typeof name !== 'string' || !name.trim()) return;
    const guestId = id.trim();
    const key = guestId.toLowerCase();
    if (!guestRecords.has(key)) guestRecords.set(key, { id: guestId, name: name.trim() });
  };
  (Array.isArray(state.guests) ? state.guests : []).forEach(guest => {
    addGuest(guest?.id || guest?.guestId, guest?.name);
  });
  state.tables.forEach(table => addGuest(table.guestId, table.guest));
  state.orders.forEach(order => addGuest(order.guestId, order.guest));
  state.tables = state.tables.map(table => {
    const { guests, guest, guestId, memberNumber, status, seatedAt, staffName, staffId, staffRole, ...savedTable } = table;
    return savedTable;
  });
  state.orders = state.orders.map(order => {
    const { memberNumber, ...savedOrder } = order;
    return savedOrder;
  });
  if (Array.isArray(state.menu)) {
    state.menu = state.menu.map(item =>
      item?.id === 'dal-makhani' && item.name === 'Dal Baadshahi'
        ? { ...item, name: 'Dal Makhani' }
        : item
    );
  }
  state.guests = [...guestRecords.values()];
  return JSON.stringify(state);
}

function validateKitchenUpdate(previous, next, staff) {
  if (!isDeepStrictEqual(previous.tables, next.tables) ||
      !isDeepStrictEqual(previous.menu, next.menu) ||
      !isDeepStrictEqual(previous.guests, next.guests) ||
      previous.orders.length !== next.orders.length) {
    throw new HttpError(403, 'Kitchen staff may only update cooking progress.');
  }
  const activities = [];
  const menuItemsById = new Map(next.menu.map(item => [item.id, item]));
  for (let index = 0; index < previous.orders.length; index += 1) {
    const oldOrder = previous.orders[index];
    const order = next.orders[index];
    if (!order || order.id !== oldOrder.id ||
        !isDeepStrictEqual(stripOrderFields(oldOrder, ['status', 'kitchenActions']), stripOrderFields(order, ['status', 'kitchenActions']))) {
      throw new HttpError(403, 'Kitchen staff may not change guest, menu, or serving records.');
    }
    const oldActions = oldOrder.kitchenActions || [];
    const nextActions = order.kitchenActions || [];
    if (nextActions.length < oldActions.length ||
        !isDeepStrictEqual(oldActions, nextActions.slice(0, oldActions.length)) ||
        nextActions.length - oldActions.length > 1) {
      throw new HttpError(403, 'Kitchen actions must be appended to the order history.');
    }
    if (nextActions.length === oldActions.length) {
      if (order.status !== oldOrder.status) throw new HttpError(403, 'Kitchen staff cannot serve orders.');
      continue;
    }
    const action = nextActions[nextActions.length - 1];
    if (!orderHasKitchenItems(order, menuItemsById)) {
      throw new HttpError(400, 'Kitchen progress is only available for orders containing dishes.');
    }
    if (!action || !['started', 'ready'].includes(action.type) ||
        action.staffId !== staff.id || action.staffName !== staff.name ||
        !Number.isFinite(action.at) || Math.abs(Date.now() - action.at) > 5 * 60 * 1000) {
      throw new HttpError(403, 'Cooking actions must be recorded for the signed-in kitchen staff member.');
    }
    if (oldOrder.status !== 'preparing') throw new HttpError(409, 'Only preparing orders can receive cooking actions.');
    if (action.type === 'started' && order.status !== 'preparing') throw new HttpError(403, 'Starting an order must leave it in preparation.');
    if (action.type === 'ready') {
      const lastStart = oldActions.filter(entry => entry.type === 'started').slice(-1)[0];
      if (order.status !== 'ready' || lastStart?.staffId !== staff.id) {
        throw new HttpError(403, 'Start or take over cooking before marking the order ready.');
      }
    }
    action.at = Date.now();
    activities.push(activityFor(
      staff,
      action.type === 'ready' ? 'marked the order ready for pickup at' : 'started cooking the order for',
      `Table ${order.table}`
    ));
  }
  next.activity = [...activities.reverse(), ...previous.activity].slice(0, 100);
}

function validateFloorUpdate(previous, next, staff) {
  const isAdmin = staff.role === 'Admin';
  const canEditMenu = isAdmin || staff.role === 'Captain';
  if (!isAdmin && !isDeepStrictEqual(previous.tables, next.tables)) {
    throw new HttpError(403, 'Only administrators can change table details.');
  }
  if (!canEditMenu && !isDeepStrictEqual(previous.menu, next.menu)) {
    throw new HttpError(403, 'Only captains and administrators can edit the menu.');
  }
  const nextTableIds = new Set(next.tables.map(table => table.id));
  const removedTableIds = new Set(previous.tables.filter(table => !nextTableIds.has(table.id)).map(table => table.id));
  if (!isAdmin && previous.tables.length !== next.tables.length) {
    throw new HttpError(403, 'Only administrators can add tables.');
  }
  const previousOrders = new Map(previous.orders.map(order => [order.id, order]));
  const nextOrderIds = new Set();
  const activities = [];
  const menuItemsById = new Map(next.menu.map(item => [item.id, item]));
  if (!isAdmin) {
    const previousMenuItems = new Map(previous.menu.map(item => [item.id, item]));
    for (const item of next.menu) {
      const oldItem = previousMenuItems.get(item.id);
      if (!oldItem) activities.push(activityFor(staff, 'added menu item', item.name));
      else if (!isDeepStrictEqual(oldItem, item)) activities.push(activityFor(staff, 'updated menu item', item.name));
    }
  }
  const nextGuestIds = new Set(next.guests.map(guest => guest.id.toLowerCase()));
  const previousGuestRecords = new Map(previous.guests.map(guest => [guest.id.toLowerCase(), guest]));
  const removedGuestRecords = previous.guests.filter(guest => !nextGuestIds.has(guest.id.toLowerCase()));
  const previousGuestIds = new Set(previous.guests.map(guest => guest.id.toLowerCase()));
  const addedGuestRecords = next.guests.filter(guest => !previousGuestIds.has(guest.id.toLowerCase()));
  const guestIdRenames = new Map();
  if (removedGuestRecords.length) {
    if (!isAdmin || removedGuestRecords.length !== 1 || addedGuestRecords.length !== 1) {
      throw new HttpError(403, 'Guest history records cannot be deleted; administrators may rename one guest ID at a time.');
    }
    guestIdRenames.set(removedGuestRecords[0].id.toLowerCase(), addedGuestRecords[0]);
  }
  for (const guest of next.guests) {
    const oldGuest = previousGuestRecords.get(guest.id.toLowerCase());
    if (!oldGuest) activities.push(activityFor(staff, 'added guest ID', guest.id));
    else if (oldGuest.name !== guest.name) activities.push(activityFor(staff, 'updated guest record for', guest.id));
  }
  const previousIds = new Set(previousOrders.keys());
  for (const order of next.orders) {
    nextOrderIds.add(order.id);
    const oldOrder = previousOrders.get(order.id);
    if (!oldOrder) {
      if (order.status !== 'preparing') throw new HttpError(400, 'New orders must start in preparation.');
      const guest = next.guests.find(entry => entry.id.toLowerCase() === (order.guestId || '').toLowerCase());
      if (!guest || guest.name !== order.guest) throw new HttpError(400, 'New orders must use a saved guest name and ID.');
      for (const orderItem of order.items) {
        const menuItem = next.menu.find(item => item.id === orderItem.id);
        if (!menuItem || menuItem.active === false) throw new HttpError(400, 'New orders can only contain available menu items.');
        if (menuItem.type === 'Alcoholic' && order.ageVerified !== true) {
          throw new HttpError(400, 'Confirm the guest is legally permitted to receive alcohol before submitting the order.');
        }
      }
      order.staffId = staff.id;
      order.staffName = staff.name;
      order.staffRole = staff.role;
      order.kitchenActions = [];
      order.servedBy = null;
      if (orderHasKitchenItems(order, menuItemsById)) {
        activities.push(activityFor(staff, 'sent a complimentary order to the kitchen for', `Table ${order.table}`));
      }
      continue;
    }
    if (!isDeepStrictEqual(oldOrder.kitchenActions || [], order.kitchenActions || [])) {
      throw new HttpError(403, 'Floor staff cannot edit kitchen action history.');
    }
    if (order.status === oldOrder.status) {
      if (isDeepStrictEqual(oldOrder, order)) continue;
      const oldGuestId = typeof oldOrder.guestId === 'string' ? oldOrder.guestId.toLowerCase() : '';
      const renamedGuest = isAdmin && oldGuestId ? guestIdRenames.get(oldGuestId) : null;
      const renamedOrder = renamedGuest ? { ...oldOrder, guest: renamedGuest.name, guestId: renamedGuest.id } : null;
      if (!renamedOrder || !isDeepStrictEqual(renamedOrder, order)) {
        throw new HttpError(403, 'Existing order details cannot be rewritten.');
      }
      continue;
    }
    if (order.status === 'cancelled' && ['preparing', 'ready'].includes(oldOrder.status) &&
        isDeepStrictEqual(stripOrderFields(oldOrder, ['status', 'cancelledBy']), stripOrderFields(order, ['status', 'cancelledBy']))) {
      order.cancelledBy = { id: staff.id, name: staff.name, role: staff.role, at: Date.now() };
      if (orderHasKitchenItems(order, menuItemsById)) {
        activities.push(activityFor(staff, 'cancelled order', `#${order.id} · Table ${order.table}`));
      }
      continue;
    }
    if (oldOrder.status !== 'ready' || order.status !== 'served' ||
        !isDeepStrictEqual(stripOrderFields(oldOrder, ['status', 'servedBy']), stripOrderFields(order, ['status', 'servedBy']))) {
      throw new HttpError(403, 'Only ready orders can be served, and only preparing or ready orders can be cancelled.');
    }
    order.servedBy = { staffId: staff.id, staffName: staff.name, role: staff.role, at: Date.now() };
    activities.push(activityFor(staff, 'served the order at', `Table ${order.table}`));
  }
  if (previousOrders.size !== nextOrderIds.size) {
    for (const oldId of previousOrders.keys()) {
      const oldOrder = previousOrders.get(oldId);
      if (!nextOrderIds.has(oldId) && (!isAdmin || !removedTableIds.has(oldOrder.table))) {
        throw new HttpError(403, 'Order history can only be deleted with its table by an administrator.');
      }
    }
  }
  next.activity = isAdmin ? next.activity.slice(0, 100) : [...activities.reverse(), ...previous.activity].slice(0, 100);
}

export function createServer(options = {}) {
  const host = options.host || process.env.HOST || '127.0.0.1';
  const port = options.port ?? Number(process.env.PORT || 8080);
  const webRoot = path.resolve(options.webRoot || ROOT);
  const setupKey = options.setupKey ?? process.env.ADMIN_SETUP_KEY ?? '';
  const databasePath = options.databasePath || process.env.DATABASE_PATH ||
    path.join(os.homedir(), '.baadshah-restaurant', 'restaurant.sqlite');
  const failedLogins = new Map();
  let database;

  async function initializeDatabase() {
    await mkdir(path.dirname(databasePath), { recursive: true });
    database = new DatabaseSync(databasePath);
    database.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS staff (
        id TEXT PRIMARY KEY COLLATE NOCASE,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS app_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        revision INTEGER NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_staff_id TEXT NOT NULL,
        actor_name TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        target TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS notification_reads (
        notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
        staff_id TEXT NOT NULL REFERENCES staff(id) ON UPDATE CASCADE ON DELETE CASCADE,
        read_at INTEGER NOT NULL,
        PRIMARY KEY (notification_id, staff_id)
      );
    `);
    const storedState = database.prepare('SELECT payload FROM app_state WHERE id = 1').get();
    if (storedState) {
      const migratedPayload = migrateRestaurantStatePayload(storedState.payload);
      if (migratedPayload !== storedState.payload) {
        database.prepare('UPDATE app_state SET revision = revision + 1, payload = ? WHERE id = 1').run(migratedPayload);
      }
    }
  }

  function getSafeStaff(id) {
    const staff = database.prepare('SELECT id, name, role, active FROM staff WHERE id = ? COLLATE NOCASE').get(id);
    return staff && staff.active ? { id: staff.id, name: staff.name, role: staff.role } : null;
  }

  function createStaffSession(staffId) {
    const token = randomBytes(32).toString('base64url');
    database.prepare('INSERT INTO sessions (token_hash, staff_id, expires_at) VALUES (?, ?, ?)')
      .run(hashToken(token), staffId, Date.now() + SESSION_LIFETIME_MS);
    return token;
  }

  function authenticate(request) {
    const authorization = request.headers.authorization || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token || token.length > 128) throw new HttpError(401, 'Sign in is required.');
    const tokenDigest = hashToken(token);
    const row = database.prepare(`
      SELECT sessions.staff_id, sessions.expires_at, staff.name, staff.role, staff.active
      FROM sessions JOIN staff ON staff.id = sessions.staff_id
      WHERE sessions.token_hash = ?
    `).get(tokenDigest);
    if (!row || !row.active || row.expires_at <= Date.now()) {
      database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenDigest);
      throw new HttpError(401, 'Your sign-in has expired. Sign in again.');
    }
    return { id: row.staff_id, name: row.name, role: row.role };
  }

  function requireAdmin(staff) {
    if (staff.role !== 'Admin') throw new HttpError(403, 'Administrator access is required.');
  }

  function requireSameOrigin(request) {
    const origin = request.headers.origin;
    if (!origin) throw new HttpError(403, 'A same-origin request is required.');
    const forwardedHost = request.headers['x-forwarded-host'];
    const expectedHost = forwardedHost || request.headers.host;
    const forwardedProto = request.headers['x-forwarded-proto'];
    const expectedProtocol = forwardedProto ? `${forwardedProto}:` : 'http:';
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new HttpError(403, 'A same-origin request is required.');
    }
    if (parsed.host !== expectedHost || parsed.protocol !== expectedProtocol) {
      throw new HttpError(403, 'A same-origin request is required.');
    }
  }

  function enforceLoginLimit(key) {
    const now = Date.now();
    const record = failedLogins.get(key);
    if (record && record.blockedUntil > now) throw new HttpError(429, 'Too many sign-in attempts. Try again in 15 minutes.');
    if (record && record.startedAt + 15 * 60 * 1000 <= now) failedLogins.delete(key);
  }

  function recordLoginFailure(key) {
    const now = Date.now();
    const record = failedLogins.get(key);
    const next = record && record.startedAt + 15 * 60 * 1000 > now
      ? record
      : { startedAt: now, failures: 0 };
    next.failures += 1;
    if (next.failures >= 8) next.blockedUntil = now + 15 * 60 * 1000;
    failedLogins.set(key, next);
  }

  function stateRecord() {
    const row = database.prepare('SELECT revision, payload FROM app_state WHERE id = 1').get();
    return row ? { revision: row.revision, state: JSON.parse(row.payload) } : { revision: 0, state: null };
  }

  function setupStatus() {
    const admins = database.prepare("SELECT COUNT(*) AS count FROM staff WHERE role = 'Admin' AND active = 1").get().count;
    return { setupRequired: admins === 0 };
  }

  function insertNotification(activity) {
    if (!activity || typeof activity.name !== 'string' || typeof activity.action !== 'string' ||
        typeof activity.target !== 'string') return;
    database.prepare(`
      INSERT INTO notifications (actor_staff_id, actor_name, actor_role, action, target, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      typeof activity.staffId === 'string' ? activity.staffId : '',
      activity.name,
      typeof activity.role === 'string' ? activity.role : '',
      activity.action,
      activity.target,
      Date.now()
    );
  }

  function unreadNotificationCount(staffId) {
    return database.prepare(`
      SELECT COUNT(*) AS count
      FROM notifications
      LEFT JOIN notification_reads
        ON notification_reads.notification_id = notifications.id
        AND notification_reads.staff_id = ?
      WHERE notification_reads.notification_id IS NULL
    `).get(staffId).count;
  }

  async function handleApi(request, response, url) {
    const method = request.method || 'GET';
    const pathname = url.pathname;
    if (method !== 'GET' && method !== 'HEAD') requireSameOrigin(request);

    if (pathname === '/api/setup/status' && method === 'GET') {
      sendJson(response, 200, setupStatus());
      return;
    }
    if (pathname === '/api/setup' && method === 'POST') {
      if (!setupStatus().setupRequired) throw new HttpError(409, 'Administrator setup is already complete.');
      if (setupKey.length < 32) throw new HttpError(503, 'Set a random ADMIN_SETUP_KEY of at least 32 characters before creating the first administrator.');
      const body = requireObject(await requestJson(request));
      const setupAttemptKey = `${request.socket.remoteAddress || 'unknown'}:admin-setup`;
      enforceLoginLimit(setupAttemptKey);
      if (!constantTimeEqual(body.setupKey || '', setupKey)) {
        recordLoginFailure(setupAttemptKey);
        throw new HttpError(403, 'The administrator setup key is incorrect.');
      }
      failedLogins.delete(setupAttemptKey);
      const account = validateAccount({ ...body, role: 'Admin' });
      createTransaction(database, () => {
        if (!setupStatus().setupRequired) throw new HttpError(409, 'Administrator setup is already complete.');
        database.prepare('INSERT INTO staff (id, name, role, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)')
          .run(account.id, account.name, account.role, account.salt, account.digest, Date.now());
      });
      const token = createStaffSession(account.id);
      sendJson(response, 201, { token, staff: { id: account.id, name: account.name, role: account.role } });
      return;
    }
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = requireObject(await requestJson(request));
      const staffId = typeof body.staffId === 'string' ? body.staffId.trim() : '';
      const key = `${request.socket.remoteAddress || 'unknown'}:${staffId.toLowerCase()}`;
      enforceLoginLimit(key);
      const row = database.prepare('SELECT id, name, role, salt, password_hash, active FROM staff WHERE id = ? COLLATE NOCASE').get(staffId);
      const passwordValid = row && row.active
        ? verifyPassword(body.password, row.salt, row.password_hash)
        : verifyPassword(typeof body.password === 'string' ? body.password : '', 'MDEyMzQ1Njc4OWFiY2RlZg==', 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==');
      if (!row || !row.active || !passwordValid) {
        recordLoginFailure(key);
        throw new HttpError(401, 'Staff ID or password is incorrect.');
      }
      failedLogins.delete(key);
      const token = createStaffSession(row.id);
      sendJson(response, 200, { token, staff: { id: row.id, name: row.name, role: row.role } });
      return;
    }
    if (pathname === '/api/auth/session' && method === 'GET') {
      const staff = authenticate(request);
      sendJson(response, 200, { staff });
      return;
    }
    if (pathname === '/api/auth/logout' && method === 'POST') {
      const staff = authenticate(request);
      const token = request.headers.authorization.slice(7);
      database.prepare('DELETE FROM sessions WHERE token_hash = ? AND staff_id = ?')
        .run(hashToken(token), staff.id);
      sendJson(response, 200, { ok: true });
      return;
    }

    const staff = authenticate(request);
    if (pathname === '/api/state' && method === 'GET') {
      sendJson(response, 200, { ...stateRecord(), staff });
      return;
    }
    if (pathname === '/api/state' && method === 'PUT') {
      const body = requireObject(await requestJson(request));
      validateStateShape(body.state);
      const existing = stateRecord();
      if (body.revision !== existing.revision) {
        sendJson(response, 409, { error: 'Restaurant data changed in another session. Refresh and retry.', ...existing });
        return;
      }
      if (!existing.state && staff.role !== 'Admin') throw new HttpError(403, 'An administrator must initialize restaurant data.');
      const nextState = structuredClone(body.state);
      if (existing.state) {
        if (staff.role === 'Kitchen staff' || (staff.role === 'Admin' && hasKitchenActionChanges(existing.state, nextState))) {
          validateKitchenUpdate(existing.state, nextState, staff);
        } else {
          validateFloorUpdate(existing.state, nextState, staff);
        }
      }
      const newActivities = existing.state
        ? newlyAddedActivities(existing.state.activity, nextState.activity)
        : [];
      const revision = existing.revision + 1;
      createTransaction(database, () => {
        const latest = stateRecord();
        if (latest.revision !== existing.revision) throw new HttpError(409, 'Restaurant data changed in another session. Refresh and retry.');
        database.prepare(`
          INSERT INTO app_state (id, revision, payload) VALUES (1, ?, ?)
          ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, payload = excluded.payload
        `).run(revision, JSON.stringify(nextState));
        newActivities.forEach(insertNotification);
      });
      sendJson(response, 200, { revision, state: nextState, staff });
      return;
    }
    if (pathname === '/api/notifications' && method === 'GET') {
      const rows = database.prepare(`
        SELECT notifications.id, notifications.actor_staff_id AS actorStaffId,
          notifications.actor_name AS actorName, notifications.actor_role AS actorRole,
          notifications.action, notifications.target, notifications.created_at AS createdAt,
          notification_reads.notification_id AS readId
        FROM notifications
        LEFT JOIN notification_reads
          ON notification_reads.notification_id = notifications.id
          AND notification_reads.staff_id = ?
        ORDER BY notifications.id DESC
        LIMIT 50
      `).all(staff.id);
      const throughId = database.prepare('SELECT COALESCE(MAX(id), 0) AS id FROM notifications').get().id;
      sendJson(response, 200, {
        notifications: rows.map(row => ({
          id: row.id,
          actorStaffId: row.actorStaffId,
          actorName: row.actorName,
          actorRole: row.actorRole,
          action: row.action,
          target: row.target,
          createdAt: row.createdAt,
          read: row.readId !== null
        })),
        unreadCount: unreadNotificationCount(staff.id),
        throughId
      });
      return;
    }
    if (pathname === '/api/notifications/read' && method === 'POST') {
      const body = requireObject(await requestJson(request));
      if (!Number.isSafeInteger(body.throughId) || body.throughId < 0) {
        throw new HttpError(400, 'A valid notification cursor is required.');
      }
      createTransaction(database, () => {
        database.prepare(`
          INSERT OR IGNORE INTO notification_reads (notification_id, staff_id, read_at)
          SELECT id, ?, ? FROM notifications WHERE id <= ?
        `).run(staff.id, Date.now(), body.throughId);
      });
      sendJson(response, 200, {
        unreadCount: unreadNotificationCount(staff.id),
        throughId: body.throughId
      });
      return;
    }
    if (pathname === '/api/staff' && method === 'GET') {
      requireAdmin(staff);
      const users = database.prepare('SELECT id, name, role, active, created_at AS createdAt FROM staff ORDER BY name COLLATE NOCASE').all();
      sendJson(response, 200, { staff: users.map(user => ({ ...user, active: Boolean(user.active) })) });
      return;
    }
    if (pathname === '/api/staff' && method === 'POST') {
      requireAdmin(staff);
      const body = requireObject(await requestJson(request));
      const account = validateAccount(body);
      if (database.prepare('SELECT 1 FROM staff WHERE id = ? COLLATE NOCASE').get(account.id)) {
        throw new HttpError(409, 'A staff account with that ID already exists.');
      }
      createTransaction(database, () => {
        database.prepare('INSERT INTO staff (id, name, role, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)')
          .run(account.id, account.name, account.role, account.salt, account.digest, Date.now());
        insertNotification(activityFor(staff, 'created staff account for', `${account.name} · ID ${account.id}`));
      });
      sendJson(response, 201, { staff: { id: account.id, name: account.name, role: account.role, active: true } });
      return;
    }
    const staffMatch = pathname.match(/^\/api\/staff\/([^/]+)$/);
    if (staffMatch && method === 'PUT') {
      requireAdmin(staff);
      const id = decodeURIComponent(staffMatch[1]);
      const body = requireObject(await requestJson(request));
      const existing = database.prepare('SELECT id, name, role, active FROM staff WHERE id = ? COLLATE NOCASE').get(id);
      if (!existing) throw new HttpError(404, 'Staff account not found.');
      if (body.id !== undefined && typeof body.id !== 'string') throw new HttpError(400, 'Enter a valid numeric staff ID.');
      const newId = typeof body.id === 'string' ? body.id.trim() : existing.id;
      if (!/^\d{1,32}$/.test(newId)) throw new HttpError(400, 'Enter the staff ID you assigned using 1–32 digits.');
      const idChanged = newId !== existing.id;
      if (idChanged && database.prepare('SELECT 1 FROM staff WHERE id = ? COLLATE NOCASE').get(newId)) {
        throw new HttpError(409, 'A staff account with that ID already exists.');
      }
      if (body.name !== undefined && typeof body.name !== 'string') throw new HttpError(400, 'Enter a valid staff name.');
      const name = typeof body.name === 'string' ? body.name.trim() : existing.name;
      const role = body.role === undefined ? existing.role : body.role;
      if (!STAFF_ROLES.includes(role)) throw new HttpError(400, 'Choose a valid staff role.');
      if (!name || name.length > 60) throw new HttpError(400, 'Enter a staff name up to 60 characters.');
      if (body.active !== undefined && typeof body.active !== 'boolean') throw new HttpError(400, 'Account status must be active or disabled.');
      const active = body.active === undefined ? Boolean(existing.active) : body.active;
      if (existing.role === 'Admin' && (role !== 'Admin' || !active)) {
        const activeAdmins = database.prepare("SELECT COUNT(*) AS count FROM staff WHERE role = 'Admin' AND active = 1").get().count;
        if (activeAdmins <= 1) throw new HttpError(400, 'At least one active administrator must remain.');
      }
      let passwordRecord = null;
      if (body.password !== undefined && body.password !== '') passwordRecord = makePasswordRecord(body.password);
      createTransaction(database, () => {
        if (!active || passwordRecord || idChanged) {
          database.prepare('DELETE FROM sessions WHERE staff_id = ? COLLATE NOCASE').run(existing.id);
        }
        if (passwordRecord) {
          database.prepare('UPDATE staff SET id = ?, name = ?, role = ?, active = ?, salt = ?, password_hash = ? WHERE id = ? COLLATE NOCASE')
            .run(newId, name, role, active ? 1 : 0, passwordRecord.salt, passwordRecord.digest, existing.id);
        } else {
          database.prepare('UPDATE staff SET id = ?, name = ?, role = ?, active = ? WHERE id = ? COLLATE NOCASE')
            .run(newId, name, role, active ? 1 : 0, existing.id);
        }
        insertNotification(activityFor(staff, 'updated staff account for', `${name} · ID ${newId}`));
      });
      sendJson(response, 200, { staff: { id: newId, name, role, active } });
      return;
    }
    throw new HttpError(404, 'API endpoint not found.');
  }

  async function serveStatic(request, response, url) {
    if (!['GET', 'HEAD'].includes(request.method)) throw new HttpError(405, 'Method not allowed.');
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      throw new HttpError(400, 'Invalid URL path.');
    }
    const requestedPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const filePath = path.resolve(webRoot, requestedPath);
    const relativePath = path.relative(webRoot, filePath);
    if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) throw new HttpError(404, 'File not found.');
    let fileInfo;
    try {
      fileInfo = await stat(filePath);
    } catch {
      throw new HttpError(404, 'File not found.');
    }
    if (!fileInfo.isFile()) throw new HttpError(404, 'File not found.');
    const content = request.method === 'HEAD' ? null : await readFile(filePath);
    response.writeHead(200, {
      'Cache-Control': path.extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=3600',
      'Content-Length': fileInfo.size,
      'Content-Type': CONTENT_TYPES[path.extname(filePath)] || 'application/octet-stream'
    });
    response.end(content);
  }

  async function handleRequest(request, response) {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
    try {
      const url = new URL(request.url || '/', 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        await handleApi(request, response, url);
      } else {
        await serveStatic(request, response, url);
      }
    } catch (error) {
      if (response.headersSent || response.destroyed) return;
      if (error instanceof HttpError) {
        sendJson(response, error.status, { error: error.message });
        return;
      }
      console.error('Request failed.', error);
      sendJson(response, 500, { error: 'The server could not complete this request.' });
    }
  }

  const server = createHttpServer((request, response) => {
    void handleRequest(request, response);
  });
  return {
    server,
    async initialize() {
      await initializeDatabase();
    },
    close() {
      if (database) database.close();
    },
    host,
    port
  };
}

const isMainModule = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  const application = createServer();
  await application.initialize();
  application.server.listen(application.port, application.host, () => {
    console.log(`Chaudhary Restaurant is listening on http://${application.host}:${application.port}`);
    console.log(`SQLite database: ${process.env.DATABASE_PATH || path.join(os.homedir(), '.baadshah-restaurant', 'restaurant.sqlite')}`);
    if (!process.env.ADMIN_SETUP_KEY) console.warn('Set ADMIN_SETUP_KEY before first administrator setup.');
  });
  const shutdown = () => {
    application.server.close(() => {
      application.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
