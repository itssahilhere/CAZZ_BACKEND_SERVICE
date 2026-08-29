import Joi from 'joi';

export const oauthCallbackQuerySchema = Joi.object({
  code: Joi.string().trim().min(1).required(),
  state: Joi.string().trim().min(1).required(),
});
