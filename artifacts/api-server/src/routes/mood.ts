import { Router, Request, Response, NextFunction } from "express";
import { db, moodEntries } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { format, subDays, startOfDay } from "date-fns";
import { getAuth } from "@clerk/express";

const router = Router();

// Helper to map mood string to score (1-5)
const MOOD_SCORES: Record<string, number> = {
  happy: 5,
  calm: 4,
  tired: 3,
  sad: 2,
  anxious: 2,
  angry: 1,
};

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  (req as any).userId = userId;
  next();
}

router.use(requireAuth);

// GET /api/mood/history
router.get("/history", async (req, res) => {
  const userId = (req as any).userId as string;
  try {
    const history = await db
      .select()
      .from(moodEntries)
      .where(eq(moodEntries.userId, userId))
      .orderBy(desc(moodEntries.createdAt))
      .limit(50);
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch mood history" });
  }
});

// POST /api/mood/add
router.post("/add", async (req, res) => {
  const userId = (req as any).userId as string;
  const { mood, note, stressLevel, sleepHours } = req.body;

  try {
    const [entry] = await db
      .insert(moodEntries)
      .values({
        userId,
        mood,
        note,
        stressLevel,
        sleepHours,
      })
      .returning();
    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ error: "Failed to add mood entry" });
  }
});

// GET /api/mood/analytics
router.get("/analytics", async (req, res) => {
  const userId = (req as any).userId as string;
  const sevenDaysAgo = subDays(new Date(), 7);

  try {
    const recentEntries = await db
      .select()
      .from(moodEntries)
      .where(
        sql`${moodEntries.userId} = ${userId} AND ${moodEntries.createdAt} >= ${sevenDaysAgo}`
      )
      .orderBy(moodEntries.createdAt);

    // Weekly Trend
    const weeklyTrend = Array.from({ length: 7 }, (_, i) => {
      const date = subDays(new Date(), 6 - i);
      const dayEntries = recentEntries.filter(e => 
        format(new Date(e.createdAt), "yyyy-MM-dd") === format(date, "yyyy-MM-dd")
      );
      const avgScore = dayEntries.length 
        ? dayEntries.reduce((acc, e) => acc + (MOOD_SCORES[e.mood] || 3), 0) / dayEntries.length
        : null;
      
      return {
        date: format(date, "EEE"),
        moodScore: avgScore
      };
    });

    // Mood Frequency
    const moodCounts: Record<string, number> = {};
    recentEntries.forEach(e => {
      moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
    });
    const moodFrequency = Object.entries(moodCounts).map(([mood, count]) => ({ mood, count }));

    // Stress Graph
    const stressGraph = weeklyTrend.map(day => {
      const dayEntries = recentEntries.filter(e => 
        format(new Date(e.createdAt), "EEE") === day.date
      );
      const avgStress = dayEntries.length 
        ? dayEntries.reduce((acc, e) => acc + e.stressLevel, 0) / dayEntries.length
        : 0;
      return { date: day.date, level: avgStress };
    });

    // Sleep vs Mood
    const sleepVsMood = recentEntries.map(e => ({
      sleepHours: e.sleepHours,
      moodScore: MOOD_SCORES[e.mood] || 3
    }));

    res.json({ weeklyTrend, moodFrequency, stressGraph, sleepVsMood });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

// GET /api/mood/insights
router.get("/insights", async (req, res) => {
  const userId = (req as any).userId as string;
  
  try {
    const allEntries = await db
      .select()
      .from(moodEntries)
      .where(eq(moodEntries.userId, userId))
      .orderBy(desc(moodEntries.createdAt));

    const insights: string[] = [];
    let streak = 0;

    if (allEntries.length > 0) {
      // Simple Streak Calculation
      let lastDate = startOfDay(new Date());
      for (const entry of allEntries) {
        const entryDate = startOfDay(new Date(entry.createdAt));
        if (format(entryDate, "yyyy-MM-dd") === format(lastDate, "yyyy-MM-dd")) {
          streak++;
          lastDate = subDays(lastDate, 1);
        } else if (format(entryDate, "yyyy-MM-dd") === format(subDays(lastDate, 1), "yyyy-MM-dd")) {
          // Skip if already counted for same day, but check previous day
          continue; 
        } else {
          break;
        }
      }

      // Basic Insights Logic
      const recent = allEntries.slice(0, 7);
      const avgStress = recent.length > 0 ? recent.reduce((acc, e) => acc + e.stressLevel, 0) / recent.length : 0;
      const avgSleep = recent.length > 0 ? recent.reduce((acc, e) => acc + e.sleepHours, 0) / recent.length : 0;

      if (avgStress > 7) insights.push("Your stress levels have been quite high recently. Remember to breathe.");
      if (avgSleep < 6) insights.push("You're getting less sleep than usual. This might be affecting your mood.");
      
      const anxiousCount = recent.filter(e => e.mood === "anxious").length;
      if (anxiousCount >= 3) insights.push("Frequent anxious moods detected recently. Consider a grounding exercise.");
      
      if (recent.length >= 2) {
        const happyOnGoodSleep = recent.every(e => e.sleepHours > 7 ? MOOD_SCORES[e.mood] >= 4 : true);
        if (happyOnGoodSleep) insights.push("You tend to feel much better on days following a good night's sleep.");
      }
    }

    if (insights.length === 0) insights.push("You're doing great! Keep tracking to see more patterns.");

    res.json({
      insights,
      streak,
      dailySummary: allEntries.length > 0 ? `You've logged ${allEntries.length} mindful moments so far.` : "Start your journey by logging your first mood."
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch insights" });
  }
});

export default router;
