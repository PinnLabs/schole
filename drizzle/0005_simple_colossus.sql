CREATE TYPE "public"."study_session_state" AS ENUM('running', 'paused', 'finished', 'incomplete');--> statement-breakpoint
CREATE TABLE "study_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"work_id" text NOT NULL,
	"plan_id" text,
	"day" date DEFAULT now() NOT NULL,
	"state" "study_session_state" NOT NULL,
	"seconds" integer DEFAULT 0 NOT NULL,
	"running_since" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_seconds_nonnegative" CHECK ("study_sessions"."seconds" >= 0),
	CONSTRAINT "study_clock_consistent" CHECK (("study_sessions"."state" = 'running') = ("study_sessions"."running_since" is not null))
);
--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_sessions" ADD CONSTRAINT "study_sessions_plan_id_study_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."study_plans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_active_study_session" ON "study_sessions" USING btree ((1)) WHERE "study_sessions"."state" in ('running','paused');