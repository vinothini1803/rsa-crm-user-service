import { Router } from "express";
import roleController from "../controllers/roleController";

const router = Router();

router.post("/list", roleController.getList);
router.get("/getFormData", roleController.getFormData);
router.post("/save", roleController.save);
router.post("/delete", roleController.delete);
router.post("/updateStatus", roleController.updateStatus);

router.get("/getDetailByName", roleController.getDetailByName);
router.get("/getDetailById", roleController.getDetailById);
router.post("/getDetailByIds", roleController.getDetailByIds);
router.post("/getByIds", roleController.getByIds);
router.post("/getAllRoles", roleController.getAllRoles);

export default router;
