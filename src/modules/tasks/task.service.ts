import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  GetWorkspaceTasksQuery,
  GetAssignedTasksQuery,
  CreateTaskInput,
  UpdateTaskInput,
  CreateTaskCommentInput,
  UpdateTaskCommentInput,
} from "./task.validation.js";

// ==========================================
// SERVICE ERROR
// ==========================================

export class TaskServiceError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);

    this.name = "TaskServiceError";
  }
}

// ==========================================
// SEARCH VALUE ESCAPING
// ==========================================

function escapeSearchValue(value: string): string {
  return value.replace(/[\\%"_"]/g, (character) => {
    return `\\${character}`;
  });
}

// ==========================================
// VERIFY WORKSPACE MEMBERSHIP
// ==========================================

async function verifyWorkspaceMembership(
  supabase: SupabaseClient,

  workspaceId: string,
): Promise<void> {
  const { data: isMember, error } = await supabase.rpc(
    "is_active_workspace_member",
    {
      target_workspace_id: workspaceId,
    },
  );

  if (error) {
    console.error("Membership verification error:", error);

    throw new TaskServiceError(500, "Failed to verify workspace membership");
  }

  if (!isMember) {
    throw new TaskServiceError(403, "You are not a member of this workspace");
  }
}

// ==========================================
// GET GLOBAL TASK COUNTS
// ==========================================

export async function getGlobalTaskCounts(supabase: SupabaseClient) {
  // 1. Count pending tasks (in_progress + in_review)

  const pendingQuery = supabase
    .from("tasks")
    .select("id", {
      count: "exact",
      head: true,
    })
    .in("status", ["in_progress", "in_review", "todo"]);

  // 2. Count completed tasks (done)

  const completedQuery = supabase
    .from("tasks")
    .select("id", {
      count: "exact",
      head: true,
    })
    .eq("status", "done");

  // 3. Count all tasks across accessible workspaces

  const totalQuery = supabase.from("tasks").select("id", {
    count: "exact",
    head: true,
  });

  // 4. Execute all queries in parallel

  const [pendingResult, completedResult, totalResult] = await Promise.all([
    pendingQuery,
    completedQuery,
    totalQuery,
  ]);

  // 5. Handle database errors

  if (pendingResult.error || completedResult.error || totalResult.error) {
    console.error("Get global task counts failed:", {
      pendingError: pendingResult.error,
      completedError: completedResult.error,
      totalError: totalResult.error,
    });

    throw new TaskServiceError(500, "Failed to retrieve global task counts");
  }

  // 6. Return task counts

  return {
    pending: pendingResult.count ?? 0,
    completed: completedResult.count ?? 0,
    total: totalResult.count ?? 0,
  };
}

// ==========================================
// GET TASK COMPLETION STATISTICS
// ==========================================

export async function getTaskCompletion(
  supabase: SupabaseClient,
  days: number,
) {
  // 1. Define the date range

  const now = new Date();

  const today = new Date(now);

  today.setUTCHours(0, 0, 0, 0); // bt7ot lsa3a 00h:00min:00s.000ms=>ex: 2026-12-05 00:00:00.000

  const startDate = new Date(today);

  startDate.setUTCDate(startDate.getUTCDate() - (days - 1)); //btraje3 hayde lfunction(getUTCDate) ra2em lyum b2alb shaher ex: 5

  // 2. Retrieve accessible tasks

  const tasks: {
    created_at: string;
    completed_at: string | null;
    status: string;
  }[] = [];

  const pageSize = 500;

  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("tasks")
      .select("created_at, completed_at, status")
      .lte("created_at", now.toISOString()) //Less Than or Equal
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      console.error("Get task completion failed:", error);

      throw new TaskServiceError(
        500,
        "Failed to retrieve task completion statistics",
      );
    }

    tasks.push(...(data ?? []));

    if (!data || data.length < pageSize) {
      break;
    }

    from += pageSize;
  }

  // 3. Generate daily completion statistics

  const points = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);

    date.setUTCDate(date.getUTCDate() + i);

    const endOfDay = new Date(date);

    endOfDay.setUTCHours(23, 59, 59, 999);

    const cutoff = Math.min(endOfDay.getTime(), now.getTime());

    // 4. Count tasks created by this date

    const existingTasks = tasks.filter(
      (task) => new Date(task.created_at).getTime() <= cutoff,
    );

    const total = existingTasks.length;

    // 5. Count completed tasks by this date

    const completed = existingTasks.filter(
      (task) =>
        task.status === "done" &&
        task.completed_at !== null &&
        new Date(task.completed_at).getTime() <= cutoff,
    ).length;

    // 6. Calculate completion percentage

    const completionRate =
      total === 0 ? 0 : Number(((completed / total) * 100).toFixed(2));

    // 7. Add the daily result

    points.push({
      date: date.toISOString().slice(0, 10),
      total,
      completed,
      completionRate,
    });
  }

  // 8. Return statistics

  return {
    days,
    points,
  };
}

// ==========================================
// GET WORKSPACE TASK COUNTS
// ==========================================

export async function getWorkspaceTaskCounts(
  supabase: SupabaseClient,
  workspaceId: string,
): Promise<{
  todo: number;
  in_progress: number;
  in_review: number;
  done: number;
}> {
  // 1. Verify workspace membership

  await verifyWorkspaceMembership(supabase, workspaceId);

  // 2. Create count queries

  const todoQuery = supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("status", "todo");

  const inProgressQuery = supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("status", "in_progress");

  const inReviewQuery = supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .eq("status", "in_review");

  const doneQuery = supabase
    .from("tasks")
    .select("id", { count: "exact", head: true }) //count exact btehsub l3adad lda2i2,head true ma btraje3 row btraje3 count
    .eq("workspace_id", workspaceId)
    .eq("status", "done");

  // 3. Execute all queries

  const [todoResult, inProgressResult, inReviewResult, doneResult] =
    await Promise.all([todoQuery, inProgressQuery, inReviewQuery, doneQuery]); //promise.all btnafez lquery bl tawezi ma byntro ba3don

  // 4. Handle database errors

  if (
    todoResult.error ||
    inProgressResult.error ||
    inReviewResult.error ||
    doneResult.error
  ) {
    console.error("Get workspace task counts failed:", {
      todoError: todoResult.error,
      inProgressError: inProgressResult.error,
      inReviewError: inReviewResult.error,
      doneError: doneResult.error,
    });

    throw new TaskServiceError(500, "Failed to retrieve workspace task counts");
  }

  // 5. Return counts

  return {
    todo: todoResult.count ?? 0,
    in_progress: inProgressResult.count ?? 0,
    in_review: inReviewResult.count ?? 0,
    done: doneResult.count ?? 0,
  };
}

// ==========================================
// GET WORKSPACE TASKS
// ==========================================

export async function getWorkspaceTasks(
  supabase: SupabaseClient,

  workspaceId: string,

  filters: GetWorkspaceTasksQuery,
) {
  // 1. Verify workspace membership

  await verifyWorkspaceMembership(supabase, workspaceId);

  // 2. Initialize database query

  let query = supabase

    .from("tasks")

    .select(
      `
        *,
        creator:profiles!tasks_created_by_fkey (
          id,
          full_name,
          username,
          avatar_url
        ),
        assignee:profiles!tasks_assignee_id_fkey (
          id,
          full_name,
          username,
          avatar_url
        )
      `,
      {
        count: "exact",
      },
    )

    .eq("workspace_id", workspaceId);

  // Filter by assigned user
  if (filters.userId) {
    query = query.eq("assignee_id", filters.userId);
  }

  // 3. Filter by status

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  // 4. Filter by priority

  if (filters.priority) {
    query = query.eq("priority", filters.priority);
  }

  // 5. Search in title and description

  if (filters.search) {
    const searchTerm = escapeSearchValue(filters.search);

    const searchPattern = `"%${searchTerm}%"`;

    query = query.or(
      `title.ilike.${searchPattern},description.ilike.${searchPattern}`,
    );
  }

  // 6. Sort by creation date

  const ascending = filters.sortOrder === "asc";

  query = query

    .order("due_date", {
      ascending,
    })

    .order("id", {
      ascending,
    });

  // 7. Pagination

  const from = (filters.page - 1) * filters.limit;

  const to = from + filters.limit - 1;

  query = query.range(from, to);

  // 8. Execute database query

  const { data: tasks, error: tasksError, count } = await query;

  if (tasksError) {
    console.error("Get workspace tasks failed:", tasksError);

    throw new TaskServiceError(500, "Failed to retrieve workspace tasks");
  }

  // 9. Calculate pagination metadata

  const total = count ?? 0;

  const totalPages = Math.ceil(total / filters.limit);

  // 10. Return results

  return {
    tasks: tasks ?? [],

    pagination: {
      page: filters.page,

      limit: filters.limit,

      total,

      totalPages,

      hasNextPage: filters.page < totalPages,

      hasPreviousPage: filters.page > 1 && total > 0,
    },
  };
}

// ==========================================
// GET MY ASSIGNED TASKS
// ==========================================

export async function getAssignedTasks(
  supabase: SupabaseClient,

  userId: string,

  filters: GetAssignedTasksQuery,
) {
  // 1. Initialize database query

  let query = supabase
    .from("tasks")
    .select(
      `
        *,
        workspace:workspaces (
          id,
          name
        )
      `,
      {
        count: "exact",
      },
    )
    .eq("assignee_id", userId);

  // 2. Filter by status

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  // 3. Filter by priority

  if (filters.priority) {
    query = query.eq("priority", filters.priority);
  }

  // 4. Sort by due date

  const ascending = filters.sortOrder === "asc";

  query = query
    .order("due_date", {
      ascending,
      nullsFirst: false,
    })
    .order("id", {
      ascending: true,
    });

  // 5. Pagination

  const from = (filters.page - 1) * filters.limit;

  const to = from + filters.limit - 1;

  query = query.range(from, to);

  // 6. Execute database query

  const { data: tasks, error: tasksError, count } = await query;

  // 7. Handle database errors

  if (tasksError) {
    console.error("Get assigned tasks failed:", tasksError);

    throw new TaskServiceError(500, "Failed to retrieve assigned tasks");
  }

  // 8. Calculate pagination metadata

  const total = count ?? 0;

  const totalPages = Math.ceil(total / filters.limit);

  // 9. Return results

  return {
    tasks: tasks ?? [],

    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages,
      hasNextPage: filters.page < totalPages,
      hasPreviousPage: filters.page > 1 && total > 0,
    },
  };
}

// ==========================================
// CREATE WORKSPACE TASK
// ==========================================

export async function createWorkspaceTask(
  supabase: SupabaseClient,

  workspaceId: string,

  userId: string,

  input: CreateTaskInput,
) {
  // 1. Verify current user membership

  await verifyWorkspaceMembership(supabase, workspaceId);

  // 2. Prepare task data

  const taskData = {
    workspace_id: workspaceId,

    title: input.title,

    created_by: userId,

    ...(input.description !== undefined && {
      description: input.description,
    }),

    ...(input.status !== undefined && {
      status: input.status,
    }),

    ...(input.priority !== undefined && {
      priority: input.priority,
    }),

    ...(input.assignee_id !== undefined && {
      assignee_id: input.assignee_id,
    }),

    ...(input.due_date !== undefined && {
      due_date: input.due_date,
    }),
  };

  // 3. Insert task into database

  const { data: task, error: taskError } = await supabase

    .from("tasks")

    .insert(taskData)

    .select("*")

    .single();

  // 4. Handle database errors

  if (taskError) {
    console.error("Create task database error:", taskError);

    const errorMessage = taskError.message.toLowerCase();

    if (errorMessage.includes("assignee must be a member")) {
      throw new TaskServiceError(
        400,
        "The assigned user is not a member of this workspace",
      );
    }

    if (taskError.code === "42501") {
      throw new TaskServiceError(
        403,
        "You are not allowed to create tasks in this workspace",
      );
    }

    if (taskError.code === "23503") {
      throw new TaskServiceError(400, "Invalid workspace or assigned user");
    }

    if (taskError.code === "P0001") {
      throw new TaskServiceError(400, "Task validation failed");
    }

    throw new TaskServiceError(500, "Failed to create task");
  }

  // 5. Return created task

  return task;
}

// ==========================================
// GET TASK DETAILS
// ==========================================

export async function getTaskDetails(
  supabase: SupabaseClient,

  taskId: string,
) {
  // 1. Get task and its workspace ID

  const { data: taskReference, error: referenceError } = await supabase

    .from("tasks")

    .select("id, workspace_id")

    .eq("id", taskId)

    .maybeSingle();

  if (referenceError) {
    console.error("Get task reference error:", referenceError);

    throw new TaskServiceError(500, "Failed to retrieve task");
  }

  if (!taskReference) {
    throw new TaskServiceError(404, "Task not found or inaccessible");
  }

  // 2. Verify workspace membership

  await verifyWorkspaceMembership(supabase, taskReference.workspace_id);

  // 3. Get complete task details

  const { data: task, error: taskError } = await supabase

    .from("tasks")

    .select(
      `
        *,
        creator:profiles!tasks_created_by_fkey (
          id,
          full_name,
          username,
          avatar_url
        ),
        assignee:profiles!tasks_assignee_id_fkey (
          id,
          full_name,
          username,
          avatar_url
        )
      `,
    )

    .eq("id", taskId)

    .maybeSingle();

  // 4. Handle database errors

  if (taskError) {
    console.error("Get task details error:", taskError);

    throw new TaskServiceError(500, "Failed to retrieve task details");
  }

  if (!task) {
    throw new TaskServiceError(404, "Task not found or inaccessible");
  }

  // 5. Return task

  return task;
}

// ==========================================
// UPDATE TASK
// ==========================================

export async function updateTask(
  supabase: SupabaseClient,

  taskId: string,

  input: UpdateTaskInput,
) {
  // 1. Get task and workspace ID

  const { data: taskReference, error: referenceError } = await supabase

    .from("tasks")

    .select("id, workspace_id")

    .eq("id", taskId)

    .maybeSingle();

  if (referenceError) {
    console.error("Get task reference error:", referenceError);

    throw new TaskServiceError(500, "Failed to retrieve task");
  }

  if (!taskReference) {
    throw new TaskServiceError(404, "Task not found or inaccessible");
  }

  // 2. Verify workspace membership

  await verifyWorkspaceMembership(supabase, taskReference.workspace_id);

  // 3. Prepare update data

  const updateData: UpdateTaskInput = {};

  if (input.title !== undefined) {
    updateData.title = input.title;
  }

  if (input.description !== undefined) {
    updateData.description = input.description;
  }

  if (input.status !== undefined) {
    updateData.status = input.status;
  }

  if (input.priority !== undefined) {
    updateData.priority = input.priority;
  }

  if (input.assignee_id !== undefined) {
    updateData.assignee_id = input.assignee_id;
  }

  if (input.due_date !== undefined) {
    updateData.due_date = input.due_date;
  }

  // 4. Update task in database

  const { data: updatedTask, error: updateError } = await supabase

    .from("tasks")

    .update(updateData)

    .eq("id", taskId)

    .select("*")

    .maybeSingle();

  // 5. Handle database errors

  if (updateError) {
    console.error("Update task database error:", updateError);

    const errorMessage = updateError.message.toLowerCase();

    if (
      errorMessage.includes("assignee must be a member") ||
      updateError.code === "23503"
    ) {
      throw new TaskServiceError(
        400,
        "The assigned user is not a member of this workspace",
      );
    }

    if (updateError.code === "42501") {
      throw new TaskServiceError(
        403,
        "You are not allowed to update this task",
      );
    }

    if (updateError.code === "23514") {
      throw new TaskServiceError(400, "Invalid task data");
    }

    if (updateError.code === "P0001") {
      throw new TaskServiceError(400, "Task validation failed");
    }

    throw new TaskServiceError(500, "Failed to update task");
  }

  if (!updatedTask) {
    throw new TaskServiceError(
      404,
      "Task not found or you are not allowed to update it",
    );
  }

  // 6. Return updated task

  return updatedTask;
}

// ==========================================
// DELETE TASK
// ==========================================

export async function deleteTask(
  supabase: SupabaseClient,

  taskId: string,
) {
  // ----------------------------------------
  // 1. GET TASK AND WORKSPACE ID
  // ----------------------------------------

  const { data: taskReference, error: referenceError } = await supabase

    .from("tasks")

    .select("id, workspace_id")

    .eq("id", taskId)

    .maybeSingle();

  if (referenceError) {
    console.error("Get task reference error:", referenceError);

    throw new TaskServiceError(500, "Failed to retrieve task");
  }

  if (!taskReference) {
    throw new TaskServiceError(404, "Task not found or inaccessible");
  }

  // ----------------------------------------
  // 2. VERIFY WORKSPACE MEMBERSHIP
  // ----------------------------------------

  await verifyWorkspaceMembership(supabase, taskReference.workspace_id);

  // ----------------------------------------
  // 3. CHECK TASK ATTACHMENTS
  // ----------------------------------------

  const { data: attachments, error: attachmentsError } = await supabase

    .from("files")

    .select("id")

    .eq("task_id", taskId)

    .eq("workspace_id", taskReference.workspace_id)

    .limit(1);

  if (attachmentsError) {
    console.error("Check task attachments error:", attachmentsError);

    throw new TaskServiceError(500, "Failed to check task attachments");
  }

  if (attachments && attachments.length > 0) {
    throw new TaskServiceError(
      409,
      "Cannot delete this task because it has file attachments. Remove the attachments first.",
    );
  }

  // ----------------------------------------
  // 4. DELETE TASK FROM DATABASE
  // ----------------------------------------

  const { data: deletedTask, error: deleteError } = await supabase

    .from("tasks")

    .delete()

    .eq("id", taskId)

    .eq("workspace_id", taskReference.workspace_id)

    .select("id")

    .maybeSingle();

  // ----------------------------------------
  // 5. HANDLE DATABASE ERRORS
  // ----------------------------------------

  if (deleteError) {
    console.error("Delete task database error:", deleteError);

    // Foreign key restriction

    if (deleteError.code === "23503") {
      throw new TaskServiceError(
        409,
        "Cannot delete this task because related records still exist",
      );
    }

    // Permission denied

    if (deleteError.code === "42501") {
      throw new TaskServiceError(
        403,
        "You are not allowed to delete this task",
      );
    }

    throw new TaskServiceError(500, "Failed to delete task");
  }

  // ----------------------------------------
  // 6. CHECK DELETION RESULT
  // ----------------------------------------

  if (!deletedTask) {
    throw new TaskServiceError(403, "You are not allowed to delete this task");
  }

  // ----------------------------------------
  // 7. RETURN DELETED TASK ID
  // ----------------------------------------

  return {
    id: deletedTask.id,
    workspace_id: taskReference.workspace_id,
  };
}

// ==========================================
// GET TASK COMMENTS
// ==========================================

export async function getTaskComments(
  supabase: SupabaseClient,

  taskId: string,
) {
  // ----------------------------------------
  // 1. GET TASK AND WORKSPACE ID
  // ----------------------------------------

  const { data: taskReference, error: referenceError } = await supabase

    .from("tasks")

    .select("id, workspace_id")

    .eq("id", taskId)

    .maybeSingle();

  if (referenceError) {
    console.error("Get task reference error:", referenceError);

    throw new TaskServiceError(500, "Failed to retrieve task");
  }

  if (!taskReference) {
    throw new TaskServiceError(404, "Task not found or inaccessible");
  }

  // ----------------------------------------
  // 2. VERIFY WORKSPACE MEMBERSHIP
  // ----------------------------------------

  await verifyWorkspaceMembership(supabase, taskReference.workspace_id);

  // ----------------------------------------
  // 3. GET TASK COMMENTS
  // ----------------------------------------

  const { data: comments, error: commentsError } = await supabase

    .from("task_comments")

    .select("*")

    .eq("task_id", taskId)

    .eq("workspace_id", taskReference.workspace_id)

    .order("created_at", {
      ascending: true,
    });

  if (commentsError) {
    console.error("Get task comments error:", commentsError);

    throw new TaskServiceError(500, "Failed to retrieve task comments");
  }

  // ----------------------------------------
  // 4. HANDLE EMPTY COMMENTS
  // ----------------------------------------

  if (!comments || comments.length === 0) {
    return {
      comments: [],
      total: 0,
    };
  }

  // ----------------------------------------
  // 5. GET COMMENT AUTHORS
  // ----------------------------------------

  const authorIds = [...new Set(comments.map((comment) => comment.user_id))];

  const { data: authors, error: authorsError } = await supabase

    .from("profiles")

    .select(
      `
      id,
      full_name,
      username,
      avatar_url
    `,
    )

    .in("id", authorIds);

  if (authorsError) {
    console.error("Get comment authors error:", authorsError);

    throw new TaskServiceError(500, "Failed to retrieve comment authors");
  }

  // ----------------------------------------
  // 6. MAP AUTHORS TO COMMENTS
  // ----------------------------------------

  const authorsMap = new Map(
    (authors ?? []).map((author) => [author.id, author]),
  );
  console.log("authorsMap", authorsMap);

  const commentsWithAuthors = comments.map((comment) => ({
    ...comment,

    author: authorsMap.get(comment.user_id) ?? null,
  }));

  // ----------------------------------------
  // 7. RETURN RESULTS
  // ----------------------------------------

  return {
    comments: commentsWithAuthors,

    total: commentsWithAuthors.length,
  };
}

// ==========================================
// CREATE TASK COMMENT
// ==========================================

export async function createTaskComment(
  supabase: SupabaseClient,

  taskId: string,

  userId: string,

  input: CreateTaskCommentInput,
) {
  // ----------------------------------------
  // 1. VERIFY TASK EXISTS
  // ----------------------------------------

  const { data: task, error: taskError } = await supabase

    .from("tasks")

    .select("id, workspace_id")

    .eq("id", taskId)

    .maybeSingle();

  if (taskError) {
    console.error("Get task error:", taskError);

    throw new TaskServiceError(500, "Failed to retrieve task");
  }

  if (!task) {
    throw new TaskServiceError(404, "Task not found or inaccessible");
  }

  // ----------------------------------------
  // 2. VERIFY WORKSPACE MEMBERSHIP
  // ----------------------------------------

  await verifyWorkspaceMembership(supabase, task.workspace_id);

  // ----------------------------------------
  // 3. PREPARE COMMENT DATA
  // ----------------------------------------

  const commentData = {
    task_id: taskId,

    workspace_id: task.workspace_id,

    user_id: userId,

    content: input.content,
  };

  // ----------------------------------------
  // 4. INSERT COMMENT
  // ----------------------------------------

  const { data: comment, error: commentError } = await supabase

    .from("task_comments")

    .insert(commentData)

    .select("*")

    .single();

  // ----------------------------------------
  // 5. HANDLE DATABASE ERRORS
  // ----------------------------------------

  if (commentError) {
    console.error("Create comment error:", commentError);

    if (commentError.code === "42501") {
      throw new TaskServiceError(
        403,
        "You are not allowed to create comments on this task",
      );
    }

    if (commentError.code === "23503") {
      throw new TaskServiceError(400, "Invalid task or user reference");
    }

    if (commentError.code === "23514" || commentError.code === "P0001") {
      throw new TaskServiceError(400, "Invalid comment data");
    }

    throw new TaskServiceError(500, "Failed to create task comment");
  }

  // ----------------------------------------
  // 6. GET COMMENT AUTHOR
  // ----------------------------------------

  const { data: author, error: authorError } = await supabase

    .from("profiles")

    .select(
      `
      id,
      full_name,
      username,
      avatar_url
    `,
    )

    .eq("id", userId)

    .maybeSingle();

  if (authorError) {
    console.error("Get comment author error:", authorError);

    throw new TaskServiceError(
      500,
      "Comment created but failed to retrieve author information",
    );
  }

  // ----------------------------------------
  // 7. RETURN CREATED COMMENT
  // ----------------------------------------

  return {
    ...comment,

    author,
  };
}

// ==========================================
// UPDATE TASK COMMENT
// ==========================================

export async function updateTaskComment(
  supabase: SupabaseClient,

  taskId: string,

  commentId: string,

  userId: string,

  input: UpdateTaskCommentInput,
) {
  // ----------------------------------------
  // 1. GET COMMENT
  // ----------------------------------------

  const { data: comment, error: commentError } = await supabase

    .from("task_comments")

    .select("id, task_id, workspace_id, user_id")

    .eq("id", commentId)

    .eq("task_id", taskId)

    .maybeSingle();

  if (commentError) {
    console.error("Get comment error:", commentError);

    throw new TaskServiceError(500, "Failed to retrieve comment");
  }

  if (!comment) {
    throw new TaskServiceError(404, "Comment not found or inaccessible");
  }

  // ----------------------------------------
  // 2. VERIFY WORKSPACE MEMBERSHIP
  // ----------------------------------------

  await verifyWorkspaceMembership(supabase, comment.workspace_id);

  // ----------------------------------------
  // 3. VERIFY COMMENT PERMISSION
  // ----------------------------------------

  const isAuthor = comment.user_id === userId;

  if (!isAuthor) {
    const { data: isAdmin, error: adminError } = await supabase.rpc(
      "is_workspace_admin",

      {
        target_workspace_id: comment.workspace_id,
      },
    );

    if (adminError) {
      console.error("Admin verification error:", adminError);

      throw new TaskServiceError(500, "Failed to verify comment permissions");
    }

    if (!isAdmin) {
      throw new TaskServiceError(
        403,
        "Only the comment author or workspace Admin can update this comment",
      );
    }
  }

  // ----------------------------------------
  // 4. UPDATE COMMENT
  // ----------------------------------------

  const { data: updatedComment, error: updateError } = await supabase

    .from("task_comments")

    .update({
      content: input.content,
    })

    .eq("id", commentId)

    .eq("task_id", taskId)

    .eq("workspace_id", comment.workspace_id)

    .select("*")

    .maybeSingle();

  // ----------------------------------------
  // 5. HANDLE DATABASE ERRORS
  // ----------------------------------------

  if (updateError) {
    console.error("Update comment error:", updateError);

    if (updateError.code === "42501") {
      throw new TaskServiceError(
        403,
        "You are not allowed to update this comment",
      );
    }

    if (updateError.code === "23514" || updateError.code === "P0001") {
      throw new TaskServiceError(400, "Invalid comment data");
    }

    throw new TaskServiceError(500, "Failed to update task comment");
  }

  if (!updatedComment) {
    throw new TaskServiceError(
      403,
      "You are not allowed to update this comment",
    );
  }

  // ----------------------------------------
  // 6. GET COMMENT AUTHOR
  // ----------------------------------------

  const { data: author, error: authorError } = await supabase

    .from("profiles")

    .select(
      `
      id,
      full_name,
      username,
      avatar_url
    `,
    )

    .eq("id", updatedComment.user_id)

    .maybeSingle();

  if (authorError) {
    console.error("Get updated comment author error:", authorError);

    throw new TaskServiceError(
      500,
      "Comment updated but failed to retrieve author information",
    );
  }

  // ----------------------------------------
  // 7. RETURN UPDATED COMMENT
  // ----------------------------------------

  return {
    ...updatedComment,

    author,
  };
}

// ==========================================
// DELETE TASK COMMENT
// ==========================================

export async function deleteTaskComment(
  supabase: SupabaseClient,

  taskId: string,

  commentId: string,

  userId: string,
) {
  // ----------------------------------------
  // 1. GET COMMENT
  // ----------------------------------------

  const { data: comment, error: commentError } = await supabase

    .from("task_comments")

    .select("id, task_id, workspace_id, user_id")

    .eq("id", commentId)

    .eq("task_id", taskId)

    .maybeSingle();

  if (commentError) {
    console.error("Get comment error:", commentError);

    throw new TaskServiceError(500, "Failed to retrieve comment");
  }

  if (!comment) {
    throw new TaskServiceError(404, "Comment not found or inaccessible");
  }

  // ----------------------------------------
  // 2. VERIFY WORKSPACE MEMBERSHIP
  // ----------------------------------------

  await verifyWorkspaceMembership(supabase, comment.workspace_id);

  // ----------------------------------------
  // 3. VERIFY DELETE PERMISSION
  // ----------------------------------------

  const isAuthor = comment.user_id === userId;

  if (!isAuthor) {
    const { data: isAdmin, error: adminError } = await supabase.rpc(
      "is_workspace_admin",

      {
        target_workspace_id: comment.workspace_id,
      },
    );

    if (adminError) {
      console.error("Admin verification error:", adminError);

      throw new TaskServiceError(500, "Failed to verify comment permissions");
    }

    if (!isAdmin) {
      throw new TaskServiceError(
        403,
        "Only the comment author or workspace Admin can delete this comment",
      );
    }
  }

  // ----------------------------------------
  // 4. DELETE COMMENT
  // ----------------------------------------

  const { data: deletedComment, error: deleteError } = await supabase

    .from("task_comments")

    .delete()

    .eq("id", commentId)

    .eq("task_id", taskId)

    .eq("workspace_id", comment.workspace_id)

    .select("id")

    .maybeSingle();

  // ----------------------------------------
  // 5. HANDLE DATABASE ERRORS
  // ----------------------------------------

  if (deleteError) {
    console.error("Delete comment error:", deleteError);

    if (deleteError.code === "42501") {
      throw new TaskServiceError(
        403,
        "You are not allowed to delete this comment",
      );
    }

    if (deleteError.code === "23503") {
      throw new TaskServiceError(
        409,
        "Cannot delete this comment because related records exist",
      );
    }

    throw new TaskServiceError(500, "Failed to delete task comment");
  }

  if (!deletedComment) {
    throw new TaskServiceError(
      403,
      "You are not allowed to delete this comment",
    );
  }

  // ----------------------------------------
  // 6. RETURN DELETED COMMENT
  // ----------------------------------------

  return {
    id: deletedComment.id,

    task_id: taskId,

    workspace_id: comment.workspace_id,
  };
}
