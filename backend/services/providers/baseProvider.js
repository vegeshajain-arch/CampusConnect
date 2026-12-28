/**
 * Contract for external opportunity data providers in CampusConnect.
 *
 * Every provider module must export an object implementing:
 * - id: string (unique lowercase slug, e.g. 'brabble')
 * - name: string (display label, e.g. 'Brabble API')
 * - sourceName: string (stored on Opportunity.sourceName for stable deduplication)
 * - description: string (short UI summary)
 * - supportedCategories: string[] (CampusConnect OPPORTUNITY_CATEGORIES values)
 * - isConfigured: () => boolean (checks required env vars without throwing)
 * - getConfigHint: () => string (human-readable guidance when unconfigured)
 * - fetchOpportunities: (options?: { fetchImpl?: typeof fetch }) => Promise<{
 *     items: Array<object>,
 *     errors: string[],
 *     rateLimit: { limit: number | null, remaining: number | null },
 *   }>
 */

const REQUIRED_PROVIDER_METHODS = ['isConfigured', 'fetchOpportunities'];

export const assertValidProvider = (provider) => {
  if (!provider || typeof provider !== 'object') {
    throw new Error('Opportunity provider must be an object.');
  }

  for (const field of ['id', 'name', 'sourceName']) {
    if (typeof provider[field] !== 'string' || !provider[field].trim()) {
      throw new Error(`Opportunity provider is missing required field: ${field}`);
    }
  }

  if (!Array.isArray(provider.supportedCategories)) {
    throw new Error(`Opportunity provider "${provider.id}" must declare supportedCategories.`);
  }

  for (const method of REQUIRED_PROVIDER_METHODS) {
    if (typeof provider[method] !== 'function') {
      throw new Error(`Opportunity provider "${provider.id}" must implement ${method}().`);
    }
  }

  return provider;
};
