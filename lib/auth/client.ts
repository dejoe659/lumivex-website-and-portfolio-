"use client";

import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";

// Same-origin: talks to /api/auth, so Better Auth's rate limiter and origin checks apply.
export const authClient = createAuthClient({ plugins: [twoFactorClient()] });
