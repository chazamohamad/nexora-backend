import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import { validate } from "../../middlewares/validate.middleware.js";

import {
  getGlobalTaskCountsSchema,
  getWorkspaceTaskCountsSchema,
  getWorkspaceTasksSchema,
  getAssignedTasksSchema,
  createTaskSchema,
  getTaskDetailsSchema,
  updateTaskSchema,
  deleteTaskSchema,
  getTaskCommentsSchema,
  createTaskCommentSchema,
  updateTaskCommentSchema,
  deleteTaskCommentSchema,
  getTaskCompletionSchema,
} from "./task.validation.js";

import {
  getGlobalTaskCountsController,
  getWorkspaceTaskCountsController,
  getWorkspaceTasksController,
  getAssignedTasksController,
  createTaskController,
  getTaskDetailsController,
  updateTaskController,
  deleteTaskController,
  getTaskCommentsController,
  createTaskCommentController,
  updateTaskCommentController,
  deleteTaskCommentController,
  getTaskCompletionController,
} from "./task.controller.js";

const router = Router();

// ==========================================
// WORKSPACE TASK COUNTS
// ==========================================

/**
 * @openapi
 * /api/workspaces/{id}/tasks/count:
 *   get:
 *     tags:
 *       - Tasks
 *     summary: Get workspace task counts
 *     description: Retrieve the number of tasks for each status in a specific workspace. The authenticated user must be an active workspace member.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Workspace UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     responses:
 *       200:
 *         description: Workspace task counts retrieved successfully.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Workspace task counts retrieved successfully
 *               data:
 *                 todo: 3
 *                 in_progress: 5
 *                 in_review: 2
 *                 done: 10
 *
 *       400:
 *         description: Invalid workspace ID.
 *
 *       401:
 *         description: Missing or invalid access token.
 *
 *       403:
 *         description: User is not an active member of this workspace.
 *
 *       500:
 *         description: Internal server error.
 */

// GET: Retrieve task counts for a specific workspace

router.get(
  "/workspaces/:id/tasks/count",
  authenticate,
  validate(getWorkspaceTaskCountsSchema),
  getWorkspaceTaskCountsController,
);

// ==========================================
// WORKSPACE TASKS - GET & POST
// ==========================================

/**
 * @openapi
 * /api/workspaces/{id}/tasks:
 *
 *   get:
 *     tags:
 *       - Tasks
 *     summary: Get workspace tasks
 *     description: Retrieve workspace tasks with filtering by assigned user, status and priority, searching, sorting and pagination.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Workspace UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *       - in: query
 *         name: userId
 *         required: false
 *         description: Filter tasks assigned to a specific user within the workspace.
 *         schema:
 *           type: string
 *           format: uuid
 *         example: 72c21af0-582b-4a66-a71a-52eabc41ec91
 *
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [todo, in_progress, in_review, done]
 *
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high]
 *
 *       - in: query
 *         name: search
 *         description: Search in task title and description.
 *         schema:
 *           type: string
 *
 *       - in: query
 *         name: sortOrder
 *         description: Sort tasks by creation date.
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *
 *     responses:
 *       200:
 *         description: Tasks retrieved successfully.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Tasks retrieved successfully
 *               data:
 *                 tasks: []
 *                 pagination:
 *                   page: 1
 *                   limit: 20
 *                   total: 0
 *                   totalPages: 0
 *                   hasNextPage: false
 *                   hasPreviousPage: false
 *
 *       400:
 *         description: Invalid query parameters.
 *
 *       401:
 *         description: Missing or invalid access token.
 *
 *       403:
 *         description: User is not a workspace member.
 *
 *       500:
 *         description: Internal server error.
 *
 *   post:
 *     tags:
 *       - Tasks
 *     summary: Create workspace task
 *     description: Create a task inside a workspace. The creator is identified from the verified JWT.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Workspace UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *                 example: Implement Login API
 *               description:
 *                 type: string
 *                 nullable: true
 *                 example: Develop authentication endpoint
 *               status:
 *                 type: string
 *                 enum: [todo, in_progress, in_review, done]
 *                 default: todo
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high]
 *                 default: medium
 *               assignee_id:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *               due_date:
 *                 type: string
 *                 format: date
 *                 nullable: true
 *           example:
 *             title: Implement Login API
 *             description: Develop authentication endpoint
 *             status: todo
 *             priority: high
 *             assignee_id: null
 *             due_date: '2026-12-01'
 *
 *     responses:
 *       201:
 *         description: Task created successfully.
 *
 *       400:
 *         description: Invalid task data or assignee.
 *
 *       401:
 *         description: Missing or invalid access token.
 *
 *       403:
 *         description: User is not authorized to create tasks.
 *
 *       500:
 *         description: Internal server error.
 */

// GET: Retrieve workspace tasks

router.get(
  "/workspaces/:id/tasks",
  authenticate,
  validate(getWorkspaceTasksSchema),
  getWorkspaceTasksController,
);

// POST: Create workspace task

router.post(
  "/workspaces/:id/tasks",
  authenticate,
  validate(createTaskSchema),
  createTaskController,
);

// DELETE: Delete existing task

router.delete(
  "/tasks/:id",
  authenticate,
  validate(deleteTaskSchema),
  deleteTaskController,
);

/**
 * @openapi
 * /api/tasks/count:
 *   get:
 *     tags:
 *       - Tasks
 *     summary: Get global task counts
 *     description: Retrieve task counts across all workspaces where the authenticated user is a member.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     responses:
 *       200:
 *         description: Task counts retrieved successfully.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Task counts retrieved successfully
 *               data:
 *                 pending: 12
 *                 completed: 8
 *                 total: 20
 *
 *       401:
 *         description: Missing or invalid access token.
 *
 *       500:
 *         description: Internal server error.
 */

// GET: Retrieve global task counts

router.get(
  "/tasks/count",
  authenticate,
  validate(getGlobalTaskCountsSchema),
  getGlobalTaskCountsController,
);

// ==========================================
// GET TASK COMPLETION STATISTICS
// ==========================================

/**
 * @openapi
 * /api/tasks/completion:
 *   get:
 *     tags:
 *       - Tasks
 *     summary: Get task completion statistics
 *     description: >
 *       Retrieve daily task completion percentages across all
 *       workspaces accessible to the authenticated user.
 *       Returns one data point per UTC calendar day,
 *       including today.
 *       Statistics are reconstructed from existing tasks
 *       using their creation and current completion dates.
 *       Deleted and reopened tasks may affect past results.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: query
 *         name: days
 *         required: false
 *         description: Number of days to include in the statistics.
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 90
 *           default: 30
 *         example: 30
 *
 *     responses:
 *       200:
 *         description: Task completion statistics retrieved successfully.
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
 *                   example: Task completion statistics retrieved successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                     days:
 *                       type: integer
 *                       example: 30
 *                     points:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           date:
 *                             type: string
 *                             format: date
 *                             example: '2026-12-01'
 *                           total:
 *                             type: integer
 *                             minimum: 0
 *                             example: 20
 *                           completed:
 *                             type: integer
 *                             minimum: 0
 *                             example: 12
 *                           completionRate:
 *                             type: number
 *                             minimum: 0
 *                             maximum: 100
 *                             example: 60
 *
 *       400:
 *         description: Invalid query parameters.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Validation failed
 *
 *       401:
 *         description: Missing or invalid access token.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Unauthorized
 *
 *       500:
 *         description: Internal server error.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Failed to retrieve task completion statistics
 */

// GET: Retrieve task completion statistics

router.get(
  "/tasks/completion",
  authenticate,
  validate(getTaskCompletionSchema),
  getTaskCompletionController,
);

// ==========================================
// GET MY ASSIGNED TASKS
// ==========================================

/**
 * @openapi
 * /api/tasks/assigned:
 *   get:
 *     tags:
 *       - Tasks
 *     summary: Get my assigned tasks
 *     description: >
 *       Retrieve tasks assigned to the authenticated user
 *       across all workspaces where the user is a member.
 *       Supports filtering by status and priority,
 *       sorting by due date, and pagination.
 *       Includes workspace information for each task.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: query
 *         name: status
 *         required: false
 *         description: Filter tasks by status.
 *         schema:
 *           type: string
 *           enum: [todo, in_progress, in_review, done]
 *
 *       - in: query
 *         name: priority
 *         required: false
 *         description: Filter tasks by priority.
 *         schema:
 *           type: string
 *           enum: [low, medium, high]
 *
 *       - in: query
 *         name: sortOrder
 *         required: false
 *         description: Sort tasks by due date. Tasks without a due date appear last.
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *
 *       - in: query
 *         name: page
 *         required: false
 *         description: Page number.
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *
 *       - in: query
 *         name: limit
 *         required: false
 *         description: Number of tasks per page.
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *
 *     responses:
 *       200:
 *         description: Assigned tasks retrieved successfully.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Assigned tasks retrieved successfully
 *               data:
 *                 tasks:
 *                   - id: 5ecc5095-4ea5-4c47-8bf9-23ac5d356c59
 *                     workspace_id: 02d006e5-acc9-44ec-beb4-53d4e99e31f6
 *                     title: Implement Dashboard API
 *                     description: Develop dashboard endpoints
 *                     status: in_progress
 *                     priority: high
 *                     assignee_id: 72c21af0-582b-4a66-a71a-52eabc41ec91
 *                     due_date: '2026-12-15'
 *                     completed_at: null
 *                     workspace:
 *                       id: 02d006e5-acc9-44ec-beb4-53d4e99e31f6
 *                       name: Development
 *                 pagination:
 *                   page: 1
 *                   limit: 20
 *                   total: 1
 *                   totalPages: 1
 *                   hasNextPage: false
 *                   hasPreviousPage: false
 *
 *       400:
 *         description: Invalid query parameters.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Validation failed
 *
 *       401:
 *         description: Missing or invalid access token.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Unauthorized
 *
 *       500:
 *         description: Internal server error.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Failed to retrieve assigned tasks
 */

// GET: Retrieve my assigned tasks

router.get(
  "/tasks/assigned",
  authenticate,
  validate(getAssignedTasksSchema),
  getAssignedTasksController,
);

// ==========================================
// TASK DETAILS - GET & PATCH
// ==========================================

/**
 * @openapi
 * /api/tasks/{id}:
 *
 *   get:
 *     tags:
 *       - Tasks
 *     summary: Get task details
 *     description: Retrieve task details, including creator and assignee information.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Task UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     responses:
 *       200:
 *         description: Task retrieved successfully.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Task retrieved successfully
 *               data:
 *                 task:
 *                   id: 5ecc5095-4ea5-4c47-8bf9-23ac5d356c59
 *                   title: Implement Login API
 *                   status: in_progress
 *                   priority: high
 *                   assignee_id: null
 *                   created_by: 02d006e5-acc9-44ec-beb4-53d4e99e31f6
 *
 *       400:
 *         description: Invalid task ID.
 *
 *       401:
 *         description: Missing or invalid access token.
 *
 *       403:
 *         description: User is not authorized.
 *
 *       404:
 *         description: Task not found or inaccessible.
 *
 *       500:
 *         description: Internal server error.
 *
 *   patch:
 *     tags:
 *       - Tasks
 *     summary: Update task
 *     description: Update one or more task fields. The workspace and creator cannot be changed.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Task UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             minProperties: 1
 *             properties:
 *               title:
 *                 type: string
 *                 example: Updated Login API
 *               description:
 *                 type: string
 *                 nullable: true
 *               status:
 *                 type: string
 *                 enum: [todo, in_progress, in_review, done]
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high]
 *               assignee_id:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *               due_date:
 *                 type: string
 *                 format: date
 *                 nullable: true
 *           examples:
 *             updateStatus:
 *               summary: Update task status
 *               value:
 *                 status: in_progress
 *             updateTask:
 *               summary: Update multiple task fields
 *               value:
 *                 title: Updated Login API
 *                 description: Updated task description
 *                 status: in_review
 *                 priority: medium
 *                 due_date: '2026-12-05'
 *
 *     responses:
 *       200:
 *         description: Task updated successfully.
 *
 *       400:
 *         description: Invalid task data or assignee.
 *
 *       401:
 *         description: Missing or invalid access token.
 *
 *       403:
 *         description: User is not authorized to update this task.
 *
 *       404:
 *         description: Task not found or inaccessible.
 *
 *       500:
 *         description: Internal server error.
 * 
 *
 *   delete:
 *     tags:
 *       - Tasks
 *     summary: Delete a task
 *     description: Delete a task by its ID. The user must have permission to delete it.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Task UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     responses:
 *       200:
 *         description: Task deleted successfully.
 *
 *       400:
 *         description: Invalid task ID.
 *
 *       401:
 *         description: Unauthorized.
 *
 *       403:
 *         description: Not allowed to delete this task.
 *
 *       404:
 *         description: Task not found.
 *
 *       409:
 *         description: Task has file attachments or related records.
 *
 *       500:
 *         description: Internal server error.

 */

// GET: Retrieve task details

router.get(
  "/tasks/:id",
  authenticate,
  validate(getTaskDetailsSchema),
  getTaskDetailsController,
);

// PATCH: Update existing task

router.patch(
  "/tasks/:id",
  authenticate,
  validate(updateTaskSchema),
  updateTaskController,
);

/**
 * @openapi
 * /api/tasks/{id}/comments:
 *   get:
 *     tags:
 *       - Task Comments
 *     summary: Get task comments
 *     description: Retrieve all comments associated with a task, including their authors. The authenticated user must belong to the task's workspace.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Task UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     responses:
 *       200:
 *         description: Task comments retrieved successfully.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Task comments retrieved successfully
 *               data:
 *                 comments:
 *                   - id: 11111111-1111-4111-8111-111111111111
 *                     task_id: 22222222-2222-4222-8222-222222222222
 *                     user_id: 33333333-3333-4333-8333-333333333333
 *                     content: The implementation is ready.
 *                     author:
 *                       id: 33333333-3333-4333-8333-333333333333
 *                       full_name: Chaza
 *                       username: chaza
 *                       avatar_url: null
 *                 total: 1
 *
 *       400:
 *         description: Invalid task ID.
 *
 *       401:
 *         description: Missing or invalid access token.
 *
 *       403:
 *         description: User is not authorized to access this workspace.
 *
 *       404:
 *         description: Task not found or inaccessible.
 *
 *       500:
 *         description: Internal server error.
 * 
 * 
 *
 *   post:
 *     tags:
 *       - Task Comments
 *     summary: Create task comment
 *     description: Create a comment on a task. The authenticated user is automatically assigned as the comment author.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Task UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 maxLength: 5000
 *                 example: The implementation is ready for testing.
 *
 *     responses:
 *       201:
 *         description: Comment created successfully.
 *
 *       400:
 *         description: Invalid comment content.
 *
 *       401:
 *         description: Unauthorized.
 *
 *       403:
 *         description: User is not a workspace member or cannot create comments.
 *
 *       404:
 *         description: Task not found.
 *
 *       500:
 *         description: Internal server error.

 */

// ==========================================
// TASK COMMENTS ROUTES
// ==========================================

// GET: Retrieve task comments

router.get(
  "/tasks/:id/comments",
  authenticate,
  validate(getTaskCommentsSchema),
  getTaskCommentsController,
);

// POST: Create task comment

router.post(
  "/tasks/:id/comments",
  authenticate,
  validate(createTaskCommentSchema),
  createTaskCommentController,
);

/**
 * @openapi
 * /api/tasks/{id}/comments/{commentId}:
 *
 *   patch:
 *     tags:
 *       - Task Comments
 *     summary: Update task comment
 *     description: Update a comment. Only its author or a workspace Admin can perform this operation.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Task UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *       - in: path
 *         name: commentId
 *         required: true
 *         description: Comment UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             required:
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *                 maxLength: 5000
 *                 example: Updated comment content.
 *
 *     responses:
 *       200:
 *         description: Comment updated successfully.
 *       400:
 *         description: Invalid comment content.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: User is not allowed to update this comment.
 *       404:
 *         description: Task or comment not found.
 *       500:
 *         description: Internal server error.
 *
 *   delete:
 *     tags:
 *       - Task Comments
 *     summary: Delete task comment
 *     description: Delete a comment. Only its author or a workspace Admin can perform this operation.
 *
 *     security:
 *       - bearerAuth: []
 *
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Task UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *       - in: path
 *         name: commentId
 *         required: true
 *         description: Comment UUID
 *         schema:
 *           type: string
 *           format: uuid
 *
 *     responses:
 *       200:
 *         description: Comment deleted successfully.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: User is not allowed to delete this comment.
 *       404:
 *         description: Task or comment not found.
 *       409:
 *         description: Related records prevent deletion.
 *       500:
 *         description: Internal server error.
 */
// PATCH: Update task comment

router.patch(
  "/tasks/:id/comments/:commentId",
  authenticate,
  validate(updateTaskCommentSchema),
  updateTaskCommentController,
);

// DELETE: Delete task comment

router.delete(
  "/tasks/:id/comments/:commentId",
  authenticate,
  validate(deleteTaskCommentSchema),
  deleteTaskCommentController,
);

export default router;
