import mongoose from "mongoose";

import {
    awsBucketName,
    awsRegion,
} from "../../config/aws.mjs";

const EXPECTED_DATABASE = "admission-panel-deletion-test";
const EXPECTED_BUCKET = "admizan-student-deletion-test-2026";
const EXPECTED_REGION = "ap-southeast-2";

export function assertAccountDeletionTestEnvironment() {
    // This restriction applies only to isolated test execution.
    if (process.env.NODE_ENV !== "test") {
        return true;
    }

    if (
        mongoose.connection.readyState !== 1 ||
        mongoose.connection.name !== EXPECTED_DATABASE
    ) {
        throw new Error(
            "ACCOUNT_DELETION_TEST_DATABASE_MISMATCH"
        );
    }

    if (awsBucketName !== EXPECTED_BUCKET) {
        throw new Error(
            "ACCOUNT_DELETION_TEST_BUCKET_MISMATCH"
        );
    }

    if (awsRegion !== EXPECTED_REGION) {
        throw new Error(
            "ACCOUNT_DELETION_TEST_REGION_MISMATCH"
        );
    }

    return true;
}