const Paciente = require('../models/Paciente');
const Consulta = require('../models/Consulta');
const { ErroHttp } = require('../middlewares/erros');

async function cpfLivre(doc) {
  if (await Paciente.exists({ cpf: doc.cpf, _id: { $ne: doc._id } })) {
    throw new ErroHttp(409, 'Já existe um paciente com este CPF.');
  }
}

module.exports = {
  async criar(doc) {
    await cpfLivre(doc);
  },
  async atualizar(doc, original) {
    if (doc.cpf !== original.cpf) await cpfLivre(doc);
  },
  async excluir(doc) {
    if (await Consulta.exists({ paciente: doc._id })) {
      throw new ErroHttp(409, 'Não é possível excluir: o paciente possui consultas.');
    }
  },
};
