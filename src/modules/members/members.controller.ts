
import type { RequestHandler } from "express";

import {
  getWorkspaceMembers,
  getWorkspaceMembersCount,
  updateMemberRole,
  deleteWorkspaceMember,
  MembersServiceError,
} from "./members.service.js";

import type {
  GetWorkspaceMembersParams,
  GetWorkspaceMembersCountParams,
  UpdateMemberRoleParams,
  UpdateMemberRoleInput,
  DeleteWorkspaceMemberParams,
} from "./members.validation.js";

// ==========================================
// GET WORKSPACE MEMBERS
// ==========================================

export const getWorkspaceMembersController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const user = req.user;
    const supabase = req.supabase;

    if (!user || !supabase) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const validated = res.locals.validated as {
      params: GetWorkspaceMembersParams;
    };

    const { id: workspaceId } = validated.params;

    const members = await getWorkspaceMembers(
      supabase,
      workspaceId,
      user.id,
    );

    res.status(200).json({
      success: true,
      message: "Workspace members retrieved successfully",
      data: members,
    });
  } catch (error) {
    console.error("Get workspace members controller error:", error);

    if (error instanceof MembersServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
// ==========================================
// GET WORKSPACE MEMBERS COUNT
// ==========================================

export const getWorkspaceMembersCountController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const user = req.user;
    const supabase = req.supabase;

    if (!user || !supabase) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const validated = res.locals.validated as {
      params: GetWorkspaceMembersCountParams;
    };

    const { id: workspaceId } = validated.params;

    const result = await getWorkspaceMembersCount(
      supabase,
      workspaceId,
      user.id,
    );

    res.status(200).json({
      success: true,
      message: "Workspace members count retrieved successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get workspace members count controller error:", error);

    if (error instanceof MembersServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
// ==========================================
// UPDATE MEMBER ROLE
// ==========================================

export const updateMemberRoleController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const user = req.user;
    const supabase = req.supabase;

    if (!user || !supabase) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const validated = res.locals.validated as {
      params: UpdateMemberRoleParams;
      body: UpdateMemberRoleInput;
    };

    const { id: workspaceId, userId: targetUserId } =
      validated.params;

    const updatedMember = await updateMemberRole(
      supabase,
      workspaceId,
      user.id,
      targetUserId,
      validated.body,
    );

    res.status(200).json({
      success: true,
      message: "Workspace member role updated successfully",
      data: updatedMember,
    });
  } catch (error) {
    console.error("Update member role controller error:", error);

    if (error instanceof MembersServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// ==========================================
// DELETE WORKSPACE MEMBER
// ==========================================

export const deleteWorkspaceMemberController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const user = req.user;
    const supabase = req.supabase;

    if (!user || !supabase) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const validated = res.locals.validated as {
      params: DeleteWorkspaceMemberParams;
    };

    const { id: workspaceId, userId: targetUserId } =
      validated.params;

    const deletedMember = await deleteWorkspaceMember(
      supabase,
      workspaceId,
      user.id,
      targetUserId,
    );

    res.status(200).json({
      success: true,
      message: "Workspace member removed successfully",
      data: deletedMember,
    });
  } catch (error) {
    console.error("Delete workspace member controller error:", error);

    if (error instanceof MembersServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
