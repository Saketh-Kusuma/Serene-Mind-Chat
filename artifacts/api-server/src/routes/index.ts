import { Router, type IRouter } from "express";
import healthRouter from "./health";
import anthropicConversationsRouter from "./anthropic/conversations";
import moodRouter from "./mood";
import supportRouter from "./support";
import emergencyRouter from "./emergency";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/anthropic/conversations", anthropicConversationsRouter);
router.use("/mood", moodRouter);
router.use("/support", supportRouter);
router.use("/emergency", emergencyRouter);

export default router;
