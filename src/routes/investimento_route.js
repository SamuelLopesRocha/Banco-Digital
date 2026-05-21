import express from 'express';
import { InvestimentoController } from '../controllers/investimento_controller.js';
import { authMiddleware } from '../middlewares/auth_middleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/produtos', InvestimentoController.listarProdutos);
router.post('/', InvestimentoController.aplicar);
router.get('/', InvestimentoController.listar);
router.patch('/:id/resgatar', InvestimentoController.resgatar);

export default router;
