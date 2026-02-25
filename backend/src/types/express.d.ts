declare global {
  namespace Express {
    interface Request {
      validated?: unknown;
      userId?: string;
      userRole?: string;
    }
  }
}

export {};
