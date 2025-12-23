import { Router } from "express";
import seederController from "../controllers/seederController";
const router = Router();

//Access the all endpoint routes;
router.get("/", seederController.seed);
router.get("/permission", seederController.permissionSeeder);
router.get("/regionalManager", seederController.regionalManagerSeeder);
router.get("/userData", seederController.userDataSeeder);
router.get(
  "/nationalAndZonalManagerMapping",
  seederController.nationalAndZonalManagerMappingSeeder
);

router.get("/permissionRole", seederController.permissionRoleSeeder);

router.post("/userPasswordUpdate", seederController.userPasswordUpdateSeeder);

export default router;
