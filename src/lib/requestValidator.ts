import { Validator } from "node-input-validator";
export namespace RequestValidator {
  export async function validateParams(payload: any, validateData: any) {
    try {
      const v = new Validator(payload, validateData);
      const matched = await v.check();
      if (!matched) {
        let errors: any = [];
        for (const key of Object.keys(validateData)) {
          if (v.errors[key]) {
            errors.push(v.errors[key].message);
          }
        }
        return errors;
      }
      return "";
    } catch (error: any) {
      throw error;
    }
  }
}

export default RequestValidator;
