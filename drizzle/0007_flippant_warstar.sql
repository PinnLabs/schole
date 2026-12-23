CREATE TYPE "public"."summary_level" AS ENUM('chapter', 'section', 'work');--> statement-breakpoint
CREATE TABLE "summaries" (
	"id" text PRIMARY KEY NOT NULL,
	"work_id" text NOT NULL,
	"session_id" text,
	"level" "summary_level" NOT NULL,
	"title" text NOT NULL,
	"chapter" text,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "summary_title_content" CHECK (length(trim("summaries"."title"))>0 and length(trim("summaries"."content"))>0),
	CONSTRAINT "summary_chapter_scope" CHECK (("summaries"."level"='work' and "summaries"."chapter" is null) or ("summaries"."level"<>'work' and "summaries"."chapter" is not null and length(trim("summaries"."chapter"))>0))
);
--> statement-breakpoint
ALTER TABLE "summaries" ADD CONSTRAINT "summaries_work_id_works_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."works"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "summaries" ADD CONSTRAINT "summaries_session_id_study_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."study_sessions"("id") ON DELETE set null ON UPDATE no action;