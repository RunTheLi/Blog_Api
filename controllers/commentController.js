//controllers/commentController.js//
import prisma from "../prisma.js";

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Public: get all comments for a published post (ordered oldest to newest for reading flow)
export async function getCommentsByPost(req, res, next) {
  try {
    const postId = parseId(req.params.postId);
    if (!postId) {
      return res.status(400).json({ error: "Invalid post ID" });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, published: true },
    });

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    const isAuthor = req.user && req.user.role === "AUTHOR";
    if (!post.published && !isAuthor) {
      return res.status(404).json({ error: "Post not found" });
    }

    const comments = await prisma.comment.findMany({
      where: { postId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        body: true,
        authorName: true,
        postId: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({ comments });
  } catch (err) {
    next(err);
  }
}

// Public (or logged-in): create a comment on a published post
export async function createComment(req, res, next) {
  try {
    const postId = parseId(req.params.postId);
    if (!postId) {
      return res.status(400).json({ error: "Invalid post ID" });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, published: true },
    });

    if (!post || !post.published) {
      return res.status(404).json({ error: "Published post not found" });
    }

    const { body, authorName } = req.body;
    const resolvedName = req.user
      ? req.user.username
      : authorName && String(authorName).trim();

    if (!resolvedName) {
      return res.status(400).json({ error: "authorName is required" });
    }
    if (!body || !String(body).trim()) {
      return res.status(400).json({ error: "body is required" });
    }

    const comment = await prisma.comment.create({
      data: {
        body: String(body).trim(),
        authorName: resolvedName,
        postId,
        userId: req.user ? req.user.id : null,
      },
      select: {
        id: true,
        body: true,
        authorName: true,
        postId: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
}

// Author: edit an existing comment
export async function updateComment(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid comment ID" });
    }

    const existing = await prisma.comment.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "Comment not found" });
    }

    if (!req.body.body || !String(req.body.body).trim()) {
      return res.status(400).json({ error: "body cannot be empty" });
    }

    const comment = await prisma.comment.update({
      where: { id },
      data: { body: String(req.body.body).trim() },
      select: {
        id: true,
        body: true,
        authorName: true,
        postId: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({ comment });
  } catch (err) {
    next(err);
  }
}

// Author: delete a comment
export async function deleteComment(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid comment ID" });
    }

    const existing = await prisma.comment.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "Comment not found" });
    }

    await prisma.comment.delete({ where: { id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}