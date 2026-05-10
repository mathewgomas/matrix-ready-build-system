import prisma from "../db/prisma.js";
import { getClient } from "../auth/entra.js";

export async function login(req, res) {
  const client = getClient();

  const authUrl = client.authorizationUrl({
    scope: "openid profile email",
    response_mode: "query",
  });

  res.redirect(authUrl);
}

export async function callback(req, res) {
  const client = getClient();

  // ✅ Everything below runs ONLY on /auth/callback
  const params = client.callbackParams(req);

  const tokenSet = await client.callback(
    process.env.OIDC_REDIRECT_URI,
    params
  );

  const claims = tokenSet.claims();

  // ✅ SAFE Entra group handling (NO NETWORK)
  const groups = Array.isArray(claims.groups) ? claims.groups : [];

  const isAdmin = groups.includes(
    process.env.ENTRA_ADMIN_GROUP_ID
  );

  const role = isAdmin ? "ADMIN" : "USER";

  const user = await prisma.user.upsert({
    where: { externalId: claims.oid },
    update: {
      email: claims.preferred_username,
      name: claims.name,
      role,
    },
    create: {
      externalId: claims.oid,
      tenantId: claims.tid,
      email: claims.preferred_username,
      name: claims.name,
      role,
    },
  });

  req.session.user = {
    id: user.id,
    role: user.role,
  };

  res.redirect("/");
}

export function logout(req, res) {
  req.session.destroy(() => {
    res.clearCookie("sid");
    res.status(204).end();
  });
}
