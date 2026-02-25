import request from 'supertest';
import express, { Express } from 'express';
import articlesRoutes from '../src/routes/articles';
import { prisma } from '../src/db';

jest.mock('../src/db', () => ({
  prisma: {
    article: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

jest.mock('../src/services/readLog', () => ({
  recordReadLog: jest.fn(),
}));

function app(): Express {
  const e = express();
  e.use(express.json());
  e.use('/articles', articlesRoutes);
  return e;
}

describe('GET /articles', () => {
  it('returns paginated list of published, non-deleted articles', async () => {
    (prisma.article.findMany as jest.Mock).mockResolvedValue([
      {
        id: 'art-1',
        title: 'Test',
        content: 'Content here',
        category: 'Tech',
        status: 'Published',
        deletedAt: null,
        author: { id: 'u1', name: 'Author' },
      },
    ]);
    (prisma.article.count as jest.Mock).mockResolvedValue(1);
    const res = await request(app()).get('/articles').query({ page: 1, size: 10 });
    expect(res.status).toBe(200);
    expect(res.body.Success).toBe(true);
    expect(res.body.Object).toHaveLength(1);
    expect(res.body.PageNumber).toBe(1);
    expect(res.body.PageSize).toBe(10);
    expect(res.body.TotalSize).toBe(1);
  });
});

describe('GET /articles/:id', () => {
  it('returns 404 when article is deleted', async () => {
    (prisma.article.findFirst as jest.Mock).mockResolvedValue(null);
    const res = await request(app()).get('/articles/00000000-0000-0000-0000-000000000001');
    expect(res.status).toBe(404);
    expect(res.body.Message).toContain('no longer available');
  });

  it('returns article when found and not deleted', async () => {
    (prisma.article.findFirst as jest.Mock).mockResolvedValue({
      id: 'art-1',
      title: 'Title',
      content: 'Content',
      category: 'Tech',
      status: 'Published',
      deletedAt: null,
      author: { id: 'u1', name: 'Author' },
    });
    const res = await request(app()).get('/articles/00000000-0000-0000-0000-000000000001');
    expect(res.status).toBe(200);
    expect(res.body.Object.title).toBe('Title');
  });
});
