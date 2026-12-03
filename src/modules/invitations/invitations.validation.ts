import { z } from "zod";

// ==========================================
// COMMON VALIDATION
// ==========================================

const uuidSchema = z.string().uuid();

const workspaceRoleSchema = z.enum(["admin", "contributor"]);

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(254);

// 32 random bytes encoded as base64url = exactly 43 characters
const invitationTokenSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{43}$/, "Invalid invitation token");

// ==========================================
// GET WORKSPACE INVITATIONS VALIDATION
// ==========================================

export const getWorkspaceInvitationsSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

// ==========================================
// CREATE WORKSPACE INVITATION VALIDATION
// ==========================================

export const createWorkspaceInvitationSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),

  body: z
    .object({
      email: emailSchema,
      role: workspaceRoleSchema.default("contributor"),
    })
    .strict(),
});

// ==========================================
// ACCEPT INVITATION VALIDATION
// ==========================================

export const acceptInvitationSchema = z.object({
  body: z
    .object({
      token: invitationTokenSchema,
    })
    .strict(),
});

// ==========================================
// REVOKE WORKSPACE INVITATION VALIDATION
// ==========================================

export const revokeWorkspaceInvitationSchema = z.object({
  params: z.object({
    id: uuidSchema,
    invitationId: uuidSchema,
  }),
});

// ==========================================
// EXPORTED TYPES
// ==========================================

export type GetWorkspaceInvitationsParams = z.infer<
  typeof getWorkspaceInvitationsSchema
>["params"];

export type CreateWorkspaceInvitationParams = z.infer<
  typeof createWorkspaceInvitationSchema
>["params"];

export type CreateWorkspaceInvitationInput = z.infer<
  typeof createWorkspaceInvitationSchema
>["body"];

export type AcceptInvitationInput = z.infer<
  typeof acceptInvitationSchema
>["body"];

export type RevokeWorkspaceInvitationParams = z.infer<
  typeof revokeWorkspaceInvitationSchema
>["params"];