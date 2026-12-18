
import * as awsStorage from "./s3Storage.mjs";

export async function uploadStudentPhoto(
    fileBuffer,
    studentId,
    detectedFileType,
    { signal } = {}
) {
    return awsStorage.uploadStudentPhoto(
        fileBuffer,
        studentId,
        detectedFileType,
        { signal }
    );
}

export async function deleteStudentPhoto(
    storageKey,
    options = {}
) {
    return awsStorage.deleteStudentPhoto(
        storageKey,
        options
    );
}

export async function generateStudentPhotoUrl(
    storageKey,
    format
) {
    return awsStorage.generateStudentPhotoUrl(
        storageKey,
        format
    );
}
