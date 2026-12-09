const router = require('express').Router();
const controller = require('../controllers/preinscripcionesController');
const { preinscriptionLimiter } = require('../middleware/rateLimits');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.post('/', preinscriptionLimiter, controller.create);
// Solo el administrador ve las preinscripciones pendientes (para precargar un alumno nuevo).
router.get('/', authenticate, authorizeRoles('ADMINISTRADOR'), controller.listPendientes);

module.exports = router;
