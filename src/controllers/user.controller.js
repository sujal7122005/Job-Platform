const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const userService = require('../services/user.service');
const { fetchResumeStream } = require('../services/storage.service');

const uploadResume = asyncHandler(async (req, res) => {
  const resume = await userService.uploadCandidateResume(req.user._id, req.file);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Resume uploaded successfully',
    data: { resume },
  });
});

const getResume = asyncHandler(async (req, res) => {
  const resume = await userService.getCandidateResume(req.user._id);

  if (req.query.download === 'true') {
    const { stream, contentType, contentLength } = await fetchResumeStream(
      resume.url,
      resume.publicId
    );
    const safeFilename = (resume.originalName || 'resume.pdf').replace(/["\\\r\n]/g, '_');

    res.status(200);
    res.setHeader('Content-Type', resume.mimeType || contentType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(safeFilename)}`
    );
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    stream.on('error', (err) => {
      if (!res.headersSent) {
        res.status(502).json({ success: false, message: 'Failed to stream resume' });
      } else {
        res.destroy(err);
      }
    });

    return stream.pipe(res);
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Resume fetched successfully',
    data: { resume },
  });
});

module.exports = { uploadResume, getResume };
