// Conexão com o MongoDB. Na Vercel cada requisição pode cair numa instância
// nova ou reaproveitada, então a conexão é guardada e reutilizada.
const mongoose = require('mongoose');

let tentativa = null;

async function conectar() {
  if (mongoose.connection.readyState === 1) return;

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('A variável MONGODB_URI não está configurada.');

  if (!tentativa) {
    tentativa = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000 })
      .catch((erro) => {
        tentativa = null; // permite tentar de novo na próxima requisição
        throw erro;
      });
  }
  await tentativa;
}

module.exports = { conectar };
