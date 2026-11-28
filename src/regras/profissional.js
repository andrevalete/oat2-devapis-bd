const Profissional = require('../models/Profissional');
const Consulta = require('../models/Consulta');
const { ErroHttp } = require('../middlewares/erros');

async function registroLivre(doc) {
  if (await Profissional.exists({ registro: doc.registro, _id: { $ne: doc._id } })) {
    throw new ErroHttp(409, 'Já existe um profissional com este registro.');
  }
}

module.exports = {
  async criar(doc) {
    await registroLivre(doc);
  },
  async atualizar(doc, original) {
    if (doc.registro !== original.registro) await registroLivre(doc);
  },
  async excluir(doc) {
    if (await Consulta.exists({ profissional: doc._id })) {
      throw new ErroHttp(409, 'Não é possível excluir: o profissional possui consultas.');
    }
  },
};
