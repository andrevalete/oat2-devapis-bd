const Prontuario = require('../models/Prontuario');
const Consulta = require('../models/Consulta');
const { ErroHttp } = require('../middlewares/erros');

module.exports = {
  async criar(doc) {
    const consulta = await Consulta.findById(doc.consulta);
    if (!consulta) throw new ErroHttp(400, 'Consulta não encontrada.');
    if (consulta.status === 'cancelada') {
      throw new ErroHttp(409, 'Consulta cancelada não recebe prontuário.');
    }
    if (await Prontuario.exists({ consulta: doc.consulta })) {
      throw new ErroHttp(409, 'Esta consulta já tem prontuário.');
    }
  },
  // Depois de salvar o prontuário, a consulta passa para "realizada".
  async depoisDeCriar(doc) {
    await Consulta.updateOne({ _id: doc.consulta }, { status: 'realizada' });
  },
  async atualizar(doc, original) {
    if (String(doc.consulta) !== String(original.consulta)) {
      throw new ErroHttp(409, 'A consulta de um prontuário não pode ser alterada.');
    }
  },
};
