
import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";

import {
  getWorkspaceMembersSchema,
  getWorkspaceMembersCountSchema,
  updateMemberRoleSchema,
  deleteWorkspaceMemberSchema,
} from "./members.validation.js";

import {
  getWorkspaceMembersController,
  getWorkspaceMembersCountController,
  updateMemberRoleController,
  deleteWorkspaceMemberController,
} from "./members.controller.js";

const router = Router();

// ==========================================
// GET WORKSPACE MEMBERS
// ==========================================

/**
 * @swagger
 * /api/workspaces/{id}/members:
 *   get:
 *     summary: Get workspace members
 *     tags: [Workspace Members]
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
 *         description: Workspace members retrieved successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: User is not a workspace member
 *       500:
 *         description: Internal server error
 */

router.get(
  "/workspaces/:id/members",
  authenticate,
  validate(getWorkspaceMembersSchema),
  getWorkspaceMembersController,
);

// ==========================================
// GET WORKSPACE MEMBERS COUNT
// ==========================================

/**
 * @swagger
 * /api/workspaces/{id}/members/count:
 *   get:
 *     summary: Get the total number of members in a workspace
 *     tags: [Workspace Members]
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
 *         description: Workspace members count retrieved successfully
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Workspace members count retrieved successfully
 *               data:
 *                 workspace_id: 5ecc5095-4ea5-4c47-8bf9-23ac5d356c59
 *                 total_members: 8
 *       400:
 *         description: Invalid workspace ID
 *       401:
 *         description: Authentication required
 *       403:
 *         description: User is not a workspace member
 *       500:
 *         description: Internal server error
 */

router.get(
  "/workspaces/:id/members/count",
  authenticate,
  validate(getWorkspaceMembersCountSchema),
  getWorkspaceMembersCountController,
);
// ==========================================
// UPDATE MEMBER ROLE
// ==========================================

/**
 * @swagger
 * /api/workspaces/{id}/members/{userId}:
 *   patch:
 *     summary: Update workspace member role
 *     tags: [Workspace Members]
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
 *         name: userId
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
 *               - role
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [admin, contributor]
 *     responses:
 *       200:
 *         description: Member role updated successfully
 *       400:
 *         description: Invalid request or role unchanged
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Only workspace admins can manage members
 *       404:
 *         description: Workspace member not found
 *       409:
 *         description: Cannot demote the last workspace admin
 *       500:
 *         description: Internal server error
 */

router.patch(
  "/workspaces/:id/members/:userId",
  authenticate,
  validate(updateMemberRoleSchema),
  updateMemberRoleController,
);

// ==========================================
// DELETE WORKSPACE MEMBER
// ==========================================

/**
 * @swagger
 * /api/workspaces/{id}/members/{userId}:
 *   delete:
 *     summary: Remove workspace member
 *     tags: [Workspace Members]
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
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Workspace member removed successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Only workspace admins can remove members
 *       404:
 *         description: Workspace member not found
 *       409:
 *         description: Cannot remove the last workspace admin
 *       500:
 *         description: Internal server error
 */

router.delete(
  "/workspaces/:id/members/:userId",
  authenticate,
  validate(deleteWorkspaceMemberSchema),
  deleteWorkspaceMemberController,
);

export default router;
