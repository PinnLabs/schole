CREATE TYPE "public"."study_plan_status" AS ENUM('draft', 'active', 'completed', 'archived');--> statement-breakpoint
CREATE TABLE "study_plan_items" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"work_id" text NOT NULL,
	"study_order" integer NOT NULL,
	"planned_start_date" date,
	"planned_end_date" date,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "study_plan_items_order_positive" CHECK ("study_plan_items"."study_order" > 0),
	CONSTRAINT "study_plan_items_dates_ordered" CHECK ("study_plan_items"."planned_start_date" IS NULL OR "study_plan_items"."planned_end_date" IS NULL OR "study_plan_items"."planned_end_date" >= "study_plan_items"."planned_start_date")
);
--> statement-breakpoint
CREATE TABLE "study_plans" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"daily_minutes" integer DEFAULT 60 NOT NULL,
	"status" "study_plan_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "study_plans_title_nonempty" CHECK (length(trim("study_plans"."title")) > 0),
	CONSTRAINT "study_plans_dates_ordered" CHECK ("study_plans"."end_date" >= "study_plans"."start_date"),
	CONSTRAINT "study_plans_daily_minutes_positive" CHECK ("study_plans"."daily_minutes" > 0 AND "study_plans"."daily_minutes" <= 1440)
);
--> statement-breakpoint
ALTER TABLE "study_plan_items" ADD CONSTRAINT "study_plan_items_plan_id_study_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."study_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plan_items" ADD CONSTRAINT "study_plan_items_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "study_plan_items_work_unique" ON "study_plan_items" USING btree ("plan_id","work_id");