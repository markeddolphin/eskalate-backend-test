import cron from 'node-cron';
import { prisma } from '../db';

function getStartOfDayGMT(date: Date): Date {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export async function runDailyAnalyticsJob() {
  const now = new Date();
  const startOfTodayGMT = getStartOfDayGMT(now);
  const startOfYesterdayGMT = new Date(startOfTodayGMT.getTime() - 24 * 60 * 60 * 1000);

  const readLogs = await prisma.readLog.findMany({
    where: {
      readAt: {
        gte: startOfYesterdayGMT,
        lt: startOfTodayGMT,
      },
    },
  });

  const byArticle = new Map<string, number>();
  for (const log of readLogs) {
    byArticle.set(log.articleId, (byArticle.get(log.articleId) ?? 0) + 1);
  }

  for (const [articleId, viewCount] of byArticle) {
    await prisma.dailyAnalytics.upsert({
      where: {
        articleId_date: {
          articleId,
          date: startOfYesterdayGMT,
        },
      },
      create: {
        articleId,
        viewCount,
        date: startOfYesterdayGMT,
      },
      update: { viewCount },
    });
  }
}

export function scheduleDailyAnalyticsJob() {
  cron.schedule('0 0 * * *', () => {
    runDailyAnalyticsJob().catch((err) => console.error('Daily analytics job failed:', err));
  }, {
    timezone: 'GMT',
  });
}
