import type { PastUpload, UploadResult, UploadType } from "../types/upload";
import { request } from "./client";

function send(step: "preview" | "confirm", type: UploadType, file: File) {
  const body = new FormData();
  body.append("type", type);
  body.append("file", file);
  return request<UploadResult>(`/uploads/${step}`, { method: "POST", body });
}

/** Checks every row and saves nothing */
export const checkFile = (type: UploadType, file: File) =>
  send("preview", type, file);

/** Checks again and saves the good rows */
export const saveFile = (type: UploadType, file: File) =>
  send("confirm", type, file);

export const getPastUploads = () => request<PastUpload[]>("/uploads");

export const templateAddress = (type: UploadType) =>
  `/api/uploads/template?type=${type}`;
