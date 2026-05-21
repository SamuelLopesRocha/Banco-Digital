import mongoose from 'mongoose';
import { Conta } from '../models/conta_model.js';
import { Emprestimo } from '../models/emprestimo_model.js';
import { Transacao } from '../models/transacao_model.js';

export class EmprestimoService {
  static normalizarValor(valor) {
    const valorNumerico = Number(valor);

    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      throw new Error('Valor invalido');
    }

    return Math.round(valorNumerico * 100) / 100;
  }

  static normalizarParcelas(parcelas) {
    const parcelasNumerico = Number(parcelas);

    if (!Number.isInteger(parcelasNumerico) || parcelasNumerico < 1 || parcelasNumerico > 36) {
      throw new Error('Quantidade de parcelas deve ficar entre 1 e 36');
    }

    return parcelasNumerico;
  }

  static calcularTaxa(parcelas) {
    if (parcelas <= 12) return 0.019;
    if (parcelas <= 24) return 0.024;
    return 0.029;
  }

  static calcularParcela(valor, parcelas, taxa) {
    if (taxa === 0) return Math.round((valor / parcelas) * 100) / 100;

    const fator = Math.pow(1 + taxa, parcelas);
    return Math.round(((valor * taxa * fator) / (fator - 1)) * 100) / 100;
  }

  static calcularLimite(conta) {
    const saldo = Number(conta.saldo || 0);
    return Math.round(Math.min(50000, Math.max(3000, saldo * 4 + 3000)) * 100) / 100;
  }

  static proximoVencimento() {
    const data = new Date();
    data.setMonth(data.getMonth() + 1);
    return data;
  }

  static async simular({ usuario_id, valor, quantidade_parcelas }) {
    const valorSolicitado = this.normalizarValor(valor);
    const parcelas = this.normalizarParcelas(quantidade_parcelas);

    const conta = await Conta.findOne({ usuario_id: Number(usuario_id) });

    if (!conta) {
      throw new Error('Conta nao encontrada');
    }

    const taxa = this.calcularTaxa(parcelas);
    const valorParcela = this.calcularParcela(valorSolicitado, parcelas, taxa);
    const valorTotal = Math.round((valorParcela * parcelas) * 100) / 100;
    const limiteAprovado = this.calcularLimite(conta);
    const aprovado = valorSolicitado <= limiteAprovado;

    return {
      valor_solicitado: valorSolicitado,
      quantidade_parcelas: parcelas,
      taxa_juros_mensal: taxa,
      valor_parcela: valorParcela,
      valor_total: valorTotal,
      custo_credito: Math.round((valorTotal - valorSolicitado) * 100) / 100,
      limite_aprovado: limiteAprovado,
      aprovado,
      status_estimado: aprovado ? 'APROVADO' : 'EM_ANALISE'
    };
  }

  static async contratar({ usuario_id, valor, quantidade_parcelas, objetivo }) {
    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      const usuarioId = Number(usuario_id);
      const simulacao = await this.simular({ usuario_id: usuarioId, valor, quantidade_parcelas });

      if (!simulacao.aprovado) {
        throw new Error('Valor solicitado ultrapassa o limite aprovado');
      }

      const conta = await Conta.findOne({ usuario_id: usuarioId }).session(session);

      if (!conta) {
        throw new Error('Conta nao encontrada');
      }

      const emprestimoCriado = await Emprestimo.create([{
        usuario_id: usuarioId,
        conta_id: conta.id_conta,
        numero_conta: conta.numero_conta,
        objetivo: objetivo || 'Credito pessoal',
        valor_solicitado: simulacao.valor_solicitado,
        quantidade_parcelas: simulacao.quantidade_parcelas,
        taxa_juros_mensal: simulacao.taxa_juros_mensal,
        valor_parcela: simulacao.valor_parcela,
        valor_total: simulacao.valor_total,
        saldo_devedor: simulacao.valor_total,
        parcelas_pagas: 0,
        status: 'EM_ANDAMENTO',
        data_contratacao: new Date(),
        proximo_vencimento: this.proximoVencimento()
      }], { session });

      const saldoAntes = conta.saldo;
      conta.saldo = Math.round((conta.saldo + simulacao.valor_solicitado) * 100) / 100;
      conta.ultima_movimentacao = new Date();
      const saldoDepois = conta.saldo;
      await conta.save({ session });

      await Transacao.create([{
        usuario_id: usuarioId,
        conta_origem: 'ATLASBANK',
        conta_destino: conta.numero_conta,
        tipo: 'EMPRESTIMO_CREDITO',
        valor: simulacao.valor_solicitado,
        saldo_antes: saldoAntes,
        saldo_depois: saldoDepois,
        descricao: `Credito de emprestimo - ${objetivo || 'Credito pessoal'}`,
        status: 'CONCLUIDA'
      }], { session });

      await session.commitTransaction();

      return emprestimoCriado[0];
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  static async listar(usuario_id) {
    return Emprestimo.find({ usuario_id: Number(usuario_id) }).sort({ createdAt: -1 });
  }

  static async pagarParcela({ usuario_id, id }) {
    const session = await mongoose.startSession();

    try {
      session.startTransaction();

      const usuarioId = Number(usuario_id);
      const emprestimo = await Emprestimo.findOne({
        usuario_id: usuarioId,
        id_emprestimo: Number(id)
      }).session(session);

      if (!emprestimo) {
        throw new Error('Emprestimo nao encontrado');
      }

      if (emprestimo.status !== 'EM_ANDAMENTO') {
        throw new Error('Apenas emprestimos em andamento podem receber pagamento');
      }

      const conta = await Conta.findOne({ usuario_id: usuarioId }).session(session);

      if (!conta) {
        throw new Error('Conta nao encontrada');
      }

      const valorPagamento = Math.round(Math.min(emprestimo.valor_parcela, emprestimo.saldo_devedor) * 100) / 100;

      if (conta.saldo < valorPagamento) {
        throw new Error('Saldo insuficiente para pagar a parcela');
      }

      const saldoAntes = conta.saldo;
      conta.saldo = Math.round((conta.saldo - valorPagamento) * 100) / 100;
      conta.ultima_movimentacao = new Date();
      const saldoDepois = conta.saldo;
      await conta.save({ session });

      emprestimo.parcelas_pagas += 1;
      emprestimo.saldo_devedor = Math.round(Math.max(0, emprestimo.saldo_devedor - valorPagamento) * 100) / 100;

      if (emprestimo.saldo_devedor <= 0 || emprestimo.parcelas_pagas >= emprestimo.quantidade_parcelas) {
        emprestimo.status = 'QUITADO';
        emprestimo.saldo_devedor = 0;
        emprestimo.data_quitacao = new Date();
        emprestimo.proximo_vencimento = null;
      } else {
        emprestimo.proximo_vencimento = this.proximoVencimento();
      }

      await emprestimo.save({ session });

      await Transacao.create([{
        usuario_id: usuarioId,
        conta_origem: conta.numero_conta,
        conta_destino: 'ATLASBANK',
        tipo: 'EMPRESTIMO_PAGAMENTO',
        valor: valorPagamento,
        saldo_antes: saldoAntes,
        saldo_depois: saldoDepois,
        descricao: `Pagamento de parcela do emprestimo #${emprestimo.id_emprestimo}`,
        status: 'CONCLUIDA'
      }], { session });

      await session.commitTransaction();

      return emprestimo;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}
