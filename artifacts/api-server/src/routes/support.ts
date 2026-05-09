import { Router, Request, Response } from "express";
import { db, supportContacts, crisisSettings } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getAuth } from "@clerk/express";

const router = Router();

// --- Contacts ---

// Get all support contacts for the user
router.get("/contacts", async (req: Request, res: Response): Promise<any> => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const contacts = await db
      .select()
      .from(supportContacts)
      .where(eq(supportContacts.userId, userId));
    return res.json(contacts);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch contacts" });
  }
});

// Add a new support contact
router.post("/contacts", async (req: Request, res: Response): Promise<any> => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const [contact] = await db
      .insert(supportContacts)
      .values({ ...req.body, userId })
      .returning();
    return res.status(201).json(contact);
  } catch (err) {
    return res.status(500).json({ error: "Failed to create contact" });
  }
});

// Delete a support contact
router.delete("/contacts/:id", async (req: Request, res: Response): Promise<any> => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const idParam = req.params.id;
  if (!idParam || typeof idParam !== 'string') return res.status(400).json({ error: "Invalid ID" });
  
  const id = parseInt(idParam);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid ID" });

  try {
    await db
      .delete(supportContacts)
      .where(and(eq(supportContacts.id, id), eq(supportContacts.userId, userId)));
    return res.status(204).end();
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete contact" });
  }
});

// --- Settings ---

// Get crisis settings
router.get("/settings", async (req: Request, res: Response): Promise<any> => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    let settings = await db
      .query.crisisSettings.findFirst({
        where: eq(crisisSettings.userId, userId),
      });

    if (!settings) {
      // Create default settings if they don't exist
      const [newSettings] = await db
        .insert(crisisSettings)
        .values({ userId })
        .returning();
      settings = newSettings;
    }

    return res.json(settings);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch settings" });
  }
});

// Update crisis settings
router.patch("/settings", async (req: Request, res: Response): Promise<any> => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const [updated] = await db
      .insert(crisisSettings)
      .values({ ...req.body, userId })
      .onConflictDoUpdate({
        target: crisisSettings.userId,
        set: req.body,
      })
      .returning();
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: "Failed to update settings" });
  }
});

export default router;
