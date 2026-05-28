import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema({
  usuario_id: { type: Number, unique: true },
  nome_completo: { type: String, required: true, trim: true },
  cpf: { type: String, required: true, unique: true, trim: true },
  data_nascimento: { type: Date, required: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  senha: { type: String, required: true },
  telefone: { type: String, required: true, trim: true },
  cidade: { type: String, required: true, trim: true },
  estado: { type: String, required: true, trim: true, uppercase: true },
  cep: { type: String, required: true, trim: true },
  numero: { type: String, required: true, trim: true },
  complemento: { type: String, trim: true, default: null },
  
  status_conta: {
    type: String,
    enum: ['ATIVA', 'INATIVA', 'BLOQUEADA', 'EXCLUIDA'],
    default: 'INATIVA'
  },
  email_verificado: { type: Boolean, default: false },
  codigo_verificacao: { type: String, default: null },
  codigo_expira: { type: Date, default: null },

  // 🔥 FLAG 2: Controla se o RPA já mandou o e-mail de Boas Vindas (Conta)
  email_enviado: { type: Boolean, default: false }

}, {
  timestamps: true,
  versionKey: false
});

usuarioSchema.pre('save', async function () {
  if (this.isNew && !this.usuario_id) {
    const ultimo = await mongoose.model('Usuario').findOne().sort({ usuario_id: -1 });
    this.usuario_id = ultimo ? ultimo.usuario_id + 1 : 1;
  }
});

export const Usuario = mongoose.model('Usuario', usuarioSchema);
