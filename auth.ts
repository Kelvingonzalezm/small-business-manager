import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare, hash } from "bcryptjs";
import {
  clearLoginAttempts,
  registerLoginAttempt,
  sql,
} from "@/app/lib/db";
import type { JWT } from "next-auth/jwt";
import type { Session } from "next-auth";

const DUMMY_PASSWORD_HASH = hash("nonexistent-account-password", 12);

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        if (
          typeof credentials?.email !== "string" ||
          typeof credentials?.password !== "string" ||
          credentials.password.length === 0 ||
          credentials.password.length > 72
        ) {
          return null;
        }

        const email = credentials.email.trim().toLowerCase();
        if (
          email.length > 254 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
          return null;
        }

        const password = credentials.password;
        if (!(await registerLoginAttempt(email))) {
          return null;
        }

        const users = await sql<{
          id: string;
          name: string;
          email: string;
          password_hash: string;
        }>`
          SELECT id, name, email, password_hash
          FROM users
          WHERE LOWER(email) = ${email}
          LIMIT 1
        `;

        const user = users[0];
        const passwordHash = user?.password_hash ?? (await DUMMY_PASSWORD_HASH);
        const passwordMatches = await compare(password, passwordHash);

        if (!user || !passwordMatches) {
          return null;
        }

        await clearLoginAttempts(email);

        return {
          id: user.id,
          name: user.name,
          email: user.email,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-authjs.session-token"
          : "authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60,
      },
    },
  },
  callbacks: {
    jwt({ token, user }): JWT {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }): Session {
      if (session.user) {
        session.user.id = String(token.id);
      }
      return session;
    },
  },
});
