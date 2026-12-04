
import { z } from "zod";

// ==========================================
// COMMON VALIDATION
// ==========================================

const uuidSchema = z.string().uuid();
// ==========================================
// GET WORKSPACES VALIDATION
// ==========================================

export const getWorkspacesSchema = z.object({
  query: z.object({
    search: z.string().trim().max(200).optional(),
  }),
});

export type GetWorkspacesQuery = z.infer<
  typeof getWorkspacesSchema
>["query"];

// ==========================================
// CREATE WORKSPACE VALIDATION
// ==========================================

export const createWorkspaceSchema = z.object({
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(1, "Workspace name is required")
        .max(200, "Workspace name cannot exceed 200 characters"),

      description: z.string().trim().max(5000).nullable().optional(),
    })
    .strict(),
});

// ==========================================
// GET WORKSPACE DETAILS VALIDATION
// ==========================================

export const getWorkspaceDetailsSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

// ==========================================
// UPDATE WORKSPACE VALIDATION
// ==========================================

export const updateWorkspaceSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),

  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(1, "Workspace name cannot be empty")
        .max(200)
        .optional(),

      description: z.string().trim().max(5000).nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    }),
});

// ==========================================
// DELETE WORKSPACE VALIDATION
// ==========================================

export const deleteWorkspaceSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

// ==========================================
// EXPORTED TYPES
// ==========================================

export type CreateWorkspaceInput = z.infer<
  typeof createWorkspaceSchema
>["body"];

export type GetWorkspaceDetailsParams = z.infer<
  typeof getWorkspaceDetailsSchema
>["params"];

export type UpdateWorkspaceInput = z.infer<
  typeof updateWorkspaceSchema
>["body"];

export type DeleteWorkspaceParams = z.infer<
  typeof deleteWorkspaceSchema
>["params"];
