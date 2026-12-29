
import {
    SSMClient,
    GetParametersByPathCommand,
} from "@aws-sdk/client-ssm";

const AWS_REGION = "ap-south-1";
const PARAMETER_PATH = "/admizan/production/backend/";

const ALLOWED_PARAMETERS = new Set([
    "NODE_ENV",
    "PORT",
    "AWS_REGION",
    "AWS_S3_BUCKET_NAME",
    "STUDENT_DOCUMENT_STORAGE_PROVIDER",
    "STUDENT_DOCUMENT_MAX_SIZE_MB",
    "VALKEY_HOST",
    "VALKEY_PORT",
    "VALKEY_CACHE_NAME",
    "VALKEY_USER_ID",
    "OTP_DELIVERY_MODE",
    "FAST2SMS_API_KEY",
    "FAST2SMS_SENDER_ID",
    "FAST2SMS_MESSAGE_ID",
    "MONGODB_URI",
    "JWT_SECRET",
    "OTP_HMAC_SECRET",
    "FRONTEND_URLS",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
]);

const REQUIRED_PARAMETERS = new Set([
    "NODE_ENV",
    "MONGODB_URI",
    "JWT_SECRET",
    "OTP_HMAC_SECRET",
    "FRONTEND_URLS",
    "AWS_REGION",
    "AWS_S3_BUCKET_NAME",
    "STUDENT_DOCUMENT_STORAGE_PROVIDER",
    "OTP_DELIVERY_MODE",
    "FAST2SMS_API_KEY",
    "FAST2SMS_SENDER_ID",
    "FAST2SMS_MESSAGE_ID",
    "VALKEY_HOST",
    "VALKEY_CACHE_NAME",
    "VALKEY_USER_ID",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
]);

async function loadProductionParameters() {
    if (process.env.NODE_ENV !== "production") {
        throw new Error(
            "Production bootstrap requires NODE_ENV=production"
        );
    }

    const ssmClient = new SSMClient({
        region: AWS_REGION,
    });

    let nextToken;
    let loadedCount = 0;
    let awsRegionLoaded = false;
    const loadedParameters = new Set();

    try {
        do {
            const response = await ssmClient.send(
                new GetParametersByPathCommand({
                    Path: PARAMETER_PATH,
                    Recursive: true,
                    WithDecryption: true,
                    MaxResults: 10,
                    ...(nextToken ? { NextToken: nextToken } : {}),
                })
            );

            for (const parameter of response.Parameters ?? []) {
                if (
                    !parameter.Name ||
                    !parameter.Name.startsWith(PARAMETER_PATH) ||
                    typeof parameter.Value !== "string"
                ) {
                    throw new Error(
                        "SSM returned an invalid production parameter"
                    );
                }

                const envName = parameter.Name.slice(
                    PARAMETER_PATH.length
                );

                if (!/^[A-Z][A-Z0-9_]*$/.test(envName)) {
                    throw new Error(
                        "SSM contains an invalid environment parameter name"
                    );
                }

                if (!ALLOWED_PARAMETERS.has(envName)) {
                    throw new Error(
                        `SSM contains an unapproved parameter: ${envName}`
                    );
                }

                if (
                    envName === "NODE_ENV" &&
                    parameter.Value !== "production"
                ) {
                    throw new Error(
                        "SSM NODE_ENV must be production"
                    );
                }

                if (envName === "AWS_REGION") {
                    if (parameter.Value !== AWS_REGION) {
                        throw new Error(
                            "SSM AWS_REGION does not match the production region"
                        );
                    }

                    awsRegionLoaded = true;
                }

                process.env[envName] = parameter.Value;
                loadedParameters.add(envName);
                loadedCount++;
            }

            nextToken = response.NextToken;
        } while (nextToken);

        if (loadedCount === 0) {
            throw new Error(
                "No production parameters were found in SSM"
            );
        }

        if (!awsRegionLoaded) {
            throw new Error(
                "SSM AWS_REGION parameter is missing"
            );
        }

        const missingParameters = [
            ...REQUIRED_PARAMETERS,
        ].filter(name => !loadedParameters.has(name));

        if (missingParameters.length > 0) {
            throw new Error(
                `Required SSM parameters are missing: ${missingParameters.join(", ")}`
            );
        }

        console.log(
            `Loaded ${loadedCount} production parameters from SSM.`
        );
    } finally {
        ssmClient.destroy();
    }
}

try {
    await loadProductionParameters();

    // Connect Valkey before importing routes that initialize RedisStore.
    const { connectValkey } = await import("./config/valkey.mjs");
    await connectValkey();

    // Import the application only after SSM loading and Valkey connection.
    // This allows env.mjs and RedisStore to initialize safely.
    await import("./server.mjs");
} catch (error) {
    console.error(
        "Production bootstrap failed:",
        error.message
    );

    process.exit(1);
}
