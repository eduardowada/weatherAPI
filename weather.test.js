const { buscarClimaAtualPorCidade } = require("./weather");

describe("buscarClimaAtualPorCidade", () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("retorna cidade, temperatura e descricao no fluxo feliz", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [
            { name: "Rio de Janeiro", latitude: -22.9, longitude: -43.2 },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: 28.5, weathercode: 1 },
        }),
      });

    const resultado = await buscarClimaAtualPorCidade("Rio de Janeiro");

    expect(resultado).toEqual({
      cidade: "Rio de Janeiro",
      temperaturaCelsius: 28.5,
      descricaoClima: "Principalmente limpo",
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("normaliza espacos em branco na entrada", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: "Sao Paulo", latitude: -23.55, longitude: -46.63 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: 23, weathercode: 2 },
        }),
      });

    await buscarClimaAtualPorCidade("   Sao Paulo   ");

    expect(fetch.mock.calls[0][0]).toContain("name=Sao%20Paulo");
  });

  test("retorna erro para nome de cidade vazio", async () => {
    await expect(buscarClimaAtualPorCidade("   ")).rejects.toThrow(
      "Nome de cidade invalido",
    );
  });

  test("retorna erro para tipo invalido", async () => {
    await expect(buscarClimaAtualPorCidade(null)).rejects.toThrow(
      "Nome de cidade invalido",
    );
  });

  test("retorna erro quando geocoding nao encontra resultados", async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ results: [] }),
    });

    await expect(
      buscarClimaAtualPorCidade("CidadeInexistente"),
    ).rejects.toThrow("Cidade nao encontrada");
  });

  test("retorna erro quando geocoding falha com HTTP != 200", async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({}),
    });

    await expect(buscarClimaAtualPorCidade("Recife")).rejects.toThrow(
      "Falha na API de geocoding",
    );
  });

  test("retorna erro quando API de clima falha com HTTP != 200", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: "Recife", latitude: -8.05, longitude: -34.88 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 502,
        json: async () => ({}),
      });

    await expect(buscarClimaAtualPorCidade("Recife")).rejects.toThrow(
      "Falha na API de clima",
    );
  });

  test("retorna erro quando current_weather nao existe", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: "Fortaleza", latitude: -3.72, longitude: -38.54 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

    await expect(buscarClimaAtualPorCidade("Fortaleza")).rejects.toThrow(
      "sem dados atuais",
    );
  });

  test("retorna erro amigavel para timeout (AbortError)", async () => {
    const erroTimeout = new Error("aborted");
    erroTimeout.name = "AbortError";
    fetch.mockRejectedValueOnce(erroTimeout);

    await expect(buscarClimaAtualPorCidade("Manaus")).rejects.toThrow(
      "Tempo de resposta excedido",
    );
  });

  test("retorna erro amigavel para problema de rede", async () => {
    fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(buscarClimaAtualPorCidade("Manaus")).rejects.toThrow(
      "Problema de rede",
    );
  });

  test("usa descricao padrao para weathercode desconhecido", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: "Curitiba", latitude: -25.42, longitude: -49.27 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: 17, weathercode: 1234 },
        }),
      });

    const resultado = await buscarClimaAtualPorCidade("Curitiba");

    expect(resultado.descricaoClima).toBe("Descricao indisponivel");
  });

  test("limpa o timeout ao final da execucao", async () => {
    const clearTimeoutSpy = jest.spyOn(global, "clearTimeout");

    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: "Salvador", latitude: -12.97, longitude: -38.5 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: 30, weathercode: 3 },
        }),
      });

    await buscarClimaAtualPorCidade("Salvador");

    expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);
  });

  test("codifica cidade com caracteres especiais na URL", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: "Sao Paulo", latitude: -23.55, longitude: -46.63 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: 22, weathercode: 1 },
        }),
      });

    await buscarClimaAtualPorCidade("Sao Paulo & ABC");

    expect(fetch.mock.calls[0][0]).toContain("name=Sao%20Paulo%20%26%20ABC");
  });

  test("usa apenas o primeiro resultado retornado pelo geocoding", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [
            { name: "Santiago", latitude: -33.45, longitude: -70.66 },
            { name: "Santiago", latitude: 42.87, longitude: -8.54 },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: 19, weathercode: 0 },
        }),
      });

    await buscarClimaAtualPorCidade("Santiago");

    expect(fetch.mock.calls[1][0]).toContain("latitude=-33.45");
    expect(fetch.mock.calls[1][0]).toContain("longitude=-70.66");
  });

  test("aceita temperatura extrema negativa", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: "Ushuaia", latitude: -54.8, longitude: -68.3 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: -35.7, weathercode: 3 },
        }),
      });

    const resultado = await buscarClimaAtualPorCidade("Ushuaia");

    expect(resultado.temperaturaCelsius).toBe(-35.7);
  });

  test("aceita temperatura extrema alta", async () => {
    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{ name: "Kuwait City", latitude: 29.37, longitude: 47.98 }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          current_weather: { temperature: 54.2, weathercode: 0 },
        }),
      });

    const resultado = await buscarClimaAtualPorCidade("Kuwait City");

    expect(resultado.temperaturaCelsius).toBe(54.2);
  });

  test("suporta chamadas concorrentes para cidades diferentes", async () => {
    fetch.mockImplementation(async (url) => {
      if (url.includes("name=Rio")) {
        return {
          ok: true,
          json: async () => ({
            results: [{ name: "Rio", latitude: -22.9, longitude: -43.2 }],
          }),
        };
      }

      if (url.includes("name=Lisboa")) {
        return {
          ok: true,
          json: async () => ({
            results: [{ name: "Lisboa", latitude: 38.72, longitude: -9.14 }],
          }),
        };
      }

      if (url.includes("latitude=-22.9") && url.includes("longitude=-43.2")) {
        return {
          ok: true,
          json: async () => ({
            current_weather: { temperature: 31, weathercode: 1 },
          }),
        };
      }

      if (url.includes("latitude=38.72") && url.includes("longitude=-9.14")) {
        return {
          ok: true,
          json: async () => ({
            current_weather: { temperature: 16, weathercode: 2 },
          }),
        };
      }

      return {
        ok: false,
        status: 500,
        json: async () => ({}),
      };
    });

    const [rio, lisboa] = await Promise.all([
      buscarClimaAtualPorCidade("Rio"),
      buscarClimaAtualPorCidade("Lisboa"),
    ]);

    expect(rio.cidade).toBe("Rio");
    expect(rio.temperaturaCelsius).toBe(31);
    expect(lisboa.cidade).toBe("Lisboa");
    expect(lisboa.temperaturaCelsius).toBe(16);
  });
});
