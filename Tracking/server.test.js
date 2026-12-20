import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createServer } from './server.js';

async function createFixture() {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chaudhary-restaurant-test-'));
  const application = createServer({
    host: '127.0.0.1',
    port: 0,
    databasePath: path.join(directory, 'restaurant.sqlite'),
    setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters'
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

test('legacy table occupancy fields and guest data migrate cleanly', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chaudhary-restaurant-migration-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const databasePath = path.join(directory, 'restaurant.sqlite');
  const seed = new DatabaseSync(databasePath);
  seed.exec('CREATE TABLE app_state (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, payload TEXT NOT NULL)');
  seed.prepare('INSERT INTO app_state (id, revision, payload) VALUES (1, ?, ?)').run(4, JSON.stringify({
    tables: [
      { id: 1, status: 'reserved', guests: 0, guest: 'Returning Guest', guestId: 'G-1', memberNumber: 'M-1' },
      { id: 2, status: 'ready', guests: 0, guest: '' },
      { id: 3, status: 'occupied', seatedAt: 123, staffId: '9', guests: 2, guest: 'Order Guest', guestId: 'G-2', memberNumber: 'M-2' }
    ],
    orders: [{ id: 'BD-1', table: 3, guest: 'Order Guest', guestId: 'G-2', memberNumber: 'M-2', status: 'preparing', items: [], kitchenActions: [] }],
    menu: [{ id: 'dal-makhani', name: 'Dal Baadshahi', category: 'Mains', vegetarian: true, image: 'assets/images/dal-makhani.png', description: 'Black lentils simmered overnight, finished with butter.' }],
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
  assert.equal(migrated.tables.some(table => ['status', 'seatedAt', 'staffName', 'staffId', 'staffRole'].some(key => key in table)), false);
  assert.equal('guests' in migrated.tables[2], false);
  assert.equal('memberNumber' in migrated.tables[2], false);
  assert.equal('memberNumber' in migrated.orders[0], false);
  assert.deepEqual(migrated.guests, [
    { id: 'G-1', name: 'Returning Guest' },
    { id: 'G-2', name: 'Order Guest' }
  ]);
  assert.equal(migrated.menu[0].name, 'Dal Makhani');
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
    tables: [{ id: 1, status: 'occupied', seatedAt: 123, staffId: 'old-staff', displayNumber: '21', name: 'Garden patio', layoutType: 'booth' }],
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
  assert.equal(['status', 'seatedAt', 'staffId'].some(key => key in seed.payload.state.tables[0]), false);

  const captainTableEdit = structuredClone(seed.payload.state);
  captainTableEdit.tables[0].name = 'Captain-edited name';
  const rejectedCaptainTableEdit = await fixture.request('/api/state', {
    token: captainSession.payload.token,
    method: 'PUT',
    body: { revision: seed.payload.revision, state: captainTableEdit }
  });
  assert.equal(rejectedCaptainTableEdit.status, 403);

  const invalidTableLayout = structuredClone(seed.payload.state);
  invalidTableLayout.tables[0].layoutType = 'unlisted';
  const rejectedTableLayout = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: seed.payload.revision, state: invalidTableLayout }
  });
  assert.equal(rejectedTableLayout.status, 400);

  const duplicateDisplayNumber = structuredClone(seed.payload.state);
  duplicateDisplayNumber.tables.push({ id: 2, displayNumber: '21', name: 'garden patio' });
  const rejectedDuplicateDisplayNumber = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: seed.payload.revision, state: duplicateDisplayNumber }
  });
  assert.equal(rejectedDuplicateDisplayNumber.status, 400);

  const unverifiedAlcoholOrder = structuredClone(seed.payload.state);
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
  assert.equal('status' in orderCreated.payload.state.tables[0], false);
  assert.equal('staffId' in orderCreated.payload.state.tables[0], false);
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

  const adminTableEditState = structuredClone(addedByAdmin.payload.state);
  adminTableEditState.tables[0].name = 'Admin-managed name';
  const adminTableEdit = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: addedByAdmin.payload.revision, state: adminTableEditState }
  });
  assert.equal(adminTableEdit.status, 200);
  assert.equal(adminTableEdit.payload.state.tables[0].name, 'Admin-managed name');

  const tableAddedByCaptain = structuredClone(adminTableEdit.payload.state);
  tableAddedByCaptain.tables.push({ id: 2, displayNumber: '22', layoutType: 'square' });
  const rejectedCaptainTableAddition = await fixture.request('/api/state', {
    token: captainSession.payload.token,
    method: 'PUT',
    body: { revision: adminTableEdit.payload.revision, state: tableAddedByCaptain }
  });
  assert.equal(rejectedCaptainTableAddition.status, 403);

  const tableAddedByAdmin = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: adminTableEdit.payload.revision, state: tableAddedByCaptain }
  });
  assert.equal(tableAddedByAdmin.status, 200);
  assert.equal(tableAddedByAdmin.payload.state.tables.length, 2);

  const captainTableDeletion = structuredClone(tableAddedByAdmin.payload.state);
  captainTableDeletion.tables = captainTableDeletion.tables.filter(table => table.id !== 1);
  captainTableDeletion.orders = captainTableDeletion.orders.filter(order => order.table !== 1);
  const rejectedCaptainTableDeletion = await fixture.request('/api/state', {
    token: captainSession.payload.token,
    method: 'PUT',
    body: { revision: tableAddedByAdmin.payload.revision, state: captainTableDeletion }
  });
  assert.equal(rejectedCaptainTableDeletion.status, 403);

  const deletedOrderWithoutTable = structuredClone(tableAddedByAdmin.payload.state);
  deletedOrderWithoutTable.orders = deletedOrderWithoutTable.orders.filter(order => order.table !== 1);
  const rejectedOrderHistoryDeletion = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: tableAddedByAdmin.payload.revision, state: deletedOrderWithoutTable }
  });
  assert.equal(rejectedOrderHistoryDeletion.status, 403);

  const deletedTableAndHistory = structuredClone(tableAddedByAdmin.payload.state);
  deletedTableAndHistory.tables = deletedTableAndHistory.tables.filter(table => table.id !== 1);
  deletedTableAndHistory.orders = deletedTableAndHistory.orders.filter(order => order.table !== 1);
  const removedTable = await fixture.request('/api/state', {
    token: firstAdmin.payload.token,
    method: 'PUT',
    body: { revision: tableAddedByAdmin.payload.revision, state: deletedTableAndHistory }
  });
  assert.equal(removedTable.status, 200);
  assert.equal(removedTable.payload.state.tables.some(table => table.id === 1), false);
  assert.equal(removedTable.payload.state.orders.some(order => order.table === 1), false);
  assert.equal(removedTable.payload.state.guests.some(guest => guest.id === 'G-1'), true);
});

test('table numbers can repeat when table names differ', async t => {
  const fixture = await createFixture();
  t.after(() => fixture.close());

  const admin = await fixture.request('/api/setup', {
    method: 'POST',
    body: {
      setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters',
      id: '101',
      name: 'Restaurant Admin',
      password: 'admin-password-123'
    }
  });
  assert.equal(admin.status, 201);

  const duplicateNumber = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: {
      revision: 0,
      state: {
        tables: [
          { id: 1, displayNumber: '21', name: 'Garden patio' },
          { id: 2, displayNumber: '21', name: 'Indoor dining' },
          { id: 3, displayNumber: '', name: 'Private lounge' }
        ],
        orders: [],
        menu: [],
        activity: [],
        guests: []
      }
    }
  });
  assert.equal(duplicateNumber.status, 200);
  assert.equal(duplicateNumber.payload.state.tables.length, 3);
  assert.equal(duplicateNumber.payload.state.tables[2].displayNumber, '');

  const duplicateNameAndNumber = structuredClone(duplicateNumber.payload.state);
  duplicateNameAndNumber.tables[1].name = ' garden patio ';
  const rejectedDuplicateIdentity = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: { revision: duplicateNumber.payload.revision, state: duplicateNameAndNumber }
  });
  assert.equal(rejectedDuplicateIdentity.status, 400);
});

test('a guest can have multiple orders without duplicate guest records', async t => {
  const fixture = await createFixture();
  t.after(() => fixture.close());

  const admin = await fixture.request('/api/setup', {
    method: 'POST',
    body: {
      setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters',
      id: '101',
      name: 'Restaurant Admin',
      password: 'admin-password-123'
    }
  });
  assert.equal(admin.status, 201);

  const response = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: {
      revision: 0,
      state: {
        tables: [{ id: 1, displayNumber: '1', name: 'Garden patio' }],
        orders: [
          { id: 'BD-1', table: 1, guest: 'Returning Guest', guestId: 'G-1', items: [], status: 'preparing', kitchenActions: [] },
          { id: 'BD-2', table: 1, guest: 'Returning Guest', guestId: 'G-1', items: [], status: 'preparing', kitchenActions: [] }
        ],
        menu: [],
        activity: [],
        guests: [{ id: 'G-1', name: 'Returning Guest' }]
      }
    }
  });
  assert.equal(response.status, 200);
  assert.equal(response.payload.state.orders.length, 2);
  assert.deepEqual(response.payload.state.guests, [{ id: 'G-1', name: 'Returning Guest' }]);
});

test('administrators can rename guest IDs while preserving order history', async t => {
  const fixture = await createFixture();
  t.after(() => fixture.close());

  const admin = await fixture.request('/api/setup', {
    method: 'POST',
    body: {
      setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters',
      id: '101',
      name: 'Restaurant Admin',
      password: 'admin-password-123'
    }
  });
  assert.equal(admin.status, 201);

  const captainAccount = await fixture.request('/api/staff', {
    token: admin.payload.token,
    method: 'POST',
    body: { id: '202', name: 'Floor Captain', role: 'Captain', password: 'captain-password-123' }
  });
  assert.equal(captainAccount.status, 201);
  const captain = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '202', password: 'captain-password-123' }
  });
  assert.equal(captain.status, 200);

  const seeded = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: {
      revision: 0,
      state: {
        tables: [{ id: 1, displayNumber: '1', name: 'Main dining' }],
        orders: [
          { id: 'BD-1', table: 1, guest: 'Returning Guest', guestId: 'G-1', items: [], status: 'preparing', kitchenActions: [] },
          { id: 'BD-2', table: 1, guest: 'Returning Guest', guestId: 'G-1', items: [], status: 'preparing', kitchenActions: [] }
        ],
        menu: [],
        activity: [],
        guests: [
          { id: 'G-1', name: 'Returning Guest' },
          { id: 'G-2', name: 'Another Guest' }
        ]
      }
    }
  });
  assert.equal(seeded.status, 200);

  const captainState = await fixture.request('/api/state', { token: captain.payload.token });
  const unauthorizedRename = structuredClone(captainState.payload.state);
  unauthorizedRename.guests[0] = { id: 'G-3', name: 'Updated Guest' };
  unauthorizedRename.orders = unauthorizedRename.orders.map(order => ({
    ...order,
    guest: 'Updated Guest',
    guestId: 'G-3'
  }));
  const deniedRename = await fixture.request('/api/state', {
    token: captain.payload.token,
    method: 'PUT',
    body: { revision: captainState.payload.revision, state: unauthorizedRename }
  });
  assert.equal(deniedRename.status, 403);

  const adminState = await fixture.request('/api/state', { token: admin.payload.token });
  const renamedGuestState = structuredClone(adminState.payload.state);
  renamedGuestState.guests[0] = { id: 'G-3', name: 'Updated Guest' };
  renamedGuestState.orders = renamedGuestState.orders.map(order => ({
    ...order,
    guest: 'Updated Guest',
    guestId: 'G-3'
  }));
  const renamed = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: { revision: adminState.payload.revision, state: renamedGuestState }
  });
  assert.equal(renamed.status, 200);
  assert.deepEqual(renamed.payload.state.guests, [
    { id: 'G-3', name: 'Updated Guest' },
    { id: 'G-2', name: 'Another Guest' }
  ]);
  assert.deepEqual(renamed.payload.state.orders.map(order => [order.id, order.guest, order.guestId]), [
    ['BD-1', 'Updated Guest', 'G-3'],
    ['BD-2', 'Updated Guest', 'G-3']
  ]);

  const duplicateGuestState = structuredClone(renamed.payload.state);
  duplicateGuestState.guests[0].id = 'G-2';
  const duplicateGuestId = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: { revision: renamed.payload.revision, state: duplicateGuestState }
  });
  assert.equal(duplicateGuestId.status, 400);
});

test('notifications are shared with staff and read state is private to each staff member', async t => {
  const fixture = await createFixture();
  t.after(() => fixture.close());

  const admin = await fixture.request('/api/setup', {
    method: 'POST',
    body: {
      setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters',
      id: '101',
      name: 'Restaurant Admin',
      password: 'admin-password-123'
    }
  });
  assert.equal(admin.status, 201);

  assert.equal((await fixture.request('/api/notifications')).status, 401);
  const staffCreated = await fixture.request('/api/staff', {
    token: admin.payload.token,
    method: 'POST',
    body: { id: '202', name: 'Floor Captain', role: 'Captain', password: 'captain-password-123' }
  });
  assert.equal(staffCreated.status, 201);
  const captain = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '202', password: 'captain-password-123' }
  });
  assert.equal(captain.status, 200);
  for (const token of [admin.payload.token, captain.payload.token]) {
    const accountNotification = await fixture.request('/api/notifications', { token });
    assert.equal(accountNotification.payload.unreadCount, 1);
    assert.equal(accountNotification.payload.notifications[0].action, 'created staff account for');
    const readAccountNotification = await fixture.request('/api/notifications/read', {
      token,
      method: 'POST',
      body: { throughId: accountNotification.payload.throughId }
    });
    assert.equal(readAccountNotification.payload.unreadCount, 0);
  }

  const initialState = {
    tables: [],
    orders: [],
    menu: [],
    activity: [],
    guests: []
  };
  const seeded = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: { revision: 0, state: initialState }
  });
  assert.equal(seeded.status, 200);

  const firstUpdate = structuredClone(seeded.payload.state);
  firstUpdate.activity.unshift({
    initials: 'RA',
    name: 'Restaurant Admin',
    staffId: '101',
    role: 'Admin',
    action: 'added table',
    target: 'Garden patio 1',
    time: 'Just now'
  });
  const createdNotification = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: { revision: seeded.payload.revision, state: firstUpdate }
  });
  assert.equal(createdNotification.status, 200);

  const adminNotifications = await fixture.request('/api/notifications', { token: admin.payload.token });
  const captainNotifications = await fixture.request('/api/notifications', { token: captain.payload.token });
  assert.equal(adminNotifications.payload.unreadCount, 1);
  assert.equal(captainNotifications.payload.unreadCount, 1);
  assert.equal(captainNotifications.payload.notifications[0].action, 'added table');
  assert.equal(captainNotifications.payload.notifications[0].read, false);

  const markedRead = await fixture.request('/api/notifications/read', {
    token: captain.payload.token,
    method: 'POST',
    body: { throughId: captainNotifications.payload.throughId }
  });
  assert.equal(markedRead.payload.unreadCount, 0);
  assert.equal((await fixture.request('/api/notifications', { token: admin.payload.token })).payload.unreadCount, 1);
  assert.equal((await fixture.request('/api/notifications/read', {
    token: captain.payload.token,
    method: 'POST',
    body: { throughId: captainNotifications.payload.throughId }
  })).payload.unreadCount, 0);

  const secondUpdate = structuredClone(createdNotification.payload.state);
  secondUpdate.activity.unshift({
    initials: 'RA',
    name: 'Restaurant Admin',
    staffId: '101',
    role: 'Admin',
    action: 'updated guest record for',
    target: 'G-1',
    time: 'Just now'
  });
  const secondNotification = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: { revision: createdNotification.payload.revision, state: secondUpdate }
  });
  assert.equal(secondNotification.status, 200);
  const latestCaptainNotifications = await fixture.request('/api/notifications', { token: captain.payload.token });
  assert.equal(latestCaptainNotifications.payload.unreadCount, 1);
  assert.equal(latestCaptainNotifications.payload.notifications[0].read, false);
  assert.equal(latestCaptainNotifications.payload.notifications[1].read, true);

  const invalidReadCursor = await fixture.request('/api/notifications/read', {
    token: captain.payload.token,
    method: 'POST',
    body: { throughId: -1 }
  });
  assert.equal(invalidReadCursor.status, 400);
});

test('only dish orders generate kitchen notifications or cooking actions', async t => {
  const fixture = await createFixture();
  t.after(() => fixture.close());

  const admin = await fixture.request('/api/setup', {
    method: 'POST',
    body: {
      setupKey: 'test-setup-key-that-is-at-least-thirty-two-characters',
      id: '101',
      name: 'Restaurant Admin',
      password: 'admin-password-123'
    }
  });
  assert.equal(admin.status, 201);
  const captainAccount = await fixture.request('/api/staff', {
    token: admin.payload.token,
    method: 'POST',
    body: { id: '202', name: 'Floor Captain', role: 'Captain', password: 'captain-password-123' }
  });
  const kitchenAccount = await fixture.request('/api/staff', {
    token: admin.payload.token,
    method: 'POST',
    body: { id: '303', name: 'Kitchen Staff', role: 'Kitchen staff', password: 'kitchen-password-123' }
  });
  assert.equal(captainAccount.status, 201);
  assert.equal(kitchenAccount.status, 201);
  const captain = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '202', password: 'captain-password-123' }
  });
  const kitchen = await fixture.request('/api/auth/login', {
    method: 'POST',
    body: { staffId: '303', password: 'kitchen-password-123' }
  });
  assert.equal(captain.status, 200);
  assert.equal(kitchen.status, 200);

  for (const token of [admin.payload.token, captain.payload.token, kitchen.payload.token]) {
    const notifications = await fixture.request('/api/notifications', { token });
    await fixture.request('/api/notifications/read', {
      token,
      method: 'POST',
      body: { throughId: notifications.payload.throughId }
    });
  }

  const seeded = await fixture.request('/api/state', {
    token: admin.payload.token,
    method: 'PUT',
    body: {
      revision: 0,
      state: {
        tables: [{ id: 1, displayNumber: '1', name: 'Window table' }],
        orders: [],
        menu: [
          { id: 'water', name: 'Mineral Water', category: 'Drinks', type: 'Non-alcoholic', active: true, image: 'assets/images/mineral-water.png', description: '' },
          { id: 'whisky', name: 'House Whisky', category: 'Alcoholic drinks', type: 'Alcoholic', active: true, image: 'assets/images/whisky.png', description: '' },
          { id: 'dish', name: 'Tandoori Paneer', category: 'Mains', type: 'Food', active: true, image: 'assets/images/paneer-tikka.png', description: '' }
        ],
        activity: [],
        guests: [{ id: 'G-1', name: 'Returning Guest' }]
      }
    }
  });
  assert.equal(seeded.status, 200);

  const captainState = await fixture.request('/api/state', { token: captain.payload.token });
  const drinksOnly = structuredClone(captainState.payload.state);
  drinksOnly.orders.push({
    id: 'BD-DRINKS',
    table: 1,
    guest: 'Returning Guest',
    guestId: 'G-1',
    items: [{ id: 'water', qty: 1 }, { id: 'whisky', qty: 1 }],
    status: 'preparing',
    created: Date.now(),
    note: '',
    ageVerified: true,
    kitchenActions: [],
    servedBy: null
  });
  const savedDrinks = await fixture.request('/api/state', {
    token: captain.payload.token,
    method: 'PUT',
    body: { revision: captainState.payload.revision, state: drinksOnly }
  });
  assert.equal(savedDrinks.status, 200);
  assert.equal(savedDrinks.payload.state.orders[0].items.length, 2);
  assert.equal((await fixture.request('/api/notifications', { token: kitchen.payload.token })).payload.unreadCount, 0);

  const kitchenState = await fixture.request('/api/state', { token: kitchen.payload.token });
  const invalidCookingAction = structuredClone(kitchenState.payload.state);
  invalidCookingAction.orders[0].kitchenActions.push({
    type: 'started',
    staffId: '303',
    staffName: 'Kitchen Staff',
    at: Date.now()
  });
  const rejectedCookingAction = await fixture.request('/api/state', {
    token: kitchen.payload.token,
    method: 'PUT',
    body: { revision: kitchenState.payload.revision, state: invalidCookingAction }
  });
  assert.equal(rejectedCookingAction.status, 400);

  const latestCaptainState = await fixture.request('/api/state', { token: captain.payload.token });
  const mixedOrder = structuredClone(latestCaptainState.payload.state);
  mixedOrder.orders.push({
    id: 'BD-MIXED',
    table: 1,
    guest: 'Returning Guest',
    guestId: 'G-1',
    items: [{ id: 'water', qty: 1 }, { id: 'dish', qty: 1 }],
    status: 'preparing',
    created: Date.now(),
    note: '',
    kitchenActions: [],
    servedBy: null
  });
  const savedMixedOrder = await fixture.request('/api/state', {
    token: captain.payload.token,
    method: 'PUT',
    body: { revision: latestCaptainState.payload.revision, state: mixedOrder }
  });
  assert.equal(savedMixedOrder.status, 200);
  assert.equal(savedMixedOrder.payload.state.orders.find(order => order.id === 'BD-MIXED').items.length, 2);
  assert.equal((await fixture.request('/api/notifications', { token: kitchen.payload.token })).payload.unreadCount, 1);

  const cancelDrinksState = await fixture.request('/api/state', { token: captain.payload.token });
  const cancelledDrinks = structuredClone(cancelDrinksState.payload.state);
  const drinksOrder = cancelledDrinks.orders.find(order => order.id === 'BD-DRINKS');
  drinksOrder.status = 'cancelled';
  drinksOrder.cancelledBy = { id: '202', name: 'Floor Captain', role: 'Captain', at: Date.now() };
  const cancelledDrinksResponse = await fixture.request('/api/state', {
    token: captain.payload.token,
    method: 'PUT',
    body: { revision: cancelDrinksState.payload.revision, state: cancelledDrinks }
  });
  assert.equal(cancelledDrinksResponse.status, 200);
  assert.equal((await fixture.request('/api/notifications', { token: kitchen.payload.token })).payload.unreadCount, 1);
});
