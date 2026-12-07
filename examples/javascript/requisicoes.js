// Simula chamadas remotas com latência e falhas, usando apenas Node.js.

const espera = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function chamadaRemota(servico) {
  const latencia = 100 + Math.floor(Math.random() * 400);
  await espera(latencia);
  if (Math.random() < 0.25) {
    throw new Error(`${servico}: tempo limite excedido (${latencia} ms)`);
  }
  return { servico, latencia };
}

async function comTimeout(promessa, ms) {
  const limite = espera(ms).then(() => {
    throw new Error(`timeout de ${ms} ms`);
  });
  return Promise.race([promessa, limite]);
}

async function main() {
  const servicos = ['usuarios', 'pedidos', 'pagamentos', 'estoque'];
  const resultados = await Promise.allSettled(
    servicos.map((servico) => comTimeout(chamadaRemota(servico), 450))
  );

  for (const [indice, resultado] of resultados.entries()) {
    if (resultado.status === 'fulfilled') {
      console.log(`✔ ${servicos[indice]} respondeu em ${resultado.value.latencia} ms`);
    } else {
      console.log(`✘ ${servicos[indice]} falhou: ${resultado.reason.message}`);
    }
  }
}

main();
