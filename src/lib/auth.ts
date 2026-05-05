import type { NextAuthOptions, Session, User } from "next-auth";
import type { JWT } from "next-auth/jwt";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation/auth";
import type { Role } from "@prisma/client";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 12 * 60 * 60, // 12 horas
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" },
      },

      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({ where: { email } });

        if (!user || !user.ativo) return null;

        // Verifica bloqueio por tentativas falhas
        if (user.bloqueadoAte && user.bloqueadoAte > new Date()) {
          throw new Error("CONTA_BLOQUEADA");
        }

        const passwordValid = await bcrypt.compare(password, user.senhaHash);

        if (!passwordValid) {
          const novasTentativas = user.tentativasFalhas + 1;
          const bloqueado = novasTentativas >= 5;

          await prisma.user.update({
            where: { id: user.id },
            data: {
              tentativasFalhas: novasTentativas,
              // Bloqueia por 10 minutos após 5 tentativas
              bloqueadoAte: bloqueado ? new Date(Date.now() + 10 * 60 * 1000) : null,
            },
          });

          if (bloqueado) throw new Error("CONTA_BLOQUEADA");
          return null;
        }

        // Login bem-sucedido — reseta tentativas
        await prisma.user.update({
          where: { id: user.id },
          data: {
            tentativasFalhas: 0,
            bloqueadoAte: null,
          },
        });

        return {
          id: user.id,
          name: user.nome,
          email: user.email,
          role: user.role,
          primeiroLogin: user.primeiroLogin,
        } as User & { role: Role; primeiroLogin: boolean };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }): Promise<JWT> {
      if (user) {
        const u = user as User & { role: Role; primeiroLogin: boolean };
        token.id = u.id;
        token.nome = u.name ?? "";
        token.role = u.role;
        token.primeiroLogin = u.primeiroLogin;
      }
      return token;
    },

    async session({ session, token }): Promise<Session> {
      return {
        ...session,
        user: {
          ...session.user,
          id: token.id as string,
          nome: token.nome as string,
          role: token.role as Role,
          primeiroLogin: token.primeiroLogin as boolean,
        },
      };
    },
  },
};

// Augmenta os tipos do NextAuth
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      nome: string;
      email: string;
      role: Role;
      primeiroLogin: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    nome: string;
    role: Role;
    primeiroLogin: boolean;
  }
}
