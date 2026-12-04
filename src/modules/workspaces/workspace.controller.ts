
import type { RequestHandler } from "express";

import {
    getWorkspaces,
    getWorkspaceCount,
    createWorkspace, 
    getWorkspaceDetails,  
    updateWorkspace, 
    deleteWorkspace,
    WorkspaceServiceError,
} from "./workspace.service.js";
import type { CreateWorkspaceInput,
    GetWorkspaceDetailsParams,
    GetWorkspacesQuery,
    UpdateWorkspaceInput,
    DeleteWorkspaceParams,
    } from "./workspace.validation.js";
type ValidatedCreateWorkspace = {
    body: CreateWorkspaceInput;
};

type ValidatedGetWorkspaceDetails = {
    params: GetWorkspaceDetailsParams;
};
type ValidatedGetWorkspaces = {
  query: GetWorkspacesQuery;
};
type ValidatedUpdateWorkspace = {
  params: GetWorkspaceDetailsParams;
  body: UpdateWorkspaceInput;
};
type ValidatedDeleteWorkspace = {
  params: DeleteWorkspaceParams;
};
// ==========================================
// GET WORKSPACES CONTROLLER
// ==========================================

export const getWorkspacesController: RequestHandler = async (req, res) => {
  // 1. Verify authenticated user and Supabase client

  const user = req.user;
  const supabase = req.supabase;

  if (!user || !supabase) {
    res.status(401).json({
      success: false,
        message: "Unauthorized",
    });

    return;
    }

    try {
        const validated = res.locals.validated as ValidatedGetWorkspaces;
const search = validated.query.search;
    // 2. Call service

    const workspaces = await getWorkspaces(
  supabase,
  user.id,
  search,
);

    // 3. Return successful response

    res.status(200).json({
      success: true,
      message: "Workspaces retrieved successfully",
      data: {
        workspaces,
      },
    });
  } catch (error) {
    // 4. Handle known service errors

    if (error instanceof WorkspaceServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });

      return;
    }

    // 5. Handle unexpected errors

    console.error("Get workspaces controller error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

 // ==========================================
// CREATE WORKSPACE CONTROLLER
// ==========================================

export const createWorkspaceController: RequestHandler = async (req, res) => {
  // 1. Verify authenticated user and Supabase client

  const user = req.user;
  const supabase = req.supabase;

  if (!user || !supabase) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });

    return;
  }

  try {
    // 2. Get validated request data

    const validated = res.locals.validated as ValidatedCreateWorkspace;

    const workspaceInput = validated.body;
    

    // 3. Call service

    const workspace = await createWorkspace(
      supabase,
      user.id,
      workspaceInput,
    );

    // 4. Return successful response

    res.status(201).json({
      success: true,
      message: "Workspace created successfully",
      data: {
        workspace,
      },
    });
  } catch (error) {
    // 5. Handle known service errors

    if (error instanceof WorkspaceServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });

      return;
    }

    // 6. Handle unexpected errors

    console.error("Create workspace controller error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
  
}

 // ==========================================
// GET WORKSPACE DETAILS CONTROLLER
// ==========================================

export const getWorkspaceDetailsController: RequestHandler = async (req, res) => {
  const user = req.user;
  const supabase = req.supabase;

  if (!user || !supabase) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  try {
    // Get validated workspace ID
    const validated = res.locals.validated as ValidatedGetWorkspaceDetails;
    const workspaceId = validated.params.id;

    // Call service
    const workspace = await getWorkspaceDetails(
      supabase,
      user.id,
      workspaceId,
    );

    // Return workspace details
    res.status(200).json({
      success: true,
      message: "Workspace details retrieved successfully",
      data: {
        workspace,
      },
    });
  } catch (error) {
    if (error instanceof WorkspaceServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Get workspace details controller error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

 // ==========================================
// UPDATE WORKSPACE CONTROLLER
// ==========================================

export const updateWorkspaceController: RequestHandler = async (req, res) => {
  const user = req.user;
  const supabase = req.supabase;

  if (!user || !supabase) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  try {
    // Get validated request data
    const validated = res.locals.validated as ValidatedUpdateWorkspace;

    const workspace = await updateWorkspace(
      supabase,
      user.id,
      validated.params.id,
      validated.body,
    );

    res.status(200).json({
      success: true,
      message: "Workspace updated successfully",
      data: {
        workspace,
      },
    });
  } catch (error) {
    if (error instanceof WorkspaceServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Update workspace controller error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

 // ==========================================
// DELETE WORKSPACE CONTROLLER
// ==========================================

export const deleteWorkspaceController: RequestHandler = async (req, res) => {
  const user = req.user;
  const supabase = req.supabase;

  if (!user || !supabase) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  try {
    // Get validated workspace ID
    const validated = res.locals.validated as ValidatedDeleteWorkspace;

    const workspaceId = validated.params.id;

    // Call service
    await deleteWorkspace(
      supabase,
      user.id,
      workspaceId,
    );

    // Return successful response
    res.status(200).json({
      success: true,
      message: "Workspace deleted successfully",
      data: {
        workspaceId,
      },
    });
  } catch (error) {
    if (error instanceof WorkspaceServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    console.error("Delete workspace controller error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

;
;
// ==========================================
// GET WORKSPACE COUNT CONTROLLER
// ==========================================

export const getWorkspaceCountController: RequestHandler = async (
  req,
  res,
) => {
  const user = req.user;
  const supabase = req.supabase;

  // 1. Verify authenticated user and Supabase client
  if (!user || !supabase) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });

    return;
  }

  try {
    // 2. Call service
    const totalWorkspaces = await getWorkspaceCount(
      supabase,
      user.id,
    );

    // 3. Return successful response
    res.status(200).json({
      success: true,
      message: "Workspace count retrieved successfully",
      data: {
        totalWorkspaces,
      },
    });
  } catch (error) {
    // 4. Handle known service errors
    if (error instanceof WorkspaceServiceError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });

      return;
    }

    // 5. Handle unexpected errors
    console.error("Get workspace count controller error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};