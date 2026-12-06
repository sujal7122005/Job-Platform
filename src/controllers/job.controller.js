const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const jobService = require('../services/job.service');

const getJobs = asyncHandler(async (req, res) => {
  const { jobs, meta } = await jobService.listActiveJobs(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Jobs fetched successfully',
    data: { jobs },
    meta,
  });
});

const getJobById = asyncHandler(async (req, res) => {
  const job = await jobService.getActiveJobById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Job fetched successfully',
    data: { job },
  });
});

module.exports = { getJobs, getJobById };
