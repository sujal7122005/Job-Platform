const { Job } = require('../models/Job');
const ApiError = require('../utils/ApiError');

/**
 * Escapes special RegExp characters in user search strings.
 * @param {string} value
 * @returns {string}
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Lists active jobs with optional search, location, jobType filters, and pagination.
 * @param {{ search?: string, location?: string, jobType?: string, page: number, limit: number }} filters
 */
async function listActiveJobs({ search, location, jobType, page, limit }) {
  const query = { isActive: true };

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ title: pattern }, { company: pattern }, { description: pattern }];
  }

  if (location) {
    query.location = new RegExp(escapeRegex(location), 'i');
  }

  if (jobType) {
    query.jobType = jobType;
  }

  const skip = (page - 1) * limit;

  const [jobs, total] = await Promise.all([
    Job.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Job.countDocuments(query),
  ]);

  return {
    jobs,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Retrieves a single active job by ID.
 * @param {string} jobId
 */
async function getActiveJobById(jobId) {
  const job = await Job.findOne({ _id: jobId, isActive: true });
  if (!job) {
    throw new ApiError(404, 'Job listing not found');
  }
  return job;
}

module.exports = { listActiveJobs, getActiveJobById };
