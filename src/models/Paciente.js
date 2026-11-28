const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    nome: {
      type: String,
      required: [true, 'Nome é obrigatório.'],
      trim: true,
      maxlength: [120, 'Nome deve ter até 120 caracteres.'],
    },
    cpf: {
      type: String,
      required: [true, 'CPF é obrigatório.'],
      set: (v) => (v == null ? v : String(v).replace(/\D/g, '')), // guarda só os números
      match: [/^\d{11}$/, 'CPF deve ter 11 números.'],
      unique: true,
    },
    dataNascimento: {
      type: Date,
      required: [true, 'Data de nascimento é obrigatória.'],
      cast: 'Data de nascimento inválida.',
      validate: {
        validator: (v) => v <= new Date(),
        message: 'Data de nascimento não pode ser no futuro.',
      },
    },
    telefone: { type: String, required: [true, 'Telefone é obrigatório.'], trim: true },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'E-mail inválido.'],
    },
    endereco: { type: String, trim: true },
  },
  { timestamps: true, versionKey: false, collection: 'pacientes' }
);

module.exports = mongoose.models.Paciente || mongoose.model('Paciente', schema);
