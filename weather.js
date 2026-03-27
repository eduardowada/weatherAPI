const WEATHER_DESCRIPTION_BY_CODE = {
  0: "Ceu limpo",
  1: "Principalmente limpo",
  2: "Parcialmente nublado",
  3: "Nublado",
  45: "Nevoeiro",
  48: "Nevoeiro com geada",
  51: "Garoa leve",
  53: "Garoa moderada",
  55: "Garoa intensa",
  56: "Garoa congelante leve",
  57: "Garoa congelante intensa",
  61: "Chuva fraca",
  63: "Chuva moderada",
  65: "Chuva forte",
  66: "Chuva congelante leve",
  67: "Chuva congelante forte",
  71: "Neve fraca",
  73: "Neve moderada",
  75: "Neve forte",
  77: "Graos de neve",
  80: "Pancadas de chuva fracas",
  81: "Pancadas de chuva moderadas",
  82: "Pancadas de chuva violentas",
  85: "Pancadas de neve fracas",
  86: "Pancadas de neve fortes",
  95: "Tempestade",
  96: "Tempestade com granizo leve",
  99: "Tempestade com granizo forte",
};

const REQUEST_TIMEOUT_MS = 10000;

function normalizarCidade(nomeCidade) {
  if (!nomeCidade || typeof nomeCidade !== "string" || !nomeCidade.trim()) {
    throw new Error("Nome de cidade invalido. Informe um texto nao vazio.");
  }

  return nomeCidade.trim();
}

function normalizarCodigoPais(countryCode) {
  if (
    !countryCode ||
    typeof countryCode !== "string" ||
    !/^[A-Za-z]{2}$/.test(countryCode.trim())
  ) {
    throw new Error("Codigo do pais invalido. Use 2 letras, por exemplo BR.");
  }

  return countryCode.trim().toUpperCase();
}

function criarTimeoutController(timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  return { controller, timeoutId };
}

async function fetchJson(url, signal, apiNome) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Falha na API de ${apiNome} (HTTP ${response.status}).`);
  }

  return response.json();
}

function obterPrimeiroLocal(geoData, cidade, codigoPais) {
  if (!geoData?.results || geoData.results.length === 0) {
    if (codigoPais) {
      throw new Error(
        `Cidade nao encontrada: \"${cidade}\" para o pais ${codigoPais}.`,
      );
    }

    throw new Error(`Cidade nao encontrada: \"${cidade}\".`);
  }

  return geoData.results[0];
}

function tratarErroComum(erro) {
  if (erro.name === "AbortError") {
    throw new Error(
      "Tempo de resposta excedido. Verifique sua conexao e tente novamente.",
    );
  }

  if (erro instanceof TypeError) {
    throw new Error("Problema de rede ao acessar as APIs.");
  }

  throw erro;
}

/**
 * Busca clima atual de uma cidade usando Open-Meteo.
 * Fluxo:
 * 1) Geocoding para obter latitude/longitude
 * 2) Forecast para obter current_weather
 */
async function buscarClimaAtualPorCidade(nomeCidade) {
  const cidade = normalizarCidade(nomeCidade);
  const { controller, timeoutId } = criarTimeoutController();

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade)}&count=1&language=pt&format=json`;
    const geoData = await fetchJson(geoUrl, controller.signal, "geocoding");
    const local = obterPrimeiroLocal(geoData, cidade);
    const { latitude, longitude, name } = local;

    const climaUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`;
    const climaData = await fetchJson(climaUrl, controller.signal, "clima");

    const temperature =
      climaData.current?.temperature_2m ??
      climaData.current_weather?.temperature;
    const weatherCode =
      climaData.current?.weather_code ?? climaData.current_weather?.weathercode;

    if (typeof temperature !== "number" || typeof weatherCode !== "number") {
      throw new Error("Resposta da API de clima sem dados atuais.");
    }

    return {
      cidade: name,
      temperaturaCelsius: temperature,
      descricaoClima:
        WEATHER_DESCRIPTION_BY_CODE[weatherCode] || "Descricao indisponivel",
    };
  } catch (erro) {
    tratarErroComum(erro);
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Busca dados meteorologicos para uma cidade e pais.
 *
 * @function fetch_weather_data
 * @param {string} city - Nome da cidade.
 * @param {string} country_code - Codigo do pais no padrao ISO 3166-1 alpha-2 (ex.: "BR", "PT").
 * @returns {Promise<{temperature: number, humidity: number, wind_speed: number}>} Objeto JSON com temperatura, umidade e velocidade do vento.
 *
 * @example
 * const weather = await fetch_weather_data("Sao Paulo", "BR");
 * console.log(weather);
 * // {
 * //   temperature: 26.4,
 * //   humidity: 71,
 * //   wind_speed: 4.8
 * // }
 */
async function fetch_weather_data(city, country_code) {
  const cidade = normalizarCidade(city);
  const codigoPais = normalizarCodigoPais(country_code);
  const { controller, timeoutId } = criarTimeoutController();

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade)}&countryCode=${encodeURIComponent(codigoPais)}&count=1&language=pt&format=json`;
    const geoData = await fetchJson(geoUrl, controller.signal, "geocoding");
    const { latitude, longitude } = obterPrimeiroLocal(
      geoData,
      cidade,
      codigoPais,
    );

    const climaUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`;
    const climaData = await fetchJson(climaUrl, controller.signal, "clima");
    const current = climaData.current;
    const dadosIncompletos =
      !current ||
      typeof current.temperature_2m !== "number" ||
      typeof current.relative_humidity_2m !== "number" ||
      typeof current.wind_speed_10m !== "number";

    if (dadosIncompletos) {
      throw new Error("Resposta da API de clima sem dados atuais.");
    }

    return {
      temperature: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      wind_speed: current.wind_speed_10m,
    };
  } catch (erro) {
    tratarErroComum(erro);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function buscarClimaCompletoPorCidade(nomeCidade) {
  const cidade = normalizarCidade(nomeCidade);
  const { controller, timeoutId } = criarTimeoutController();

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade)}&count=1&language=pt&format=json`;
    const geoData = await fetchJson(geoUrl, controller.signal, "geocoding");
    const local = obterPrimeiroLocal(geoData, cidade);
    const { latitude, longitude, name } = local;

    const climaUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;
    const climaData = await fetchJson(climaUrl, controller.signal, "clima");
    const current = climaData.current;

    const dadosIncompletos =
      !current ||
      typeof current.temperature_2m !== "number" ||
      typeof current.relative_humidity_2m !== "number" ||
      typeof current.wind_speed_10m !== "number" ||
      typeof current.weather_code !== "number";

    if (dadosIncompletos) {
      throw new Error("Resposta da API de clima sem dados atuais.");
    }

    return {
      cidade: name,
      temperaturaCelsius: current.temperature_2m,
      umidade: current.relative_humidity_2m,
      velocidadeVento: current.wind_speed_10m,
      descricaoClima:
        WEATHER_DESCRIPTION_BY_CODE[current.weather_code] ||
        "Descricao indisponivel",
    };
  } catch (erro) {
    tratarErroComum(erro);
  } finally {
    clearTimeout(timeoutId);
  }
}

function formatarDataISO(dataISO) {
  const data = new Date(`${dataISO}T00:00:00`);
  return data.toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
}

async function buscarPrevisao5DiasPorCidade(nomeCidade) {
  const cidade = normalizarCidade(nomeCidade);
  const { controller, timeoutId } = criarTimeoutController();

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade)}&count=1&language=pt&format=json`;
    const geoData = await fetchJson(geoUrl, controller.signal, "geocoding");
    const local = obterPrimeiroLocal(geoData, cidade);
    const { latitude, longitude, name } = local;

    const previsaoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&timezone=auto&forecast_days=5&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max`;
    const previsaoData = await fetchJson(
      previsaoUrl,
      controller.signal,
      "previsao",
    );

    const daily = previsaoData.daily;
    const dadosIncompletos =
      !daily ||
      !Array.isArray(daily.time) ||
      !Array.isArray(daily.temperature_2m_max) ||
      !Array.isArray(daily.temperature_2m_min) ||
      !Array.isArray(daily.weather_code) ||
      !Array.isArray(daily.precipitation_probability_max) ||
      !Array.isArray(daily.wind_speed_10m_max);

    if (dadosIncompletos) {
      throw new Error("Resposta da API de previsao sem dados diarios.");
    }

    const dias = daily.time.map((dataISO, index) => {
      const weatherCode = daily.weather_code[index];
      return {
        data: dataISO,
        dataFormatada: formatarDataISO(dataISO),
        temperaturaMaxCelsius: daily.temperature_2m_max[index],
        temperaturaMinCelsius: daily.temperature_2m_min[index],
        probabilidadeChuva: daily.precipitation_probability_max[index],
        ventoMaxKmH: daily.wind_speed_10m_max[index],
        descricaoClima:
          WEATHER_DESCRIPTION_BY_CODE[weatherCode] || "Descricao indisponivel",
      };
    });

    const linhas = dias.map((dia) => {
      return `${dia.dataFormatada}: ${dia.descricaoClima} | Max ${dia.temperaturaMaxCelsius} C | Min ${dia.temperaturaMinCelsius} C | Chuva ${dia.probabilidadeChuva}% | Vento ${dia.ventoMaxKmH} km/h`;
    });

    return {
      cidade: name,
      previsao: dias,
      exibicaoClara: `Previsao de 5 dias para ${name}\n${linhas.join("\n")}`,
    };
  } catch (erro) {
    tratarErroComum(erro);
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = {
  buscarClimaAtualPorCidade,
  fetch_weather_data,
  buscarClimaCompletoPorCidade,
  buscarPrevisao5DiasPorCidade,
};
