import { UserRole, UserStatus } from "@prisma/client";

// Extend NextAuth types
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: UserRole;
      familyId: string;
      avatarUrl: string | null;
      status: UserStatus;
    };
  }

  interface User {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    familyId: string;
    avatarUrl: string | null;
    status: UserStatus;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: UserRole;
    familyId: string;
    status: UserStatus;
  }
}
