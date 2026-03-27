jest.mock("./weather", () => ({
  buscarClimaAtualPorCidade: jest.fn(),
}));

const { buscarClimaAtualPorCidade } = require("./weather");
const { executar } = require("./exemplo");

describe("CLI exemplo.js", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.exitCode = 0;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.exitCode = 0;
  });

  test("usa Sao Paulo quando nenhum argumento e informado", async () => {
    buscarClimaAtualPorCidade.mockResolvedValue({
      cidade: "Sao Paulo",
      temperaturaCelsius: 25,
      descricaoClima: "Parcialmente nublado",
    });

    const consoleLogSpy = jest
      .spyOn(console, "log")
      .mockImplementation(() => {});

    await executar([]);

    expect(buscarClimaAtualPorCidade).toHaveBeenCalledWith("Sao Paulo");
    expect(consoleLogSpy).toHaveBeenCalledWith("Clima atual:", {
      cidade: "Sao Paulo",
      temperaturaCelsius: 25,
      descricaoClima: "Parcialmente nublado",
    });
  });

  test("junta argumentos para cidades com multiplas palavras", async () => {
    buscarClimaAtualPorCidade.mockResolvedValue({
      cidade: "Rio de Janeiro",
      temperaturaCelsius: 30,
      descricaoClima: "Ceu limpo",
    });

    jest.spyOn(console, "log").mockImplementation(() => {});

    await executar(["Rio", "de", "Janeiro"]);

    expect(buscarClimaAtualPorCidade).toHaveBeenCalledWith("Rio de Janeiro");
  });

  test("em caso de erro, escreve mensagem e define exitCode 1", async () => {
    buscarClimaAtualPorCidade.mockRejectedValue(
      new Error("Cidade nao encontrada"),
    );

    const consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    await executar(["CidadeInexistente"]);

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Erro:",
      "Cidade nao encontrada",
    );
    expect(process.exitCode).toBe(1);
  });
});
