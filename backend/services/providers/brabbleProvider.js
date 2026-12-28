const DEFAULT_BASE_URL = 'https://brabble.ai';
const DEFAULT_LIMIT = 50;
const REQUEST_TIMEOUT_MS = 10000;

const HUB_CATEGORY_MAP = {
  hackathons: 'Hackathons',
  'case-competitions': 'Case Competitions',
  'coding-contests': 'Coding Competitions',
};

const MODE_MAP = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  HYBRID: 'Hybrid',
};

const clamp = (value, max) => {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1).trimEnd()}…` : trimmed;
};

const parseHeaderInt = (headers, name) => {
  const raw = headers?.get?.(name);
  if (raw === null || raw === undefined || raw === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

const resolveListingsEndpoint = () => {
  const configured = (process.env.BRABBLE_API_BASE_URL || DEFAULT_BASE_URL).trim();
  const base = (configured || DEFAULT_BASE_URL).replace(/\/+$/, '');
  if (base.endsWith('/api/listings')) {
    return base;
  }
  return `${base}/api/listings`;
};

const buildFactualDescription = (item, fallbackCategory) => {
  const parts = [];
  const label = item.type ? String(item.type).replace(/_/g, ' ') : fallbackCategory;
  if (item.platform) {
    parts.push(`${label} listed via Brabble (origin platform: ${item.platform}).`);
  } else {
    parts.push(`${label} listed via Brabble.`);
  }

  const meta = [];
  if (item.team) meta.push(`Team size: ${item.team}`);
  if (item.fee) meta.push(`Entry fee: ${item.fee}`);
  if (typeof item.registered === 'number' && item.registered >= 0) {
    meta.push(`Reported registrations: ${item.registered}`);
  }
  if (meta.length > 0) {
    parts.push(meta.join(' · '));
  }

  if (Array.isArray(item.eligibility) && item.eligibility.length > 0) {
    const cleanEligibility = item.eligibility
      .filter((entry) => typeof entry === 'string' && entry.trim())
      .map((entry) => entry.trim())
      .slice(0, 6);
    if (cleanEligibility.length > 0) {
      parts.push(`Eligibility: ${cleanEligibility.join('; ')}`);
    }
  }

  return clamp(parts.join('\n\n'), 5000);
};

export const normalizeBrabbleListing = (item, hub) => {
  if (!item || typeof item !== 'object') return null;

  const fallbackCategory = HUB_CATEGORY_MAP[hub] || 'Other Opportunities';
  const rawMode = typeof item.mode === 'string' ? item.mode.trim().toUpperCase() : '';
  const mode = MODE_MAP[rawMode] || (item.city ? 'Offline' : 'Online');
  const location = clamp(item.city || (mode === 'Online' ? 'Remote' : 'TBD'), 140) || 'Remote';
  const prizeLabel =
    typeof item.prize?.label === 'string' && item.prize.label.trim().toLowerCase() !== 'see listing'
      ? clamp(item.prize.label, 120)
      : '';

  const rawId = item.id !== undefined && item.id !== null ? String(item.id).trim() : '';

  return {
    title: clamp(item.title, 180),
    organisation: clamp(item.organiser || item.platform || 'External Organiser', 140),
    description: buildFactualDescription(item, fallbackCategory),
    category: fallbackCategory,
    location,
    mode,
    stipendOrPrize: prizeLabel,
    deadline: item.deadline || '',
    applicationUrl: typeof item.url === 'string' ? item.url.trim() : '',
    sourceName: 'Brabble',
    externalId: rawId ? clamp(rawId, 160) : null,
    lastVerifiedAt: new Date(),
    status: 'Active',
  };
};

export const brabbleProvider = {
  id: 'brabble',
  name: 'Brabble API',
  sourceName: 'Brabble',
  description: 'Aggregates open hackathons, case competitions, and coding contests via Brabble AI.',
  supportedCategories: Object.values(HUB_CATEGORY_MAP),
  hubs: Object.keys(HUB_CATEGORY_MAP),

  isConfigured() {
    const key = process.env.BRABBLE_API_KEY;
    return typeof key === 'string' && key.trim().length > 0;
  },

  getConfigHint() {
    return 'Set BRABBLE_API_KEY (and optionally BRABBLE_API_BASE_URL) in backend/.env to enable syncing.';
  },

  async fetchOpportunities({ fetchImpl = globalThis.fetch, limit = DEFAULT_LIMIT } = {}) {
    const apiKey = process.env.BRABBLE_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('BRABBLE_API_KEY is not configured.');
    }

    if (typeof fetchImpl !== 'function') {
      throw new Error('Fetch implementation is not available in this runtime.');
    }

    const endpoint = resolveListingsEndpoint();
    const items = [];
    const errors = [];
    const seenIds = new Set();
    let rateLimit = { limit: null, remaining: null };

    for (const hub of this.hubs) {
      const url = new URL(endpoint);
      url.searchParams.set('hub', hub);
      url.searchParams.set('limit', String(limit));

      try {
        const response = await fetchImpl(url.toString(), {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        const headerLimit = parseHeaderInt(response.headers, 'x-ratelimit-limit');
        const headerRemaining = parseHeaderInt(response.headers, 'x-ratelimit-remaining');
        if (headerLimit !== null) rateLimit.limit = headerLimit;
        if (headerRemaining !== null) rateLimit.remaining = headerRemaining;

        if (!response.ok) {
          let detail = '';
          try {
            const errBody = await response.json();
            detail = errBody?.error || errBody?.message || '';
          } catch {
            // ignore non-JSON error body
          }
          const suffix = detail ? `: ${detail}` : '';
          errors.push(`Hub "${hub}" returned HTTP ${response.status}${suffix}`);
          continue;
        }

        const payload = await response.json();
        const listings = Array.isArray(payload?.listings) ? payload.listings : [];

        for (const rawItem of listings) {
          const normalized = normalizeBrabbleListing(rawItem, hub);
          if (!normalized) continue;

          // Deduplicate items that appear under multiple hubs in the same sync run
          if (normalized.externalId) {
            if (seenIds.has(normalized.externalId)) continue;
            seenIds.add(normalized.externalId);
          }

          items.push(normalized);
        }
      } catch (error) {
        errors.push(`Hub "${hub}" failed: ${error.message || 'Unknown network error'}`);
      }
    }

    return { items, errors, rateLimit };
  },
};

export default brabbleProvider;
