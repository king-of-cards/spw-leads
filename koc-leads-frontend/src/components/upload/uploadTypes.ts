import type { UploadType } from "../../types/upload";

export const UPLOAD_TYPES: Record<
  UploadType,
  { label: string; about: string }
> = {
  new_leads: {
    label: "Add new leads",
    about:
      "Needs phone, fullname and pincode. The app chooses the sheet, agent and store by itself.",
  },
  update_sheet1: {
    label: "Update Sheet 1 leads",
    about:
      "Finds each lead by phone, then saves converted, amount, order_id and remark.",
  },
  update_sheet2: {
    label: "Update Sheet 2 leads",
    about:
      "Finds each lead by phone, then saves converted, amount, order_id and remark.",
  },
  update_sheet3: {
    label: "Update Sheet 3 leads",
    about: "Finds each lead by phone, then saves amount, order_id and remark.",
  },
};
