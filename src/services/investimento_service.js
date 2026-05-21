import mongoose from 'mongoose';
import { Conta } from '../models/conta_model.js';
import { Investimento } from '../models/investimento_model.js';
import { Transacao } from '../models/transacao_model.js';

const PRODUTOS = [
  {
    produto_id: 'cdb-atlas',
    produto_nome: 'CDB Atlas 110%',
    tipo: 'RENDA_FIXA',
    descricao: 'Renda fixa com liquidez diaria para reserva de curto prazo.',
    rendimento_anual: 0.128,
    risco: 'BAIXO',
    liquidez: 'DIARIA',
    minimo: 50
  },
  {
    produto_id: 'tesouro-atlas',
    produto_nome: 'Tesouro Atlas',
    tipo: 'TESOURO',
    descricao: 'Titulo conservador para objetivos de medio prazo.',
    rendimento_anual: 0.115,
    risco: 'BAIXO',
    liquidez: 'D+1',
    minimo: 30
  },
  {
    produto_id: 'fundo-plus',
    produto_nome: 'Fundo Plus',
    tipo: 'FUNDO',
    descricao: 'Carteira diversificada com maior potencial de retorno.',
    rendimento_anual: 0.15,
    risco: 'MODERADO',
    liquidez: 'D+3',
    minimo: 100
  }
];

export class InvestimentoService {
  static produtos() {
    return PRODUTOS;
  }

  static buscarProduto(produto_id) {
    const produto = PRODUTOS.find((item) => item.produto_id === produto_id);

    if (!produto) {
      throw new Error('Produto de investimento nao encontrado');
    }

    return produto;
  }

  static normalizarValor(valor) {
    const valorNumerico = Number(valor);

    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      throw new Error('Valor invalido');
    }

    return Math.round(valorNumerico * 100) / 100;
  }

  static calcularValorAtual(investimento, dataReferencia = new Date()) {
    const inicio = new Date(investimento.data_aplicacao);
    const diffMs = dataReferencia.getTime() - inicio.getTime();
    const dias = Math.max(1, Math.floor(diffMs / 86400000));
    const rendimento = Math.pow(1 + Number(investimento.rendimento_anual || 0), dias / 365);
    return Math.round(Number(investimento.valor_aplicado || 0) * rendimento * 100) / 100;
  }

  static serializar(investimento) {
    const obj = investimento.toObject ? investimento.toObject() : investimento;
    const valorAtual = obj.status === 'ATIVO'
      ? this.calcularValorAtual(obj)
      : Number(obj.valor_resgate || obj.valor_aplicado || 0);

    return {
      ...obj,
      valor_atual: valorAtual,
      rendimento_atual: Math.round((valorAtual - Number(obj.valor_aplicado || 0)) * 100) / 100
    };
  }

  static async aplicar({ usuario_id, produto_id, valor }) {
    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      const usuarioId = Number(usuario_id);
      const produto = this.buscarProduto(produto_id);
      const valorAplicado = this.normalizarValor(valor);

      if (valorAplicado < produto.minimo) {
        throw new Error(`Aplicacao minima: R$ ${produto.minimo}`);
      }

      const conta = await Conta.findOne({ usuario_id: usuarioId }).session(session);

      if (!conta) {
        throw new Error('Conta nao encontrada');
      }

      if (conta.saldo < valorAplicado) {
        throw new Error('Saldo insuficiente para aplicar');
      }

      const saldoAntes = conta.saldo;
      conta.saldo = Math.round((conta.saldo - valorAplicado) * 100) / 100;
      conta.ultima_movimentacao = new Date();
      const saldoDepois = conta.saldo;
      await conta.save({ session });

      const investimentoCriado = await Investimento.create([{
        usuario_id: usuarioId,
        conta_id: conta.id_conta,
        numero_conta: conta.numero_conta,
        produto_id: produto.produto_id,
        produto_nome: produto.produto_nome,
        tipo: produto.tipo,
        risco: produto.risco,
        liquidez: produto.liquidez,
        rendimento_anual: produto.rendimento_anual,
        valor_aplicado: valorAplicado,
        status: 'ATIVO',
        data_aplicacao: new Date()
      }], { session });

      await Transacao.create([{
        usuario_id: usuarioId,
        conta_origem: conta.numero_conta,
        conta_destino: 'CARTEIRA_INVESTIMENTOS',
        tipo: 'INVESTIMENTO_APLICACAO',
        valor: valorAplicado,
        saldo_antes: saldoAntes,
        saldo_depois: saldoDepois,
        descricao: `Aplicacao em ${produto.produto_nome}`,
        status: 'CONCLUIDA'
      }], { session });

      await session.commitTransaction();

      return this.serializar(investimentoCriado[0]);
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  static async listar(usuario_id) {
    const investimentos = await Investimento.find({ usuario_id: Number(usuario_id) }).sort({ createdAt: -1 });
    return investimentos.map((item) => this.serializar(item));
  }

  static async resgatar({ usuario_id, id }) {
    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      const usuarioId = Number(usuario_id);
      const investimento = await Investimento.findOne({
        usuario_id: usuarioId,
        id_investimento: Number(id)
      }).session(session);

      if (!investimento) {
        throw new Error('Investimento nao encontrado');
      }

      if (investimento.status !== 'ATIVO') {
        throw new Error('Investimento ja resgatado');
      }

      const conta = await Conta.findOne({ usuario_id: usuarioId }).session(session);

      if (!conta) {
        throw new Error('Conta nao encontrada');
      }

      const valorResgate = this.calcularValorAtual(investimento);
      const saldoAntes = conta.saldo;
      conta.saldo = Math.round((conta.saldo + valorResgate) * 100) / 100;
      conta.ultima_movimentacao = new Date();
      const saldoDepois = conta.saldo;
      await conta.save({ session });

      investimento.status = 'RESGATADO';
      investimento.data_resgate = new Date();
      investimento.valor_resgate = valorResgate;
      await investimento.save({ session });

      await Transacao.create([{
        usuario_id: usuarioId,
        conta_origem: 'CARTEIRA_INVESTIMENTOS',
        conta_destino: conta.numero_conta,
        tipo: 'INVESTIMENTO_RESGATE',
        valor: valorResgate,
        saldo_antes: saldoAntes,
        saldo_depois: saldoDepois,
        descricao: `Resgate de ${investimento.produto_nome}`,
        status: 'CONCLUIDA'
      }], { session });

      await session.commitTransaction();

      return this.serializar(investimento);
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}
