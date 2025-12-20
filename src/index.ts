import "dotenv/config";

import { loadEnv } from "./config/env.js";
import { startMcpServer } from "./mcp/server.js";
import { logger } from "./utils/logger.js";


async function main() {
  try {
    const env = loadEnv();
    await startMcpServer(env);
  } catch (e) {
    logger.error(e);
    process.exitCode = 1;
  }
}

void main();
