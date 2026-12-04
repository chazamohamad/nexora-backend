
import { z } from "zod";

// ==========================================
// COMMON VALIDATION
// ==========================================

const uuidSchema = z.string().uuid();

const workspaceRoleSchema = z.enum(["admin", "contributor"]);

// ==========================================
// GET WORKSPACE MEMBERS VALIDATION
// ==========================================

export const getWorkspaceMembersSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});


// ==========================================
// UPDATE MEMBER ROLE VALIDATION
// ==========================================

export const updateMemberRoleSchema = z.object({
  params: z.object({
    id: uuidSchema,
    userId: uuidSchema,
  }),

  body: z
    .object({
      role: workspaceRoleSchema,
    })
    .strict(),
});

// ==========================================
// DELETE WORKSPACE MEMBER VALIDATION
// ==========================================

export const deleteWorkspaceMemberSchema = z.object({
  params: z.object({
    id: uuidSchema,
    userId: uuidSchema,
  }),
});

// ==========================================
// GET WORKSPACE MEMBERS COUNT VALIDATION
// ==========================================

export const getWorkspaceMembersCountSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});
// ==========================================
// EXPORTED TYPES
// ==========================================

export type GetWorkspaceMembersParams = z.infer<
  typeof getWorkspaceMembersSchema
>["params"];

export type UpdateMemberRoleParams = z.infer<
  typeof updateMemberRoleSchema
>["params"];

export type UpdateMemberRoleInput = z.infer<
  typeof updateMemberRoleSchema
>["body"];

export type DeleteWorkspaceMemberParams = z.infer<
  typeof deleteWorkspaceMemberSchema
>["params"];

export type GetWorkspaceMembersCountParams = z.infer<
  typeof getWorkspaceMembersCountSchema
>["params"];