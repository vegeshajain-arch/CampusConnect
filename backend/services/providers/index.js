import { assertValidProvider } from './baseProvider.js';
import brabbleProvider from './brabbleProvider.js';

const providerRegistry = new Map();

export const registerProvider = (provider) => {
  const valid = assertValidProvider(provider);
  providerRegistry.set(valid.id.toLowerCase(), valid);
  return valid;
};

// Register default external providers
registerProvider(brabbleProvider);

export const getProviders = () => Array.from(providerRegistry.values());

export const getProviderById = (providerId) => {
  if (typeof providerId !== 'string') return null;
  return providerRegistry.get(providerId.trim().toLowerCase()) || null;
};

export const isProviderRegistered = (providerId) => Boolean(getProviderById(providerId));
