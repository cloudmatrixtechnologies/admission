
import cloudinary from "../../config/cloudinary.mjs";
import { createReadStream } from "node:fs";

const originalDocumentFolder =
  "admission-panel/student-documents/originals";

const allowedFormats = [
  "pdf",
  "jpg",
  "jpeg",
  "png",
  "webp",
];

const uploadChunkSize = 6 * 1024 * 1024;

export async function uploadOriginalDocument({
  filePath,
  originalStorageKey,
  originalFormat,
}) {
  if (
    typeof filePath !== "string" ||
    !filePath ||
    typeof originalStorageKey !== "string" ||
    !originalStorageKey ||
    originalStorageKey.startsWith("/") ||
    originalStorageKey.endsWith("/") ||
    !allowedFormats.includes(originalFormat)
  ) {
    throw new Error("INVALID_STUDENT_DOCUMENT_UPLOAD_DETAILS");
  }

  return new Promise((resolve, reject) => {
    let settled = false;

    const finish = async (error, result) => {
      if (settled) return;
      settled = true;

      if (error) {
        reject(error);
        return;
      }

      const isPdf = originalFormat === "pdf";
      const pageCount = isPdf ? result?.pages : 1;

      const invalidPageCount =
        isPdf &&
        (!Number.isSafeInteger(pageCount) || pageCount < 1);

      const invalidUploadResult =
        !result?.public_id ||
        !result?.format ||
        !result?.bytes ||
        result.public_id !== originalStorageKey;

      if (invalidUploadResult || invalidPageCount) {
        if (result?.public_id) {
          try {
            await cloudinary.uploader.destroy(result.public_id, {
              resource_type: "image",
              type: "authenticated",
              invalidate: true,
            });
          } catch (cleanupError) {
            console.error(
              "Failed to clean up invalid student document upload:",
              cleanupError
            );
          }
        }

        reject(
          new Error(
            invalidPageCount
              ? "INVALID_STUDENT_DOCUMENT_PAGE_COUNT"
              : "STUDENT_DOCUMENT_UPLOAD_FAILED"
          )
        );

        return;
      }

      resolve({
        storageKey: result.public_id,
        format: result.format,
        bytes: result.bytes,
        pageCount,
      });
    };

    const uploadStream =
      cloudinary.uploader.upload_chunked_stream(
        {
          asset_folder: originalDocumentFolder,
          public_id: originalStorageKey,
          resource_type: "image",
          type: "authenticated",
          chunk_size: uploadChunkSize,
          allowed_formats: allowedFormats,
          overwrite: false,
          unique_filename: false,
        },
        (error, result) => {
          if (error) {
            void finish(error);
            return;
          }

          if (result?.done !== true) {
            return;
          }

          void finish(null, result);
        }
      );

    const fileStream = createReadStream(filePath);

    fileStream.on("error", (error) => {
      uploadStream.destroy();
      void finish(error);
    });

    uploadStream.on("error", (error) => {
      void finish(error);
    });

    fileStream.pipe(uploadStream);
  });
}
