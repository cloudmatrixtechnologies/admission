
import multer from "multer";

const maxFileSize = 5 * 1024 * 1024;

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: maxFileSize,
        files: 10,
        fields: 2,
    },

    fileFilter(req, file, callback) {
        if (!allowedMimeTypes.includes(file.mimetype)) {
            return callback(
                new Error("INVALID_COLLEGE_IMAGE_TYPE")
            );
        }

        callback(null, true);
    },
});

export const receiveCollegeImages = upload.fields([
    {
        name: "thumbnailImage",
        maxCount: 1,
    },
    {
        name: "coverImage",
        maxCount: 1,
    },
    {
        name: "galleryImages",
        maxCount: 8,
    },
]);
