import { z } from 'zod';

// Treat '' and null as "not provided".
export const emptyToUndefined = (value) => (value === '' || value === null ? undefined : value);
export const optional = (schema) => z.preprocess(emptyToUndefined, schema.optional());

export const idParamSchema = z.object({
  id: z.coerce.number({ invalid_type_error: 'Invalid id' }).int().positive('Invalid id'),
});
