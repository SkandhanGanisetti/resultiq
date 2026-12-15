import { AppError } from '../utils/AppError.js';

// Usage: validate(schema)            -> checks req.body
//        validate(schema, 'query')   -> checks req.query
//        validate(schema, 'params')  -> checks req.params
export const validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError('Validation failed', 400, errors));
    }
    req[source] = result.data;
    next();
  };
