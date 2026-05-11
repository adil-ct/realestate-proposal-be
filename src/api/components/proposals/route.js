import express from 'express';

import { authorize } from '../../middleware/authorize.js';
import { isPropertyManager } from '../../middleware/isPropertyManager.js';
import {
  getProposalsList,
  createProposal,
  updateProposal,
  proposalDetails,
  proposalVote,
  uploadFiles,
  propertyProposalData,
  approveProposal,
} from './controller.js';
import { UploadS3 } from '../../helpers/s3.js';
import config from '../../config/config.js';

const router = express.Router();
const uploadS3 = UploadS3({
  bucketName: await config.proposalBucket,
});
/* Proposal Routes */
router.use(authorize);
router.patch('/approveProposals/:id', approveProposal);
router.get('/proposals', getProposalsList);
router.get('/details/:id', proposalDetails);
router.post('/vote/:id', proposalVote);
router.get('/property-proposals/:id', propertyProposalData);
router.post('/createProposal', createProposal);
router.patch('/updateProposal/:id', updateProposal);
// router.use(isPropertyManager);
router.post(
  '/file.upload',
  uploadS3.fields([{ name: 'documents' }]),
  uploadFiles
);

export default router;
