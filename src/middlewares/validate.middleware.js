const ApiError = require('../utils/ApiError');

/**
 * Validates req.body, req.params, and req.query against optional Zod schemas.
 * Replaces validated request segments with parsed/coerced data.
 * @param {{ body?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny }} schemas
 * @returns {import('express').RequestHandler}
 */
function validate(schemas) {
  return (req, _res, next) => {
    const errors = [];

    for (const target of ['params', 'query', 'body']) {
      const schema = schemas[target];
      if (!schema) continue;

      const result = schema.safeParse(req[target]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            field: issue.path.length > 0 ? issue.path.join('.') : target,
            message: issue.message,
          });
        }
        continue;
      }

      req[target] = result.data;
    }

    if (errors.length > 0) {
      return next(new ApiError(400, 'Validation failed', errors));
    }

    return next();
  };
}

module.exports = validate;
