
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";

import {
    DeleteObjectCommand,
    GetObjectCommand,
    HeadObjectCommand,
    PutObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import {
    s3Client,
    awsBucketName,
} from "../../config/aws.mjs";

const signedUrlExpirationSeconds = 300;

const allowedContentTypes = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
};

function getOriginalContentType(originalFormat) {
    const contentType = allowedContentTypes[originalFormat];

    if (!contentType) {
        throw new Error("UNSUPPORTED_STUDENT_DOCUMENT_FORMAT");
    }

    return contentType;
}

function validateStorageKey(storageKey) {
    if (
        typeof storageKey !== "string" ||
        !storageKey.trim() ||
        !storageKey.startsWith("originals/") ||
        storageKey.includes("\\") ||
        /[\u0000-\u001F\u007F]/.test(storageKey)
    ) {
        throw new Error("INVALID_DOCUMENT_STORAGE_KEY");
    }

    const segments = storageKey.split("/");

    if (
        segments.length !== 2 ||
        segments.some(
            (segment) =>
                !segment ||
                segment === "." ||
                segment === ".."
        ) ||
        !segments[1].startsWith("student-")
    ) {
        throw new Error("INVALID_DOCUMENT_STORAGE_KEY");
    }

    return storageKey;
}

function getOriginalObjectKey(originalStorageKey, originalFormat) {
    if (
        typeof originalStorageKey !== "string" ||
        !originalStorageKey.trim() ||
        originalStorageKey.startsWith("/") ||
        originalStorageKey.includes("\\") ||
        originalStorageKey.split("/").includes("..")
    ) {
        throw new Error("INVALID_ORIGINAL_STORAGE_KEY");
    }

    getOriginalContentType(originalFormat);

    const storageKey = originalStorageKey.startsWith("originals/")
        ? originalStorageKey
        : `originals/${originalStorageKey}.${originalFormat}`;

    return validateStorageKey(storageKey);
}

function getSafeFileName(fileName) {
    return String(fileName || "student-document")
        .replace(/[\r\n"\\]/g, "_")
        .slice(0, 255);
}

export async function uploadOriginalDocument({
    filePath,
    originalStorageKey,
    originalFormat,
    signal,
}) {
    if (!filePath) {
        throw new Error("DOCUMENT_FILE_PATH_REQUIRED");
    }

    if (signal && typeof signal.addEventListener !== "function") {
        throw new Error("INVALID_DOCUMENT_UPLOAD_ABORT_SIGNAL");
    }

    if (signal?.aborted) {
        throw signal.reason ||
            new Error("STUDENT_DOCUMENT_UPLOAD_CANCELLED");
    }

    const fileDetails = await stat(filePath);

    if (!fileDetails.isFile() || fileDetails.size < 1) {
        throw new Error("INVALID_DOCUMENT_FILE");
    }

    if (signal?.aborted) {
        throw signal.reason ||
            new Error("STUDENT_DOCUMENT_UPLOAD_CANCELLED");
    }

    const storageKey = getOriginalObjectKey(
        originalStorageKey,
        originalFormat
    );

    const fileStream = createReadStream(filePath);

    try {
        const command = new PutObjectCommand({
            Bucket: awsBucketName,
            Key: storageKey,
            Body: fileStream,
            ContentType: getOriginalContentType(originalFormat),
            ContentLength: fileDetails.size,
        });

        await s3Client.send(command, {
            abortSignal: signal,
        });

        if (signal?.aborted) {
            throw signal.reason ||
                new Error("STUDENT_DOCUMENT_UPLOAD_CANCELLED");
        }

        return {
            storageKey,
            format: originalFormat,
            bytes: fileDetails.size,
        };
    } catch (error) {
        if (signal?.aborted && signal.reason) {
            throw signal.reason;
        }

        throw error;
    } finally {
        if (!fileStream.destroyed) {
            fileStream.destroy();
        }
    }
}

export async function checkOriginalDocument({
    storageKey,
}) {
    const safeStorageKey = validateStorageKey(storageKey);

    try {
        const result = await s3Client.send(
            new HeadObjectCommand({
                Bucket: awsBucketName,
                Key: safeStorageKey,
            })
        );

        return {
            exists: true,
            storageKey: safeStorageKey,
            bytes: result.ContentLength,
            contentType: result.ContentType,
            etag: result.ETag,
            lastModified: result.LastModified,
        };
    } catch (error) {
        const isMissingObject =
            error.name === "NotFound" ||
            error.name === "NoSuchKey" ||
            error.$metadata?.httpStatusCode === 404;

        if (isMissingObject) {
            return {
                exists: false,
                storageKey: safeStorageKey,
            };
        }

        throw error;
    }
}

export async function generateOriginalViewUrl({
    storageKey,
    originalFormat,
}) {
    const safeStorageKey = validateStorageKey(storageKey);
    const contentType = getOriginalContentType(originalFormat);

    return getSignedUrl(
        s3Client,
        new GetObjectCommand({
            Bucket: awsBucketName,
            Key: safeStorageKey,
            ResponseContentType: contentType,
            ResponseContentDisposition: "inline",
        }),
        {
            expiresIn: signedUrlExpirationSeconds,
        }
    );
}

export async function generateOriginalDownloadUrl({
    storageKey,
    fileName,
    originalFormat,
}) {
    const safeStorageKey = validateStorageKey(storageKey);
    const safeFileName = getSafeFileName(fileName);

    const commandParameters = {
        Bucket: awsBucketName,
        Key: safeStorageKey,
        ResponseContentDisposition:
            `attachment; filename="${safeFileName}"`,
    };

    if (originalFormat) {
        commandParameters.ResponseContentType =
            getOriginalContentType(originalFormat);
    }

    return getSignedUrl(
        s3Client,
        new GetObjectCommand(commandParameters),
        {
            expiresIn: signedUrlExpirationSeconds,
        }
    );
}

export async function deleteDocumentAsset({
    storageKey,
    signal,
}) {
    const safeStorageKey = validateStorageKey(storageKey);

    if (
        signal &&
        typeof signal.addEventListener !== "function"
    ) {
        throw new Error("INVALID_DOCUMENT_DELETE_ABORT_SIGNAL");
    }

    if (signal?.aborted) {
        throw signal.reason ||
            new Error("STUDENT_DOCUMENT_DELETE_CANCELLED");
    }

    await s3Client.send(
        new DeleteObjectCommand({
            Bucket: awsBucketName,
            Key: safeStorageKey,
        }),
        {
            abortSignal: signal,
        }
    );

    if (signal?.aborted) {
        throw new Error("DOCUMENT_ASSET_DELETE_ABORTED");
    }

    return {
        deleted: true,
        storageKey: safeStorageKey,
    };
}

export async function getOriginalDocumentStream({
    storageKey,
    range,
}) {
    const safeStorageKey = validateStorageKey(storageKey);

    if (
        range !== undefined &&
        (
            typeof range !== "string" ||
            !/^bytes=\d*-\d*$/.test(range) ||
            range === "bytes=-"
        )
    ) {
        throw new Error("INVALID_DOCUMENT_RANGE");
    }

    const command = new GetObjectCommand({
        Bucket: awsBucketName,
        Key: safeStorageKey,
        ...(range ? { Range: range } : {}),
    });

    const result = await s3Client.send(command);

    return {
        body: result.Body,
        contentLength: result.ContentLength,
        contentType: result.ContentType,
        contentRange: result.ContentRange,
        acceptRanges: result.AcceptRanges || "bytes",
        statusCode: result.$metadata?.httpStatusCode || 200,
    };
}
