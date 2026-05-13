import * as openidClient from "openid-client";

// ✅ Network hardening (safe at import time)
openidClient.custom.setHttpOptionsDefaults({
  timeout: 30000,
  http2: false,
  family: 4,
});

const { Issuer } = openidClient;

// ✅ CREATE ISSUER LAZILY (critical fix)
export function getClient() {
  const issuer = new Issuer({
    issuer: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/v2.0`,
    authorization_endpoint: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/oauth2/v2.0/authorize`,
    token_endpoint: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/oauth2/v2.0/token`,
    jwks_uri: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/discovery/v2.0/keys`,
  });

  return new issuer.Client({
    client_id: process.env.AZURE_CLIENT_ID,
    client_secret: process.env.AZURE_CLIENT_SECRET,
    redirect_uris: [process.env.OIDC_REDIRECT_URI],
    response_types: ["code"],
    token_endpoint_auth_method: "client_secret_post",
  });
}
