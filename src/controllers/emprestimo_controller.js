import { EmprestimoService } from '../services/emprestimo_service.js';

export class EmprestimoController {
  static async simular(req, res) {
    try {
      const usuario_id = req.user.usuario_id;
      const { valor, quantidade_parcelas } = req.body;

      const simulacao = await EmprestimoService.simular({
        usuario_id,
        valor,
        quantidade_parcelas
      });

      return res.status(200).json(simulacao);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }

  static async contratar(req, res) {
    try {
      const usuario_id = req.user.usuario_id;
      const { valor, quantidade_parcelas, objetivo } = req.body;

      const emprestimo = await EmprestimoService.contratar({
        usuario_id,
        valor,
        quantidade_parcelas,
        objetivo
      });

      return res.status(201).json(emprestimo);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }

  static async listar(req, res) {
    try {
      const usuario_id = req.user.usuario_id;
      const emprestimos = await EmprestimoService.listar(usuario_id);

      return res.status(200).json(emprestimos);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  static async pagarParcela(req, res) {
    try {
      const usuario_id = req.user.usuario_id;
      const { id } = req.params;

      const emprestimo = await EmprestimoService.pagarParcela({
        usuario_id,
        id
      });

      return res.status(200).json(emprestimo);
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }
}
