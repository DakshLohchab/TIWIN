import { filterUserText } from "../services/moderationService.js";
import { HttpError } from "../utils/httpError.js";

export function contentFilter(req, _res, next) {
  const result = filterUserText(req.body);
  if (!result.safe) {
    return next(new HttpError(422, "Content failed safety checks.", { flags: result.flags }));
  }
  next();
}
