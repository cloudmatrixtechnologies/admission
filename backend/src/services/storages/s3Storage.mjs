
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
        !storageKey.startsWith(studentPhotoFolder) ||
        storageKey.startsWith("/") ||
        storageKey.includes("\\") ||
        storageKey.split("/").includes("..")
    ) {
        throw new Error("INVALID_STUDENT_PHOTO_STORAGE_KEY");
    }

    return storageKey;
}

export async function uploadStudentPhoto(
    fileBuffer,
    studentId,
    detectedFileType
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

    const mimeType = detectedFileType?.mime;
    const format = allowedImageTypes[mimeType];

    if (!format) {
        throw new Error("INVALID_STUDENT_PHOTO_FORMAT");
    }

    const storageKey =
        `${studentPhotoFolder}${studentId}/${randomUUID()}.${format}`;

    await s3Client.send(
        new PutObjectCommand({
            Bucket: awsBucketName,
            Key: storageKey,
            Body: fileBuffer,
            ContentType: mimeType,
            CacheControl: "private, no-cache",
        })
    );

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

export async function deleteStudentPhoto(storageKey) {
    const safeStorageKey =
        validateStudentPhotoStorageKey(storageKey);

    await s3Client.send(
        new DeleteObjectCommand({
            Bucket: awsBucketName,
            Key: safeStorageKey,
        })
    );
}
