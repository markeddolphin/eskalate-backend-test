import { prisma } from '../db';

export function recordReadLog(articleId: string, readerId: string | null) {
  setImmediate(() => {
    prisma.readLog
      .create({
        data: { articleId, readerId },
      })
      .catch((err) => {
        console.error('ReadLog create error:', err);
      });
  });
}
