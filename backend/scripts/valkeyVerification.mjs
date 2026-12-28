
import assert from "node:assert/strict";
import express from "express";
import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";

import {
    connectValkey,
    getValkeyClient,
    closeValkey,
} from "../src/config/valkey.mjs";

const phase = process.env.VALKEY_TEST_PHASE || "commands";
const runId = process.env.VALKEY_TEST_RUN_ID;
const clientKey =
    process.env.VALKEY_TEST_CLIENT_KEY || "ec2-shared-check";

const prefix = "admizan:auth-ratelimit:verification:";

if (!runId || !/^[a-zA-Z0-9_-]{8,64}$/.test(runId)) {
    throw new Error(
        "Set VALKEY_TEST_RUN_ID to a unique 8-64 character identifier."
    );
}

if (!["commands", "seed", "verify", "expiry", "reconnect", "refresh"].includes(phase)) {
    throw new Error("Invalid VALKEY_TEST_PHASE.");
}

if (!/^[a-zA-Z0-9_-]{1,64}$/.test(clientKey)) {
    throw new Error("Invalid VALKEY_TEST_CLIENT_KEY.");
}

const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));

let server;


function log(message) {
    console.log(`[Valkey Verification] ${message}`);
}
async function checkValkeyHealth(client) {
  const key = `${prefix}${runId}:health`;
  const value = String(Date.now());

  const setResult = await client.sendCommand(
    key,
    false,
    ["SET", key, value, "PX", "60000"]
  );

  assert.equal(setResult, "OK");

  const storedValue = await client.sendCommand(
    key,
    true,
    ["GET", key]
  );

  assert.equal(storedValue, value);
}
async function connect() {
  await connectValkey();

  const client = getValkeyClient();

  assert.equal(client.isReady, true);

  await checkValkeyHealth(client);

  log("IAM authentication, TLS connection and SET/GET health check: PASS");

  return client;
}

async function runCommands(client) {
    const key = `${prefix}${runId}:commands`;

    const setResult = await client.sendCommand(
        key,
        false,
        ["SET", key, "1", "PX", "60000"]
    );

    assert.equal(setResult, "OK");

    const incrementResult = await client.sendCommand(
        key,
        false,
        ["INCR", key]
    );

    assert.equal(Number(incrementResult), 2);

    const value = await client.sendCommand(
        key,
        true,
        ["GET", key]
    );

    assert.equal(value, "2");

    const ttl = Number(
        await client.sendCommand(key, true, ["PTTL", key])
    );

    assert.ok(ttl > 0);

    const decrementResult = await client.sendCommand(
        key,
        false,
        ["DECR", key]
    );

    assert.equal(Number(decrementResult), 1);

    const afterDecrement = await client.sendCommand(
        key,
        true,
        ["GET", key]
    );

    assert.equal(afterDecrement, "1");

    log("SET: PASS");
    log("INCR: PASS");
    log("GET: PASS");
    log("PTTL: PASS");
    log("DECR in authentication namespace: PASS");

    const lua = "return redis.call('INCR', KEYS[1])";

    const sha = await client.sendCommand(
        key,
        false,
        ["SCRIPT", "LOAD", lua]
    );

    assert.match(sha, /^[a-f0-9]{40}$/i);

    const evalResult = await client.sendCommand(
        key,
        false,
        ["EVALSHA", sha, "1", key]
    );

    assert.equal(Number(evalResult), 2);

    log("SCRIPT LOAD: PASS");
    log("EVALSHA: PASS");
}

async function readCounter(client, key) {
    const value = await client.sendCommand(
        key,
        true,
        ["GET", key]
    );

    return value === null ? 0 : Number(value);
}

async function createMiddlewareServer() {
    const app = express();

    const store = new RedisStore({
        prefix: `${prefix}${runId}:`,
        sendCommandCluster: ({ key, isReadOnly, command }) =>
            getValkeyClient().sendCommand(
                key,
                isReadOnly,
                command
            ),
    });

    const limiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 3,
        skipSuccessfulRequests: true,
        standardHeaders: true,
        legacyHeaders: false,
        passOnStoreError: false,

        keyGenerator: (req) =>
            req.get("x-valkey-test-client"),

        store,
    });

    app.get("/test", limiter, (req, res) => {
        if (req.get("x-valkey-test-outcome") === "success") {
            return res.status(200).json({ success: true });
        }

        return res.status(401).json({ success: false });
    });

    server = await new Promise((resolve, reject) => {
        const instance = app.listen(0, "127.0.0.1", () => {
            resolve(instance);
        });

        instance.once("error", reject);
    });

    return `http://127.0.0.1:${server.address().port}/test`;
}

async function sendTestRequest(url, outcome) {
    const response = await fetch(url, {
        headers: {
            "x-valkey-test-client": clientKey,
            "x-valkey-test-outcome": outcome,
        },
    });

    await response.arrayBuffer();

    return response.status;
}

async function runSeed(client) {
    const key = `${prefix}${runId}:${clientKey}`;
    const url = await createMiddlewareServer();

    const first = await sendTestRequest(url, "failure");
    const second = await sendTestRequest(url, "failure");

    assert.equal(first, 401);
    assert.equal(second, 401);

    const count = await readCounter(client, key);

    assert.equal(count, 2);

    log("EC2 seed phase: two failed requests recorded.");
    log(`Shared counter after seed: ${count}`);
}

async function runVerify(client) {
    const key = `${prefix}${runId}:${clientKey}`;
    const url = await createMiddlewareServer();

    const before = await readCounter(client, key);

    assert.equal(before, 2);

    const successful = await sendTestRequest(url, "success");

    assert.equal(successful, 200);

    let afterSuccess = null;
    const decrementDeadline = Date.now() + 5000;

    while (Date.now() < decrementDeadline) {
        afterSuccess = await readCounter(client, key);

        if (afterSuccess === 2) {
            break;
        }

        await sleep(100);
    }

    assert.equal(afterSuccess, 2);

    log("Successful request does not increase counter: PASS");

    const failed = await sendTestRequest(url, "failure");

    assert.equal(failed, 401);

    let afterFailure = null;
    const incrementDeadline = Date.now() + 5000;

    while (Date.now() < incrementDeadline) {
        afterFailure = await readCounter(client, key);

        if (afterFailure === 3) {
            break;
        }

        await sleep(100);
    }

    assert.equal(afterFailure, 3);

    log("Failed request increments shared counter: PASS");

    const blocked = await sendTestRequest(url, "failure");

    assert.equal(blocked, 429);

    log("HTTP 429 after exceeding limit: PASS");
    log(`Shared counter after blocked request: ${await readCounter(client, key)}`);
}

async function runExpiry(client) {
    const key = `${prefix}${runId}:expiry`;

    await client.sendCommand(
        key,
        false,
        ["SET", key, "1", "PX", "5000"]
    );

    const initialTtl = Number(
        await client.sendCommand(key, true, ["PTTL", key])
    );

    assert.ok(initialTtl > 0);

    log("Expiry counter created.");

    await sleep(6000);

    const value = await client.sendCommand(
        key,
        true,
        ["GET", key]
    );

    assert.equal(value, null);

    log("Counter automatic expiry: PASS");
}

async function runReconnect() {
    log("Closing existing Valkey connection.");

    await closeValkey();

    log("Connecting again using existing IAM/TLS configuration.");

    const client = await connect();

    assert.equal(client.isReady, true);

    log("Explicit close and fresh reconnection: PASS");
}

async function runRefresh() {
  const client = getValkeyClient();

  assert.equal(client.isReady, true);
  await checkValkeyHealth(client);

  log("Check this process's logs for the IAM credentials refreshed message.");
  log("Waiting up to 330 seconds for automatic credential refresh.");

  const deadline = Date.now() + 330000;

  while (Date.now() < deadline) {
    await sleep(15000);

    assert.equal(client.isReady, true);
    await checkValkeyHealth(client);

    log("Valkey SET/GET health check remains successful.");
  }

  log("Refresh observation period completed.");
  log("Check logs for a second IAM credentials refreshed message.");
}
async function main() {
    log(`Phase: ${phase}`);
    log(`Run ID: ${runId}`);

    const client = await connect();

    switch (phase) {
        case "commands":
            await runCommands(client);
            break;

        case "seed":
            await runSeed(client);
            break;

        case "verify":
            await runVerify(client);
            break;

        case "expiry":
            await runExpiry(client);
            break;

        case "reconnect":
            await runReconnect();
            break;

        case "refresh":
            await runRefresh();
            break;
    }

    log("Selected verification phase completed successfully.");
}

try {
    await main();
} catch (error) {
    console.error("[Valkey Verification] FAILED:", error.message);
    process.exitCode = 1;
} finally {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }



    await closeValkey().catch((error) => {
        console.error("Valkey cleanup error:", error.message);
        process.exitCode = 1;
    });
}
