
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CreateWorkspaceInput,
    UpdateWorkspaceInput,
 } from "./workspace.validation.js";
import { randomUUID } from "node:crypto";

export class WorkspaceServiceError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "WorkspaceServiceError";
  }
}

// GET USER WORKSPACES

export async function getWorkspaces(
  supabase: SupabaseClient,
  userId: string,
  search?: string,
) {
  let query = supabase
    .from("workspace_members")
    .select(`
      role,
      workspace:workspaces!inner (
        id,
        name,
        description,
        created_at
      )
    `)
    .eq("user_id", userId);

  // Apply search filter if provided
  if (search) {
    query = query.ilike("workspace.name", `%${search}%`);
  }

  const { data: memberships, error } = await query;

  if (error) {
    console.error("Get workspaces error:", error);

    throw new WorkspaceServiceError(
      500,
      "Failed to retrieve workspaces",
    );
  }

  return (memberships ?? []).map((membership) => ({
    ...membership.workspace,
    role: membership.role,
  }));
}
// GET WORKSPACE DETAILS

export async function getWorkspaceDetails(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string,
) {
  const { data: membership, error } = await supabase
    .from("workspace_members")
    .select(`
      role,
      workspace:workspaces!inner (
        id,
        name,
        description,
        created_at,
        created_by
      )
    `)
    .eq("user_id", userId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  if (error) {
    console.error("Get workspace details error:", error);

    throw new WorkspaceServiceError(
      500,
      "Failed to retrieve workspace details",
    );
  }

  // Workspace does not exist or user is not a member
  if (!membership) {
    throw new WorkspaceServiceError(
      404,
      "Workspace not found",
    );
  }

  return {
    ...membership.workspace,
    role: membership.role,
  };
}


// CREATE WORKSPACE

export async function createWorkspace(
  supabase: SupabaseClient,
  userId: string,
  input: CreateWorkspaceInput,
) {
  // 1. Generate workspace ID
  const workspaceId = randomUUID();

  // 2. Insert workspace WITHOUT RETURNING
  const { error: insertError } = await supabase
    .from("workspaces")
    .insert({
      id: workspaceId,
      name: input.name,
      description: input.description ?? null,
      created_by: userId,
    });

  // 3. Handle insert errors
  if (insertError) {
    console.error("Create workspace insert error:", insertError);

    if (insertError.code === "23505") {
      throw new WorkspaceServiceError(
        409,
        "Workspace already exists or conflicts with an existing record",
      );
    }

    if (insertError.code === "42501") {
      throw new WorkspaceServiceError(
        403,
        "You are not authorized to create this workspace",
      );
    }

    throw new WorkspaceServiceError(
      500,
      "Failed to create workspace",
    );
  }

  // 4. Retrieve the workspace separately
  const { data: workspace, error: selectError } = await supabase
    .from("workspaces")
    .select(`
      id,
      name,
      description,
      created_at,
      created_by
    `)
    .eq("id", workspaceId)
    .single();

  // 5. Handle select errors
  if (selectError) {
    console.error("Retrieve created workspace error:", selectError);

    throw new WorkspaceServiceError(
      500,
      "Workspace was created but could not be retrieved",
    );
  }

  // 6. Return workspace
  return workspace;
}

// UPDATE WORKSPACE

export async function updateWorkspace(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string,
  input: UpdateWorkspaceInput,
) {
  // 1. Check user's membership and role
  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();

  if (membershipError) {
    console.error("Check workspace membership error:", membershipError);

    throw new WorkspaceServiceError(
      500,
      "Failed to verify workspace permissions",
    );
  }

  // 2. Workspace doesn't exist or user isn't a member
  if (!membership) {
    throw new WorkspaceServiceError(
      404,
      "Workspace not found",
    );
  }

  // 3. Only Admin can update the workspace
  if (membership.role !== "admin") {
    throw new WorkspaceServiceError(
      403,
      "Only workspace admins can update this workspace",
    );
  }

  // 4. Update workspace
  const { error: updateError } = await supabase
    .from("workspaces")
    .update(input)
    .eq("id", workspaceId);

  if (updateError) {
    console.error("Update workspace error:", updateError);

    throw new WorkspaceServiceError(
      500,
      "Failed to update workspace",
    );
  }

  // 5. Retrieve updated workspace
  const { data: workspace, error: selectError } = await supabase
    .from("workspaces")
    .select("id, name, description, created_at, created_by")
    .eq("id", workspaceId)
    .single();

  if (selectError) {
    console.error("Retrieve updated workspace error:", selectError);

    throw new WorkspaceServiceError(
      500,
      "Workspace was updated but could not be retrieved",
    );
  }

  return {
    ...workspace,
    role: membership.role,
  };
}



// DELETE WORKSPACE

export async function deleteWorkspace(
  supabase: SupabaseClient,
  userId: string,
  workspaceId: string,
) {
  // 1. Verify workspace membership and role
  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();

  if (membershipError) {
    console.error("Check workspace membership error:", membershipError);

    throw new WorkspaceServiceError(
      500,
      "Failed to verify workspace permissions",
    );
  }

  // 2. Workspace does not exist or user is not a member
  if (!membership) {
    throw new WorkspaceServiceError(
      404,
      "Workspace not found",
    );
  }

  // 3. Only Admin can delete the workspace
  if (membership.role !== "admin") {
    throw new WorkspaceServiceError(
      403,
      "Only workspace admins can delete this workspace",
    );
  }

  // 4. Retrieve workspace files
  const { data: files, error: filesError } = await supabase
    .from("files")
    .select("id, bucket_id, storage_path")
    .eq("workspace_id", workspaceId);

  if (filesError) {
    console.error("Retrieve workspace files error:", filesError);

    throw new WorkspaceServiceError(
      500,
      "Failed to retrieve workspace files",
    );
  }

  // 5. Delete files from Supabase Storage
  if (files && files.length > 0) {
    const filesByBucket = new Map<string, string[]>();

    for (const file of files) {
      const paths = filesByBucket.get(file.bucket_id) ?? [];
      paths.push(file.storage_path);
      filesByBucket.set(file.bucket_id, paths);
    }

    for (const [bucketId, paths] of filesByBucket) {
      const { error: storageError } = await supabase.storage
        .from(bucketId)
        .remove(paths);

      if (storageError) {
        console.error("Delete workspace storage files error:", storageError);

        throw new WorkspaceServiceError(
          500,
          "Failed to delete workspace storage files",
        );
      }
    }

    // 6. Delete file metadata
    const { error: metadataError } = await supabase
      .from("files")
      .delete()
      .eq("workspace_id", workspaceId);

    if (metadataError) {
      console.error("Delete workspace file metadata error:", metadataError);

      throw new WorkspaceServiceError(
        500,
        "Failed to delete workspace file metadata",
      );
    }
  }

  // 7. Delete workspace
  const { error: deleteError } = await supabase
    .from("workspaces")
    .delete()
    .eq("id", workspaceId);

  if (deleteError) {
    console.error("Delete workspace error:", deleteError);

    throw new WorkspaceServiceError(
      500,
      "Failed to delete workspace",
    );
  }

  return {
    id: workspaceId,
  };
}


export async function getWorkspaceCount(
  supabase: SupabaseClient,
  userId: string,
) {
  const { count, error } = await supabase
    .from("workspace_members")
    .select("workspace_id", {
      count: "exact",
      head: true,
    })
    .eq("user_id", userId);

  if (error) {
    console.error("Get workspace count error:", error);
    throw new WorkspaceServiceError(
      500,
      "Failed to retrieve workspace count",
    );
  }

  return count ?? 0;
}
