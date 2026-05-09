import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const supportContacts = pgTable("support_contacts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  relationship: text("relationship").notNull(), // e.g. "Brother", "Best Friend", "Therapist"
  phone: text("phone").notNull(),
  email: text("email"),
  imageUrl: text("image_url"),
  type: text("type").notNull(), // 'friend', 'family', or 'professional'
  specialization: text("specialization"), // For professional support
  location: text("location"), // Clinic or office location
  isEmergency: boolean("is_emergency").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertSupportContactSchema = createInsertSchema(supportContacts).omit({
  id: true,
  createdAt: true,
});

export type SupportContact = typeof supportContacts.$inferSelect;
export type InsertSupportContact = z.infer<typeof insertSupportContactSchema>;
