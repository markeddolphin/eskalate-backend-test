import { Response } from 'express';

export interface BaseResponseBody {
  Success: boolean;
  Message: string;
  Object: unknown | null;
  Errors: string[] | null;
}

export interface PaginatedResponseBody extends BaseResponseBody {
  Object: unknown[];
  PageNumber: number;
  PageSize: number;
  TotalSize: number;
  Errors: null;
}

export function sendSuccess(res: Response, message: string, data: unknown = null, status = 200) {
  const body: BaseResponseBody = {
    Success: true,
    Message: message,
    Object: data,
    Errors: null,
  };
  res.status(status).json(body);
}

export function sendPaginated(
  res: Response,
  message: string,
  data: unknown[],
  pageNumber: number,
  pageSize: number,
  totalSize: number
) {
  const body: PaginatedResponseBody = {
    Success: true,
    Message: message,
    Object: data,
    PageNumber: pageNumber,
    PageSize: pageSize,
    TotalSize: totalSize,
    Errors: null,
  };
  res.status(200).json(body);
}

export function sendError(res: Response, message: string, errors: string[] | null = null, status = 400) {
  const body: BaseResponseBody = {
    Success: false,
    Message: message,
    Object: null,
    Errors: errors,
  };
  res.status(status).json(body);
}
