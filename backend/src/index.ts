import express from 'express';
import { config } from './config';
import authRoutes from './routes/auth';
import articlesRoutes from './routes/articles';
import authorRoutes from './routes/author';
import { scheduleDailyAnalyticsJob } from './jobs/dailyAnalytics';
import { sendError } from './utils/response';

const app = express();
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/articles', articlesRoutes);
app.use('/author', authorRoutes);

app.use((_req, res) => {
  sendError(res, 'Not Found', null, 404);
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  sendError(res, 'Internal Server Error', null, 500);
});

scheduleDailyAnalyticsJob();

app.listen(config.port, () => {
  console.log(`Server listening on port ${config.port}`);
});
