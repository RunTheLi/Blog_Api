//controllers/postController.js//
import prisma from "../prisma.js";

function parsePostId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Public: only published posts
export async function getPublishedPosts(req, res, next) {
  try {
    const posts = await prisma.post.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      include: {
        author: {
          select: { id: true, username: true },
        },
        _count: {
          select: { comments: true },
        },
      },
    });

    return res.json({ posts });
  } catch (err) {
    next(err);
  }
}

// Author: all posts (drafts + published), optional ?published=true|false filter
export async function getAllPostsForAuthor(req, res, next) {
  try {
    const where = {};
    if (req.query.published === "true") {
      where.published = true;
    } else if (req.query.published === "false") {
      where.published = false;
    }

    const posts = await prisma.post.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        author: {
          select: { id: true, username: true },
        },
        _count: {
          select: { comments: true },
        },
      },
    });

    return res.json({ posts });
  } catch (err) {
    next(err);
  }
}

// Public single post: returns published post (or draft if requested by an AUTHOR)
export async function getPostById(req, res, next) {
  try {
    const id = parsePostId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid post ID" });
    }

    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: { id: true, username: true },
        },
      },
    });
 
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    const isAuthor = req.user && req.user.role === "AUTHOR";
    if (!post.published && !isAuthor) {
      return res.status(404).json({ error: "Post not found" });
    }

    return res.json({ post });
  } catch (err) {
    next(err);
  }
}

// Author: create a new post (defaults to published: false unless specified)
export async function createPost(req, res, next) {
  try {
    const { title, content, published } = req.body;

    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({ error: "title and content are required" });
    }

    const post = await prisma.post.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        published: typeof published === "boolean" ? published : false,
        authorId: req.user.id,
      },
      include: {
        author: {
          select: { id: true, username: true },
        },
      },
    });

    return res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
}

// Author: update title, content, or published status
export async function updatePost(req, res, next) {
  try {
    const id = parsePostId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid post ID" });
    }

    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "Post not found" });
    }

    const data = {};
    if (req.body.title !== undefined) {
      if (!String(req.body.title).trim()) {
        return res.status(400).json({ error: "title cannot be empty" });
      }
      data.title = String(req.body.title).trim();
    }
    if (req.body.content !== undefined) {
      if (!String(req.body.content).trim()) {
        return res.status(400).json({ error: "content cannot be empty" });
      }
      data.content = String(req.body.content).trim();
    }
    if (req.body.published !== undefined) {
      if (typeof req.body.published !== "boolean") {
        return res.status(400).json({ error: "published must be a boolean" });
      }
      data.published = req.body.published;
    }

    const post = await prisma.post.update({
      where: { id },
      data,
      include: {
        author: {
          select: { id: true, username: true },
        },
      },
    });

    return res.json({ post });
  } catch (err) {
    next(err);
  }
}

// Author: delete a post (cascades to comments per schema)
export async function deletePost(req, res, next) {
  try {
    const id = parsePostId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid post ID" });
    }

    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: "Post not found" });
    }

    await prisma.post.delete({ where: { id } });
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}