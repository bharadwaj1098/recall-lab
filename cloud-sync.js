class RecallProgressSync {
  static #bindingKey = 'recall-lab-cloud-binding';
  static #conflictLimit = 4;
  #account = null;
  #connected = false;
  #authEpoch = 0;
  #timer = null;
  #running = null;
  #requested = false;
  #paused = false;
  #checking = false;

  constructor({ store, progress, onStatus, onMerge, onScopeChange }) {
    this.store = store;
    this.progress = progress;
    this.onStatus = onStatus;
    this.onMerge = onMerge;
    this.onScopeChange = onScopeChange;
  }

  async initialize() {
    if (this.#paused) return;

    if (!this.store.configured) {
      this.#report('unconfigured', 'Cloud sync is not set up. Progress is saved in this browser.');
      return;
    }

    const epoch = ++this.#authEpoch;
    this.#pauseWrites();
    this.#checking = true;
    try {
      const account = await this.store.account();
      if (epoch !== this.#authEpoch) return;
      this.#useAccount(account);
      if (!account) {
        this.#report('signed-out', 'Sign in with GitHub to open your account’s progress.');
        return;
      }

      this.#connected = this.#isEnabled(account);
      if (!this.#connected) {
        this.#report('ready-to-link', 'Enable sync to keep this account’s progress up to date across devices.');
      }
    } catch (error) {
      if (epoch === this.#authEpoch) this.#reportError(error);
    } finally {
      if (epoch === this.#authEpoch) this.#checking = false;
    }
    if (epoch === this.#authEpoch && this.#connected) return this.syncNow();
  }

  async signIn() {
    if (!this.store.configured) return this.initialize();

    const epoch = ++this.#authEpoch;
    this.#pauseWrites();
    this.#checking = false;
    this.#paused = true;
    this.#report('signed-out', 'Opening GitHub sign-in…');
    try {
      this.#useAccount(null);
      await this.store.signIn();
    } catch (error) {
      if (epoch === this.#authEpoch) this.#reportError(error);
    } finally {
      if (epoch === this.#authEpoch) this.#paused = false;
    }
  }

  async signOut() {
    if (!this.store.configured) return this.initialize();

    const epoch = ++this.#authEpoch;
    this.#pauseWrites();
    this.#checking = false;
    this.#paused = true;
    this.#report('syncing', 'Signing out of cloud sync…');

    try {
      this.#setScope(null);
      await this.store.signOut();
      if (epoch === this.#authEpoch) {
        this.#account = null;
        this.#report('signed-out', 'Signed out. Sign in again to open your account’s progress.');
      }
    } catch (error) {
      if (epoch === this.#authEpoch) this.#reportError(error);
    } finally {
      if (epoch === this.#authEpoch) this.#paused = false;
    }
  }

  async connect() {
    if (!this.#account || !this.store.configured || this.#checking || this.#paused) return;
    try {
      const account = this.#account;
      if (this.progress.storageScope !== this.#scopeFor(account)) {
        throw new Error('Open your account’s progress before enabling sync.');
      }

      if (!this.#isEnabled(account)) {
        try {
          localStorage.setItem(this.#consentKey(account), 'enabled');
        } catch {
          throw new Error('This browser could not save the cloud sync connection.');
        }
      }
      this.#connected = true;
      await this.syncNow();
    } catch (error) {
      this.#reportError(error);
    }
  }

  schedule() {
    if (!this.#connected) return;
    if (this.#running) {
      this.#requested = true;
      return;
    }
    this.#clearTimer();
    this.#timer = window.setTimeout(() => this.syncNow(), 650);
  }

  syncNow() {
    if (!this.#connected || !this.#account) return Promise.resolve();
    this.#clearTimer();
    this.#requested = true;
    if (this.#running) return this.#running;

    const account = this.#account;
    const epoch = this.#authEpoch;
    this.#running = Promise.resolve().then(() => this.#flush(account, epoch)).finally(() => {
      this.#running = null;
      if (this.#requested && this.#connected) return this.syncNow();
    });
    return this.#running;
  }

  async #flush(account, epoch) {
    try {
      if (!this.#isActive(account, epoch)) return;
      this.#report('syncing', 'Syncing your progress…');
      while (this.#requested && this.#isActive(account, epoch)) {
        this.#requested = false;
        await this.#reconcile(account, epoch);
      }
      if (this.#isActive(account, epoch)) this.#report('synced', 'Progress synced to your account.');
    } catch (error) {
      if (epoch === this.#authEpoch) {
        this.#requested = false;
        this.#reportError(error);
      }
    }
  }

  async #reconcile(account, epoch) {
    for (let attempt = 0; attempt < RecallProgressSync.#conflictLimit; attempt++) {
      if (!this.#isActive(account, epoch)) return;
      const remote = await this.store.read(account.id);
      if (!this.#isActive(account, epoch)) return;

      if (remote) {
        const previous = RecallProgressSync.#fingerprint(this.progress.exportData());
        const fromCloud = RecallProgressSync.#fingerprint(remote.snapshot);
        if (previous === fromCloud) return;

        const changes = this.progress.importData(remote.snapshot, { notify: false });
        const merged = this.progress.exportData();
        const mergedKey = RecallProgressSync.#fingerprint(merged);
        if (previous !== mergedKey) this.onMerge(changes);
        if (mergedKey === fromCloud) return;
      }

      if (!this.#isActive(account, epoch)) return;
      const snapshot = this.progress.exportData();
      if (await this.store.write(account.id, remote?.revision ?? 0, snapshot)) return;
    }
    throw new Error('Cloud progress changed on another device. Your work is saved here. Try Sync now again.');
  }

  #scopeFor(account) {
    return account ? this.store.project + '|' + account.id : null;
  }

  #setScope(scope) {
    if (this.progress.useStorageScope(scope)) this.onScopeChange?.(scope);
  }

  #useAccount(account) {
    this.#account = account;
    this.#setScope(this.#scopeFor(account));
  }

  #consentKey(account) {
    return RecallProgressSync.#bindingKey + ':' + this.#scopeFor(account);
  }

  #isEnabled(account) {
    try {
      return localStorage.getItem(this.#consentKey(account)) === 'enabled';
    } catch {
      throw new Error('This browser could not read the cloud sync connection.');
    }
  }

  #isActive(account, epoch) {
    if (!this.#connected || this.#account !== account || this.#authEpoch !== epoch) return false;
    if (this.progress.storageScope !== this.#scopeFor(account)) {
      this.#pauseWrites();
      this.#report('wrong-account', 'Sync paused because the active progress belongs to a different account.');
      return false;
    }
    if (!this.#isEnabled(account)) {
      this.#pauseWrites();
      this.#report('ready-to-link', 'Enable sync to keep this account’s progress up to date across devices.');
      return false;
    }
    return true;
  }

  #clearTimer() {
    window.clearTimeout(this.#timer);
    this.#timer = null;
  }

  #pauseWrites() {
    this.#connected = false;
    this.#requested = false;
    this.#clearTimer();
  }

  #report(state, message) {
    this.onStatus({ state, message, account: this.#account, connected: this.#connected });
  }

  #reportError(error) {
    if (error?.code === 'WRONG_ACCOUNT') {
      this.#pauseWrites();
      this.#useAccount(null);
      this.#report('wrong-account', error.message);
    } else {
      this.#report('error', error instanceof Error ? error.message : 'Cloud sync could not complete. Progress is saved here.');
    }
  }

  static #fingerprint(snapshot) {
    const { exportedAt, ...data } = snapshot;
    const compareBy = field => (a, b) => String(a?.[field] ?? '').localeCompare(String(b?.[field] ?? ''));
    for (const field of ['attempts', 'recallEvents']) {
      if (Array.isArray(data[field])) {
        data[field] = [...data[field]].sort(compareBy('id'));
      }
    }
    if (Array.isArray(data.atlasHistory)) {
      data.atlasHistory = data.atlasHistory.map(row => Array.isArray(row?.topics)
        ? { ...row, topics: [...row.topics].sort() } : row).sort(compareBy('title'));
    }
    return JSON.stringify(data, (_key, value) => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
      return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
    });
  }
}
