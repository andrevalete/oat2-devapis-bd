const mongoose = require('mongoose');

const STATUS = ['agendada', 'realizada', 'cancelada'];

const schema = new mongoose.Schema(
  {
    paciente: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Paciente',
      required: [true, 'Paciente é obrigatório.'],
      cast: 'ID de paciente inválido.',
    },
    profissional: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Profissional',
      required: [true, 'Profissional é obrigatório.'],
      cast: 'ID de profissional inválido.',
    },
    dataHora: {
      type: Date,
      required: [true, 'Data e hora são obrigatórias.'],
      cast: 'Data e hora inválidas.',
    },
    motivo: { type: String, required: [true, 'Motivo é obrigatório.'], trim: true },
    status: {
      type: String,
      enum: { values: STATUS, message: 'Status deve ser agendada, realizada ou cancelada.' },
      default: 'agendada',
    },
  },
  { timestamps: true, versionKey: false, collection: 'consultas' }
);

schema.index({ paciente: 1, dataHora: 1 });
schema.index({ profissional: 1, dataHora: 1 });

const Consulta = mongoose.models.Consulta || mongoose.model('Consulta', schema);
Consulta.STATUS = STATUS;
module.exports = Consulta;
