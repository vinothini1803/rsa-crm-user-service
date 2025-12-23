//Import Requirement's;
import { Router } from "express";
import userMasterController from "../controllers/userMasterController";
const router = Router();

router.get("/getList", userMasterController.getList);
router.get("/getFormData", userMasterController.getFormData);
router.post("/save", userMasterController.saveAndUpdate);
router.put("/updateStatus", userMasterController.updateStatus);
router.put("/delete", userMasterController.delete);
router.post("/userImport", userMasterController.userImport);
router.get("/userExport", userMasterController.userExport);

router.get("/getEntityUser", userMasterController.getEntityUser);
router.post("/getAllEntityUsers", userMasterController.getAllEntityUsers);
router.post("/getUserClients", userMasterController.getUserClients);

router.post("/getUserObjects", userMasterController.getUserObjects);
router.post("/getUsersByRole", userMasterController.getUsersByRole);

router.post(
  "/getUsersByManagerRole",
  userMasterController.getUsersByManagerRole
);
router.post("/getUsersByRoles", userMasterController.getUsersByRoles);

router.post('/userSkillImport', userMasterController.userSkillImport);
router.get('/userSkillExport', userMasterController.userSkillExport);

router.post(
  "/getEntityUserByWherClause",
  userMasterController.getEntityUserByWherClause
);

//Master Export;
export default router;
