import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  uniqueIndex,
  check,
  pgEnum,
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
