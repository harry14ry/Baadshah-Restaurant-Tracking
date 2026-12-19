import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createServer } from './server.js';

async function createFixture({ localDevelopmentMode = false } = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'baadshah-restaurant-test-'));
  const application = createServer({
    host: '127.0.0.1',
    port: 0,
    databasePath: path.join(directory, 'restaurant.sqlite'),
    setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters',
    localDevelopmentMode
  });
  await application.initialize();
  await new Promise(resolve => application.server.listen(0, application.host, resolve));
  const address = application.server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  async function request(endpoint, { token, method = 'GET', body } = {}) {
    const headers = { Accept: 'application/json' };
    if (method !== 'GET') headers.Origin = baseUrl;
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, payload: await response.json() };
  }

  async function close() {
    await new Promise((resolve, reject) => {
      application.server.close(error => error ? reject(error) : resolve());
    });
    application.close();
    await rm(directory, { recursive: true, force: true });
  }

  return { request, close };
}

test('local development mode grants local admin access only on loopback', async t => {
  const fixture = await createFixture({ localDevelopmentMode: true });
  t.after(() => fixture.close());

  assert.throws(
    () => createServer({ host: '0.0.0.0', localDevelopmentMode: true }),
    /loopback host/
  );
  assert.deepEqual((await fixture.request('/api/setup/status')).payload, {
    setupRequired: false,
    localDevelopment: true
  });
  const state = await fixture.request('/api/state');
  assert.equal(state.status, 200);
  assert.deepEqual(state.payload.staff, {
    id: 'local-dev',
    name: 'Local developer',
    role: 'Admin'
  });
  assert.equal((await fixture.request('/api/staff')).status, 200);
  assert.equal((await fixture.request('/api/auth/logout', { method: 'POST' })).status, 200);
});

test('legacy table and guest data migrates to guest history and simple table states', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'baadshah-restaurant-migration-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const databasePath = path.join(directory, 'restaurant.sqlite');
  const seed = new DatabaseSync(databasePath);
  seed.exec('CREATE TABLE app_state (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, payload TEXT NOT NULL)');
  seed.prepare('INSERT INTO app_state (id, revision, payload) VALUES (1, ?, ?)').run(4, JSON.stringify({
    tables: [
      { id: 1, status: 'reserved', guests: 0, guest: 'Returning Guest', guestId: 'G-1', memberNumber: 'M-1' },
      { id: 2, status: 'ready', guests: 0, guest: '' },
      { id: 3, status: 'occupied', guests: 2, guest: 'Order Guest', guestId: 'G-2', memberNumber: 'M-2' }
    ],
    orders: [{ id: 'BD-1', table: 3, guest: 'Order Guest', guestId: 'G-2', memberNumber: 'M-2', status: 'preparing', items: [], kitchenActions: [] }],
    menu: [],
    activity: [],
    guests: []
  }));
  seed.close();

  const application = createServer({ databasePath });
  await application.initialize();
  application.close();

  const migratedDatabase = new DatabaseSync(databasePath);
  const row = migratedDatabase.prepare('SELECT revision, payload FROM app_state WHERE id = 1').get();
  migratedDatabase.close();
  const migrated = JSON.parse(row.payload);
  assert.equal(row.revision, 5);
  assert.deepEqual(migrated.tables.map(table => table.status), ['available', 'available', 'occupied']);
  assert.equal('guests' in migrated.tables[2], false);
  assert.equal('memberNumber' in migrated.tables[2], false);
  assert.equal('memberNumber' in migrated.orders[0], false);
  assert.deepEqual(migrated.guests, [
    { id: 'G-1', name: 'Returning Guest' },
    { id: 'G-2', name: 'Order Guest' }
  ]);
});

test('server setup, staff passwords, shared revisions, and role permissions', async t => {
  const fixture = await createFixture();
  t.after(() => fixture.close());

  assert.deepEqual((await fixture.request('/api/setup/status')).payload, { setupRequired: true });

  const firstAdmin = await fixture.request('/api/setup', {
    method: 'POST',
    body: {
      setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters',
      id: '101',
      name: 'Restaurant Admin',
      password: 'admin-password-123'
    }
  });
  assert.equal(firstAdmin.status, 201);
  assert.equal(firstAdmin.payload.staff.role, 'Admin');
  assert.equal((await fixture.request('/api/setup/status')).payload.setupRequired, false);

  const duplicateSetup = await fixture.request('/api/setup', {
    method: 'POST',
    body: {
      setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters',
      id: '102',
      name: 'Another Admin',
      password: 'another-admin-password'
    }
  });
  assert.equal(duplicateSetup.status, 409);

  const rejectedLogin = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '101', password: 'incorrect-password' }
  });
  assert.equal(rejectedLogin.status, 401);

  const createdCaptain = await fixture.request('/api/staff', {
    token: firstAdmin.payload.token,
    method: 'POST',
    body: { id: '456', name: 'Captain One', role: 'Captain', password: 'captain-password-123' }
  });
  assert.equal(createdCaptain.status, 201);

  const createdShortPasswordStaff = await fixture.request('/api/staff', {
    token: firstAdmin.payload.token,
    method: 'POST',
    body: { id: '7', name: 'Short ID Staff', role: 'Waiter', password: '7' }
  });
  assert.equal(createdShortPasswordStaff.status, 201);
  const shortPasswordSession = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '7', password: '7' }
  });
  assert.equal(shortPasswordSession.status, 200);

  const nonNumericAccount = await fixture.request('/api/staff', {
    token: firstAdmin.payload.token,
    method: 'POST',
    body: { id: 'CAPTAIN-1', name: 'Invalid ID', role: 'Captain', password: 'captain-password-123' }
  });
  assert.equal(nonNumericAccount.status, 400);

  const initialCaptainSession = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '456', password: 'captain-password-123' }
  });
  assert.equal(initialCaptainSession.status, 200);
  assert.equal(initialCaptainSession.payload.staff.role, 'Captain');

  const changedCaptainId = await fixture.request('/api/staff/456', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { id: '457' }
  });
  assert.equal(changedCaptainId.status, 200);
  assert.equal(changedCaptainId.payload.staff.id, '457');
  const duplicateStaffId = await fixture.request('/api/staff/457', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { id: '101' }
  });
  assert.equal(duplicateStaffId.status, 409);
  assert.equal((await fixture.request('/api/auth/session', { token: initialCaptainSession.payload.token })).status, 401);
  const captainSession = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '457', password: 'captain-password-123' }
  });
  assert.equal(captainSession.status, 200);

  const initialState = {
    tables: [{ id: 1, status: 'available', displayNumber: '21', name: 'Garden patio', layoutType: 'booth' }],
    orders: [],
    menu: [
      { id: 'dish-1', name: 'Test dish', category: 'Food', description: '', image: 'assets/images/naan.png', type: 'Food', active: true },
      { id: 'drink-1', name: 'Test drink', category: 'Drinks', description: '', image: 'assets/images/beer.png', type: 'Alcoholic', active: true }
    ],
    activity: [],
    guests: []
  };
  const seed = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: 0, state: initialState }
  });
  assert.equal(seed.status, 200);
  assert.equal(seed.payload.revision, 1);
  assert.equal(seed.payload.state.tables[0].name, 'Garden patio');
  assert.equal(seed.payload.state.tables[0].displayNumber, '21');
  assert.equal(seed.payload.state.tables[0].layoutType, 'booth');

  const invalidTableLayout = structuredClone(seed.payload.state);
  invalidTableLayout.tables[0].layoutType = 'unlisted';
  const rejectedTableLayout = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: seed.payload.revision, state: invalidTableLayout }
  });
  assert.equal(rejectedTableLayout.status, 400);

  const duplicateDisplayNumber = structuredClone(seed.payload.state);
  duplicateDisplayNumber.tables.push({ id: 2, status: 'available', displayNumber: '21' });
  const rejectedDuplicateDisplayNumber = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: seed.payload.revision, state: duplicateDisplayNumber }
  });
  assert.equal(rejectedDuplicateDisplayNumber.status, 400);

  const unverifiedAlcoholOrder = structuredClone(seed.payload.state);
  unverifiedAlcoholOrder.tables[0] = { ...unverifiedAlcoholOrder.tables[0], status: 'occupied' };
  unverifiedAlcoholOrder.guests.push({ id: 'G-1', name: 'Test Guest' });
  unverifiedAlcoholOrder.orders.push({
    id: 'BD-ALCOHOL',
    table: 1,
    guest: 'Test Guest',
    guestId: 'G-1',
    items: [{ id: 'drink-1', qty: 1 }],
    ageVerified: false,
    status: 'preparing',
    created: Date.now(),
    note: '',
    kitchenActions: []
  });
  const unverifiedAlcohol = await fixture.request('/api/state', {
    token: captainSession.payload.token,
    method: 'PUT',
    body: { revision: seed.payload.revision, state: unverifiedAlcoholOrder }
  });
  assert.equal(unverifiedAlcohol.status, 400);

  const floorState = structuredClone(seed.payload.state);
  floorState.tables[0] = { ...floorState.tables[0], status: 'occupied' };
  floorState.guests.push({ id: 'G-1', name: 'Test Guest' });
  floorState.orders.push({
    id: 'BD-1',
    table: 1,
    guest: 'Test Guest',
    guestId: 'G-1',
    items: [{ id: 'dish-1', qty: 1 }],
    status: 'preparing',
    created: Date.now(),
    note: '',
    kitchenActions: [],
    servedBy: null
  });
  const orderCreated = await fixture.request('/api/state', {
    token: captainSession.payload.token,
    method: 'PUT',
    body: { revision: seed.payload.revision, state: floorState }
  });
  assert.equal(orderCreated.status, 200);
  assert.equal(orderCreated.payload.state.orders[0].staffId, '457');
  assert.equal(orderCreated.payload.state.tables[0].staffId, '457');
  assert.deepEqual(orderCreated.payload.state.guests, [{ id: 'G-1', name: 'Test Guest' }]);

  const deletedGuestHistory = structuredClone(orderCreated.payload.state);
  deletedGuestHistory.guests = [];
  const deniedGuestHistoryDeletion = await fixture.request('/api/state', {
    token: captainSession.payload.token,
    method: 'PUT',
    body: { revision: orderCreated.payload.revision, state: deletedGuestHistory }
  });
  assert.equal(deniedGuestHistoryDeletion.status, 403);

  const concurrentWrite = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: seed.payload.revision, state: seed.payload.state }
  });
  assert.equal(concurrentWrite.status, 409);

  const kitchenAccount = await fixture.request('/api/staff', {
    token: firstAdmin.payload.token,
    method: 'POST',
    body: { id: '789', name: 'Kitchen One', role: 'Kitchen staff', password: 'kitchen-password-123' }
  });
  assert.equal(kitchenAccount.status, 201);
  const kitchenSession = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '789', password: 'kitchen-password-123' }
  });
  assert.equal(kitchenSession.status, 200);

  const kitchenState = await fixture.request('/api/state', { token: kitchenSession.payload.token });
  const kitchenUpdate = structuredClone(kitchenState.payload.state);
  kitchenUpdate.orders[0].kitchenActions.push({
    type: 'started',
    staffId: '789',
    staffName: 'Kitchen One',
    at: Date.now()
  });
  const started = await fixture.request('/api/state', {
    token: kitchenSession.payload.token,
    method: 'PUT',
    body: { revision: kitchenState.payload.revision, state: kitchenUpdate }
  });
  assert.equal(started.status, 200);
  assert.equal(started.payload.state.orders[0].kitchenActions[0].staffId, '789');

  const forbiddenMenuEdit = structuredClone(started.payload.state);
  forbiddenMenuEdit.menu[0].name = 'Kitchen cannot edit this';
  const denied = await fixture.request('/api/state', {
    token: kitchenSession.payload.token,
    method: 'PUT',
    body: { revision: started.payload.revision, state: forbiddenMenuEdit }
  });
  assert.equal(denied.status, 403);

  const adminKitchenState = await fixture.request('/api/state', { token: firstAdmin.payload.token });
  const adminStarted = structuredClone(adminKitchenState.payload.state);
  adminStarted.orders[0].kitchenActions.push({
    type: 'started',
    staffId: '101',
    staffName: 'Restaurant Admin',
    at: Date.now()
  });
  const adminStartResponse = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: adminKitchenState.payload.revision, state: adminStarted }
  });
  assert.equal(adminStartResponse.status, 200);

  const adminReady = structuredClone(adminStartResponse.payload.state);
  adminReady.orders[0].kitchenActions.push({
    type: 'ready',
    staffId: '101',
    staffName: 'Restaurant Admin',
    at: Date.now()
  });
  adminReady.orders[0].status = 'ready';
  const adminReadyResponse = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: adminStartResponse.payload.revision, state: adminReady }
  });
  assert.equal(adminReadyResponse.status, 200);

  const captainLatest = await fixture.request('/api/state', { token: captainSession.payload.token });
  const cancelledOrderState = structuredClone(captainLatest.payload.state);
  cancelledOrderState.orders[0].status = 'cancelled';
  cancelledOrderState.orders[0].cancelledBy = { id: '457', name: 'Captain One', role: 'Captain', at: Date.now() };
  const cancelledOrder = await fixture.request('/api/state', {
    token: captainSession.payload.token,
    method: 'PUT',
    body: { revision: captainLatest.payload.revision, state: cancelledOrderState }
  });
  assert.equal(cancelledOrder.status, 200);
  assert.equal(cancelledOrder.payload.state.orders[0].status, 'cancelled');
  assert.equal(cancelledOrder.payload.state.orders[0].cancelledBy.id, '457');
  assert.equal(cancelledOrder.payload.state.orders.length, 1);

  const adminLatest = await fixture.request('/api/state', { token: firstAdmin.payload.token });
  const adminGuestAddition = structuredClone(adminLatest.payload.state);
  adminGuestAddition.guests.push({ id: 'G-ADMIN', name: 'Administrator Guest' });
  const addedByAdmin = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: adminLatest.payload.revision, state: adminGuestAddition }
  });
  assert.equal(addedByAdmin.status, 200);
  assert.equal(addedByAdmin.payload.state.guests.some(guest => guest.id === 'G-ADMIN'), true);
});
