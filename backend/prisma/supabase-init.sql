-- Run this in Supabase Dashboard: SQL Editor > New query > Paste > Run
-- Creates the same schema as Prisma (so you can skip db:push if it hangs)

CREATE TYPE "Role" AS ENUM ('author', 'reader');
CREATE TYPE "ArticleStatus" AS ENUM ('Draft', 'Published');

CREATE TABLE "User" (
  "id"        TEXT NOT NULL DEFAULT gen_random_uuid(),
  "name"      TEXT NOT NULL,
  "email"     TEXT NOT NULL,
  "password"  TEXT NOT NULL,
  "role"      "Role" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "Article" (
  "id"        TEXT NOT NULL DEFAULT gen_random_uuid(),
  "title"     TEXT NOT NULL,
  "content"   TEXT NOT NULL,
  "category"  TEXT NOT NULL,
  "status"    "ArticleStatus" NOT NULL DEFAULT 'Draft',
  "authorId"  TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Article_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Article_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id")
);

CREATE TABLE "ReadLog" (
  "id"        TEXT NOT NULL DEFAULT gen_random_uuid(),
  "articleId" TEXT NOT NULL,
  "readerId"  TEXT,
  "readAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReadLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ReadLog_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id"),
  CONSTRAINT "ReadLog_readerId_fkey" FOREIGN KEY ("readerId") REFERENCES "User"("id")
);

CREATE TABLE "DailyAnalytics" (
  "id"        TEXT NOT NULL DEFAULT gen_random_uuid(),
  "articleId" TEXT NOT NULL,
  "viewCount" INTEGER NOT NULL,
  "date"      DATE NOT NULL,
  CONSTRAINT "DailyAnalytics_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DailyAnalytics_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id"),
  CONSTRAINT "DailyAnalytics_articleId_date_key" UNIQUE ("articleId", "date")
);
