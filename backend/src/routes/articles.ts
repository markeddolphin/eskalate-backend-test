import { Router, Response } from 'express';
import { prisma } from '../db';
import { sendSuccess, sendError, sendPaginated } from '../utils/response';
import { validateBody, validateQuery, validateParams } from '../middleware/validate';
import {
  createArticleSchema,
  updateArticleSchema,
  uuidParamSchema,
  queryArticlesSchema,
  queryArticlesMeSchema,
} from '../utils/validation';
import type { CreateArticleInput, UpdateArticleInput, QueryArticlesInput, QueryArticlesMeInput } from '../utils/validation';
import { AuthRequest, authMiddleware, optionalAuthMiddleware } from '../middleware/auth';
import { requireAuthor } from '../middleware/rbac';
import { recordReadLog } from '../services/readLog';

const router = Router();

// ---------- Author-only: POST /articles ----------
router.post(
  '/',
  authMiddleware,
  validateBody(createArticleSchema),
  requireAuthor,
  async (req: AuthRequest, res: Response) => {
    const { title, content, category, status } = req.validated as CreateArticleInput;
    const article = await prisma.article.create({
      data: {
        title,
        content,
        category,
        status: status as 'Draft' | 'Published',
        authorId: req.userId!,
      },
      include: { author: { select: { id: true, name: true, email: true } } },
    });
    return sendSuccess(res, 'Article created', article, 201);
  }
);

// ---------- Author-only: GET /articles/me ----------
router.get(
  '/me',
  authMiddleware,
  validateQuery(queryArticlesMeSchema),
  requireAuthor,
  async (req: AuthRequest, res: Response) => {
    const { page, size, includeDeleted } = req.validated as QueryArticlesMeInput;
    const skip = (page - 1) * size;
    const where: { authorId: string; deletedAt?: null | { not: null } } = { authorId: req.userId! };
    if (!includeDeleted) {
      where.deletedAt = null;
    }
    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        skip,
        take: size,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, name: true } },
        },
      }),
      prisma.article.count({ where }),
    ]);
    const list = articles.map((a) => ({
      ...a,
      Deleted: !!a.deletedAt,
    }));
    return sendPaginated(res, 'Articles retrieved', list, page, size, total);
  }
);

// ---------- Public: GET /articles (published, not deleted, filters, pagination) ----------
router.get(
  '/',
  validateQuery(queryArticlesSchema),
  async (req: AuthRequest, res: Response) => {
    const { category, author, q, page, size } = req.validated as QueryArticlesInput;
    const skip = (page - 1) * size;
    const where: {
      deletedAt: null;
      status: 'Published';
      category?: string;
      author?: { name: { contains: string; mode: 'insensitive' } };
      title?: { contains: string; mode: 'insensitive' };
    } = {
      deletedAt: null,
      status: 'Published',
    };
    if (category) where.category = category;
    if (author) where.author = { name: { contains: author, mode: 'insensitive' } };
    if (q) where.title = { contains: q, mode: 'insensitive' };
    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        skip,
        take: size,
        orderBy: { createdAt: 'desc' },
        include: { author: { select: { id: true, name: true } } },
      }),
      prisma.article.count({ where }),
    ]);
    return sendPaginated(res, 'Articles retrieved', articles, page, size, total);
  }
);

// ---------- GET /articles/:id (public read; record ReadLog, non-blocking) ----------
router.get(
  '/:id',
  optionalAuthMiddleware,
  validateParams(uuidParamSchema),
  async (req: AuthRequest, res: Response) => {
    const { id } = req.validated as { id: string };
    const article = await prisma.article.findFirst({
      where: { id, deletedAt: null },
      include: { author: { select: { id: true, name: true } } },
    });
    if (!article) {
      return sendError(res, 'News article no longer available', null, 404);
    }
    recordReadLog(id, req.userId ?? null);
    return sendSuccess(res, 'Article retrieved', article);
  }
);

// ---------- Author-only: PUT /articles/:id ----------
router.put(
  '/:id',
  authMiddleware,
  validateParams(uuidParamSchema),
  validateBody(updateArticleSchema),
  requireAuthor,
  async (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    const article = await prisma.article.findFirst({ where: { id, deletedAt: null } });
    if (!article) {
      return sendError(res, 'News article no longer available', null, 404);
    }
    if (article.authorId !== req.userId) {
      return sendError(res, 'Forbidden', null, 403);
    }
    const updates = req.validated as UpdateArticleInput;
    const data = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined)
    ) as Record<string, unknown>;
    const updated = await prisma.article.update({
      where: { id },
      data,
      include: { author: { select: { id: true, name: true } } },
    });
    return sendSuccess(res, 'Article updated', updated);
  }
);

// ---------- Author-only: DELETE /articles/:id (soft delete) ----------
router.delete(
  '/:id',
  authMiddleware,
  validateParams(uuidParamSchema),
  requireAuthor,
  async (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    const article = await prisma.article.findFirst({ where: { id, deletedAt: null } });
    if (!article) {
      return sendError(res, 'News article no longer available', null, 404);
    }
    if (article.authorId !== req.userId) {
      return sendError(res, 'Forbidden', null, 403);
    }
    await prisma.article.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return sendSuccess(res, 'Article deleted');
  }
);

export default router;
