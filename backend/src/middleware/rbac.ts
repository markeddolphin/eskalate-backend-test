import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { sendError } from '../utils/response';

export function requireAuthor(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.userRole !== 'author') {
    return sendError(res, 'Forbidden', ['Author access required'], 403);
  }
  next();
}

export function requireReader(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.userRole !== 'reader') {
    return sendError(res, 'Forbidden', ['Reader access required'], 403);
  }
  next();
}
