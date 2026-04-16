import { Router, type IRouter } from "express";
import healthRouter from "./health";
import anthropicConversationsRouter from "./anthropic/conversations";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/anthropic/conversations", anthropicConversationsRouter);

export default router;
