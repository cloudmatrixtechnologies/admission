
import { randomUUID } from "node:crypto";

import {
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import {
    s3Client,
    awsBucketName,
} from "../../config/aws.mjs";

const signedUrlExpirationSeconds = 300;

const allowedImageTypes = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
};

const allowedFormats = ["jpg", "jpeg", "png", "webp"];

const studentPhotoFolder = "student-photos/";

function validateStudentPhotoStorageKey(storageKey) {
    if (
        typeof storageKey !== "string" ||
        !storageKey.trim() ||
        storageKey !== storageKey.trim() ||
        !storageKey.startsWith(studentPhotoFolder) ||
        storageKey.startsWith("/") ||
        storageKey.includes("\\") ||
        /[\u0000-\u001F\u007F]/.test(storageKey)
    ) {
        throw new Error("INVALID_STUDENT_PHOTO_STORAGE_KEY");
    }

    const segments = storageKey.split("/");

    if (
        segments.length !== 3 ||
        segments[0] !== "student-photos" ||
        !/^[a-f0-9]{24}$/i.test(segments[1]) ||
        !segments[2] ||
        segments[2] === "." ||
        segments[2] === ".."
    ) {
        throw new Error("INVALID_STUDENT_PHOTO_STORAGE_KEY");
    }

    return storageKey;
}

function validateAbortSignal(signal) {
    if (
        signal !== undefined &&
        (
            typeof signal.aborted !== "boolean" ||
            typeof signal.addEventListener !== "function"
        )
    ) {
        throw new Error("INVALID_ABORT_SIGNAL");
    }
}

function throwIfAborted(signal, errorCode) {
    if (signal?.aborted) {
        throw signal.reason || new Error(errorCode);
    }
}

export async function uploadStudentPhoto(
    fileBuffer,
    studentId,
    detectedFileType,
    { signal, onStorageKey } = {}
) {
    if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
        throw new Error("INVALID_IMAGE_BUFFER");
    }

    if (
        !studentId ||
        !/^[a-f0-9]{24}$/i.test(studentId)
    ) {
        throw new Error("INVALID_STUDENT_ID");
    }

    validateAbortSignal(signal);

    if (
        onStorageKey !== undefined &&
        typeof onStorageKey !== "function"
    ) {
        throw new Error("INVALID_STORAGE_KEY_CALLBACK");
    }

    throwIfAborted(signal, "STUDENT_PHOTO_UPLOAD_ABORTED");

    const mimeType = detectedFileType?.mime;
    const format = allowedImageTypes[mimeType];

    if (!format) {
        throw new Error("INVALID_STUDENT_PHOTO_FORMAT");
    }

    const storageKey =
        `${studentPhotoFolder}${studentId}/${randomUUID()}.${format}`;

    // Record the key before sending the upload request to S3.
    onStorageKey?.(storageKey);

    throwIfAborted(signal, "STUDENT_PHOTO_UPLOAD_ABORTED");

    await s3Client.send(
        new PutObjectCommand({
            Bucket: awsBucketName,
            Key: storageKey,
            Body: fileBuffer,
            ContentType: mimeType,
            CacheControl: "private, no-cache",
        }),
        {
            abortSignal: signal,
        }
    );

    throwIfAborted(signal, "STUDENT_PHOTO_UPLOAD_ABORTED");

    return {
        storageKey,
        format,
        bytes: fileBuffer.length,
    };
}

export async function generateStudentPhotoUrl(
    storageKey,
    format
) {
    const safeStorageKey =
        validateStudentPhotoStorageKey(storageKey);

    if (!allowedFormats.includes(format)) {
        throw new Error("INVALID_STUDENT_PHOTO_FORMAT");
    }

    const mimeType = {
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
    }[format];

    const command = new GetObjectCommand({
        Bucket: awsBucketName,
        Key: safeStorageKey,
        ResponseContentType: mimeType,
        ResponseContentDisposition: "inline",
    });

    return getSignedUrl(
        s3Client,
        command,
        {
            expiresIn: signedUrlExpirationSeconds,
        }
    );
}

export async function deleteStudentPhoto(
    storageKey,
    { signal } = {}
) {
    const safeStorageKey =
        validateStudentPhotoStorageKey(storageKey);

    validateAbortSignal(signal);

    throwIfAborted(signal, "STUDENT_PHOTO_DELETE_ABORTED");

    await s3Client.send(
        new DeleteObjectCommand({
            Bucket: awsBucketName,
            Key: safeStorageKey,
        }),
        {
            abortSignal: signal,
        }
    );

    throwIfAborted(
        signal,
        "STUDENT_PHOTO_DELETE_ABORTED"
    );
}
