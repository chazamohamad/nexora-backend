
import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import {
  getWorkspacesController,
  getWorkspaceCountController,
  createWorkspaceController,
  getWorkspaceDetailsController,
  updateWorkspaceController,
  deleteWorkspaceController,
} from "./workspace.controller.js";

import {
  getWorkspacesSchema,
  createWorkspaceSchema,
  getWorkspaceDetailsSchema,
  updateWorkspaceSchema,
  deleteWorkspaceSchema,
} from "./workspace.validation.js";

import { validate } from "../../middlewares/validate.middleware.js";

const router = Router();

// ==========================================
// GET USER WORKSPACES
// ==========================================

/**
 * @openapi
 * /api/workspaces:
 *   get:
 *     tags:
 *       - Workspaces
 *     summary: Get user workspaces
 *     description: Retrieve all workspaces where the authenticated user is a member, including their role.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         required: false
 *         description: Filter the authenticated user's workspaces by name using a case-insensitive partial match.
 *         schema:
 *           type: string
 *           maxLength: 200
 *         example: dev
 *     responses:
 *       200:
 *         description: Workspaces retrieved successfully.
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
 *                   example: Workspaces retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     workspaces:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           name:
 *                             type: string
 *                           description:
 *                             type: string
 *                             nullable: true
 *                           created_at:
 *                             type: string
 *                             format: date-time
 *                           role:
 *                             type: string
 *                             enum: [admin, contributor]
 *             example:
 *               success: true
 *               message: Workspaces retrieved successfully
 *               data:
 *                 workspaces:
 *                   - id: 550e8400-e29b-41d4-a716-446655440000
 *                     name: Nexora
 *                     description: Team project
 *                     created_at: '2026-11-26T10:00:00Z'
 *                     role: admin
 *       401:
 *         description: Missing or invalid access token.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/workspaces",
  authenticate,
  validate(getWorkspacesSchema),
  getWorkspacesController,
);
// ==========================================
// GET USER WORKSPACE COUNT
// ==========================================

/**
 * @openapi
 * /api/workspaces/count:
 *   get:
 *     tags:
 *       - Workspaces
 *     summary: Get total user workspaces
 *     description: Retrieve the total number of workspaces where the authenticated user is a member. This count is independent of workspace search.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Workspace count retrieved successfully.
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
 *                   example: Workspace count retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalWorkspaces:
 *                       type: integer
 *                       example: 3
 *       401:
 *         description: Missing or invalid access token.
 *       500:
 *         description: Internal server error.
 */

router.get(
  "/workspaces/count",
  authenticate,
  getWorkspaceCountController,
);
// ==========================================
// CREATE WORKSPACE
// ==========================================

/**
 * @openapi
 * /api/workspaces:
 *   post:
 *     tags:
 *       - Workspaces
 *     summary: Create a workspace
 *     description: Create a new workspace. The authenticated user becomes its admin automatically.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 200
 *                 example: Nexora Development
 *               description:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 5000
 *                 example: Workspace for development team
 *     responses:
 *       201:
 *         description: Workspace created successfully.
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
 *                   example: Workspace created successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     workspace:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         name:
 *                           type: string
 *                         description:
 *                           type: string
 *                           nullable: true
 *                         created_at:
 *                           type: string
 *                           format: date-time
 *                         created_by:
 *                           type: string
 *                           format: uuid
 *       400:
 *         description: Invalid request body.
 *       401:
 *         description: Missing or invalid access token.
 *       403:
 *         description: Insufficient permissions.
 *       409:
 *         description: Workspace conflict.
 *       500:
 *         description: Internal server error.
 */
router.post(
  "/workspaces",
  authenticate,
  validate(createWorkspaceSchema),
  createWorkspaceController,
);

// ==========================================
// GET WORKSPACE DETAILS
// ==========================================

/**
 * @openapi
 * /api/workspaces/{id}:
 *   get:
 *     tags:
 *       - Workspaces
 *     summary: Get workspace details
 *     description: Retrieve workspace details and the authenticated user's role. Only workspace members can access it.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Workspace UUID.
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *     responses:
 *       200:
 *         description: Workspace details retrieved successfully.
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
 *                   example: Workspace details retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     workspace:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         name:
 *                           type: string
 *                         description:
 *                           type: string
 *                           nullable: true
 *                         created_at:
 *                           type: string
 *                           format: date-time
 *                         created_by:
 *                           type: string
 *                           format: uuid
 *                         role:
 *                           type: string
 *                           enum: [admin, contributor]
 *       400:
 *         description: Invalid workspace UUID.
 *       401:
 *         description: Missing or invalid access token.
 *       404:
 *         description: Workspace not found or user is not a member.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/workspaces/:id",
  authenticate,
  validate(getWorkspaceDetailsSchema),
  getWorkspaceDetailsController,
);

// ==========================================
// UPDATE WORKSPACE
// ==========================================

/**
 * @openapi
 * /api/workspaces/{id}:
 *   patch:
 *     tags:
 *       - Workspaces
 *     summary: Update a workspace
 *     description: Update workspace name or description. Only workspace admins can perform this operation.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Workspace UUID.
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 200
 *                 example: Updated Nexora
 *               description:
 *                 type: string
 *                 nullable: true
 *                 maxLength: 5000
 *                 example: Updated workspace description
 *           example:
 *             name: Updated Nexora
 *             description: Updated workspace description
 *     responses:
 *       200:
 *         description: Workspace updated successfully.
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
 *                   example: Workspace updated successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     workspace:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         name:
 *                           type: string
 *                         description:
 *                           type: string
 *                           nullable: true
 *                         created_at:
 *                           type: string
 *                           format: date-time
 *                         created_by:
 *                           type: string
 *                           format: uuid
 *                         role:
 *                           type: string
 *                           enum: [admin, contributor]
 *       400:
 *         description: Invalid UUID or request body.
 *       401:
 *         description: Missing or invalid access token.
 *       403:
 *         description: Only workspace admins can update the workspace.
 *       404:
 *         description: Workspace not found or user is not a member.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  "/workspaces/:id",
  authenticate,
  validate(updateWorkspaceSchema),
  updateWorkspaceController,
);

// ==========================================
// DELETE WORKSPACE
// ==========================================

/**
 * @openapi
 * /api/workspaces/{id}:
 *   delete:
 *     tags:
 *       - Workspaces
 *     summary: Delete a workspace
 *     description: Delete a workspace and its associated file metadata and Storage objects. Only workspace admins can perform this operation.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Workspace UUID.
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *     responses:
 *       200:
 *         description: Workspace deleted successfully.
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
 *                   example: Workspace deleted successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     workspaceId:
 *                       type: string
 *                       format: uuid
 *       400:
 *         description: Invalid workspace UUID.
 *       401:
 *         description: Missing or invalid access token.
 *       403:
 *         description: Only workspace admins can delete the workspace.
 *       404:
 *         description: Workspace not found or user is not a member.
 *       500:
 *         description: Workspace or file deletion failed.
 */
router.delete(
  "/workspaces/:id",
  authenticate,
  validate(deleteWorkspaceSchema),
  deleteWorkspaceController,
);

export default router;
