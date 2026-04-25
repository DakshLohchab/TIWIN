import { HttpError } from "../utils/httpError.js";

export function validate(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query
    });

    if (!parsed.success) {
      return next(new HttpError(400, "Validation failed.", parsed.error.flatten()));
    }

    req.validated = parsed.data;
    next();
  };
}
