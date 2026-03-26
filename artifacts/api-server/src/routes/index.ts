import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import offersRouter from "./offers";
import trackingRouter from "./tracking";
import withdrawalsRouter from "./withdrawals";
import notificationsRouter from "./notifications";
import adminRouter from "./admin";
import contactRouter from "./contact";
import offerwallRouter from "./offerwall";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(offersRouter);
router.use(trackingRouter);
router.use(withdrawalsRouter);
router.use(notificationsRouter);
router.use(adminRouter);
router.use(contactRouter);
router.use(offerwallRouter);
router.use(aiRouter);

export default router;
