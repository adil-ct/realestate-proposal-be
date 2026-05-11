import express from 'express';
const router = express.Router();

import { authorize } from '../../middleware/authorize.js';
import { isPropertyManager } from '../../middleware/isPropertyManager.js';
import {
    getTransactionsList,
    createTransaction,
    updateTransaction
} from './controller.js';

router.use(authorize);
router.get('/:propertyId', getTransactionsList);
router.post('/createTransaction', isPropertyManager, createTransaction);
router.patch('/updateTransaction/:id', isPropertyManager, updateTransaction);


export default router;
