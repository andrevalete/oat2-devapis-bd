const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    consulta: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Consulta',
      required: [true, 'Consulta é obrigatória.'],
      cast: 'ID de consulta inválido.',
      unique: true, // um prontuário por consulta
    },
    diagnostico: { type: String, required: [true, 'Diagnóstico é obrigatório.'], trim: true },
    prescricao: { type: String, trim: true },
    observacoes: { type: String, trim: true },
  },
  { timestamps: true, versionKey: false, collection: 'prontuarios' }
);

module.exports = mongoose.models.Prontuario || mongoose.model('Prontuario', schema);
