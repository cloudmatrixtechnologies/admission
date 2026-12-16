import * as awsStorage from "./s3Storage.mjs";

export async function uploadStudentPhoto(
    fileBuffer,
    studentId,
    detectedFileType
) {
    return awsStorage.uploadStudentPhoto(
        fileBuffer,
        studentId,
        detectedFileType
    );
}

export async function deleteStudentPhoto(storageKey) {
    return awsStorage.deleteStudentPhoto(storageKey);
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