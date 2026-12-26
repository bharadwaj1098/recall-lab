class RecallCloudStore {
  #url;
  #publishableKey;
  #clientPromise;

  constructor(config) {
    const url = String(config?.url ?? '').trim().toLowerCase();
    const publishableKey = String(config?.publishableKey ?? '').trim();
    this.#url = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) ? url.replace(/\/$/, '') : '';
    this.#publishableKey = /^sb_publishable_[\w-]+$/.test(publishableKey) ? publishableKey : '';
  }

  get configured() {
    return Boolean(this.#url && this.#publishableKey);
  }

  get project() {
    return this.#url;
  }

  get sessionKey() {
    return 'recall-lab-auth:' + this.#url;
  }

  async #client() {
    if (!this.configured) throw new Error('Set the Supabase project URL and publishable key to enable cloud sync.');
    this.#clientPromise ??= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm')
      .then(({ createClient }) => createClient(this.#url, this.#publishableKey, {
        auth: {
          storageKey: this.sessionKey,
          flowType: 'pkce',
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true
        }
      }))
      .catch(() => {
        this.#clientPromise = undefined;
        throw new Error('Cloud sign-in could not load. Check your connection and retry.');
      });
    return this.#clientPromise;
  }

  async account() {
    if (!this.configured) return null;
    const { auth } = await this.#client();
    const initialized = await auth.initialize();
    if (initialized.error) throw new Error('Could not finish GitHub sign-in. Try signing in again.');
    const session = await auth.getSession();
    if (session.error) throw new Error('Could not restore cloud sign-in. Check your connection and retry.');
    if (!session.data.session) return null;

    const { data, error } = await auth.getUser();
    if (error || !data.user) throw new Error('Could not verify your GitHub account. Try signing in again.');
    const handles = (data.user.identities ?? []).filter(identity => identity.provider === 'github')
      .map(({ identity_data: info }) => info?.preferred_username ?? info?.user_name)
      .filter(handle => typeof handle === 'string' && handle.trim())
      .map(handle => handle.trim());
    const login = handles[0];
    if (!login) {
      throw Object.assign(new Error('Use GitHub sign-in to sync this workspace.'), { code: 'WRONG_ACCOUNT' });
    }
    return { id: data.user.id, login };
  }

  async signIn() {
    const { auth } = await this.#client();
    const { error } = await auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: location.origin + location.pathname }
    });
    if (error) throw new Error('Could not start GitHub sign-in. Check the cloud setup and retry.');
  }

  async signOut() {
    const { auth } = await this.#client();
    const { error } = await auth.signOut({ scope: 'local' });
    if (error) throw new Error('Could not sign out on this device. Try again.');
  }

  async read(accountId) {
    const client = await this.#client();
    const { data, error } = await client.from('recall_lab_progress')
      .select('revision,snapshot').eq('user_id', accountId).maybeSingle();
    if (error) throw new Error('Could not read cloud progress. Check the connection and database setup.');
    return data;
  }

  async recordStudyActivity() {
    return (await this.#studyRpc('recall_lab_record_study')) !== null;
  }

  async studyingCount() {
    const count = (await this.#studyRpc('recall_lab_studying_count'))?.data;
    return Number.isSafeInteger(count) && count >= 0 ? count : null;
  }

  async reminderPreference(action, parameters, accountId) {
    const client = await this.#client();
    const { data: { session } } = await client.auth.getSession();
    if (session?.user.id !== accountId) throw new Error('Sign in again to manage recall reminders.');
    const { data, error } = await client.rpc('recall_lab_push_' + action, parameters).abortSignal(AbortSignal.timeout(8_000));
    if (error) throw new Error('Could not reach recall reminders. Try again in a moment.');
    return data;
  }

  async #studyRpc(name) {
    if (!this.configured) return null;
    try {
      const client = await this.#client();
      const response = await client.rpc(name).abortSignal(AbortSignal.timeout(5_000));
      return response.error ? null : response;
    } catch {
      return null;
    }
  }

  async write(accountId, expectedRevision, snapshot) {
    const client = await this.#client();
    const table = client.from('recall_lab_progress');
    const revision = expectedRevision + 1;
    if (expectedRevision === 0) {
      const { error } = await table.insert({ user_id: accountId, revision, snapshot });
      if (error?.code === '23505') return false;
      if (error) throw this.#writeError(error);
      return true;
    }

    const { data, error } = await table.update({ revision, snapshot })
      .eq('user_id', accountId).eq('revision', expectedRevision).select('revision').maybeSingle();
    if (error) throw this.#writeError(error);
    return data !== null;
  }

  #writeError(error) {
    if (error.code === '23514') return new Error('The progress backup is too large or has an unsupported format.');
    return new Error('Could not save cloud progress. Check the connection and database setup.');
  }
}
