// src/config/env.js

/**
 * Throws a fatal error if a required environment variable is missing.
 */
function requireEnv(name) {
  const value = process.env[name];

  if (!value) {
    console.error(
      `❌ Missing required environment variable: ${name}\n` +
      `\n` +
      `This application cannot start without it.\n` +
      `If you are developing locally, ensure it is set via direnv (.envrc) or your shell.\n`
    );
    process.exit(1);
  }

  return value;
}

/**
 * Validate all required environment variables here.
 * Add new required vars in one place.
 */
export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  OPENROUTER_API_KEY: requireEnv("OPENROUTER_API_KEY"),
};
