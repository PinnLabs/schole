CREATE TABLE "work_progress" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "work_progress_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"work_id" text NOT NULL,
	"session_id" text,
	"page" integer,
	"completed_chapters" integer,
	"percent" integer,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "valid_progress" CHECK (("work_progress"."page" is not null and "work_progress"."page" >= 0 and "work_progress"."completed_chapters" is not null and "work_progress"."completed_chapters" >= 0 and "work_progress"."percent" is null) or ("work_progress"."page" is null and "work_progress"."completed_chapters" is null and "work_progress"."percent" is not null and "work_progress"."percent" between 0 and 100))
);
--> statement-breakpoint
ALTER TABLE "work_progress" ADD CONSTRAINT "work_progress_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_progress" ADD CONSTRAINT "work_progress_session_id_study_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."study_sessions"("id") ON DELETE set null ON UPDATE no action;