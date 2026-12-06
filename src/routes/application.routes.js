const express = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const { uploadResumeMiddleware } = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  submitApplicationSchema,
  listApplicationsSchema,
  applicationIdParamSchema,
} = require('../validators/application.validator');
const applicationController = require('../controllers/application.controller');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  uploadResumeMiddleware(false),
  validate(submitApplicationSchema),
  applicationController.submitApplication
);
router.get('/', validate(listApplicationsSchema), applicationController.getMyApplications);
router.get(
  '/:id',
  validate(applicationIdParamSchema),
  applicationController.getMyApplicationById
);
router.patch(
  '/:id/withdraw',
  validate(applicationIdParamSchema),
  applicationController.withdrawMyApplication
);

module.exports = router;
