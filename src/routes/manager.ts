import { Router } from "express";
import managerController from "../controllers/managerController";
const router = Router();

router.post("/getAttendanceCount", managerController.getAttendanceCount);
router.post("/getAttendanceDetail", managerController.getAttendanceDetail);
router.post(
  "/cocoAssetActiveReminderToManagers",
  managerController.cocoAssetActiveReminderToManagers
);
router.post(
  "/getAspMechanicAttendanceDetail",
  managerController.getAspMechanicAttendanceDetail
);

export default router;
