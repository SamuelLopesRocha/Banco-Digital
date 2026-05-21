import { InvestimentoService } from '../services/investimento_service.js';

export class InvestimentoController {
  static async listarProdutos(req, res) {
    return res.status(200).json(InvestimentoService.produtos());
  }

  static async aplicar(req, res) {
    try {
      const usuario_id = req.user.usuario_id;
      const { produto_id, valor } = req.body;

      const investimento = await InvestimentoService.aplicar({
        usuario_id,
        produto_id,
        valor
      });

      return res.status(201).json(investimento);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }

  static async listar(req, res) {
    try {
      const usuario_id = req.user.usuario_id;
      const investimentos = await InvestimentoService.listar(usuario_id);

      return res.status(200).json(investimentos);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  static async resgatar(req, res) {
    try {
      const usuario_id = req.user.usuario_id;
      const { id } = req.params;

      const investimento = await InvestimentoService.resgatar({
        usuario_id,
        id
      });

      return res.status(200).json(investimento);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }
}
