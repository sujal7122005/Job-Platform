const { z } = require('zod');
const { JOB_TYPES } = require('../models/Job');
const { objectIdSchema, paginationQuerySchema } = require('./common.validator');

const listJobsSchema = {
  query: z.object({
    search: z.string().trim().max(100).optional(),
    location: z.string().trim().max(100).optional(),
    jobType: z.enum(JOB_TYPES).optional(),
    ...paginationQuerySchema,
  }),
};

const jobIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

module.exports = { listJobsSchema, jobIdParamSchema };
