/**
 * Redis client with vector search index setup
 * From PRD Section 7.1 and 7.2
 */
import { createClient } from "redis";
import { getEnv } from "../config/env";
import { logger } from "../utils/logger";

let redisClient: ReturnType<typeof createClient> | null = null;

/**
 * Get or create Redis client
 */
export async function getRedisClient() {
	if (redisClient) {
		return redisClient;
	}

	const env = getEnv();
	const client = createClient({
		url: env.REDIS_URL,
		password: env.REDIS_PASSWORD,
	});

	client.on("error", (err: Error) => {
		logger.error("Redis client error", err);
	});

	await client.connect();
	logger.info("Redis client connected", { url: env.REDIS_URL });

	// Setup vector search index if it doesn't exist
	await setupVectorIndex(client);

	redisClient = client;
	return client;
}

/**
 * Setup Redis Vector Search index: idx:redis_vectors
 * From PRD 7.2: 1536 dimensions for text-embedding-3-large
 */
async function setupVectorIndex(client: ReturnType<typeof createClient>) {
	try {
		// Check if index exists
		const indexInfo = await client.ft.info("idx:redis_vectors").catch(() => null);

		if (!indexInfo) {
			// Create index with vector field
			// Use sendCommand to bypass TypeScript type issues with complex vector schemas
			// Format: FT.CREATE index ON JSON PREFIX count prefix SCHEMA field AS alias TYPE ...
			const commandArgs: string[] = [
				"FT.CREATE",
				"idx:redis_vectors",
				"ON",
				"JSON",
				"PREFIX",
				"1",
				"vector:",
				"SCHEMA",
				"$.session_id",
				"AS",
				"session_id",
				"TEXT",
				"$.pseudo_user_id",
				"AS",
				"pseudo_user_id",
				"TEXT",
				"$.channel",
				"AS",
				"channel",
				"TEXT",
				"$.intent_vector",
				"AS",
				"intent_vector",
				"VECTOR",
				"FLAT",
				"6",
				"TYPE",
				"FLOAT32",
				"DIM",
				"1536",
				"DISTANCE_METRIC",
				"COSINE",
				"$.frustration_vector",
				"AS",
				"frustration_vector",
				"VECTOR",
				"FLAT",
				"6",
				"TYPE",
				"FLOAT32",
				"DIM",
				"1536",
				"DISTANCE_METRIC",
				"COSINE",
				"$.product_vector",
				"AS",
				"product_vector",
				"VECTOR",
				"FLAT",
				"6",
				"TYPE",
				"FLOAT32",
				"DIM",
				"1536",
				"DISTANCE_METRIC",
				"COSINE",
				"$.timestamp",
				"AS",
				"timestamp",
				"NUMERIC",
			];
			await client.sendCommand(commandArgs);
			logger.info("Redis vector index created: idx:redis_vectors");
		} else {
			logger.debug("Redis vector index already exists");
		}
	} catch (error) {
		logger.warn("Failed to setup Redis vector index", { error });
		// Continue without vector index for now
	}
}

/**
 * Generate Redis session key
 * Format: session:{channel}:{channel_user_id}
 */
export function getSessionKey(channel: string, channelUserId: string): string {
	return `session:${channel}:${channelUserId}`;
}

/**
 * Generate Redis vector key
 */
export function getVectorKey(sessionId: string): string {
	return `vector:${sessionId}`;
}

/**
 * Close Redis connection
 */
export async function closeRedisClient() {
	if (redisClient) {
		await redisClient.quit();
		redisClient = null;
		logger.info("Redis client disconnected");
	}
}
