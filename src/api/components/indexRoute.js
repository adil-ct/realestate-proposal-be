import express from 'express';
import proposalsRouter from './proposals/route.js';
import transactionRouter from './transactions/route.js'
const router = express.Router();

router.use('/proposals', proposalsRouter);
router.use('/transactions', transactionRouter);

export default router;
