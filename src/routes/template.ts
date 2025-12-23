import { Router } from "express";
import templateController from "../controllers/template";
const router = Router();

router.post("/getMasterDetails", templateController.getMasterDetails);

export default router;
