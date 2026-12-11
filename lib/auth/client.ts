"use client";

import { createAuthClient } from "better-auth/react";

// Same-origin: talks to /api/auth, so Better Auth's rate limiter and origin checks apply.
export const authClient = createAuthClient();
