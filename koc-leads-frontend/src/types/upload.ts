export type UploadType =
  | "new_leads"
  | "update_sheet1"
  | "update_sheet2"
  | "update_sheet3";

/** The answer after checking or saving a file. saved_rows is 0 after a check. */
export interface UploadResult {
  file_name: string;
  upload_type: UploadType;
  total_rows: number;
  good_rows: number;
  saved_rows: number;
  errors: { row_number: number; reason: string }[];
  ignored_columns: string[];
}

export interface PastUpload {
  id: number;
  file_name: string;
  upload_type: UploadType;
  total_rows: number;
  saved_rows: number;
  error_rows: number;
  uploaded_by: string;
  created_at: string;
}
