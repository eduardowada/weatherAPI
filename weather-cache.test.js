const {
  createWeatherCache,
  createInMemoryStorage,
} = require("./weather-cache");

describe("weather-cache", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test("retorna do cache enquanto a entrada estiver valida", async () => {
    const cache = createWeatherCache({ ttlMs: 60_000 });
    const fetcher = jest.fn().mockResolvedValue({ temperaturaCelsius: 25 });

    const primeira = await cache.getOrFetch("Rio de Janeiro", fetcher);
    const segunda = await cache.getOrFetch("Rio de Janeiro", fetcher);

    expect(primeira).toEqual({
      data: { temperaturaCelsius: 25 },
      fromCache: false,
    });
    expect(segunda).toEqual({
      data: { temperaturaCelsius: 25 },
      fromCache: true,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  test("rebusca quando o TTL expira", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));

    const cache = createWeatherCache({ ttlMs: 3_600_000 });
    const fetcher = jest
      .fn()
      .mockResolvedValueOnce({ temperaturaCelsius: 20 })
      .mockResolvedValueOnce({ temperaturaCelsius: 21 });

    const primeira = await cache.getOrFetch("Lisboa", fetcher);

    jest.setSystemTime(new Date("2026-01-01T01:00:00.001Z"));

    const segunda = await cache.getOrFetch("Lisboa", fetcher);

    expect(primeira).toEqual({
      data: { temperaturaCelsius: 20 },
      fromCache: false,
    });
    expect(segunda).toEqual({
      data: { temperaturaCelsius: 21 },
      fromCache: false,
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  test("ignora payload de cache invalido e atualiza com novo valor", async () => {
    const storage = createInMemoryStorage();
    await storage.setItem("weather:sao paulo", "nao-e-json");

    const cache = createWeatherCache({ storage });
    const fetcher = jest.fn().mockResolvedValue({ temperaturaCelsius: 30 });

    const resultado = await cache.getOrFetch("Sao Paulo", fetcher);

    expect(resultado).toEqual({
      data: { temperaturaCelsius: 30 },
      fromCache: false,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    const valorPersistido = await storage.getItem("weather:sao paulo");
    expect(() => JSON.parse(valorPersistido)).not.toThrow();
  });
});
