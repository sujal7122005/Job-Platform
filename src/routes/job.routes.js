const express = require('express');
const validate = require('../middlewares/validate.middleware');
const { listJobsSchema, jobIdParamSchema } = require('../validators/job.validator');
const jobController = require('../controllers/job.controller');

const router = express.Router();

router.get('/', validate(listJobsSchema), jobController.getJobs);
router.get('/:id', validate(jobIdParamSchema), jobController.getJobById);

module.exports = router;
