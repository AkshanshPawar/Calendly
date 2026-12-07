import slug from "slug";
import bcrypt from "bcrypt";
import { AuthSignInSchemaDto, AuthSignUpSchemaDto } from "../dtos/auth.dto.js";
import {
  createUserRepo,
  findSafeUserByIdRepo,
  findUserByEmailRepo,
  findUserBySlugRepo,
} from "../repositories/auth.repositories.js";
import { badRequest, conflict, notFound, unauthorized } from "../utils/api-error.js";

async function resolveUniqueUserSlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) {
    const normalized = slug(explicitSlug, { lower: true });
    if (!normalized) {
      throw badRequest("Slug must contain valid alphanumeric characters");
    }
    const existing = await findUserBySlugRepo(normalized);
    if (existing) {
      throw conflict("This booking slug is already taken, please choose another");
    }
    return normalized;
  }

  const baseSlug = slug(name, { lower: true }) || "user";
  let candidate = baseSlug;
  let suffix = 2;
  while (await findUserBySlugRepo(candidate)) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export async function createUser(data: AuthSignUpSchemaDto) {
  const alreadyExist = await findUserByEmailRepo(data.email);
  if (alreadyExist) {
    throw badRequest("User with these email already exist");
  }
  const hashedPassword = await bcrypt.hash(data.password, 12);
  const slugPassed = await resolveUniqueUserSlug(data.name, data.slug);

  return await createUserRepo({
    name: data.name,
    email: data.email,
    password: hashedPassword,
    slug: slugPassed,
  });
}

export async function findUserByEmail(data: AuthSignInSchemaDto) {
  const user = await findUserByEmailRepo(data.email);
  if (!user) {
    throw badRequest("Invalid email or password");
  }
  const passwordMatches = await bcrypt.compare(
    data.password,
    user.passwordHash,
  );

  if (!passwordMatches) {
    throw unauthorized("Invalid email or password");
  }
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

export async function getCurrentUser(userId: number) {
  const user = await findSafeUserByIdRepo(userId);
  if (!user) {
    throw notFound("User not found");
  }
  return user;
}

