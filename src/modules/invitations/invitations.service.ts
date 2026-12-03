import { createHash, randomBytes } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseAdminClient } from "../../config/supabase.js";

import type {
  AcceptInvitationInput,
  CreateWorkspaceInvitationInput,
} from "./invitations.validation.js";

// ==========================================
// SERVICE ERROR
// ==========================================

export class InvitationsServiceError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);

    this.name = "InvitationsServiceError";
  }
}

// ==========================================
// CONSTANTS & HELPERS
// ==========================================

const INVITATION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

// token_hash is intentionally never selected in responses
const INVITATION_COLUMNS =
  "id, workspace_id, invited_by, email, role, status, expires_at, accepted_by, accepted_at, created_at";

// 32 random bytes => 43 characters (base64url)
function generateInvitationToken(): string {
  return randomBytes(32).toString("base64url");
}

// Only this hash is stored in the database
function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// A pending invitation past its expiry date is reported as "expired"
function withEffectiveStatus<
  T extends { status: string; expires_at: string },
>(invitation: T): T {
  if (
    invitation.status === "pending" &&
    new Date(invitation.expires_at).getTime() <= Date.now()
  ) {
    return { ...invitation, status: "expired" };
  }

  return invitation;
}

// ==========================================
// VERIFY WORKSPACE ADMIN
// ==========================================

async function verifyWorkspaceAdmin(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
): Promise<void> {
  const { data: membership, error } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Admin verification error:", error);

    throw new InvitationsServiceError(
      500,
      "Failed to verify workspace permissions",
    );
  }

  if (!membership) {
    throw new InvitationsServiceError(
      403,
      "You are not a member of this workspace",
    );
  }

  if (membership.role !== "admin") {
    throw new InvitationsServiceError(
      403,
      "Only workspace admins can manage invitations",
    );
  }
}

// ==========================================
// GET WORKSPACE INVITATIONS
// ==========================================

export async function getWorkspaceInvitations(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
) {
  // 1. Verify current user is an admin

  await verifyWorkspaceAdmin(supabase, workspaceId, userId);

  // 2. Retrieve workspace invitations (RLS: invitations_select_admin)

  const { data: invitations, error } = await supabase
    .from("workspace_invitations")
    .select(INVITATION_COLUMNS)
    .eq("workspace_id", workspaceId)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error("Get workspace invitations error:", error);

    throw new InvitationsServiceError(
      500,
      "Failed to retrieve workspace invitations",
    );
  }

  // 3. Return invitations

  return (invitations ?? []).map(withEffectiveStatus);
}

// ==========================================
// CREATE WORKSPACE INVITATION
// ==========================================

export async function createWorkspaceInvitation(
  supabase: SupabaseClient,
  workspaceId: string,
  currentUserId: string,
  input: CreateWorkspaceInvitationInput,
) {
  // 1. Verify current user is an admin

  await verifyWorkspaceAdmin(supabase, workspaceId, currentUserId);

  // Invitations can only be written with the service-role client
  const admin = createSupabaseAdminClient();

  const email = input.email.trim().toLowerCase();

  // 2. Prevent duplicate pending invitations

  const { data: pendingInvitations, error: pendingError } = await admin
    .from("workspace_invitations")
    .select("id, expires_at")
    .eq("workspace_id", workspaceId)
    .eq("email", email)
    .eq("status", "pending");

  if (pendingError) {
    console.error("Pending invitations check error:", pendingError);

    throw new InvitationsServiceError(
      500,
      "Failed to verify existing invitations",
    );
  }

  const hasValidPending = (pendingInvitations ?? []).some(
    (invitation) =>
      new Date(invitation.expires_at as string).getTime() > Date.now(),
  );

  if (hasValidPending) {
    throw new InvitationsServiceError(
      409,
      "A pending invitation already exists for this email",
    );
  }

  // 3. Mark stale pending invitations as expired

  const staleIds = (pendingInvitations ?? []).map(
    (invitation) => invitation.id as string,
  );

  if (staleIds.length > 0) {
    const { error: expireError } = await admin
      .from("workspace_invitations")
      .update({ status: "expired" })
      .in("id", staleIds);

    if (expireError) {
      console.error("Expire stale invitations error:", expireError);

      throw new InvitationsServiceError(
        500,
        "Failed to create workspace invitation",
      );
    }
  }

  // 4. Generate token and store only its hash

  const token = generateInvitationToken();

  const { data: invitation, error: insertError } = await admin
    .from("workspace_invitations")
    .insert({
      workspace_id: workspaceId,
      invited_by: currentUserId,
      email,
      role: input.role,
      token_hash: hashInvitationToken(token),
      expires_at: new Date(Date.now() + INVITATION_EXPIRY_MS).toISOString(),
    })
    .select(INVITATION_COLUMNS)
    .single();

  if (insertError) {
    console.error("Create workspace invitation error:", insertError);

    if (insertError.code === "23505") {
      throw new InvitationsServiceError(
        409,
        "A pending invitation already exists for this email",
      );
    }

    throw new InvitationsServiceError(
      500,
      "Failed to create workspace invitation",
    );
  }

  // 5. Return invitation with the raw token (shown only once)

  return {
    invitation,
    token,
  };
}

// ==========================================
// ACCEPT INVITATION
// ==========================================

export async function acceptInvitation(
  currentUserId: string,
  input: AcceptInvitationInput,
) {
  const admin = createSupabaseAdminClient();

  // 1. Retrieve the authenticated user's email from the auth system

  const { data: authData, error: authError } =
    await admin.auth.admin.getUserById(currentUserId);

  const userEmail = authData?.user?.email?.trim().toLowerCase();

  if (authError || !userEmail) {
    console.error("Get authenticated user error:", authError);

    throw new InvitationsServiceError(
      401,
      "Unable to verify the authenticated user",
    );
  }

  // 2. Find the invitation by its token hash

  const { data: invitation, error: invitationError } = await admin
    .from("workspace_invitations")
    .select("id, workspace_id, email, role, status, expires_at")
    .eq("token_hash", hashInvitationToken(input.token))
    .maybeSingle();

  if (invitationError) {
    console.error("Get invitation error:", invitationError);

    throw new InvitationsServiceError(
      500,
      "Failed to retrieve invitation",
    );
  }

  if (!invitation) {
    throw new InvitationsServiceError(404, "Invalid invitation token");
  }

  // 3. Verify invitation status and expiration

  if (invitation.status === "accepted") {
    throw new InvitationsServiceError(
      410,
      "This invitation has already been accepted",
    );
  }

  if (invitation.status === "revoked") {
    throw new InvitationsServiceError(
      410,
      "This invitation has been revoked",
    );
  }

  if (
    invitation.status === "expired" ||
    new Date(invitation.expires_at as string).getTime() <= Date.now()
  ) {
    await admin
      .from("workspace_invitations")
      .update({ status: "expired" })
      .eq("id", invitation.id)
      .eq("status", "pending");

    throw new InvitationsServiceError(
      410,
      "This invitation has expired",
    );
  }

  // 4. Verify email ownership

  if ((invitation.email as string).trim().toLowerCase() !== userEmail) {
    throw new InvitationsServiceError(
      403,
      "This invitation was issued to a different email address",
    );
  }

  // 5. Claim the invitation (only one concurrent request can win)

  const nowIso = new Date().toISOString();

  const { data: claimed, error: claimError } = await admin
    .from("workspace_invitations")
    .update({
      status: "accepted",
      accepted_by: currentUserId,
      accepted_at: nowIso,
    })
    .eq("id", invitation.id)
    .eq("status", "pending")
    .gt("expires_at", nowIso)
    .select("id")
    .maybeSingle();

  if (claimError) {
    console.error("Claim invitation error:", claimError);

    throw new InvitationsServiceError(
      500,
      "Failed to accept invitation",
    );
  }

  if (!claimed) {
    throw new InvitationsServiceError(
      410,
      "This invitation is no longer valid",
    );
  }

  // 6. Add the user to the workspace

  const { error: memberError } = await admin
    .from("workspace_members")
    .insert({
      workspace_id: invitation.workspace_id,
      user_id: currentUserId,
      role: invitation.role,
    });

  if (memberError) {
    console.error("Add workspace member error:", memberError);

    // Roll the claim back so a failed join does not burn the invitation
    await admin
      .from("workspace_invitations")
      .update({
        status: "pending",
        accepted_by: null,
        accepted_at: null,
      })
      .eq("id", invitation.id)
      .eq("status", "accepted");

    if (memberError.code === "23505") {
      throw new InvitationsServiceError(
        409,
        "You are already a member of this workspace",
      );
    }

    throw new InvitationsServiceError(
      500,
      "Failed to accept invitation",
    );
  }

  // 7. Return membership details

  return {
    workspace_id: invitation.workspace_id as string,
    role: invitation.role as string,
  };
}

// ==========================================
// REVOKE WORKSPACE INVITATION
// ==========================================

export async function revokeWorkspaceInvitation(
  supabase: SupabaseClient,
  workspaceId: string,
  currentUserId: string,
  invitationId: string,
) {
  // 1. Verify current user is an admin

  await verifyWorkspaceAdmin(supabase, workspaceId, currentUserId);

  // 2. Retrieve the invitation

  const { data: invitation, error: invitationError } = await supabase
    .from("workspace_invitations")
    .select("id, status")
    .eq("id", invitationId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (invitationError) {
    console.error("Get invitation error:", invitationError);

    throw new InvitationsServiceError(
      500,
      "Failed to retrieve invitation",
    );
  }

  if (!invitation) {
    throw new InvitationsServiceError(404, "Invitation not found");
  }

  // 3. Only pending invitations can be revoked

  if (invitation.status !== "pending") {
    throw new InvitationsServiceError(
      409,
      "Only pending invitations can be revoked",
    );
  }

  // 4. Revoke the invitation (service-role: no UPDATE policy for users)

  const admin = createSupabaseAdminClient();

  const { data: revoked, error: revokeError } = await admin
    .from("workspace_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("status", "pending")
    .select(INVITATION_COLUMNS)
    .maybeSingle();

  if (revokeError) {
    console.error("Revoke invitation error:", revokeError);

    throw new InvitationsServiceError(
      500,
      "Failed to revoke invitation",
    );
  }

  if (!revoked) {
    throw new InvitationsServiceError(
      409,
      "Only pending invitations can be revoked",
    );
  }

  // 5. Return revoked invitation

  return revoked;
}