const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const {
  buscarClimaCompletoPorCidade,
  buscarPrevisao5DiasPorCidade,
} = require("./weather");
const { createWeatherCache, ONE_HOUR_MS } = require("./weather-cache");

const PORT = Number(process.env.PORT || 5500);
const ROOT_DIR = __dirname;
const weatherCache = createWeatherCache({ ttlMs: ONE_HOUR_MS });
const forecastCache = createWeatherCache({
  ttlMs: ONE_HOUR_MS,
  keyPrefix: "forecast:",
});

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(body));
}

function resolverArquivoDaRota(pathname) {
  const rotaNormalizada = pathname === "/" ? "/index.html" : pathname;
  const arquivo = path.normalize(path.join(ROOT_DIR, rotaNormalizada));

  if (!arquivo.startsWith(ROOT_DIR)) {
    return null;
  }

  return arquivo;
}

function statusParaErro(mensagem) {
  if (
    mensagem.includes("Nome de cidade invalido") ||
    mensagem.includes("Cidade nao encontrada")
  ) {
    return 400;
  }

  if (
    mensagem.includes("Tempo de resposta excedido") ||
    mensagem.includes("Problema de rede")
  ) {
    return 504;
  }

  if (mensagem.includes("Falha na API")) {
    return 502;
  }

  return 500;
}

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && requestUrl.pathname === "/api/weather") {
    const city = requestUrl.searchParams.get("city") || "";

    try {
      const cacheResult = await weatherCache.getOrFetch(city, async () => {
        return buscarClimaCompletoPorCidade(city);
      });
      return sendJson(res, 200, cacheResult.data);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro interno.";
      return sendJson(res, statusParaErro(message), { error: message });
    }
  }

  if (req.method === "GET" && requestUrl.pathname === "/api/forecast") {
    const city = requestUrl.searchParams.get("city") || "";

    try {
      const cacheResult = await forecastCache.getOrFetch(city, async () => {
        return buscarPrevisao5DiasPorCidade(city);
      });
      return sendJson(res, 200, cacheResult.data);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro interno.";
      return sendJson(res, statusParaErro(message), { error: message });
    }
  }

  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "Metodo nao permitido." });
  }

  const filePath = resolverArquivoDaRota(requestUrl.pathname);
  if (!filePath) {
    return sendJson(res, 400, { error: "Rota invalida." });
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === "ENOENT") {
        return sendJson(res, 404, { error: "Arquivo nao encontrado." });
      }
      return sendJson(res, 500, { error: "Erro ao ler arquivo." });
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Servidor iniciado em http://localhost:${PORT}`);
});
