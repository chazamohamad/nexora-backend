import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";
import authRoutes from "./routes/auth.routes.js";
import taskRoutes from "./modules/tasks/task.routes.js";

import workspaceRoutes from "./modules/workspaces/workspace.routes.js";

import membersRoutes from "./modules/members/members.routes.js";
import invitationsRoutes from "./modules/invitations/invitations.routes.js";

const app = express(); //ansha2na express app instance la e2dr estaamela la routes w endpoints w configuration w middlewares..

// CORS Configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);

// Parse JSON Requests
app.use(express.json()); //aya req mn l frontend bthawlu la format JSON la e2dr estaamel req.body/req.params..

// Swagger API Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Swagger JSON Specification
app.get("/api-docs.json", (_req, res) => {
  res.status(200).json(swaggerSpec);
});

// Authentication Routes
app.use("/api/auth", authRoutes);

// Task Management Routes
app.use("/api", taskRoutes);

app.use("/api", workspaceRoutes);

// Workspace Members Routes
app.use("/api", membersRoutes);

// Workspace Invitations Routes
app.use("/api", invitationsRoutes);

// Health Check API
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "NEXORA API is running",
  });
});

export default app;
