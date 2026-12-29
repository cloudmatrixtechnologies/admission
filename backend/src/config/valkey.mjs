
import { createCluster } from "redis";
import { ElastiCacheIAMAuthTokenManager } from "@aws/developer-toolkit-elasticache";

let valkeyClient = null;
let tokenManager = null;
let connectPromise = null;

export async function connectValkey() {
    if (valkeyClient?.isReady) {
        return valkeyClient;
    }

    if (connectPromise) {
        return connectPromise;
    }

    connectPromise = (async () => {
        const host = process.env.VALKEY_HOST;
        const port = Number(process.env.VALKEY_PORT || 6379);
        const cacheName = process.env.VALKEY_CACHE_NAME;
        const userId = process.env.VALKEY_USER_ID;
        const region = process.env.AWS_REGION;

        if (!host || !cacheName || !userId || !region) {
            throw new Error(
                "Missing required Valkey environment configuration"
            );
        }

        if (!Number.isInteger(port) || port < 1 || port > 65535) {
            throw new Error("Invalid VALKEY_PORT configuration");
        }

        // Active Node Redis credential subscriptions.
        const credentialListeners = new Set();

        const authManager =
            await ElastiCacheIAMAuthTokenManager.create({
                serverlessCacheName: cacheName,
                userId,
                region,
                refreshAfterSeconds: 300,

                // Notify Node Redis whenever AWS installs a new token.
                onTokenChanged: (token) => {
                    console.log(
                        "Valkey IAM credentials refreshed; notifying active subscriptions."
                    );

                    for (const subscription of credentialListeners) {
                        if (subscription.ready) {
                            subscription.listener.onNext({
                                username: userId,
                                password: token,
                            });
                        }
                    }
                },
            });

        const credentialsProvider = {
            type: "streaming-credentials-provider",

            subscribe: async (listener) => {
                const subscription = {
                    listener,
                    ready: false,
                };

                credentialListeners.add(subscription);

                try {
                    const [username, password] =
                        await authManager.getCredentials();

                    subscription.ready = true;

                    return [
                        { username, password },
                        {
                            dispose: () => {
                                credentialListeners.delete(subscription);
                            },
                        },
                    ];
                } catch (error) {
                    credentialListeners.delete(subscription);
                    throw error;
                }
            },

            onReAuthenticationError: (error) => {
                console.error(
                    "Valkey re-authentication failed:",
                    error.message
                );
            },
        };

        const client = createCluster({
            rootNodes: [
                {
                    url: `rediss://${host}:${port}`,
                },
            ],
            defaults: {
                socket: {
                    tls: true,

                    // Retry temporary connection failures
                    // with bounded exponential backoff.
                    reconnectStrategy: (retries) => {
                        const delay = Math.min(
                            250 * 2 ** retries,
                            5000
                        );

                        const jitter = Math.floor(
                            Math.random() * 250
                        );

                        return delay + jitter;
                    },
                },
                credentialsProvider,
            },
        });

        client.on("error", (error) => {
            console.error(
                "Valkey connection error:",
                error.message
            );
        });

        try {
            await client.connect();

            tokenManager = authManager;
            valkeyClient = client;

            console.log("Valkey connected successfully");

            return client;
        } catch (error) {
            authManager.close();
            client.destroy();
            throw error;
        }
    })();

    try {
        return await connectPromise;
    } finally {
        connectPromise = null;
    }
}


export async function closeValkey() {
    const client = valkeyClient;
    const manager = tokenManager;

    // Clear references before cleanup.
    valkeyClient = null;
    tokenManager = null;

    let cleanupError = null;

    try {
        if (client) {
            await client.close();
        }
    } catch (error) {
        cleanupError = error;
    }

    try {
        if (manager) {
            manager.close();
        }
    } catch (error) {
        if (!cleanupError) {
            cleanupError = error;
        } else {
            console.error(
                "Valkey token manager cleanup failed:",
                error.message
            );
        }
    }

    if (cleanupError) {
        throw cleanupError;
    }
}


export function getValkeyClient() {
    if (!valkeyClient) {
        throw new Error("Valkey client is not connected");
    }

    return valkeyClient;
}
