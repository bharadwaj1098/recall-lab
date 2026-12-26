self.addEventListener('push', event => {
  let count;
  try {
    count = event.data?.json().count;
  } catch {
    count = null;
  }
  if (!Number.isSafeInteger(count) || count < 1) return;
  const body = count === 1 ? 'One recall review is due.' : count + ' recall reviews are due.';
  event.waitUntil(self.registration.showNotification('Recall Lab', { body, tag: 'recall-lab-due' }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL('./#overview', self.registration.scope);
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      const url = new URL(client.url);
      if (url.origin !== target.origin || url.pathname !== target.pathname) continue;
      const opened = await client.navigate(target.href);
      if (opened) return opened.focus();
    }
    return self.clients.openWindow(target.href);
  })());
});
