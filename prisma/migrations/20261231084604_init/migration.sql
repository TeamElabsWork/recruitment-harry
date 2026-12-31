-- CreateTable
CREATE TABLE "applications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "reference" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "roll_number" TEXT NOT NULL,
    "roll_number_key" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_key" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "year_of_study" TEXT NOT NULL,
    "branch" TEXT NOT NULL,
    "house" TEXT NOT NULL,
    "subdomains" TEXT[],
    "skills" TEXT NOT NULL,
    "experience" TEXT,
    "projects" TEXT,
    "portfolio_url" TEXT,
    "interests" TEXT,
    "why_join" TEXT NOT NULL,
    "learn" TEXT NOT NULL,
    "contribute" TEXT NOT NULL,
    "consent_at" TIMESTAMPTZ(6) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'submitted',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recruitment_houses" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "identity" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "recruitment_houses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recruitment_domains" (
    "id" TEXT NOT NULL,
    "house_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "blurb" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "recruitment_domains_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "applications_reference_key" ON "applications"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "applications_roll_key_unique" ON "applications"("roll_number_key");

-- CreateIndex
CREATE UNIQUE INDEX "applications_email_key_unique" ON "applications"("email_key");

-- CreateIndex
CREATE INDEX "applications_house_idx" ON "applications"("house");

-- CreateIndex
CREATE INDEX "applications_created_idx" ON "applications"("created_at" DESC);

-- CreateIndex
CREATE INDEX "recruitment_domains_house_idx" ON "recruitment_domains"("house_id");

-- AddForeignKey
ALTER TABLE "recruitment_domains" ADD CONSTRAINT "recruitment_domains_house_id_fkey" FOREIGN KEY ("house_id") REFERENCES "recruitment_houses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
