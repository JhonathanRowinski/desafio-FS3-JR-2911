-- CreateTable
CREATE TABLE "Court" (
    "acronym" VARCHAR(10) NOT NULL,
    "name" VARCHAR(150),

    CONSTRAINT "Court_pkey" PRIMARY KEY ("acronym")
);

-- CreateTable
CREATE TABLE "Communication" (
    "id" INTEGER NOT NULL,
    "availableAt" DATE NOT NULL,
    "courtAcronym" VARCHAR(10) NOT NULL,
    "processNumber" VARCHAR(20) NOT NULL,
    "type" VARCHAR(100),
    "courtUnitName" VARCHAR(255),
    "content" VARCHAR(2000),
    "className" VARCHAR(255),
    "channelCode" VARCHAR(10),
    "channelName" VARCHAR(255),
    "recipients" JSONB,
    "recipientLawyers" JSONB,

    CONSTRAINT "Communication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Communication_processNumber_idx" ON "Communication"("processNumber");

-- CreateIndex
CREATE INDEX "Communication_courtAcronym_idx" ON "Communication"("courtAcronym");

-- CreateIndex
CREATE INDEX "Communication_availableAt_idx" ON "Communication"("availableAt");

-- AddForeignKey
ALTER TABLE "Communication" ADD CONSTRAINT "Communication_courtAcronym_fkey" FOREIGN KEY ("courtAcronym") REFERENCES "Court"("acronym") ON DELETE CASCADE ON UPDATE CASCADE;
