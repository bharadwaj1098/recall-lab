import webPush from 'npm:web-push@3.6.7';

type Delivery = {
  id: number;
  lease: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  keys: string[];
};

type Claim = {
  publicKey: string;
  privateKey: string;
  jobs: Delivery[];
};

type Result = 'sent' | 'expired' | 'retry';

const endpointPattern = /^https:\/\/(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)\/[^\s#]+$/;
const vapidSubject = 'https://recall-lab.tech';
const batchSize = 6;

async function rpc<T>(procedure: string, params: object): Promise<T> {
  const project = Deno.env.get('SUPABASE_URL');
  const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
  const legacyKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const serviceKey = secretKeys.default ?? legacyKey;
  if (!project || !serviceKey) throw new Error('Supabase service configuration is missing.');

  const headers = new Headers({ apikey: serviceKey, 'Content-Type': 'application/json' });
  if (!secretKeys.default) headers.set('Authorization', 'Bearer ' + serviceKey);

  const response = await fetch(new URL('/rest/v1/rpc/' + procedure, project), {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
    redirect: 'error',
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) throw new Error('Reminder storage request failed.');
  return (response.status === 204 ? null : await response.json()) as T;
}

async function deliver(job: Delivery, credentials: Claim): Promise<Result> {
  if (!endpointPattern.test(job.endpoint) || job.endpoint.length > 1650) return 'expired';

  try {
    const { endpoint, headers, body } = webPush.generateRequestDetails({
      endpoint: job.endpoint,
      keys: { p256dh: job.p256dh, auth: job.auth }
    }, JSON.stringify({ count: job.keys.length }), {
      vapidDetails: {
        subject: vapidSubject,
        publicKey: credentials.publicKey,
        privateKey: credentials.privateKey
      },
      TTL: 3600,
      topic: 'recall-due'
    });
    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: body == null ? undefined : Uint8Array.from(body),
      redirect: 'error',
      signal: AbortSignal.timeout(8_000)
    });
    void response.body?.cancel().catch(() => {});
    if (response.ok) return 'sent';
    if (response.status === 404 || response.status === 410) return 'expired';
  } catch {
    // The lease and backoff allow delivery to resume after a temporary failure.
  }
  return 'retry';
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });

  const cronKey = request.headers.get('x-recall-cron');
  if (!cronKey || !/^[0-9a-f]{64}$/.test(cronKey)) return new Response(null, { status: 401 });

  try {
    const candidate = webPush.generateVAPIDKeys();
    const claim = await rpc<Claim | null>('recall_lab_push_claim', {
      p_cron_key: cronKey,
      p_public_key: candidate.publicKey,
      p_private_key: candidate.privateKey
    });
    if (!claim) return new Response(null, { status: 401 });

    const summary = { sent: 0, expired: 0, retry: 0, unrecorded: 0 };
    for (let start = 0; start < claim.jobs.length; start += batchSize) {
      const completed = await Promise.allSettled(claim.jobs.slice(start, start + batchSize).map(async (job) => {
        const result = await deliver(job, claim);
        await rpc<null>('recall_lab_push_finish', {
          p_id: job.id,
          p_lease: job.lease,
          p_keys: job.keys,
          p_result: result
        });
        return result;
      }));
      for (const outcome of completed) {
        if (outcome.status === 'fulfilled') summary[outcome.value]++;
        else summary.unrecorded++;
      }
    }

    return Response.json(summary, { status: summary.unrecorded ? 500 : 200 });
  } catch {
    return Response.json({ error: 'Reminder dispatch failed.' }, { status: 500 });
  }
});
