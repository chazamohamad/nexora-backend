import { Router } from "express";

import { login } from "../controllers/auth.controller.js";

const router = Router();

// ==========================================
// USER LOGIN
// ==========================================

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags:
 *       - Authentication
 *     summary: Login user
 *     description: Authenticate a user using email and password through Supabase Authentication and return the user information and session tokens.
 *
 *     security: []
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 1
 *                 example: YourPassword123
 *
 *     responses:
 *       200:
 *         description: Login successful.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Login successful
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       type: object
 *                       description: User object returned by Supabase.
 *                       additionalProperties: true
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         email:
 *                           type: string
 *                           format: email
 *                         role:
 *                           type: string
 *                           example: authenticated
 *                     session:
 *                       type: object
 *                       properties:
 *                         accessToken:
 *                           type: string
 *                           example: example-access-token
 *                         refreshToken:
 *                           type: string
 *                           example: example-refresh-token
 *                         tokenType:
 *                           type: string
 *                           example: bearer
 *                         expiresIn:
 *                           type: integer
 *                           example: 3600
 *                         expiresAt:
 *                           type: integer
 *                           format: int64
 *                           example: 1800000000
 *
 *       400:
 *         description: Missing required fields or invalid email format.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *             examples:
 *               missingFields:
 *                 summary: Missing email or password
 *                 value:
 *                   success: false
 *                   message: Email and password are required
 *               invalidEmail:
 *                 summary: Invalid email format
 *                 value:
 *                   success: false
 *                   message: Please enter a valid email address
 *
 *       401:
 *         description: Invalid login credentials.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *             example:
 *               success: false
 *               message: Invalid email or password
 *
 *       429:
 *         description: Too many login attempts.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *             example:
 *               success: false
 *               message: Too many login attempts. Please try again later.
 *
 *       502:
 *         description: Authentication service is temporarily unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiError'
 *             example:
 *               success: false
 *               message: Authentication service is temporarily unavailable
 */

// POST: Login user

router.post("/login", login);

export default router;
