class RecallReminders {
  static get supported() {
    return isSecureContext && 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
  }

  constructor(store) {
    this.store = store;
    this.worker = new URL('./recall-reminder-sw.js', document.baseURI);
  }

  async #subscription() {
    if (!RecallReminders.supported) return null;
    const registration = await navigator.serviceWorker.getRegistration(new URL('./', this.worker));
    if (registration?.active?.scriptURL !== this.worker.href) return null;
    return registration.pushManager.getSubscription();
  }

  async enabled(accountId) {
    const subscription = await this.#subscription();
    return !!subscription && this.store.reminderPreference('enabled', { p_endpoint: subscription.endpoint }, accountId);
  }

  async enable(accountId) {
    if (await Notification.requestPermission() !== 'granted') return false;
    const key = await this.store.reminderPreference('public_key', undefined, accountId);
    if (!key) throw new Error('Recall reminders are starting up. Try again in a moment.');
    await navigator.serviceWorker.register(this.worker);
    const { pushManager } = await navigator.serviceWorker.ready;
    const existing = await pushManager.getSubscription();
    const ownsSubscription = existing && await this.store.reminderPreference('enabled', { p_endpoint: existing.endpoint }, accountId);
    if (existing && !ownsSubscription) await existing.unsubscribe();
    const subscription = ownsSubscription ? existing : await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    try {
      const { endpoint, keys } = subscription.toJSON();
      const saved = await this.store.reminderPreference('subscribe', {
        p_endpoint: endpoint, p_p256dh: keys?.p256dh, p_auth: keys?.auth
      }, accountId);
      if (!saved) throw new Error('Could not enable reminders on this device.');
    } catch (error) {
      if (!ownsSubscription) await subscription.unsubscribe().catch(() => {});
      throw error;
    }
    return true;
  }

  async disable(accountId) {
    const subscription = await this.#subscription();
    if (!subscription) return;
    try {
      await this.store.reminderPreference('unsubscribe', { p_endpoint: subscription.endpoint }, accountId);
    } catch (error) {
      if (await subscription.unsubscribe().catch(() => false)) return;
      throw error;
    }
    await subscription.unsubscribe().catch(() => {});
  }
}
