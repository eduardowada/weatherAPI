const form = document.getElementById("weather-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const statusEl = document.getElementById("status");
const resultCard = document.getElementById("result-card");
const forecastSection = document.getElementById("forecast-section");
const forecastGrid = document.getElementById("forecast-grid");

const resultCity = document.getElementById("result-city");
const resultDescription = document.getElementById("result-description");
const resultTemp = document.getElementById("result-temp");
const resultHumidity = document.getElementById("result-humidity");
const resultWind = document.getElementById("result-wind");

const currentWeatherFields = [
  resultCity,
  resultDescription,
  resultTemp,
  resultHumidity,
  resultWind,
];

function setStatus(message, kind = "") {
  statusEl.textContent = message;
  statusEl.classList.remove("error", "success");
  if (kind) {
    statusEl.classList.add(kind);
  }
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    const responseBody = await response.json().catch(() => null);
    const apiError =
      responseBody && responseBody.error ? responseBody.error : null;
    throw new Error(apiError || `Falha na API (HTTP ${response.status}).`);
  }
  return response.json();
}

async function getWeatherByCity(city) {
  const url = `/api/weather?city=${encodeURIComponent(city)}`;
  return fetchJson(url);
}

async function getForecastByCity(city) {
  const url = `/api/forecast?city=${encodeURIComponent(city)}`;
  return fetchJson(url);
}

function renderForecastDias(dias = []) {
  forecastGrid.innerHTML = "";

  dias.forEach((dia) => {
    const card = document.createElement("article");
    card.className = "forecast-day";
    card.innerHTML = `
      <span class="day">${dia.dataFormatada}</span>
      <span class="desc">${dia.descricaoClima}</span>
      <span class="temp">Max ${dia.temperaturaMaxCelsius} C / Min ${dia.temperaturaMinCelsius} C</span>
      <span class="meta">Chuva ${dia.probabilidadeChuva}% | Vento ${dia.ventoMaxKmH} km/h</span>
    `;

    forecastGrid.appendChild(card);
  });
}

function renderForecastSkeleton(quantidade = 5) {
  forecastGrid.innerHTML = "";

  for (let i = 0; i < quantidade; i += 1) {
    const card = document.createElement("article");
    card.className = "forecast-day forecast-day-skeleton";
    card.innerHTML = `
      <span class="day skeleton"></span>
      <span class="desc skeleton"></span>
      <span class="temp skeleton"></span>
      <span class="meta skeleton"></span>
    `;

    forecastGrid.appendChild(card);
  }
}

function setLoadingState(loading) {
  currentWeatherFields.forEach((el) => {
    el.classList.toggle("skeleton", loading);
  });

  if (loading) {
    resultCard.classList.remove("hidden");
    forecastSection.classList.remove("hidden");

    resultCity.textContent = "Carregando";
    resultDescription.textContent = "Carregando";
    resultTemp.textContent = "--";
    resultHumidity.textContent = "--";
    resultWind.textContent = "--";

    renderForecastSkeleton();
    return;
  }

  forecastGrid.querySelectorAll(".forecast-day-skeleton").forEach((node) => {
    node.remove();
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();

  if (!city) {
    setStatus("Informe o nome de uma cidade.", "error");
    resultCard.classList.add("hidden");
    forecastSection.classList.add("hidden");
    return;
  }

  searchBtn.disabled = true;
  setStatus("Consultando clima...", "");
  setLoadingState(true);

  try {
    const [weather, forecast] = await Promise.all([
      getWeatherByCity(city),
      getForecastByCity(city),
    ]);

    resultCity.textContent = weather.cidade;
    resultDescription.textContent = weather.descricaoClima;
    resultTemp.textContent = `${weather.temperaturaCelsius} °C`;
    resultHumidity.textContent = `${weather.umidade} %`;
    resultWind.textContent = `${weather.velocidadeVento} km/h`;
    setLoadingState(false);

    resultCard.classList.remove("hidden");
    renderForecastDias(forecast.previsao);
    forecastSection.classList.remove("hidden");
    setStatus("Dados atualizados com sucesso.", "success");
  } catch (error) {
    const errorMessage =
      error instanceof TypeError
        ? "Problema de rede. Verifique sua conexao e tente novamente."
        : error.message;
    setStatus(errorMessage, "error");
    resultCard.classList.add("hidden");
    forecastSection.classList.add("hidden");
    setLoadingState(false);
  } finally {
    searchBtn.disabled = false;
  }
});
