import { pgTable, uuid, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkId: text("clerk_id").notNull().unique(),
  email: text("email").notNull(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  userType: text("user_type"), // aviation_enthusiast | aspiring_pilot | licensed_pilot | stargazer | explorer
  useCase: text("use_case"), // watch_aircraft | satellite_tracking | project_ceiling | all
  trackingBase: text("tracking_base"), // home_rooftop | open_field | urban_balcony | mobile
  hasProjector: text("has_projector"), // yes | not_yet | no
  totalProjectionMinutes: integer("total_projection_minutes").notNull().default(0),
  onboardingCompleted: text("onboarding_completed").notNull().default("false"),
  lastSeenAt: timestamp("last_seen_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true, updatedAt: true });
export const selectUserSchema = createSelectSchema(usersTable);
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
