/**
 * Database initialization script
 * Call this on application startup to ensure all databases are ready
 */
import { initializeQdrant } from "./qdrant";
import { getRedisClient } from "./redis";
import { getMongoDB } from "./mongodb";
import { logger } from "../utils/logger";

/**
 * Initialize all database connections and setup
 */
export async function initializeDatabases(): Promise<void> {
	try {
		logger.info("Initializing databases...");

		// Initialize Redis
		await getRedisClient();
		logger.info("Redis initialized");

		// Initialize Qdrant
		await initializeQdrant();
		logger.info("Qdrant initialized");

		// Initialize MongoDB
		await getMongoDB();
		logger.info("MongoDB initialized");

		logger.info("All databases initialized successfully");
	} catch (error) {
		logger.error("Failed to initialize databases", error);
		throw error;
	}
}
