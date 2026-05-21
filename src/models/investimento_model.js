import mongoose from 'mongoose';

const investimentoSchema = new mongoose.Schema({
  id_investimento: {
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

  produto_id: {
    type: String,
    required: true
  },

  produto_nome: {
    type: String,
    required: true
  },

  tipo: {
    type: String,
    enum: ['RENDA_FIXA', 'TESOURO', 'FUNDO'],
    required: true
  },

  risco: {
    type: String,
    enum: ['BAIXO', 'MODERADO'],
    required: true
  },

  liquidez: {
    type: String,
    required: true
  },

  rendimento_anual: {
    type: Number,
    required: true,
    min: 0
  },

  valor_aplicado: {
    type: Number,
    required: true,
    min: 0
  },

  status: {
    type: String,
    enum: ['ATIVO', 'RESGATADO'],
    default: 'ATIVO'
  },

  data_aplicacao: {
    type: Date,
    default: Date.now
  },

  data_resgate: {
    type: Date,
    default: null
  },

  valor_resgate: {
    type: Number,
    default: null
  }
}, {
  timestamps: true,
  versionKey: false
});

investimentoSchema.pre('save', async function () {
  if (this.isNew) {
    const ultimo = await mongoose.model('Investimento')
      .findOne()
      .sort({ id_investimento: -1 });

    this.id_investimento = ultimo ? ultimo.id_investimento + 1 : 1;
  }
});

investimentoSchema.index({ usuario_id: 1, status: 1 });

export const Investimento = mongoose.model('Investimento', investimentoSchema);
