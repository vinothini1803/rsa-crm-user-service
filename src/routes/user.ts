import { Router } from "express";

import userController from "../controllers/userController";
import buddyAppController from "../controllers/buddyAppController";

const router = Router();

router.post("/login", userController.login);
router.post("/getAuthToken", userController.getAuthToken);
router.post("/changePassword", userController.changePassword);
router.post("/logout", userController.logout);
router.post("/register", userController.register);
router.post("/update", userController.updateUser);
router.get("/getAllUsers", userController.getUsers);
router.post("/getUser", userController.getUser);
router.post("/updatePassword", userController.updateUserPassword);
router.get("/getCallCenterByAgent", userController.getCallCenterByAgent);
router.post("/getClientsByUser", userController.getClientsByUser);
router.get("/getEntityUser", userController.getEntityUser);
router.get(
  "/sendLoginCredentialMailToUser",
  userController.sendLoginCredentialMailToUser
);
router.post("/forgotPassword", userController.forgotPassword);
router.post("/resetPassword", userController.resetPassword);
router.get("/generatePassword", userController.generatePassword);
router.post("/getUserByUserName", userController.getUserByUserName);
router.post("/createImportDataAsUser", userController.createImportDataAsUser);
router.post("/getRegionalManager", userController.getRegionalManager);
router.post("/updateFcmToken", userController.updateFcmToken);
router.post("/getUsersByRole", userController.getUsersByRole);
router.post("/getUserIdsByRole", userController.getUserIdsByRole);
router.post("/fetchUsersFcmToken", userController.fetchUsersFcmToken);
router.post(
  "/getUserFCMTokenByCallCenterId",
  userController.getUserFCMTokenByCallCenterId
);
router.post("/getUserFCMTokenByRoleId", userController.getUserFCMTokenByRoleId);
router.post("/getTLFCMTokenByAgentId", userController.getTLFCMTokenByAgentId);
router.post("/getSMEFCMTokenByAgentId", userController.getSMEFCMTokenByAgentId);
router.post("/getFCMTokenById", userController.getFCMTokenById);
router.post("/getFCMTokenByAgentName", userController.getFCMTokenByAgentName);

router.post("/removeInvalidFCMToken", userController.removeInvalidFCMToken);

//ATTENDANCE
router.post("/attendanceStartShift", userController.attendanceStartShift);
router.post("/attendanceVehicleChange", userController.attendanceVehicleChange);
router.post("/attendanceExtendShift", userController.attendanceExtendShift);
router.post("/attendanceEndShift", userController.attendanceEndShift);
router.post("/checkAttendanceShiftStatus", userController.checkAttendanceShiftStatus);
router.post("/checkOwnPatrolVehicleActiveShift", userController.checkOwnPatrolVehicleActiveShift);
router.post("/attendance/autoEndShift", userController.attendanceAutoEndShift);
router.post(
  "/attendance/autoStartShift",
  userController.attendanceAutoStartShift
);
router.post(
  "/attendance/shiftEndReminder",
  userController.attendanceShiftEndReminder
);
router.post("/updateUserStatus", userController.updateUserStatus);
router.post("/getUserStatus", userController.getUserStatus);
router.post("/autoEndBreaksExceedingLimits", userController.autoEndBreaksExceedingLimits);
router.put("/updateUserLogin", userController.updateUserLogin);
router.post(
  "/attendance/technician/calendar",
  userController.attendanceTechnicianCalendar
);

router.post(
  "/attendance/allTechnicians/calendar",
  userController.attendanceAllTechniciansCalendar
);

router.post("/import/getUserDetails", userController.importGetUserDetails);

//RSA ASP OVERALL MAP VIEW LOGIN DETAIL
router.post(
  "/rsa/asp/overAllMapView/loginDetail",
  userController.rsaAspOverAllMapViewLoginDetail
);

//RSA TECHNICIAN OVERALL MAP VIEW LOGIN DETAIL
router.post(
  "/rsa/technician/overAllMapView/loginDetail",
  userController.rsaTechnicianOverAllMapViewLoginDetail
);
router.post("/checkUserWithRole", userController.checkUserWithRole);

router.post("/getAgentsByRole", userController.getAgentsByRole);

router.get("/getMechanicLoginData", userController.getMechanicLoginData);

router.post("/generateLoginOtp", userController.generateLoginOtp);

// BUDDY APP ROUTES
router.post("/buddyApp/sendOtp", buddyAppController.sendOtp);
router.post("/buddyApp/verifyOtp", buddyAppController.verifyOtp);
router.post("/buddyApp/resendOtp", buddyAppController.resendOtp);
router.post("/buddyApp/logout", buddyAppController.logout);

router.post("/import/getUserDetails", userController.importGetUserDetails);

// Map View Filters
router.post("/mapViewFilters/save", userController.saveMapViewFilters);
router.get("/mapViewFilters/get", userController.getMapViewFilters);
router.post("/mapViewFilters/delete", userController.deleteMapViewFilters);

export default router;
