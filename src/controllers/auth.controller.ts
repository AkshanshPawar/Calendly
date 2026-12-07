import {
  createUser as createUserAuth,
  findUserByEmail as findUserByEmailAuth,
  getCurrentUser as getCurrentUserAuth,
} from "../services/auth.service.js";
import { Request, Response } from "express";
import { sendSuccess } from "../utils/api-response.js";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/env.js";

function createSession(res: Response, user: { id: number; name: string; email: string }) {
  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    JWT_SECRET,
    { expiresIn: "1d" },
  );

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 24 * 60 * 60 * 1000,
  });
}

export async function createUser(req: Request, res: Response) {
  const user = await createUserAuth(req.body);
  createSession(res, user);
  sendSuccess(res, user, 201, "SignUp Successfully");
}

export async function findUserByEmail(req: Request, res: Response) {
  const user = await findUserByEmailAuth(req.body);
  createSession(res, user);
  sendSuccess(res, user, 200, "Login Successfully");
}

export async function logout(_req: Request, res: Response) {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  });

  return sendSuccess(res,null,200,"Logout Successfully")
}

export async function me(req: Request, res: Response) {
  const user = await getCurrentUserAuth(req.userId);
  return sendSuccess(res, user);
}