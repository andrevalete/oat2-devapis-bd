const Consulta = require('../models/Consulta');
const Paciente = require('../models/Paciente');
const Profissional = require('../models/Profissional');
const Prontuario = require('../models/Prontuario');
const { ErroHttp } = require('../middlewares/erros');

async function validarVinculos(doc) {
  if (!(await Paciente.exists({ _id: doc.paciente }))) {
    throw new ErroHttp(400, 'Paciente não encontrado.');
  }
  if (!(await Profissional.exists({ _id: doc.profissional }))) {
    throw new ErroHttp(400, 'Profissional não encontrado.');
  }
}

// Paciente ou profissional não podem ter duas consultas ativas (não canceladas)
// na mesma data e hora.
async function semConflitoDeHorario(doc) {
  if (doc.status === 'cancelada') return;
  const conflito = await Consulta.findOne({
    _id: { $ne: doc._id },
    status: { $ne: 'cancelada' },
    dataHora: doc.dataHora,
    $or: [{ paciente: doc.paciente }, { profissional: doc.profissional }],
  });
  if (conflito) {
    const quem = String(conflito.paciente) === String(doc.paciente) ? 'O paciente' : 'O profissional';
    throw new ErroHttp(409, `${quem} já tem uma consulta neste horário.`);
  }
}

module.exports = {
  async criar(doc) {
    await validarVinculos(doc);
    await semConflitoDeHorario(doc);
  },
  async atualizar(doc, original) {
    // Consulta com prontuário fica travada: status, paciente e profissional não mudam.
    if (await Prontuario.exists({ consulta: doc._id })) {
      const mudou = ['status', 'paciente', 'profissional'].some(
        (campo) => String(doc[campo]) !== String(original[campo])
      );
      if (mudou) {
        throw new ErroHttp(
          409,
          'Esta consulta já tem prontuário: status, paciente e profissional não podem mais ser alterados.'
        );
      }
    }
    await validarVinculos(doc);
    await semConflitoDeHorario(doc);
  },
  async excluir(doc) {
    if (await Prontuario.exists({ consulta: doc._id })) {
      throw new ErroHttp(409, 'Não é possível excluir: a consulta possui prontuário.');
    }
  },
};
