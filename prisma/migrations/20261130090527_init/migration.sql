-- CreateTable
CREATE TABLE "Store" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Keyword" (
    "keyword" TEXT NOT NULL PRIMARY KEY,
    "monthlySearches" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "CrawlRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "totalExpected" INTEGER NOT NULL DEFAULT 0,
    "completedCount" INTEGER NOT NULL DEFAULT 0,
    "validEmptyCount" INTEGER NOT NULL DEFAULT 0,
    "partialCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "invalidCount" INTEGER NOT NULL DEFAULT 0,
    "requestsCount" INTEGER NOT NULL DEFAULT 0,
    "retriesCount" INTEGER NOT NULL DEFAULT 0,
    "rateLimitCount" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "CrawlJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "crawlRunId" TEXT,
    "storeId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "lastCompletedPage" INTEGER NOT NULL DEFAULT 0,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CrawlJob_crawlRunId_fkey" FOREIGN KEY ("crawlRunId") REFERENCES "CrawlRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "CrawlJob_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CrawlJob_keyword_fkey" FOREIGN KEY ("keyword") REFERENCES "Keyword" ("keyword") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CrawlAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "crawlJobId" TEXT NOT NULL,
    "page" INTEGER NOT NULL,
    "attemptNumber" INTEGER NOT NULL,
    "httpStatus" INTEGER,
    "durationMs" INTEGER,
    "errorMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrawlAttempt_crawlJobId_fkey" FOREIGN KEY ("crawlJobId") REFERENCES "CrawlJob" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SearchSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "crawlJobId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "trustStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "totalResults" INTEGER,
    "pagesExpected" INTEGER,
    "pagesCollected" INTEGER NOT NULL DEFAULT 0,
    "rawFilePath" TEXT,
    "crawledAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SearchSnapshot_crawlJobId_fkey" FOREIGN KEY ("crawlJobId") REFERENCES "CrawlJob" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SearchSnapshot_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SearchSnapshot_keyword_fkey" FOREIGN KEY ("keyword") REFERENCES "Keyword" ("keyword") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SearchResult" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshotId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "page" INTEGER NOT NULL,
    "productId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "price" REAL NOT NULL,
    "mrp" REAL NOT NULL,
    "inStock" BOOLEAN NOT NULL,
    "sponsored" BOOLEAN NOT NULL,
    CONSTRAINT "SearchResult_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "SearchSnapshot" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SearchResult_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SearchResult_keyword_fkey" FOREIGN KEY ("keyword") REFERENCES "Keyword" ("keyword") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SearchResult_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DataQualityIssue" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "snapshotId" TEXT,
    "storeId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "page" INTEGER,
    "severity" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "rawSnippet" TEXT,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DataQualityIssue_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "SearchSnapshot" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Store_city_idx" ON "Store"("city");

-- CreateIndex
CREATE INDEX "Product_brand_idx" ON "Product"("brand");

-- CreateIndex
CREATE INDEX "CrawlJob_status_idx" ON "CrawlJob"("status");

-- CreateIndex
CREATE INDEX "CrawlJob_crawlRunId_idx" ON "CrawlJob"("crawlRunId");

-- CreateIndex
CREATE INDEX "CrawlJob_day_idx" ON "CrawlJob"("day");

-- CreateIndex
CREATE UNIQUE INDEX "CrawlJob_storeId_keyword_day_key" ON "CrawlJob"("storeId", "keyword", "day");

-- CreateIndex
CREATE INDEX "CrawlAttempt_crawlJobId_idx" ON "CrawlAttempt"("crawlJobId");

-- CreateIndex
CREATE UNIQUE INDEX "SearchSnapshot_crawlJobId_key" ON "SearchSnapshot"("crawlJobId");

-- CreateIndex
CREATE INDEX "SearchSnapshot_day_idx" ON "SearchSnapshot"("day");

-- CreateIndex
CREATE INDEX "SearchSnapshot_trustStatus_idx" ON "SearchSnapshot"("trustStatus");

-- CreateIndex
CREATE INDEX "SearchSnapshot_storeId_day_idx" ON "SearchSnapshot"("storeId", "day");

-- CreateIndex
CREATE INDEX "SearchSnapshot_keyword_day_idx" ON "SearchSnapshot"("keyword", "day");

-- CreateIndex
CREATE UNIQUE INDEX "SearchSnapshot_storeId_keyword_day_key" ON "SearchSnapshot"("storeId", "keyword", "day");

-- CreateIndex
CREATE INDEX "SearchResult_snapshotId_idx" ON "SearchResult"("snapshotId");

-- CreateIndex
CREATE INDEX "SearchResult_brand_day_idx" ON "SearchResult"("brand", "day");

-- CreateIndex
CREATE INDEX "SearchResult_keyword_day_idx" ON "SearchResult"("keyword", "day");

-- CreateIndex
CREATE INDEX "SearchResult_storeId_day_idx" ON "SearchResult"("storeId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "SearchResult_storeId_keyword_day_position_key" ON "SearchResult"("storeId", "keyword", "day", "position");

-- CreateIndex
CREATE INDEX "DataQualityIssue_day_idx" ON "DataQualityIssue"("day");

-- CreateIndex
CREATE INDEX "DataQualityIssue_code_idx" ON "DataQualityIssue"("code");

-- CreateIndex
CREATE INDEX "DataQualityIssue_resolved_idx" ON "DataQualityIssue"("resolved");
