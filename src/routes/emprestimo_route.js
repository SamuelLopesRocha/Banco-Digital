import express from 'express';
import { EmprestimoController } from '../controllers/emprestimo_controller.js';
import { authMiddleware } from '../middlewares/auth_middleware.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/simular', EmprestimoController.simular);
router.post('/', EmprestimoController.contratar);
router.get('/', EmprestimoController.listar);
router.patch('/:id/pagar-parcela', EmprestimoController.pagarParcela);

export default router;
