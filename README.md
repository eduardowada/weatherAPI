# App de Previsao do Tempo

Aplicacao em Node.js que consulta dados da API Open-Meteo a partir do nome de uma cidade. O fluxo principal converte o nome da cidade em coordenadas (latitude/longitude) e, em seguida, busca os dados meteorologicos atuais.

## Visao geral do projeto

Este projeto foi construido para ser simples e didatico, com foco em:

- Consulta de clima atual via Fetch API
- Tratamento de erros para entradas invalidas e falhas de rede/API
- Execucao por linha de comando
- Interface web visual responsiva
- Testes automatizados com Jest

Arquivos principais:

- `weather.js`: funcoes de busca de dados meteorologicos
- `exemplo.js`: script de uso em CLI
- `index.html`, `ui.css`, `ui.js`: interface visual no navegador
- `server.js`: servidor local para interface e endpoint `/api/weather`
- `weather.test.js`: testes da logica principal
- `exemplo.test.js`: testes da CLI

## Funcionalidades

- Busca de temperatura atual em Celsius
- Busca de velocidade do vento
- Busca de umidade relativa
- Conversao de nome de cidade para coordenadas usando geocoding
- Tratamento de erros para cidade invalida, resposta incompleta, timeout e falhas de rede
- Mapeamento de codigo de tempo para descricao amigavel (na funcao de cidade)
- Registro de respostas no console, podendo ser redirecionado para arquivo de log
- Busca de clima em interface web com feedback visual de carregamento e erro

## Requisitos

- Node.js 18 ou superior
- npm

## Instalacao

1. Clone ou baixe o projeto.
2. Acesse a pasta do projeto.
3. Instale as dependencias:

```bash
npm install
```

## Guia de uso

### 1. Executar com cidade padrao

```bash
node exemplo.js
```

Sem argumentos, a cidade padrao e `Sao Paulo`.

### 2. Executar informando uma cidade

```bash
node exemplo.js "Rio de Janeiro"
```

### 3. (Opcional) Registrar resposta em arquivo

No Windows (PowerShell):

```powershell
node exemplo.js "Rio de Janeiro" | Tee-Object -FilePath .\clima.log -Append
```

No bash:

```bash
node exemplo.js "Rio de Janeiro" >> clima.log
```

### 4. Executar testes

```bash
npm test
```

### 5. Abrir interface visual

1. Inicie um servidor local:

```bash
npm run start:web
```

2. Abra no navegador:

```text
http://localhost:5500
```

A interface chama o endpoint local `/api/weather`, que reutiliza a logica de [weather.js](weather.js) no backend Node.js.

## Exemplo de resultado

Saida do script no terminal:

```text
Clima atual: {
  cidade: 'Rio de Janeiro',
  temperaturaCelsius: 34,
  descricaoClima: 'Principalmente limpo'
}
```

Exemplo de retorno da funcao `fetch_weather_data(city, country_code)`:

```json
{
  "temperature": 26.4,
  "humidity": 71,
  "wind_speed": 4.8
}
```

## Melhorias futuras

- Persistir logs automaticamente em arquivo com timestamp
- Adicionar suporte a previsao para os proximos dias
- Permitir selecao de unidades (Celsius/Fahrenheit, km/h/m/s)
- Criar interface web (frontend) para busca de cidade
- Implementar cache para reduzir chamadas repetidas a API
- Adicionar lint e formatacao automatica no pipeline
- Expandir testes de integracao com mocks mais detalhados
