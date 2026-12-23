import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  uniqueIndex,
  check,
  pgEnum,
  date,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("account_provider_identity").on(
      table.providerId,
      table.accountId,
    ),
  ],
);
export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
export const owner = pgTable(
  "owner",
  {
    slot: integer("slot").primaryKey().default(1),
    googleId: text("google_id").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [check("owner_single_slot", sql`${table.slot} = 1`)],
);

export const setupClaim = pgTable(
  "setup_claim",
  {
    slot: integer("slot").primaryKey().default(1),
    googleId: text("google_id").notNull().unique(),
  },
  (table) => [check("setup_claim_single_slot", sql`${table.slot} = 1`)],
);

export const workType = pgEnum("work_type", [
  "book",
  "film",
  "music",
  "artwork",
]);
export const workCategory = pgEnum("work_category", [
  "philosophy",
  "theory_of_state",
  "history",
  "education",
  "literature",
  "music",
  "cinema",
  "art",
]);
export const workSource = pgEnum("work_source", [
  "study_guide",
  "complementary",
]);
export const workStatus = pgEnum("work_status", [
  "not_started",
  "studying",
  "completed",
  "paused",
]);

export const authors = pgTable(
  "authors",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("authors_name_unique").on(sql`lower(${table.name})`),
    check("authors_name_nonempty", sql`length(trim(${table.name})) > 0`),
  ],
);

export const works = pgTable(
  "works",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    type: workType("type").notNull(),
    category: workCategory("category").notNull(),
    source: workSource("source").notNull(),
    status: workStatus("status").notNull().default("not_started"),
    owned: boolean("owned").notNull().default(false),
    totalPages: integer("total_pages"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    check("works_title_nonempty", sql`length(trim(${table.title})) > 0`),
    check(
      "works_pages_valid",
      sql`${table.totalPages} IS NULL OR (${table.type} = 'book' AND ${table.totalPages} > 0)`,
    ),
  ],
);

export const workAuthors = pgTable(
  "work_authors",
  {
    workId: text("work_id")
      .notNull()
      .references(() => works.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => authors.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("work_authors_pair").on(table.workId, table.authorId),
  ],
);

export const studyPlanStatus = pgEnum("study_plan_status", [
  "draft",
  "active",
  "completed",
  "archived",
]);

export const studyPlans = pgTable(
  "study_plans",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    dailyMinutes: integer("daily_minutes").notNull().default(60),
    status: studyPlanStatus("status").notNull().default("draft"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    check("study_plans_title_nonempty", sql`length(trim(${table.title})) > 0`),
    check(
      "study_plans_dates_ordered",
      sql`${table.endDate} >= ${table.startDate}`,
    ),
    check(
      "study_plans_daily_minutes_positive",
      sql`${table.dailyMinutes} > 0 AND ${table.dailyMinutes} <= 1440`,
    ),
  ],
);

export const studyPlanItems = pgTable(
  "study_plan_items",
  {
    id: text("id").primaryKey(),
    planId: text("plan_id")
      .notNull()
      .references(() => studyPlans.id, { onDelete: "cascade" }),
    workId: text("work_id")
      .notNull()
      .references(() => works.id, { onDelete: "cascade" }),
    studyOrder: integer("study_order").notNull(),
    plannedStartDate: date("planned_start_date"),
    plannedEndDate: date("planned_end_date"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("study_plan_items_work_unique").on(table.planId, table.workId),
    check("study_plan_items_order_positive", sql`${table.studyOrder} > 0`),
    check(
      "study_plan_items_dates_ordered",
      sql`${table.plannedStartDate} IS NULL OR ${table.plannedEndDate} IS NULL OR ${table.plannedEndDate} >= ${table.plannedStartDate}`,
    ),
  ],
);

export const sessionState = pgEnum("study_session_state", [
  "running",
  "paused",
  "finished",
  "incomplete",
]);
export const studySessions = pgTable(
  "study_sessions",
  {
    id: text("id").primaryKey(),
    workId: text("work_id")
      .notNull()
      .references(() => works.id, { onDelete: "restrict" }),
    planId: text("plan_id").references(() => studyPlans.id, {
      onDelete: "set null",
    }),
    day: date("day").notNull().defaultNow(),
    state: sessionState("state").notNull(),
    seconds: integer("seconds").notNull().default(0),
    runningSince: timestamp("running_since", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("one_active_study_session")
      .on(sql`(1)`)
      .where(sql`${t.state} in ('running','paused')`),
    check("study_seconds_nonnegative", sql`${t.seconds} >= 0`),
    check(
      "study_clock_consistent",
      sql`(${t.state} = 'running') = (${t.runningSince} is not null)`,
    ),
  ],
);

export const workProgress = pgTable(
  "work_progress",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    workId: text("work_id")
      .notNull()
      .references(() => works.id, { onDelete: "cascade" }),
    sessionId: text("session_id").references(() => studySessions.id, {
      onDelete: "set null",
    }),
    page: integer("page"),
    chapters: integer("completed_chapters"),
    percent: integer("percent"),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "valid_progress",
      sql`(${t.page} is not null and ${t.page} >= 0 and ${t.chapters} is not null and ${t.chapters} >= 0 and ${t.percent} is null) or (${t.page} is null and ${t.chapters} is null and ${t.percent} is not null and ${t.percent} between 0 and 100)`,
    ),
  ],
);

export const summaryLevel = pgEnum("summary_level", [
  "chapter",
  "section",
  "work",
]);
export const summaries = pgTable(
  "summaries",
  {
    id: text("id").primaryKey(),
    workId: text("work_id")
      .notNull()
      .references(() => works.id, { onDelete: "cascade" }),
    sessionId: text("session_id").references(() => studySessions.id, {
      onDelete: "set null",
    }),
    level: summaryLevel("level").notNull(),
    title: text("title").notNull(),
    chapter: text("chapter"),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "summary_title_content",
      sql`length(trim(${t.title}))>0 and length(trim(${t.content}))>0`,
    ),
    check(
      "summary_chapter_scope",
      sql`(${t.level}='work' and ${t.chapter} is null) or (${t.level}<>'work' and ${t.chapter} is not null and length(trim(${t.chapter}))>0)`,
    ),
  ],
);
