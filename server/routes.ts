import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  hashPassword,
  verifyPassword,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  sanitizeUser,
} from "./auth";
import {
  insertUserSchema,
  loginSchema,
  updateUserSchema,
  insertPostSchema,
  insertCommentSchema,
  insertReportSchema,
  type InsertUser,
  type LoginInput,
} from "@shared/schema";

interface AuthRequest extends Request {
  userId?: string;
}

async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);

    if (!payload) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    req.userId = payload.userId;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Unauthorized" });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);

      const existingEmail = await storage.getUserByEmail(validatedData.email);
      if (existingEmail) {
        return res.status(400).json({ error: "Email already in use" });
      }

      const existingUsername = await storage.getUserByUsername(validatedData.username);
      if (existingUsername) {
        return res.status(400).json({ error: "Username already taken" });
      }

      const hashedPassword = await hashPassword(validatedData.password);
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword,
      });

      const token = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);
      await storage.storeRefreshToken(user.id, refreshToken);

      res.json({
        user: sanitizeUser(user),
        token,
        refreshToken,
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      res.status(400).json({ error: error.message || "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const validatedData = loginSchema.parse(req.body);

      const user = await storage.getUserByEmailOrUsername(validatedData.emailOrUsername);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isValidPassword = await verifyPassword(validatedData.password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);
      await storage.storeRefreshToken(user.id, refreshToken);

      res.json({
        user: sanitizeUser(user),
        token,
        refreshToken,
      });
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(400).json({ error: error.message || "Login failed" });
    }
  });

  app.post("/api/auth/refresh", async (req: Request, res: Response) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.status(400).json({ error: "Refresh token required" });
      }

      const payload = verifyRefreshToken(refreshToken);
      if (!payload) {
        return res.status(401).json({ error: "Invalid refresh token" });
      }

      const isValid = await storage.isRefreshTokenValid(refreshToken);
      if (!isValid) {
        return res.status(401).json({ error: "Refresh token revoked" });
      }

      const user = await storage.getUser(payload.userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      await storage.removeRefreshToken(refreshToken);

      const newToken = generateAccessToken(user);
      const newRefreshToken = generateRefreshToken(user);
      await storage.storeRefreshToken(user.id, newRefreshToken);

      res.json({
        token: newToken,
        refreshToken: newRefreshToken,
      });
    } catch (error: any) {
      console.error("Refresh error:", error);
      res.status(400).json({ error: "Token refresh failed" });
    }
  });

  app.post("/api/auth/logout", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const { refreshToken } = req.body;
      if (refreshToken) {
        await storage.removeRefreshToken(refreshToken);
      }
      res.json({ message: "Logged out successfully" });
    } catch (error: any) {
      console.error("Logout error:", error);
      res.status(400).json({ error: "Logout failed" });
    }
  });

  app.get("/api/users/me", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(sanitizeUser(user));
    } catch (error: any) {
      console.error("Get user error:", error);
      res.status(400).json({ error: "Failed to get user" });
    }
  });

  app.put("/api/users/me", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const validatedData = updateUserSchema.parse(req.body);
      const updatedUser = await storage.updateUser(req.userId!, validatedData);
      res.json(sanitizeUser(updatedUser));
    } catch (error: any) {
      console.error("Update user error:", error);
      res.status(400).json({ error: error.message || "Failed to update user" });
    }
  });

  app.get("/api/users/:username", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const profile = await storage.getUserProfile(req.params.username, req.userId);
      if (!profile) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(profile);
    } catch (error: any) {
      console.error("Get profile error:", error);
      res.status(400).json({ error: "Failed to get profile" });
    }
  });

  app.get("/api/users/:username/posts", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      const posts = await storage.getUserPosts(user.id, req.userId);
      res.json(posts);
    } catch (error: any) {
      console.error("Get user posts error:", error);
      res.status(400).json({ error: "Failed to get posts" });
    }
  });

  app.get("/api/users/:username/followers", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      const followers = await storage.getFollowers(user.id);
      res.json(followers);
    } catch (error: any) {
      console.error("Get followers error:", error);
      res.status(400).json({ error: "Failed to get followers" });
    }
  });

  app.get("/api/users/:username/following", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      const following = await storage.getFollowing(user.id);
      res.json(following);
    } catch (error: any) {
      console.error("Get following error:", error);
      res.status(400).json({ error: "Failed to get following" });
    }
  });

  app.post("/api/users/:username/follow", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      if (user.id === req.userId) {
        return res.status(400).json({ error: "Cannot follow yourself" });
      }

      const isAlreadyFollowing = await storage.isFollowing(req.userId!, user.id);
      if (isAlreadyFollowing) {
        return res.status(400).json({ error: "Already following" });
      }

      await storage.followUser(req.userId!, user.id);

      await storage.createNotification(
        user.id,
        "FOLLOW",
        req.userId!,
        `${(await storage.getUser(req.userId!))?.username} started following you`
      );

      res.json({ message: "Followed successfully" });
    } catch (error: any) {
      console.error("Follow error:", error);
      res.status(400).json({ error: "Failed to follow user" });
    }
  });

  app.delete("/api/users/:username/follow", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUserByUsername(req.params.username);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const unfollowed = await storage.unfollowUser(req.userId!, user.id);
      if (!unfollowed) {
        return res.status(400).json({ error: "Not following" });
      }

      res.json({ message: "Unfollowed successfully" });
    } catch (error: any) {
      console.error("Unfollow error:", error);
      res.status(400).json({ error: "Failed to unfollow user" });
    }
  });

  app.get("/api/users/suggested", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 10;
      const suggested = await storage.getSuggestedUsers(req.userId!, limit);
      res.json(suggested);
    } catch (error: any) {
      console.error("Get suggested users error:", error);
      res.status(400).json({ error: "Failed to get suggested users" });
    }
  });

  app.post("/api/posts", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const validatedData = insertPostSchema.parse(req.body);
      const tags = Array.isArray(validatedData.tags) ? validatedData.tags : [];
      
      const post = await storage.createPost(
        {
          caption: validatedData.caption,
          imageUrl: validatedData.imageUrl,
          tags,
        },
        req.userId!
      );
      res.json(post);
    } catch (error: any) {
      console.error("Create post error:", error);
      res.status(400).json({ error: error.message || "Failed to create post" });
    }
  });

  app.get("/api/posts/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const post = await storage.getPostWithAuthor(req.params.id, req.userId);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }
      res.json(post);
    } catch (error: any) {
      console.error("Get post error:", error);
      res.status(400).json({ error: "Failed to get post" });
    }
  });

  app.delete("/api/posts/:id", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const post = await storage.getPost(req.params.id);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      const currentUser = await storage.getUser(req.userId!);
      if (post.authorId !== req.userId && currentUser?.role !== "ADMIN") {
        return res.status(403).json({ error: "Not authorized" });
      }

      await storage.deletePost(req.params.id);
      res.json({ message: "Post deleted successfully" });
    } catch (error: any) {
      console.error("Delete post error:", error);
      res.status(400).json({ error: "Failed to delete post" });
    }
  });

  app.get("/api/feed", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const cursor = req.query.cursor as string | undefined;
      
      const posts = await storage.getFeedPosts(req.userId!, limit + 1, cursor);
      
      const hasMore = posts.length > limit;
      const data = hasMore ? posts.slice(0, limit) : posts;
      const nextCursor = hasMore && data.length > 0 ? data[data.length - 1].id : null;
      
      res.json({
        posts: data,
        nextCursor,
        hasMore,
      });
    } catch (error: any) {
      console.error("Get feed error:", error);
      res.status(400).json({ error: "Failed to get feed" });
    }
  });

  app.get("/api/explore", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const posts = await storage.getExplorePosts(limit, req.userId);
      res.json(posts);
    } catch (error: any) {
      console.error("Get explore error:", error);
      res.status(400).json({ error: "Failed to get explore posts" });
    }
  });

  app.post("/api/posts/:id/like", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const post = await storage.getPost(req.params.id);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      const isLiked = await storage.isPostLiked(req.params.id, req.userId!);
      if (isLiked) {
        return res.status(400).json({ error: "Post already liked" });
      }

      await storage.likePost(req.params.id, req.userId!);

      if (post.authorId !== req.userId) {
        const liker = await storage.getUser(req.userId!);
        await storage.createNotification(
          post.authorId,
          "LIKE",
          req.params.id,
          `${liker?.username} liked your post`
        );
      }

      res.json({ message: "Post liked successfully" });
    } catch (error: any) {
      console.error("Like post error:", error);
      res.status(400).json({ error: "Failed to like post" });
    }
  });

  app.delete("/api/posts/:id/like", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const unliked = await storage.unlikePost(req.params.id, req.userId!);
      if (!unliked) {
        return res.status(400).json({ error: "Post not liked" });
      }
      res.json({ message: "Post unliked successfully" });
    } catch (error: any) {
      console.error("Unlike post error:", error);
      res.status(400).json({ error: "Failed to unlike post" });
    }
  });

  app.post("/api/posts/:id/comments", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const post = await storage.getPost(req.params.id);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      const validatedData = insertCommentSchema.parse(req.body);
      const comment = await storage.createComment(validatedData, req.params.id, req.userId!);

      if (post.authorId !== req.userId) {
        const commenter = await storage.getUser(req.userId!);
        await storage.createNotification(
          post.authorId,
          "COMMENT",
          req.params.id,
          `${commenter?.username} commented on your post`
        );
      }

      res.json(comment);
    } catch (error: any) {
      console.error("Create comment error:", error);
      res.status(400).json({ error: error.message || "Failed to create comment" });
    }
  });

  app.get("/api/posts/:id/comments", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const comments = await storage.getComments(req.params.id);
      res.json(comments);
    } catch (error: any) {
      console.error("Get comments error:", error);
      res.status(400).json({ error: "Failed to get comments" });
    }
  });

  app.get("/api/chats", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const chats = await storage.getUserChats(req.userId!);
      res.json(chats);
    } catch (error: any) {
      console.error("Get chats error:", error);
      res.status(400).json({ error: "Failed to get chats" });
    }
  });

  app.get("/api/chats/:id/messages", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const chat = await storage.getChat(req.params.id);
      if (!chat) {
        return res.status(404).json({ error: "Chat not found" });
      }

      if (chat.userAId !== req.userId && chat.userBId !== req.userId) {
        return res.status(403).json({ error: "Not authorized" });
      }

      const messages = await storage.getMessages(req.params.id);
      res.json(messages);
    } catch (error: any) {
      console.error("Get messages error:", error);
      res.status(400).json({ error: "Failed to get messages" });
    }
  });

  app.get("/api/notifications", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const notifications = await storage.getNotifications(req.userId!);
      res.json(notifications);
    } catch (error: any) {
      console.error("Get notifications error:", error);
      res.status(400).json({ error: "Failed to get notifications" });
    }
  });

  app.post("/api/notifications/:id/read", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const marked = await storage.markNotificationAsRead(req.params.id);
      if (!marked) {
        return res.status(404).json({ error: "Notification not found" });
      }
      res.json({ message: "Notification marked as read" });
    } catch (error: any) {
      console.error("Mark notification error:", error);
      res.status(400).json({ error: "Failed to mark notification as read" });
    }
  });

  app.post("/api/reports", authMiddleware, async (req: AuthRequest, res: Response) => {
    try {
      const validatedData = insertReportSchema.parse(req.body);
      const report = await storage.createReport(validatedData, req.userId!);
      res.json(report);
    } catch (error: any) {
      console.error("Create report error:", error);
      res.status(400).json({ error: error.message || "Failed to create report" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
