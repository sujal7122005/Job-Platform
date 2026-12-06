const { z } = require('zod');
const { objectIdSchema, paginationQuerySchema } = require('./common.validator');

const submitApplicationSchema = {
  body: z.object({
    jobId: objectIdSchema,
    coverLetter: z
      .string()
      .trim()
      .max(2000, 'Cover letter cannot exceed 2000 characters')
      .optional(),
  }),
};

const listApplicationsSchema = {
  query: z.object({
    ...paginationQuerySchema,
  }),
};

const applicationIdParamSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

module.exports = {
  submitApplicationSchema,
  listApplicationsSchema,
  applicationIdParamSchema,
};
