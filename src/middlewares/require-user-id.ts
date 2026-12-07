import { NextFunction, Request, Response } from "express";
import { unauthorized } from "../utils/api-error.js";
import { prisma } from "../config/database.js";
import jwt from "jsonwebtoken";

const { JsonWebTokenError, TokenExpiredError } = jwt;
import { JWT_SECRET } from "../config/env.js";
interface TokenData {
  id: number;
  name: string;
  email: string;
}
export async function requireUserId(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const token = req.cookies?.token;
  if (!token) {
    throw unauthorized("Authentication required");
  }
  let tokenData: TokenData;
  try {
    tokenData = jwt.verify(token, JWT_SECRET) as TokenData;
  } catch (error) {
    if (error instanceof JsonWebTokenError || error instanceof TokenExpiredError) {
      throw unauthorized("Invalid or expired authentication token");
    }
    throw error;
  }

  if (!Number.isInteger(tokenData.id)) {
    throw unauthorized("Invalid authentication token");
  }

  const user = await prisma.user.findUnique({
    where: { id: tokenData.id },
    select: { id: true },
  });
  if (!user) {
    throw unauthorized("Invalid authentication token");
  }

  req.userId = user.id;
  next();
}
