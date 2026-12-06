const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const applicationService = require('../services/application.service');

const submitApplication = asyncHandler(async (req, res) => {
  const application = await applicationService.submitApplication(req.user, req.body, req.file);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Application submitted successfully',
    data: { application },
  });
});

const getMyApplications = asyncHandler(async (req, res) => {
  const { applications, meta } = await applicationService.getCandidateApplications(
    req.user._id,
    req.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Applications fetched successfully',
    data: { applications },
    meta,
  });
});

const getMyApplicationById = asyncHandler(async (req, res) => {
  const application = await applicationService.getCandidateApplicationById(
    req.user._id,
    req.params.id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application fetched successfully',
    data: { application },
  });
});

const withdrawMyApplication = asyncHandler(async (req, res) => {
  const application = await applicationService.withdrawCandidateApplication(
    req.user._id,
    req.params.id
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application withdrawn successfully',
    data: { application },
  });
});

module.exports = {
  submitApplication,
  getMyApplications,
  getMyApplicationById,
  withdrawMyApplication,
};
