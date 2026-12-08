require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Customer = require('./models/Customer');
const Parcel = require('./models/Parcel');
const parcelEvents = require('./events/parcelEvents');
const registerNotificationListener = require('./listeners/notificationListener');

const base = 'http://127.0.0.1:5001';

const req = async (method, path, { token, body } = {}) => {
  const started = Date.now();
  const response = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await response.json();
  return {
    status: response.status,
    cache: response.headers.get('x-cache'),
    json,
    elapsed: Date.now() - started,
  };
};

const assert = (condition, label, extra) => {
  if (!condition) {
    console.error('FAIL', label, JSON.stringify(extra));
    throw new Error(label);
  }
  console.log('PASS', label);
};

const run = async () => {
  registerNotificationListener();
  registerNotificationListener();
  assert(parcelEvents.listenerCount('parcel-booked') === 1, 'listener registered once');

  const stamp = Date.now();
  const email = `cache${stamp}@test.com`;
  const agentEmail = `cacheagent${stamp}@test.com`;

  const first = await req('GET', '/api/v1/hubs');
  assert(first.status === 200 && first.cache === 'MISS', 'first hubs read is MISS', first.cache);
  const second = await req('GET', '/api/v1/hubs');
  assert(second.status === 200 && second.cache === 'HIT', 'second hubs read is HIT', second.cache);

  const hub = first.json.data.find((item) => item.isOperational);
  const before = hub.isOperational;

  await mongoose.connect(process.env.MONGO_URI);
  await Customer.create({
    name: 'Cache Agent',
    email: agentEmail,
    password: await bcrypt.hash('secret1', 10),
    role: 'agent',
  });
  await mongoose.disconnect();

  const agentLogin = await req('POST', '/api/v1/auth/login', {
    body: { email: agentEmail, password: 'secret1' },
  });
  const agentToken = agentLogin.json.token;

  const toggled = await req('PATCH', `/api/v1/hubs/${hub._id}`, { token: agentToken });
  assert(toggled.status === 200 && toggled.json.data.isOperational !== before, 'hub toggled', toggled.json.data.isOperational);

  const afterToggle = await req('GET', '/api/v1/hubs');
  const updated = afterToggle.json.data.find((item) => item._id === hub._id);
  assert(afterToggle.cache === 'MISS', 'hubs read after update is MISS', afterToggle.cache);
  assert(updated.isOperational !== before, 'cached list contains updated hub', updated.isOperational);

  const restored = await req('PATCH', `/api/v1/hubs/${hub._id}`, { token: agentToken });
  assert(restored.json.data.isOperational === before, 'hub restored', restored.json.data.isOperational);

  const registered = await req('POST', '/api/v1/auth/register', {
    body: { name: 'Cache User', email, password: 'secret1' },
  });
  const openHub = (await req('GET', '/api/v1/hubs')).json.data.find((item) => item.isOperational);
  const booked = await req('POST', '/api/v1/parcels', {
    token: registered.json.token,
    body: {
      originHubId: openHub._id,
      destinationCity: 'Pune',
      weightKg: 1,
      serviceType: 'standard',
    },
  });
  assert(booked.status === 201, 'parcel created 201', booked.status);
  assert(booked.elapsed < 1500, `201 returned before notification delay (${booked.elapsed} ms)`, booked.elapsed);

  await new Promise((resolve) => setTimeout(resolve, 2500));

  await mongoose.connect(process.env.MONGO_URI);
  await Parcel.deleteMany({ customerId: registered.json.data.id });
  await Customer.deleteMany({ email: { $in: [email, agentEmail] } });
  await mongoose.disconnect();
  console.log('ALL CHECKS PASSED');
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
