const { criarCrud, idValido } = require('./crud');
const { ErroHttp } = require('../middlewares/erros');

const Paciente = require('../models/Paciente');
const Profissional = require('../models/Profissional');
const Consulta = require('../models/Consulta');
const Prontuario = require('../models/Prontuario');

const regrasPaciente = require('../regras/paciente');
const regrasProfissional = require('../regras/profissional');
const regrasConsulta = require('../regras/consulta');
const regrasProntuario = require('../regras/prontuario');

const texto = (v) => (typeof v === 'string' ? v.trim() : '');
const contem = (v) => new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

function filtroId(query, nome) {
  const valor = texto(query[nome]);
  if (!valor) return undefined;
  if (!idValido(valor)) throw new ErroHttp(400, `ID inválido no filtro "${nome}".`);
  return valor;
}

const pacientes = criarCrud({
  Model: Paciente,
  naoEncontrado: 'Paciente não encontrado.',
  campos: ['nome', 'cpf', 'dataNascimento', 'telefone', 'email', 'endereco'],
  ordem: { nome: 1 },
  regras: regrasPaciente,
  filtros(q) {
    const filtro = {};
    if (texto(q.nome)) filtro.nome = contem(texto(q.nome));
    const cpf = texto(q.cpf).replace(/\D/g, '');
    if (cpf) filtro.cpf = cpf;
    return filtro;
  },
});

const profissionais = criarCrud({
  Model: Profissional,
  naoEncontrado: 'Profissional não encontrado.',
  campos: ['nome', 'especialidade', 'registro', 'telefone', 'email'],
  ordem: { nome: 1 },
  regras: regrasProfissional,
  filtros(q) {
    const filtro = {};
    if (texto(q.nome)) filtro.nome = contem(texto(q.nome));
    if (texto(q.especialidade)) filtro.especialidade = contem(texto(q.especialidade));
    return filtro;
  },
});

const consultas = criarCrud({
  Model: Consulta,
  naoEncontrado: 'Consulta não encontrada.',
  campos: ['paciente', 'profissional', 'dataHora', 'motivo', 'status'],
  popular: [
    { path: 'paciente', select: 'nome cpf' },
    { path: 'profissional', select: 'nome especialidade' },
  ],
  ordem: { dataHora: 1 },
  regras: regrasConsulta,
  filtros(q) {
    const filtro = {};
    const status = texto(q.status);
    if (status) {
      if (!Consulta.STATUS.includes(status)) {
        throw new ErroHttp(400, `Filtro "status" deve ser: ${Consulta.STATUS.join(', ')}.`);
      }
      filtro.status = status;
    }
    const paciente = filtroId(q, 'paciente');
    if (paciente) filtro.paciente = paciente;
    const profissional = filtroId(q, 'profissional');
    if (profissional) filtro.profissional = profissional;
    return filtro;
  },
});

const prontuarios = criarCrud({
  Model: Prontuario,
  naoEncontrado: 'Prontuário não encontrado.',
  campos: ['consulta', 'diagnostico', 'prescricao', 'observacoes'],
  popular: [
    {
      path: 'consulta',
      populate: [
        { path: 'paciente', select: 'nome cpf' },
        { path: 'profissional', select: 'nome especialidade' },
      ],
    },
  ],
  ordem: { createdAt: -1 },
  regras: regrasProntuario,
  filtros(q) {
    const filtro = {};
    const consulta = filtroId(q, 'consulta');
    if (consulta) filtro.consulta = consulta;
    return filtro;
  },
});

module.exports = { pacientes, profissionais, consultas, prontuarios };
