import { jwtVerify, createRemoteJWKSet } from "jose";

const TENANT_ID = process.env.ENTRA_TENANT_ID;
const CLIENT_ID = process.env.ENTRA_CLIENT_ID;

if (!TENANT_ID || !CLIENT_ID) {
  throw new Error("Missing ENTRA_TENANT_ID or ENTRA_CLIENT_ID");
}

const JWKS = createRemoteJWKSet(
  new URL(
    `https://login.microsoftonline.com/${TENANT_ID}/discovery/v2.0/keys`
  )
);

export async function verifyEntraToken(token) {
  const { payload } = await jwtVerify(token, JWKS, {
    audience: CLIENT_ID,
    issuer: `https://login.microsoftonline.com/${TENANT_ID}/v2.0`,
  });

  return payload;
}
