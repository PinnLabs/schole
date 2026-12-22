CREATE TYPE "public"."work_category" AS ENUM('philosophy', 'theory_of_state', 'history', 'education', 'literature', 'music', 'cinema', 'art');--> statement-breakpoint
CREATE TYPE "public"."work_source" AS ENUM('study_guide', 'complementary');--> statement-breakpoint
CREATE TYPE "public"."work_status" AS ENUM('not_started', 'studying', 'completed', 'paused');--> statement-breakpoint
CREATE TYPE "public"."work_type" AS ENUM('book', 'film', 'music', 'artwork');--> statement-breakpoint
CREATE TABLE "authors" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "authors_name_nonempty" CHECK (length(trim("authors"."name")) > 0)
);
--> statement-breakpoint
CREATE TABLE "work_authors" (
	"work_id" text NOT NULL,
	"author_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "works" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"type" "work_type" NOT NULL,
	"category" "work_category" NOT NULL,
	"source" "work_source" NOT NULL,
	"status" "work_status" DEFAULT 'not_started' NOT NULL,
	"owned" boolean DEFAULT false NOT NULL,
	"total_pages" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "works_title_nonempty" CHECK (length(trim("works"."title")) > 0),
	CONSTRAINT "works_pages_valid" CHECK ("works"."total_pages" IS NULL OR ("works"."type" = 'book' AND "works"."total_pages" > 0))
);
--> statement-breakpoint
ALTER TABLE "work_authors" ADD CONSTRAINT "work_authors_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_authors" ADD CONSTRAINT "work_authors_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "authors_name_unique" ON "authors" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "work_authors_pair" ON "work_authors" USING btree ("work_id","author_id");