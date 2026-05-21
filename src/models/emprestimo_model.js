import mongoose from 'mongoose';

const emprestimoSchema = new mongoose.Schema({
  id_emprestimo: {
    type: Number,
    unique: true
  },

  usuario_id: {
    type: Number,
    required: true,
    index: true
  },

  conta_id: {
    type: Number,
    required: true
  },

  numero_conta: {
    type: String,
    required: true
  },

  objetivo: {
    type: String,
    trim: true,
    default: 'Credito pessoal'
  },

  valor_solicitado: {
    type: Number,
    required: true,
    min: 0
  },

  quantidade_parcelas: {
    type: Number,
    required: true,
    min: 1
  },

  taxa_juros_mensal: {
    type: Number,
    required: true,
    min: 0
  },

  valor_parcela: {
    type: Number,
    required: true,
    min: 0
  },

  valor_total: {
    type: Number,
    required: true,
    min: 0
  },

  saldo_devedor: {
    type: Number,
    required: true,
    min: 0
  },

  parcelas_pagas: {
    type: Number,
    default: 0
  },

  status: {
    type: String,
    enum: ['EM_ANDAMENTO', 'QUITADO', 'EM_ANALISE', 'REPROVADO'],
    default: 'EM_ANDAMENTO'
  },

  data_contratacao: {
    type: Date,
    default: Date.now
  },

  proximo_vencimento: {
    type: Date,
    default: null
  },

  data_quitacao: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  versionKey: false
});

emprestimoSchema.pre('save', async function () {
  if (this.isNew) {
    const ultimo = await mongoose.model('Emprestimo')
      .findOne()
      .sort({ id_emprestimo: -1 });

    this.id_emprestimo = ultimo ? ultimo.id_emprestimo + 1 : 1;
  }
});

emprestimoSchema.index({ usuario_id: 1, status: 1 });

export const Emprestimo = mongoose.model('Emprestimo', emprestimoSchema);
