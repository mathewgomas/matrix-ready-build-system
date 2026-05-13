import "dotenv/config";
import * as openidClient from "openid-client";

/**
 * Network hardening for OAuth token exchange
 */
openidClient.custom.setHttpOptionsDefaults({
  timeout: 30000,
  http2: false,   // already correct
  family: 4       // ✅ FORCE IPv4 SOCKETS (this fixes ETIMEDOUT)
});

const { Issuer } = openidClient;

// Required environment variables
const TENANT_ID = process.env.AZURE_TENANT_ID;
const CLIENT_ID = process.env.AZURE_CLIENT_ID;
const CLIENT_SECRET = process.env.AZURE_CLIENT_SECRET;
const REDIRECT_URI = process.env.OIDC_REDIRECT_URI;

if (!TENANT_ID || !CLIENT_ID || !CLIENT_SECRET || !REDIRECT_URI) {
  throw new Error("Missing required Entra environment variables");
}

/**
 * Static issuer configuration
 * (avoids runtime .discover() network calls)
 */
const issuer = new Issuer({
  issuer: `https://login.microsoftonline.com/${TENANT_ID}/v2.0`,
  authorization_endpoint: `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/authorize`,
  token_endpoint: `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`,
  jwks_uri: `https://login.microsoftonline.com/${TENANT_ID}/discovery/v2.0/keys`,
});

/**
 * Returns a configured OIDC client
 */
export function getClient() {
  return new issuer.Client({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    redirect_uris: [REDIRECT_URI],
    response_types: ["code"],
    token_endpoint_auth_method: "client_secret_post",
  });
}
