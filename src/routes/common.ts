import { Router } from "express";
import commonController from "../controllers/common";
const router = Router();

//Access the all endpoint routes;
router.post("/getMasterDetails", commonController.getMasterDetails);

export default router;
