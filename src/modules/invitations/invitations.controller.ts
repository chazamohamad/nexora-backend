import type { RequestHandler } from "express";

import {
  getWorkspaceInvitations,
  createWorkspaceInvitation,
  acceptInvitation,
  revokeWorkspaceInvitation,
  InvitationsServiceError,
} from "./invitations.service.js";

import type {
  GetWorkspaceInvitationsParams,
  CreateWorkspaceInvitationParams,
  CreateWorkspaceInvitationInput,
  AcceptInvitationInput,
  RevokeWorkspaceInvitationParams,
} from "./invitations.validation.js";

// ==========================================
// GET WORKSPACE INVITATIONS
// ==========================================

export const getWorkspaceInvitationsController: RequestHandler = async (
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
      params: GetWorkspaceInvitationsParams;
    };

    const { id: workspaceId } = validated.params;

    const invitations = await getWorkspaceInvitations(
      supabase,
      workspaceId,
      user.id,
    );

    res.status(200).json({
      success: true,
      message: "Workspace invitations retrieved successfully",
      data: invitations,
    });
  } catch (error) {
    console.error("Get workspace invitations controller error:", error);

    if (error instanceof InvitationsServiceError) {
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
// CREATE WORKSPACE INVITATION
// ==========================================

export const createWorkspaceInvitationController: RequestHandler = async (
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
      params: CreateWorkspaceInvitationParams;
      body: CreateWorkspaceInvitationInput;
    };

    const { id: workspaceId } = validated.params;

    const result = await createWorkspaceInvitation(
      supabase,
      workspaceId,
      user.id,
      validated.body,
    );

    res.status(201).json({
      success: true,
      message: "Workspace invitation created successfully",
      data: result,
    });
  } catch (error) {
    console.error("Create workspace invitation controller error:", error);

    if (error instanceof InvitationsServiceError) {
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
// ACCEPT INVITATION
// ==========================================

export const acceptInvitationController: RequestHandler = async (
  req,
  res,
) => {
  try {
    const user = req.user;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const validated = res.locals.validated as {
      body: AcceptInvitationInput;
    };

    const membership = await acceptInvitation(user.id, validated.body);

    res.status(200).json({
      success: true,
      message: "Invitation accepted successfully",
      data: membership,
    });
  } catch (error) {
    console.error("Accept invitation controller error:", error);

    if (error instanceof InvitationsServiceError) {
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
// REVOKE WORKSPACE INVITATION
// ==========================================

export const revokeWorkspaceInvitationController: RequestHandler = async (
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
      params: RevokeWorkspaceInvitationParams;
    };

    const { id: workspaceId, invitationId } = validated.params;

    const revokedInvitation = await revokeWorkspaceInvitation(
      supabase,
      workspaceId,
      user.id,
      invitationId,
    );

    res.status(200).json({
      success: true,
      message: "Workspace invitation revoked successfully",
      data: revokedInvitation,
    });
  } catch (error) {
    console.error("Revoke workspace invitation controller error:", error);

    if (error instanceof InvitationsServiceError) {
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