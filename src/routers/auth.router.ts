import { Router } from "express";
import { authSignInSchema, authSignUpSchema } from "../dtos/auth.dto.js";
import { createUser, findUserByEmail, logout, me } from "../controllers/auth.controller.js";
import { requireUserId } from "../middlewares/require-user-id.js";
import { validate } from "../middlewares/validate.js";



export const authRouter : Router = Router();

authRouter.post('/signup',validate(authSignUpSchema),createUser);
authRouter.post('/signin',validate(authSignInSchema),findUserByEmail);
authRouter.post("/logout", logout);
authRouter.get("/me", requireUserId, me);