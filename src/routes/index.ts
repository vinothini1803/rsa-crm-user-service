import bodyParser from "body-parser";
import user from "./user";
import role from "./role";
import seeder from "./seeder";
import userMaster from "./userMaster";
import manager from "./manager";
import { Router } from "express";
import template from "./template";
import common from "./common";

const jsonParser = bodyParser.json({ limit: "50mb" });
const router = Router();

router.get("/", (req: any, res: any) => {
  res.status(200).send({
    message: "Welcome to the User Service API!",
  });
  return;
});

router.use("/user", jsonParser, user);
router.use("/role", jsonParser, role);
router.use("/seeder", jsonParser, seeder);
router.use("/userMaster", jsonParser, userMaster);
router.use("/manager", jsonParser, manager);
router.use("/template", jsonParser, template);
router.use("/common", jsonParser, common);

export default router;
