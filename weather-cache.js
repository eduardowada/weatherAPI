const ONE_HOUR_MS = 60 * 60 * 1000;

function createInMemoryStorage() {
  const store = new Map();

  return {
    async getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async setItem(key, value) {
      store.set(key, value);
    },
    async removeItem(key) {
      store.delete(key);
    },
  };
}

function normalizeCityKey(city) {
  return city.trim().toLowerCase();
}

function createWeatherCache(options = {}) {
  const ttlMs = Number(options.ttlMs) > 0 ? Number(options.ttlMs) : ONE_HOUR_MS;
  const keyPrefix = options.keyPrefix || "weather:";
  const storage = options.storage || createInMemoryStorage();

  async function getOrFetch(city, fetcher) {
    if (!city || typeof city !== "string" || !city.trim()) {
      throw new Error("Nome de cidade invalido para cache.");
    }

    if (typeof fetcher !== "function") {
      throw new Error("Fetcher invalido: informe uma funcao async.");
    }

    const normalizedCity = normalizeCityKey(city);
    const cacheKey = `${keyPrefix}${normalizedCity}`;

    const raw = await storage.getItem(cacheKey);
    if (raw) {
      try {
        const entry = JSON.parse(raw);
        if (
          entry &&
          typeof entry.expiresAt === "number" &&
          Date.now() < entry.expiresAt
        ) {
          return { data: entry.data, fromCache: true };
        }
      } catch (_) {
        // Invalid cache payload, ignore and refresh from API.
      }

      await storage.removeItem(cacheKey);
    }

    const data = await fetcher();
    const entry = {
      data,
      expiresAt: Date.now() + ttlMs,
    };

    await storage.setItem(cacheKey, JSON.stringify(entry));
    return { data, fromCache: false };
  }

  return {
    getOrFetch,
  };
}

module.exports = {
  ONE_HOUR_MS,
  createInMemoryStorage,
  createWeatherCache,
};
