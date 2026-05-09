import { pgTable, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const crisisSettings = pgTable("crisis_settings", {
  userId: text("user_id").primaryKey(),
  alertsEnabled: boolean("alerts_enabled").default(true).notNull(),
  alertSensitivity: integer("alert_sensitivity").default(3).notNull(), // 1-5 scale
  autoAlertInactivity: boolean("auto_alert_inactivity").default(false).notNull(),
  silentSos: boolean("silent_sos").default(false).notNull(),
  locationSharing: boolean("location_sharing").default(false).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertCrisisSettingsSchema = createInsertSchema(crisisSettings).omit({
  updatedAt: true,
});

export type CrisisSettings = typeof crisisSettings.$inferSelect;
export type InsertCrisisSettings = z.infer<typeof insertCrisisSettingsSchema>;
