/**
 * Environment variable validation with Zod
 */
import { z } from "zod";

const envSchema = z.object({
	REDIS_URL: z.string().url().default("redis://localhost:6379"),
	REDIS_PASSWORD: z.string().optional(),
	QDRANT_URL: z.string().url().default("http://localhost:6333"),
	QDRANT_API_KEY: z.string().optional(),
	MONGODB_URI: z.string().url().default("mongodb://localhost:27017"),
	MONGODB_DB_NAME: z.string().default("context_space"),
	OPENAI_API_KEY: z.string().min(1, "OPENAI_API_KEY is required"),
	NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export type Env = z.infer<typeof envSchema>;

let env: Env;

export function getEnv(): Env {
	if (!env) {
		env = envSchema.parse({
			REDIS_URL: process.env.REDIS_URL,
			REDIS_PASSWORD: process.env.REDIS_PASSWORD,
			QDRANT_URL: process.env.QDRANT_URL,
			QDRANT_API_KEY: process.env.QDRANT_API_KEY,
			MONGODB_URI: process.env.MONGODB_URI,
			MONGODB_DB_NAME: process.env.MONGODB_DB_NAME,
			OPENAI_API_KEY: process.env.OPENAI_API_KEY,
			NODE_ENV: process.env.NODE_ENV,
		});
	}
	return env;
}
