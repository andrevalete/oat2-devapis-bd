// Erro com código HTTP, usado pelas regras do sistema (400, 404, 409...).
class ErroHttp extends Error {
  constructor(status, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes;
  }
}

function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: 'Rota não encontrada.' });
}

// Transforma qualquer erro numa resposta JSON { erro, detalhes? }.
function tratarErros(err, req, res, next) {
  if (err instanceof ErroHttp) {
    const corpo = { erro: err.message };
    if (err.detalhes) corpo.detalhes = err.detalhes;
    return res.status(err.status).json(corpo);
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' });
  }
  if (err.name === 'ValidationError') {
    const detalhes = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ erro: 'Dados inválidos.', detalhes });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ erro: `Valor inválido para "${err.path}".` });
  }
  if (err.code === 11000) {
    const campos = Object.keys(err.keyPattern || {}).join(', ');
    return res.status(409).json({ erro: `Já existe um registro com este valor (${campos}).` });
  }
  const erroDeBanco = ['MongooseServerSelectionError', 'MongoServerSelectionError', 'MongoNetworkError'];
  if (erroDeBanco.includes(err.name)) {
    return res.status(503).json({ erro: 'Banco de dados indisponível.' });
  }
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = { ErroHttp, rotaNaoEncontrada, tratarErros };
