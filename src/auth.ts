import NextAuth from "next-auth"
import Discord from "next-auth/providers/discord"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { findUserByEmail } from "@/lib/database"
import { User } from "@/types/auth"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Discord({
      clientId: process.env.AUTH_DISCORD_ID!,
      clientSecret: process.env.AUTH_DISCORD_SECRET!,
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        try {
          const user = await findUserByEmail(credentials.email as string) as User
          
          if (!user) {
            return null
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password as string,
            user.password
          )
          
          if (isPasswordValid) {
            return {
              id: user.id.toString(),
              email: user.email,
              name: user.name,
            }
          }

          return null
        } catch (error) {
          console.error('Erreur d\'authentification:', error)
          return null
        }
      }
    }),
  ],
  pages: {
    signIn: '/auth/login',
  }
})