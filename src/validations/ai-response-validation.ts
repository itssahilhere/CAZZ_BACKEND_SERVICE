import Joi, { ObjectSchema } from 'joi';
import { AIClassificationOutput } from '../interfaces/classification-interface';
import {
  EMAIL_CATEGORY_VALUES,
  EMAIL_IMPORTANCE_VALUES,
  PromptType,
} from '../types/enums';

const classificationResponseSchema = Joi.object<AIClassificationOutput>({
  category: Joi.string()
    .valid(...EMAIL_CATEGORY_VALUES)
    .required(),
  importance: Joi.string()
    .valid(...EMAIL_IMPORTANCE_VALUES)
    .required(),
  summary: Joi.string().trim().min(1).max(500).required(),
  confidence: Joi.number().min(0).max(1).required(),
})
  .unknown(false)
  .required();

/**
 * Output validation schemas keyed by prompt capability.
 */
export const AI_RESPONSE_SCHEMAS: Partial<Record<PromptType, ObjectSchema>> = {
  [PromptType.CLASSIFICATION]: classificationResponseSchema,
};
