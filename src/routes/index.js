const { Router } = require('express');
const controllers = require('../controllers');

function rotasDe(c) {
  const rotas = Router();
  rotas.route('/').get(c.listar).post(c.criar);
  rotas.route('/:id').get(c.buscar).put(c.atualizar).delete(c.excluir);
  return rotas;
}

const rotas = Router();
rotas.use('/pacientes', rotasDe(controllers.pacientes));
rotas.use('/profissionais', rotasDe(controllers.profissionais));
rotas.use('/consultas', rotasDe(controllers.consultas));
rotas.use('/prontuarios', rotasDe(controllers.prontuarios));

module.exports = rotas;
