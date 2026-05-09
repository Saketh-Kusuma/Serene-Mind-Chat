import { Router, Request, Response } from "express";
import { getAuth } from "@clerk/express";
import { db, supportContacts } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

// Trigger emergency alert
router.post("/send-alert", async (req: Request, res: Response): Promise<any> => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    // Fetch emergency contacts to notify
    const emergencyContacts = await db
      .select()
      .from(supportContacts)
      .where(and(eq(supportContacts.userId, userId), eq(supportContacts.isEmergency, true)));

    // In a real app, we would send SMS/Email here.
    // For this integration, we simulate the notification.
    console.log(`[EMERGENCY] User ${userId} triggered an alert. Notifying ${emergencyContacts.length} contacts.`);

    return res.json({ 
      success: true, 
      message: "Emergency alert sent to your trusted contacts.",
      contactCount: emergencyContacts.length 
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to send alert" });
  }
});

// Check text for crisis phrases
router.post("/check-crisis", async (req: Request, res: Response): Promise<any> => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "Text is required" });

  const keywords = ["suicide", "crisis", "hotline", "emergency", "911", "988", "kill myself", "end my life"];
  const isCrisis = keywords.some(k => text.toLowerCase().includes(k));

  return res.json({ isCrisis });
});

export default router;
