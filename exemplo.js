const { buscarClimaAtualPorCidade } = require("./weather");

async function executar(args = process.argv.slice(2)) {
  const cidadeInformada = args.join(" ").trim();
  const cidade = cidadeInformada || "Sao Paulo";

  try {
    const resultado = await buscarClimaAtualPorCidade(cidade);
    console.log("Clima atual:", resultado);
  } catch (erro) {
    console.error("Erro:", erro.message);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  executar();
}

module.exports = {
  executar,
};
