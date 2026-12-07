import { prisma } from "../config/database.js";

interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  slug: string;
}

export async function createUserRepo(data: CreateUserInput) {
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: data.password,
      slug: data.slug,
    },
    select: {
      id: true,
      name: true,
      email: true,
      slug: true,
      createdAt: true,
    },
  });
}

export async function findUserByEmailRepo(email : string){
    return prisma.user.findUnique({
        where : {
            email
        }
    })
}

export async function findUserBySlugRepo(slug: string) {
  return prisma.user.findUnique({
    where: { slug },
    select: { id: true },
  });
}

export async function findSafeUserByIdRepo(id: number) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      slug: true,
      timezone: true,
      createdAt: true,
    },
  });
}