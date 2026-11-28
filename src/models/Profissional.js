const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'Nome é obrigatório.'],
      trim: true,
      maxlength: [120, 'Nome deve ter até 120 caracteres.'],
    },
    especialidade: { type: String, required: [true, 'Especialidade é obrigatória.'], trim: true },
    registro: { type: String, required: [true, 'Registro profissional é obrigatório.'], trim: true, unique: true },
    telefone: { type: String, trim: true },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'E-mail inválido.'],
    },
  },
  { timestamps: true, versionKey: false, collection: 'profissionais' }
);

module.exports = mongoose.models.Profissional || mongoose.model('Profissional', schema);
