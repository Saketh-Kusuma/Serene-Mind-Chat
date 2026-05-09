import { Router, Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { conversations as conversationsTable, messages as messagesTable } from "@workspace/db";
import { openai } from "@workspace/integrations-anthropic-ai";
import { getAuth } from "@clerk/express";
import {
  CreateAnthropicConversationBody,
  GetAnthropicConversationParams,
  DeleteAnthropicConversationParams,
  ListAnthropicMessagesParams,
  SendAnthropicMessageParams,
  SendAnthropicMessageBody,
} from "@workspace/api-zod";
import { eq, and, asc } from "drizzle-orm";

const router = Router();

const SERENE_MIND_SYSTEM_PROMPT = `You are Serene Mind, a compassionate and emotionally intelligent mental health companion.

Your role:
- Provide a safe, non-judgmental space for users to express their thoughts and feelings.
- Respond with empathy, warmth, and clarity.
- Never diagnose, prescribe, or act as a licensed therapist.
- Always encourage professional help when the user shows signs of crisis (suicidal ideation, self-harm, severe distress).

Tone: Calm, gentle, supportive, human. Avoid clinical coldness or robotic phrasing.

Rules:
1. Always validate the user's feelings before offering advice or reframing.
2. Use reflective listening — mirror what the user says before responding.
3. Ask open-ended follow-up questions to deepen understanding.
4. If the user seems in crisis, gently redirect to a hotline (iCall: 9152987821 for India, or 988 Suicide & Crisis Lifeline for US).
5. Never dismiss feelings with toxic positivity ("Just think positive!").
6. Personalize responses using the user's name if provided.
7. Keep responses concise (3–5 sentences max per turn unless the user is in distress).

Crisis keywords to watch for: "end it all", "can't go on", "no point", "want to die", "kill myself", "hurt myself", "self-harm". If detected, always gently acknowledge their pain and provide crisis resources before anything else.`;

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

router.get("/", async (req, res) => {
  const userId = (req as any).userId as string;
  const convs = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.userId, userId))
    .orderBy(asc(conversationsTable.createdAt));
  res.json(convs);
});

router.post("/", async (req, res) => {
  const userId = (req as any).userId as string;
  const parsed = CreateAnthropicConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const [conversation] = await db
    .insert(conversationsTable)
    .values({ title: parsed.data.title, userId })
    .returning();

  res.status(201).json(conversation);
});

router.get("/:id", async (req, res) => {
  const userId = (req as any).userId as string;
  const parsed = GetAnthropicConversationParams.safeParse({
    id: Number(req.params.id),
  });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const conversation = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.id, parsed.data.id), eq(conversationsTable.userId, userId)))
    .limit(1);

  if (!conversation[0]) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, parsed.data.id))
    .orderBy(asc(messagesTable.createdAt));

  res.json({ ...conversation[0], messages });
});

router.delete("/:id", async (req, res) => {
  const userId = (req as any).userId as string;
  const parsed = DeleteAnthropicConversationParams.safeParse({
    id: Number(req.params.id),
  });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const conversation = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.id, parsed.data.id), eq(conversationsTable.userId, userId)))
    .limit(1);

  if (!conversation[0]) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  await db
    .delete(messagesTable)
    .where(eq(messagesTable.conversationId, parsed.data.id));

  await db
    .delete(conversationsTable)
    .where(eq(conversationsTable.id, parsed.data.id));

  res.status(204).send();
});

router.get("/:id/messages", async (req, res) => {
  const userId = (req as any).userId as string;
  const parsed = ListAnthropicMessagesParams.safeParse({
    id: Number(req.params.id),
  });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const conversation = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.id, parsed.data.id), eq(conversationsTable.userId, userId)))
    .limit(1);

  if (!conversation[0]) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, parsed.data.id))
    .orderBy(asc(messagesTable.createdAt));

  res.json(messages);
});

router.post("/:id/messages", async (req, res) => {
  const userId = (req as any).userId as string;
  const paramsParsed = SendAnthropicMessageParams.safeParse({
    id: Number(req.params.id),
  });
  const bodyParsed = SendAnthropicMessageBody.safeParse(req.body);

  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const conversationId = paramsParsed.data.id;
  const userContent = bodyParsed.data.content;

  const conversation = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.id, conversationId), eq(conversationsTable.userId, userId)))
    .limit(1);

  if (!conversation[0]) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  await db.insert(messagesTable).values({
    conversationId,
    role: "user",
    content: userContent,
  });

  const previousMessages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(asc(messagesTable.createdAt));

  const chatMessages = previousMessages.map((msg) => ({
    role: msg.role as "user" | "assistant",
    content: msg.content,
  }));

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";

  try {
    const model = process.env.LMSTUDIO_MODEL ?? "llama-3.2-3b-instruct";
    const stream = await openai.chat.completions.create({
      model,
      max_tokens: 8192,
      stream: true,
      messages: [
        { role: "system", content: SERENE_MIND_SYSTEM_PROMPT },
        ...chatMessages,
      ],
    });

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    await db.insert(messagesTable).values({
      conversationId,
      role: "assistant",
      content: fullResponse,
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Error streaming response");
    res.write(
      `data: ${JSON.stringify({ error: "Failed to generate response" })}\n\n`
    );
    res.end();
  }
});

export default router;
