
import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
    
    getWorkspacesController,
    createWorkspaceController,
    getWorkspaceDetailsController,
    updateWorkspaceController,
    deleteWorkspaceController,
} from "./workspace.controller.js";
import {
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
 *     description: Retrieve workspaces where the authenticated user is a member, including their role.
 *
 *     security:
 *       - bearerAuth: []
 *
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
 *                 message:
 *                   type: string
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
 *
 *       401:
 *         description: Missing or invalid access token.
 *
 *       500:
 *         description: Internal server error.
 */

router.get(
    "/workspaces",
    authenticate,
    getWorkspacesController,
);
// ==========================================
// CREATE WORKSPACE
// ==========================================

router.post(
    "/workspaces",
    authenticate,
    validate(createWorkspaceSchema),
    createWorkspaceController,
);
router.get(
  "/workspaces/:id",
  authenticate,
  validate(getWorkspaceDetailsSchema),
  getWorkspaceDetailsController,
);
// ==========================================
// UPDATE WORKSPACE
// ==========================================

router.patch(
  "/workspaces/:id",
  authenticate,
  validate(updateWorkspaceSchema),
  updateWorkspaceController,
);
// ==========================================
// DELETE WORKSPACE
// ==========================================

router.delete(
  "/workspaces/:id",
  authenticate,
  validate(deleteWorkspaceSchema),
  deleteWorkspaceController,
);
export default router;
