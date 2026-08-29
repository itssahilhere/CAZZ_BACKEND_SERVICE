import { NextFunction, Request, Response } from 'express';
import { ObjectSchema } from 'joi';
import { throwJoiValidationError } from '../utils/errors-utils';

type RequestSource = 'body' | 'params' | 'query';

export const validateRequest = (
  schema: ObjectSchema,
  source: RequestSource
) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const validation = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (validation.error) {
      next(
        throwJoiValidationError(
          validation.error.details.map((detail) => detail.message).join(', ')
        )
      );
      return;
    }

    Object.assign(req[source], validation.value);
    next();
  };
};
