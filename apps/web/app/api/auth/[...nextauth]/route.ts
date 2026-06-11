import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

const handler = NextAuth({
  secret: process.env.NEXTAUTH_SECRET,

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    // ✅ Credentials login
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        try {
          const res = await fetch(
            `${process.env.API_URL || process.env.NEXT_PUBLIC_API_URL}/login`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: credentials?.email,
                password: credentials?.password,
              }),
            }
          );

          const data = await res.json();
          if (!res.ok) return null;

          return {
            id: "1",
            email: credentials?.email,
            token: data.token,
          };
        } catch {
          return null;
        }
      },
    }),

    // ✅ Google login
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],

  callbacks: {
    async jwt({ token, user, account }) {
      // ✅ Google sync
      if (account?.provider === "google" && user?.email) {
        try {
          await fetch(
            `${process.env.NEXT_PUBLIC_API_URL}/users/sync`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                email: user.email,
                name: user.name,
              }),
            }
          );
        } catch (err) {
          console.error("User sync failed", err);
        }
      }

      // ✅ credentials login token
      if (user && (user as any).token) {
        token.apiToken = (user as any).token;
      }

      return token;
    },

    async session({ session, token }) {
      (session as any).apiToken = (token as any).apiToken;
      return session;
    },
  },
});

export { handler as GET, handler as POST };
