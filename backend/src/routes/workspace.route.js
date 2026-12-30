import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { createWorkspace, deleteWorkspace, getAllWorkspaces, getWorkspaceById } from "../controllers/workspace.controller.js";

const router = Router()
router.use(verifyJWT)

router.route("/createWorkspace").post(createWorkspace)
router.route("/getAllWorkspaces").get(getAllWorkspaces)
router.route("/:workspaceId").get(getWorkspaceById)
router.route("/:workspaceId").delete(deleteWorkspace)

export default router