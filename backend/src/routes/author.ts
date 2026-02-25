import { Router, Response } from 'express';
import { prisma } from '../db';
import { sendPaginated } from '../utils/response';
import { validateQuery } from '../middleware/validate';
import { queryAuthorDashboardSchema } from '../utils/validation';
import type { QueryAuthorDashboardInput } from '../utils/validation';
import { AuthRequest, authMiddleware } from '../middleware/auth';
import { requireAuthor } from '../middleware/rbac';

const router = Router();

router.get(
  '/dashboard',
  authMiddleware,
  validateQuery(queryAuthorDashboardSchema),
  requireAuthor,
  async (req: AuthRequest, res: Response) => {
    const { page, size } = req.validated as QueryAuthorDashboardInput;
    const skip = (page - 1) * size;
    const authorId = req.userId!;

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where: { authorId, deletedAt: null },
        skip,
        take: size,
        orderBy: { createdAt: 'desc' },
        include: {
          dailyAnalytics: true,
        },
      }),
      prisma.article.count({ where: { authorId, deletedAt: null } }),
    ]);

    const list = articles.map((a) => ({
      id: a.id,
      title: a.title,
      createdAt: a.createdAt,
      TotalViews: a.dailyAnalytics.reduce((sum, d) => sum + d.viewCount, 0),
    }));

    return sendPaginated(res, 'Dashboard retrieved', list, page, size, total);
  }
);

export default router;
