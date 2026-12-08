//routes/postRoutes.js//
import { Router } from "express";
import {
  getPublishedPosts,
  getAllPostsForAuthor,
  getPostById,
  createPost,
  updatePost,
  deletePost,
} from "../controllers/postController.js";
import { authenticateToken, requireAuthor, optionalAuth } from "../middleware/auth.js";

const router = Router();

// Public reader routes
router.get("/", getPublishedPosts);

// Author management routes (place before /:id so "manage" is not parsed as an ID)
router.get("/manage/all", authenticateToken, requireAuthor, getAllPostsForAuthor);
router.post("/", authenticateToken, requireAuthor, createPost);
router.put("/:id", authenticateToken, requireAuthor, updatePost);
router.patch("/:id", authenticateToken, requireAuthor, updatePost);
router.delete("/:id", authenticateToken, requireAuthor, deletePost);

// Single post view (published for public; drafts visible to AUTHOR)
router.get("/:id", optionalAuth, getPostById);

export default router;