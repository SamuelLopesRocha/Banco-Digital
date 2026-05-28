import FaturaService from '../services/fatura_service.js';

export class FaturaController {

  static async criar(req, res) {
    try {
      const fatura = await FaturaService.criarFatura({
        ...req.body,
        usuario_id: req.user.usuario_id
      });
      return res.status(201).json(fatura);
    } catch (error) {
      return res.status(400).json({ erro: error.message });
    }
  }

  static async listarPorCartao(req, res) {
    try {
      const { cartao_id } = req.params;
      const faturas = await FaturaService.listarPorCartao(
        cartao_id,
        req.user.usuario_id
      );
      return res.json(faturas);
    } catch (error) {
      return res.status(400).json({ erro: error.message });
    }
  }

  static async buscarPorId(req, res) {
    try {
      const { id } = req.params;
      const fatura = await FaturaService.buscarPorId(
        id,
        req.user.usuario_id
      );
      return res.json(fatura);
    } catch (error) {
      return res.status(404).json({ erro: error.message });
    }
  }

  static async fechar(req, res) {
    try {
      const { id } = req.params;
      const fatura = await FaturaService.fecharFatura(
        id,
        req.user.usuario_id
      );
      return res.json(fatura);
    } catch (error) {
      return res.status(400).json({ erro: error.message });
    }
  }

  static async pagar(req, res) {
    try {
      const { id } = req.params;
      const fatura = await FaturaService.pagarFatura(
        id,
        req.user.usuario_id
      );
      return res.json(fatura);
    } catch (error) {
      return res.status(400).json({ erro: error.message });
    }
  }

}
