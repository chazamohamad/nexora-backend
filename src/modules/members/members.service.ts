
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "../../config/supabase.js";
import type {
  UpdateMemberRoleInput,
} from "./members.validation.js";

// ==========================================
// SERVICE ERROR
// ==========================================

export class MembersServiceError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);

    this.name = "MembersServiceError";
  }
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

    throw new MembersServiceError(
      500,
      "Failed to verify workspace permissions",
    );
  }

  if (!membership) {
    throw new MembersServiceError(
      403,
      "You are not a member of this workspace",
    );
  }

  if (membership.role !== "admin") {
    throw new MembersServiceError(
      403,
      "Only workspace admins can manage members",
    );
  }
}

// ==========================================
// VERIFY LAST ADMIN
// ==========================================

async function verifyNotLastAdmin(
  supabase: SupabaseClient,
  workspaceId: string,
): Promise<void> {
  const { count, error } = await supabase
    .from("workspace_members")
    .select("id", {
      count: "exact",
      head: true,
    })
    .eq("workspace_id", workspaceId)
    .eq("role", "admin");

  if (error) {
    console.error("Admin count error:", error);

    throw new MembersServiceError(
      500,
      "Failed to verify workspace admins",
    );
  }

  if ((count ?? 0) <= 1) {
    throw new MembersServiceError(
      409,
      "Cannot remove or demote the last workspace admin",
    );
  }
}

// ==========================================
// GET WORKSPACE MEMBERS
// ==========================================

export async function getWorkspaceMembers(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
) {
  // 1. Verify current user membership

  const { data: currentMembership, error: membershipError } =
    await supabase
      .from("workspace_members")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("user_id", userId)
      .maybeSingle();

  if (membershipError) {
    console.error("Membership verification error:", membershipError);

    throw new MembersServiceError(
      500,
      "Failed to verify workspace membership",
    );
  }

  if (!currentMembership) {
    throw new MembersServiceError(
      403,
      "You are not a member of this workspace",
    );
  }

  // 2. Retrieve workspace members with profile information

  const { data: members, error: membersError } = await supabase
    .from("workspace_members")
    .select(`
      id,
      workspace_id,
      user_id,
      role,
      joined_at,
      created_at,
      profile:profiles (
        id,
        full_name,
        username,
        avatar_url
      )
    `)
    .eq("workspace_id", workspaceId)
    .order("joined_at", {
      ascending: true,
    });

  if (membersError) {
    console.error("Get workspace members error:", membersError);

    throw new MembersServiceError(
      500,
      "Failed to retrieve workspace members",
    );
  }

  // 3. Return members

  return members ?? [];
}
// ==========================================
// GET WORKSPACE MEMBERS COUNT
// ==========================================

export async function getWorkspaceMembersCount(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
) {
  // 1. Verify current user membership

  const { data: currentMembership, error: membershipError } =
    await supabase
      .from("workspace_members")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("user_id", userId)
      .maybeSingle();

  if (membershipError) {
    console.error("Membership verification error:", membershipError);

    throw new MembersServiceError(
      500,
      "Failed to verify workspace membership",
    );
  }

  if (!currentMembership) {
    throw new MembersServiceError(
      403,
      "You are not a member of this workspace",
    );
  }

  // 2. Count workspace members (head: true returns only the count, no rows)

  const { count, error: countError } = await supabase
    .from("workspace_members")
    .select("id", {
      count: "exact",
      head: true,
    })
    .eq("workspace_id", workspaceId);

  if (countError) {
    console.error("Count workspace members error:", countError);

    throw new MembersServiceError(
      500,
      "Failed to count workspace members",
    );
  }

  // 3. Return the total

  return {
    workspace_id: workspaceId,
    total_members: count ?? 0,
  };
}
// ==========================================
// UPDATE MEMBER ROLE
// ==========================================

export async function updateMemberRole(
  supabase: SupabaseClient,
  workspaceId: string,
  currentUserId: string,
  targetUserId: string,
  input: UpdateMemberRoleInput,
) {
  // 1. Verify current user is an admin

  await verifyWorkspaceAdmin(
    supabase,
    workspaceId,
    currentUserId,
  );

  // 2. Retrieve target member

  const { data: targetMember, error: targetError } = await supabase
    .from("workspace_members")
    .select("id, user_id, role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", targetUserId)
    .maybeSingle();

  if (targetError) {
    console.error("Get target member error:", targetError);

    throw new MembersServiceError(
      500,
      "Failed to retrieve workspace member",
    );
  }

  if (!targetMember) {
    throw new MembersServiceError(
      404,
      "Workspace member not found",
    );
  }

  // 3. Check whether the role is changing

  if (targetMember.role === input.role) {
    throw new MembersServiceError(
      400,
      "The member already has this role",
    );
  }

  // 4. Prevent demoting the last admin

  if (
    targetMember.role === "admin" &&
    input.role === "contributor"
  ) {
    await verifyNotLastAdmin(supabase, workspaceId);
  }

  // 5. Update member role

  const { data: updatedMember, error: updateError } = await supabase
    .from("workspace_members")
    .update({
      role: input.role,
    })
    .eq("workspace_id", workspaceId)
    .eq("user_id", targetUserId)
    .select(`
      id,
      workspace_id,
      user_id,
      role,
      joined_at,
      created_at,
      profile:profiles (
        id,
        full_name,
        username,
        avatar_url
      )
    `)
    .maybeSingle();

  if (updateError) {
    console.error("Update member role error:", updateError);

    if (updateError.code === "42501") {
      throw new MembersServiceError(
        403,
        "You are not allowed to update this member",
      );
    }

    throw new MembersServiceError(
      500,
      "Failed to update member role",
    );
  }

  if (!updatedMember) {
    throw new MembersServiceError(
      404,
      "Workspace member not found",
    );
  }

  // 6. Return updated member

  return updatedMember;
}

// ==========================================
// DELETE WORKSPACE MEMBER
// ==========================================

export async function deleteWorkspaceMember(
  supabase: SupabaseClient,
  workspaceId: string,
  currentUserId: string,
  targetUserId: string,
) {
  // 1. Verify current user is an admin

  await verifyWorkspaceAdmin(
    supabase,
    workspaceId,
    currentUserId,
  );

  // 2. Retrieve target member

  const { data: targetMember, error: targetError } = await supabase
    .from("workspace_members")
    .select("id, user_id, role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", targetUserId)
    .maybeSingle();

  if (targetError) {
    console.error("Get target member error:", targetError);

    throw new MembersServiceError(
      500,
      "Failed to retrieve workspace member",
    );
  }

  if (!targetMember) {
    throw new MembersServiceError(
      404,
      "Workspace member not found",
    );
  }

  // 3. Prevent removing the last admin

  if (targetMember.role === "admin") {
    await verifyNotLastAdmin(supabase, workspaceId);
  }

  // Authenticated users have no DELETE permission on workspace_members
  // (by database design), so the next steps run with the service client.
  // This is safe because the admin and last-admin checks above already passed.

  const admin = createSupabaseAdminClient();

  // 4. Unassign the removed member's tasks
  // Tasks belong to the workspace, so they are kept. Assignees must be
  // workspace members (validate_task_membership), so assignee_id becomes null.

  const { error: unassignError } = await admin
    .from("tasks")
    .update({ assignee_id: null })
    .eq("workspace_id", workspaceId)
    .eq("assignee_id", targetUserId);

  if (unassignError) {
    console.error("Unassign member tasks error:", unassignError);

    throw new MembersServiceError(
      500,
      "Failed to unassign tasks of the removed member",
    );
  }

  // 5. Remove member from workspace

  const { data: deletedMember, error: deleteError } = await admin
    .from("workspace_members")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("user_id", targetUserId)
    .select("id, workspace_id, user_id, role")
    .maybeSingle();

  if (deleteError) {
    console.error("Delete workspace member error:", deleteError);

    if (deleteError.code === "42501") {
      throw new MembersServiceError(
        403,
        "Database permissions do not allow removing workspace members",
      );
    }

    throw new MembersServiceError(
      500,
      "Failed to remove workspace member",
    );
  }

  if (!deletedMember) {
    throw new MembersServiceError(
      404,
      "Workspace member not found",
    );
  }

  // 6. Return deleted member

  return deletedMember;
}