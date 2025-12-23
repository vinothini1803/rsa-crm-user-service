import axios from "axios";
import { SmsLogs } from "../database/models/index";
require("dotenv").config();

//Key values get from ENV file;
export const smsInfo: any = {
  apiKey: process.env.SMS_APIKEY as string,
  senderId: process.env.SMS_SENDER_ID as string,
  dltEntityId: process.env.SMS_DLT_ENTITY_ID as string,
  loginOtpTemplateId: process.env.SMS_LOGIN_OTP_TEMPLATE_ID as string,
  apiUrl: process.env.SMS_API_URL as string,
  debugSms: process.env.SMS_DEBUG as string,
  debugMobileNo: process.env.DEBUG_MOBILE_NO as string,
};

export async function sendSms(
  smsDetails: any,
  smsInfo: any,
  dltTemplateId?: string
) {
  try {
    if (
      smsDetails &&
      smsDetails.phoneNumber &&
      smsDetails.message &&
      smsDetails.message.length > 0
    ) {
      let phoneNumber = smsDetails.phoneNumber;
      if (smsInfo.debugSms == "true" && smsInfo.debugMobileNo) {
        phoneNumber = smsInfo.debugMobileNo;
      }

      const URL = `${smsInfo.apiUrl}ver=1.0&key=${
        smsInfo.apiKey
      }&dest=91${phoneNumber}&send=${
        smsInfo.senderId
      }&text=${encodeURIComponent(smsDetails.message)}&dlt_entity_id=${
        smsInfo.dltEntityId
      }&dlt_template_id=${dltTemplateId}`;

      //SMS SEND
      const response = await axios.post(URL);

      //SAVE SMS LOGS
      const smsLogData = {
        mobileNumber: phoneNumber,
        message: smsDetails.message,
        response: response.data,
      };
      await SmsLogs.create(smsLogData);
      return {
        success: true,
        message: "SMS Sent Successfully",
        response: response.data,
      };
    } else {
      return { success: false, error: "SMS details not found" };
    }
  } catch (error: any) {
    return {
      success: false,
      error: error?.message,
    };
  }
}
