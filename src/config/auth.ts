
import "dotenv/config";
import { betterAuth } from "better-auth";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

const databaseUrl = process.env.DATABASE_URL;
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing");
}

if (!googleClientId || !googleClientSecret) {
  throw new Error("Google OAuth credentials are missing");
}

const client = new MongoClient(databaseUrl);
const db = client.db("salonbook");

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),

  plugins: [jwt()],

  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",

  secret: process.env.BETTER_AUTH_SECRET,

  advanced: {
  defaultCookieAttributes: {
    sameSite: "none",
    secure: true,
    httpOnly: true,
  },
},

  trustedOrigins: [
    process.env.CLIENT_URL || "http://localhost:3000",
  ],

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") {
        return;
      }

      const password = ctx.body?.password;
      const phoneNumber = ctx.body?.phoneNumber;

      if (
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 128 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/[0-9]/.test(password)
      ) {
        throw new APIError("BAD_REQUEST", {
          message:
            "Password must be 8–128 characters and contain uppercase, lowercase, and a number.",
        });
      }

      if (
        typeof phoneNumber !== "string" ||
        !/^\+?[0-9\s()-]{7,20}$/.test(phoneNumber.trim())
      ) {
        throw new APIError("BAD_REQUEST", {
          message: "Please provide a valid phone number.",
        });
      }
    }),
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  account: {
  accountLinking: {
    enabled: true,
    trustedProviders: ["google"],
     requireLocalEmailVerified: true,
  },
},

  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      prompt: "select_account",
    },
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "customer",
        input: false,
      },
      phoneNumber: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
});
