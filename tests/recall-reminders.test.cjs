const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

const source = name => readFileSync(join(__dirname, '..', name), 'utf8');
const base = 'https://recall-lab.tech/';

function browser({ permission = 'granted', accountWithSubscription, failRemoteDisable = false } = {}) {
  const calls = [];
  let subscription;
  function newSubscription(id) {
    const endpoint = 'https://fcm.googleapis.com/fcm/send/' + id;
    return {
      endpoint,
      toJSON: () => ({ endpoint, keys: { p256dh: 'public-key', auth: 'subscription-token' } }),
      unsubscribe: async () => {
        calls.push('unsubscribed:' + id);
        subscription = null;
        return true;
      }
    };
  }
  if (accountWithSubscription) subscription = newSubscription('previous');
  const registration = {
    active: { scriptURL: base + 'recall-reminder-sw.js' },
    pushManager: {
      getSubscription: async () => subscription,
      subscribe: async ({ userVisibleOnly, applicationServerKey }) => {
        assert.equal(userVisibleOnly, true);
        assert.equal(applicationServerKey, 'server-public-key');
        subscription = newSubscription('new');
        return subscription;
      }
    }
  };
  const BrowserReminders = runInNewContext(source('recall-reminders.js') + '\nRecallReminders', {
    URL,
    document: { baseURI: base },
    window: { PushManager: {}, Notification: {} },
    Notification: { requestPermission: async () => permission },
    isSecureContext: true,
    navigator: {
      serviceWorker: {
        getRegistration: async () => registration,
        register: async () => registration,
        ready: Promise.resolve(registration)
      }
    }
  });
  const controller = new BrowserReminders({
    async reminderPreference(action, params, account) {
      calls.push(action + ':' + account);
      if (action === 'public_key') return 'server-public-key';
      if (action === 'enabled') return account === accountWithSubscription;
      if (action === 'subscribe') {
        assert.equal(params.p_endpoint, subscription.endpoint);
        assert.equal(params.p_p256dh, 'public-key');
        return true;
      }
      if (failRemoteDisable) throw new Error('offline');
      return true;
    }
  });
  return { controller, calls };
}

test('Permission denial never creates a browser or account subscription', async () => {
  const { controller, calls } = browser({ permission: 'denied' });
  assert.equal(await controller.enable('alice'), false);
  assert.deepEqual(calls, []);
});

test('Enabling a different signed-in account replaces the browser’s prior subscription', async () => {
  const { controller, calls } = browser({ accountWithSubscription: 'alice' });
  assert.equal(await controller.enable('bob'), true);
  assert.deepEqual(calls, ['public_key:bob', 'enabled:bob', 'unsubscribed:previous', 'subscribe:bob']);
});

test('Turning off reminders unsubscribes this device even when the database is unreachable', async () => {
  const { controller, calls } = browser({ accountWithSubscription: 'alice', failRemoteDisable: true });
  await controller.disable('alice');
  assert.deepEqual(calls, ['unsubscribe:alice', 'unsubscribed:previous']);
  assert.equal(await controller.enabled('alice'), false);
});

test('A due push opens Today on the same app and does not depend on card details', async () => {
  const listeners = new Map();
  const notifications = [];
  const visits = [];
  let focused = false;
  runInNewContext(source('recall-reminder-sw.js'), {
    URL,
    self: {
      addEventListener: (type, callback) => listeners.set(type, callback),
      registration: { scope: base, showNotification: (...args) => notifications.push(args) },
      clients: {
        matchAll: async () => [{
          url: base + '#sprint',
          navigate: async url => {
            visits.push(url);
            return { focus: () => { focused = true; } };
          }
        }],
        openWindow: async url => visits.push(url)
      }
    }
  });
  let completion;
  const waitUntil = value => { completion = value; };
  listeners.get('push')({ data: { json: () => ({ count: 3, title: 'Private' }) }, waitUntil });
  await completion;
  assert.equal(notifications[0][0], 'Recall Lab');
  assert.equal(notifications[0][1].body, '3 recall reviews are due.');

  listeners.get('notificationclick')({ notification: { close() {} }, waitUntil });
  await completion;
  assert.deepEqual(visits, [base + '#overview']);
  assert.equal(focused, true);
});
