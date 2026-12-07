import type { Request, Response } from "express";
import { badRequest } from "../utils/api-error.js";
import { exchangeSetupCode } from "../services/google-calender.service.js";
import { saveProjectGoogleRefreshToken } from "../repositories/google-token.repository.js";

export const setupGoogleCallback = async (req: Request, res: Response) => {
  const code = req.query.code as string | undefined;
  if (!code) throw badRequest("No code provided");

  const { refreshToken, email } = await exchangeSetupCode(code);
  await saveProjectGoogleRefreshToken(refreshToken);
  res.status(200).json({
    success: true,
    data: { email },
  });
};
