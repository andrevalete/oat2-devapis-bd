// Monta o Express. Local: iniciar.js chama app.listen. Vercel: usa este arquivo direto.
const path = require('path');
const express = require('express');
const cors = require('cors');

const { conectar } = require('./config/banco');
const { ErroHttp, rotaNaoEncontrada, tratarErros } = require('./middlewares/erros');
const rotas = require('./routes');
const openapi = require('./docs/openapi');

const app = express();

app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Rotas que não dependem do banco
app.get('/api', (req, res) => {
  res.json({
    sistema: 'Controle de Consultas Médicas',
    documentacao: '/docs.html',
    recursos: ['/api/pacientes', '/api/profissionais', '/api/consultas', '/api/prontuarios'],
  });
});
app.get('/api/openapi.json', (req, res) => res.json(openapi));

// Garante a conexão com o banco antes de qualquer rota do CRUD
app.use('/api', async (req, res, next) => {
  try {
    await conectar();
    next();
  } catch (erro) {
    console.error('Falha ao conectar no MongoDB:', erro.message);
    next(new ErroHttp(503, 'Banco de dados indisponível. Confira a variável MONGODB_URI e o acesso de rede no Atlas.'));
  }
});

app.use('/api', rotas);
app.use('/api', rotaNaoEncontrada);

// Front-end e Swagger (pasta public)
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(tratarErros);

module.exports = app;
