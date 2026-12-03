import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  getWorkspaceInvitationsSchema,
  createWorkspaceInvitationSchema,
  acceptInvitationSchema,
  revokeWorkspaceInvitationSchema,
} from "./invitations.validation.js";

import {
  getWorkspaceInvitationsController,
  createWorkspaceInvitationController,
  acceptInvitationController,
  revokeWorkspaceInvitationController,
} from "./invitations.controller.js";

const router = Router();

// ==========================================
// GET WORKSPACE INVITATIONS
// ==========================================

/**
 * @swagger
 * /api/workspaces/{id}/invitations:
 *   get:
 *     summary: Get workspace invitations
 *     tags: [Workspace Invitations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Workspace invitations retrieved successfully
 *       400:
 *         description: Invalid workspace ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Only workspace admins can manage invitations
 *       500:
 *         description: Internal server error
 */

router.get(
  "/workspaces/:id/invitations",
  authenticate,
  validate(getWorkspaceInvitationsSchema),
  getWorkspaceInvitationsController,
);

// ==========================================
// CREATE WORKSPACE INVITATION
// ==========================================

/**
 * @swagger
 * /api/workspaces/{id}/invitations:
 *   post:
 *     summary: Create workspace invitation
 *     description: >
 *       Generates a secure random token, stores only its SHA-256 hash and
 *       sets the expiration to seven days. The raw token is returned once.
 *     tags: [Workspace Invitations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: member@example.com
 *               role:
 *                 type: string
 *                 enum: [admin, contributor]
 *                 default: contributor
 *     responses:
 *       201:
 *         description: Workspace invitation created successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Only workspace admins can manage invitations
 *       409:
 *         description: A pending invitation already exists for this email
 *       500:
 *         description: Internal server error
 */

router.post(
  "/workspaces/:id/invitations",
  authenticate,
  validate(createWorkspaceInvitationSchema),
  createWorkspaceInvitationController,
);

// ==========================================
// ACCEPT INVITATION
// ==========================================

/**
 * @swagger
 * /api/invitations/accept:
 *   post:
 *     summary: Accept workspace invitation
 *     tags: [Workspace Invitations]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 description: Raw invitation token
 *     responses:
 *       200:
 *         description: Invitation accepted successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Invitation was issued to a different email address
 *       404:
 *         description: Invalid invitation token
 *       409:
 *         description: User is already a workspace member
 *       410:
 *         description: Invitation expired, revoked or already accepted
 *       500:
 *         description: Internal server error
 */

router.post(
  "/invitations/accept",
  authenticate,
  validate(acceptInvitationSchema),
  acceptInvitationController,
);

// ==========================================
// REVOKE WORKSPACE INVITATION
// ==========================================

/**
 * @swagger
 * /api/workspaces/{id}/invitations/{invitationId}:
 *   delete:
 *     summary: Revoke workspace invitation
 *     tags: [Workspace Invitations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: invitationId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Workspace invitation revoked successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Only workspace admins can manage invitations
 *       404:
 *         description: Invitation not found
 *       409:
 *         description: Only pending invitations can be revoked
 *       500:
 *         description: Internal server error
 */

router.delete(
  "/workspaces/:id/invitations/:invitationId",
  authenticate,
  validate(revokeWorkspaceInvitationSchema),
  revokeWorkspaceInvitationController,
);

export default router;