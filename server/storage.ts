import {
  type User,
  type InsertUser,
  type UpdateUser,
  type Post,
  type InsertPost,
  type Comment,
  type InsertComment,
  type Follow,
  type PostLike,
  type Chat,
  type Message,
  type InsertMessage,
  type Notification,
  type Report,
  type InsertReport,
  type PostWithAuthor,
  type CommentWithAuthor,
  type ChatWithDetails,
  type UserProfile,
  type PublicUser,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createUser(user: InsertUser): Promise<User>;
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined>;
  updateUser(id: string, update: UpdateUser): Promise<User>;
  getUserProfile(username: string, currentUserId?: string): Promise<UserProfile | undefined>;
  getSuggestedUsers(userId: string, limit: number): Promise<PublicUser[]>;
  
  createPost(post: Omit<InsertPost, 'tags'> & { tags: string[] }, authorId: string): Promise<Post>;
  getPost(id: string): Promise<Post | undefined>;
  getPostWithAuthor(id: string, currentUserId?: string): Promise<PostWithAuthor | undefined>;
  getUserPosts(userId: string, currentUserId?: string): Promise<PostWithAuthor[]>;
  getFeedPosts(userId: string, limit: number, cursor?: string): Promise<PostWithAuthor[]>;
  getExplorePosts(limit: number, currentUserId?: string): Promise<PostWithAuthor[]>;
  deletePost(id: string): Promise<boolean>;
  
  likePost(postId: string, userId: string): Promise<PostLike>;
  unlikePost(postId: string, userId: string): Promise<boolean>;
  isPostLiked(postId: string, userId: string): Promise<boolean>;
  
  createComment(comment: InsertComment, postId: string, authorId: string): Promise<Comment>;
  getComments(postId: string): Promise<CommentWithAuthor[]>;
  
  followUser(followerId: string, followeeId: string): Promise<Follow>;
  unfollowUser(followerId: string, followeeId: string): Promise<boolean>;
  isFollowing(followerId: string, followeeId: string): Promise<boolean>;
  getFollowers(userId: string): Promise<PublicUser[]>;
  getFollowing(userId: string): Promise<PublicUser[]>;
  getFollowersCount(userId: string): Promise<number>;
  getFollowingCount(userId: string): Promise<number>;
  
  createChat(userAId: string, userBId: string): Promise<Chat>;
  getChat(chatId: string): Promise<Chat | undefined>;
  getChatByUsers(userAId: string, userBId: string): Promise<Chat | undefined>;
  getUserChats(userId: string): Promise<ChatWithDetails[]>;
  
  createMessage(message: InsertMessage, chatId: string, senderId: string, receiverId: string): Promise<Message>;
  getMessages(chatId: string): Promise<Message[]>;
  markMessageAsRead(messageId: string): Promise<boolean>;
  
  createNotification(userId: string, type: string, refId: string | null, message: string): Promise<Notification>;
  getNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<boolean>;
  
  createReport(report: InsertReport, reporterId: string): Promise<Report>;
  
  storeRefreshToken(userId: string, token: string): Promise<void>;
  removeRefreshToken(token: string): Promise<void>;
  isRefreshTokenValid(token: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private posts: Map<string, Post>;
  private comments: Map<string, Comment>;
  private follows: Map<string, Follow>;
  private postLikes: Map<string, PostLike>;
  private chats: Map<string, Chat>;
  private messages: Map<string, Message>;
  private notifications: Map<string, Notification>;
  private reports: Map<string, Report>;
  private refreshTokens: Set<string>;

  constructor() {
    this.users = new Map();
    this.posts = new Map();
    this.comments = new Map();
    this.follows = new Map();
    this.postLikes = new Map();
    this.chats = new Map();
    this.messages = new Map();
    this.notifications = new Map();
    this.reports = new Map();
    this.refreshTokens = new Set();
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      bio: insertUser.bio || "",
      avatarUrl: null,
      website: null,
      location: null,
      role: "USER",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((user) => user.email === email);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((user) => user.username === username);
  }

  async getUserByEmailOrUsername(emailOrUsername: string): Promise<User | undefined> {
    return (
      Array.from(this.users.values()).find(
        (user) => user.email === emailOrUsername || user.username === emailOrUsername
      ) || undefined
    );
  }

  async updateUser(id: string, update: UpdateUser): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");

    const updated: User = {
      ...user,
      ...update,
      updatedAt: new Date(),
    };
    this.users.set(id, updated);
    return updated;
  }

  private toPublicUser(user: User): PublicUser {
    const { password, email, ...publicUser } = user;
    return publicUser;
  }

  async getUserProfile(username: string, currentUserId?: string): Promise<UserProfile | undefined> {
    const user = await this.getUserByUsername(username);
    if (!user) return undefined;

    const postsCount = Array.from(this.posts.values()).filter(
      (p) => p.authorId === user.id && !p.isDeleted
    ).length;
    const followersCount = await this.getFollowersCount(user.id);
    const followingCount = await this.getFollowingCount(user.id);

    let isFollowing = false;
    let isFollowedBy = false;
    if (currentUserId) {
      isFollowing = await this.isFollowing(currentUserId, user.id);
      isFollowedBy = await this.isFollowing(user.id, currentUserId);
    }

    return {
      ...this.toPublicUser(user),
      postsCount,
      followersCount,
      followingCount,
      isFollowing,
      isFollowedBy,
    };
  }

  async getSuggestedUsers(userId: string, limit: number): Promise<PublicUser[]> {
    const following = await this.getFollowing(userId);
    const followingIds = new Set(following.map((u) => u.id));

    const suggested = Array.from(this.users.values())
      .filter((u) => u.id !== userId && !followingIds.has(u.id))
      .slice(0, limit)
      .map((u) => this.toPublicUser(u));

    return suggested;
  }

  async createPost(post: Omit<InsertPost, 'tags'> & { tags: string[] }, authorId: string): Promise<Post> {
    const id = randomUUID();
    const newPost: Post = {
      id,
      authorId,
      caption: post.caption,
      imageUrl: post.imageUrl || null,
      likeCount: 0,
      commentCount: 0,
      tags: post.tags || [],
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.posts.set(id, newPost);
    return newPost;
  }

  async getPost(id: string): Promise<Post | undefined> {
    return this.posts.get(id);
  }

  async getPostWithAuthor(id: string, currentUserId?: string): Promise<PostWithAuthor | undefined> {
    const post = this.posts.get(id);
    if (!post || post.isDeleted) return undefined;

    const author = this.users.get(post.authorId);
    if (!author) return undefined;

    let isLiked = false;
    if (currentUserId) {
      isLiked = await this.isPostLiked(id, currentUserId);
    }

    return {
      ...post,
      author: this.toPublicUser(author),
      isLiked,
    };
  }

  async getUserPosts(userId: string, currentUserId?: string): Promise<PostWithAuthor[]> {
    const posts = Array.from(this.posts.values())
      .filter((p) => p.authorId === userId && !p.isDeleted)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const postsWithAuthor = await Promise.all(
      posts.map((p) => this.getPostWithAuthor(p.id, currentUserId))
    );

    return postsWithAuthor.filter((p): p is PostWithAuthor => p !== undefined);
  }

  async getFeedPosts(userId: string, limit: number, cursor?: string): Promise<PostWithAuthor[]> {
    const following = await this.getFollowing(userId);
    const followingIds = new Set(following.map((u) => u.id));
    followingIds.add(userId);

    let posts = Array.from(this.posts.values())
      .filter((p) => followingIds.has(p.authorId) && !p.isDeleted)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    if (cursor) {
      const cursorIndex = posts.findIndex((p) => p.id === cursor);
      if (cursorIndex >= 0) {
        posts = posts.slice(cursorIndex + 1);
      }
    }

    posts = posts.slice(0, limit);

    const postsWithAuthor = await Promise.all(
      posts.map((p) => this.getPostWithAuthor(p.id, userId))
    );

    return postsWithAuthor.filter((p): p is PostWithAuthor => p !== undefined);
  }

  async getExplorePosts(limit: number, currentUserId?: string): Promise<PostWithAuthor[]> {
    const posts = Array.from(this.posts.values())
      .filter((p) => !p.isDeleted)
      .sort((a, b) => b.likeCount - a.likeCount || b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);

    const postsWithAuthor = await Promise.all(
      posts.map((p) => this.getPostWithAuthor(p.id, currentUserId))
    );

    return postsWithAuthor.filter((p): p is PostWithAuthor => p !== undefined);
  }

  async deletePost(id: string): Promise<boolean> {
    const post = this.posts.get(id);
    if (!post) return false;

    post.isDeleted = true;
    post.updatedAt = new Date();
    this.posts.set(id, post);
    return true;
  }

  async likePost(postId: string, userId: string): Promise<PostLike> {
    const id = randomUUID();
    const like: PostLike = {
      id,
      postId,
      userId,
      createdAt: new Date(),
    };
    this.postLikes.set(id, like);

    const post = this.posts.get(postId);
    if (post) {
      post.likeCount++;
      this.posts.set(postId, post);
    }

    return like;
  }

  async unlikePost(postId: string, userId: string): Promise<boolean> {
    const like = Array.from(this.postLikes.values()).find(
      (l) => l.postId === postId && l.userId === userId
    );

    if (!like) return false;

    this.postLikes.delete(like.id);

    const post = this.posts.get(postId);
    if (post && post.likeCount > 0) {
      post.likeCount--;
      this.posts.set(postId, post);
    }

    return true;
  }

  async isPostLiked(postId: string, userId: string): Promise<boolean> {
    return Array.from(this.postLikes.values()).some(
      (l) => l.postId === postId && l.userId === userId
    );
  }

  async createComment(comment: InsertComment, postId: string, authorId: string): Promise<Comment> {
    const id = randomUUID();
    const newComment: Comment = {
      id,
      postId,
      authorId,
      content: comment.content,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.comments.set(id, newComment);

    const post = this.posts.get(postId);
    if (post) {
      post.commentCount++;
      this.posts.set(postId, post);
    }

    return newComment;
  }

  async getComments(postId: string): Promise<CommentWithAuthor[]> {
    const comments = Array.from(this.comments.values())
      .filter((c) => c.postId === postId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    const commentsWithAuthor = await Promise.all(
      comments.map(async (c) => {
        const author = this.users.get(c.authorId);
        if (!author) return null;
        return {
          ...c,
          author: this.toPublicUser(author),
        };
      })
    );

    return commentsWithAuthor.filter((c): c is CommentWithAuthor => c !== null);
  }

  async followUser(followerId: string, followeeId: string): Promise<Follow> {
    const id = randomUUID();
    const follow: Follow = {
      id,
      followerId,
      followeeId,
      createdAt: new Date(),
    };
    this.follows.set(id, follow);
    return follow;
  }

  async unfollowUser(followerId: string, followeeId: string): Promise<boolean> {
    const follow = Array.from(this.follows.values()).find(
      (f) => f.followerId === followerId && f.followeeId === followeeId
    );

    if (!follow) return false;
    this.follows.delete(follow.id);
    return true;
  }

  async isFollowing(followerId: string, followeeId: string): Promise<boolean> {
    return Array.from(this.follows.values()).some(
      (f) => f.followerId === followerId && f.followeeId === followeeId
    );
  }

  async getFollowers(userId: string): Promise<PublicUser[]> {
    const followerIds = Array.from(this.follows.values())
      .filter((f) => f.followeeId === userId)
      .map((f) => f.followerId);

    const followers = followerIds
      .map((id) => this.users.get(id))
      .filter((u): u is User => u !== undefined)
      .map((u) => this.toPublicUser(u));

    return followers;
  }

  async getFollowing(userId: string): Promise<PublicUser[]> {
    const followingIds = Array.from(this.follows.values())
      .filter((f) => f.followerId === userId)
      .map((f) => f.followeeId);

    const following = followingIds
      .map((id) => this.users.get(id))
      .filter((u): u is User => u !== undefined)
      .map((u) => this.toPublicUser(u));

    return following;
  }

  async getFollowersCount(userId: string): Promise<number> {
    return Array.from(this.follows.values()).filter((f) => f.followeeId === userId).length;
  }

  async getFollowingCount(userId: string): Promise<number> {
    return Array.from(this.follows.values()).filter((f) => f.followerId === userId).length;
  }

  async createChat(userAId: string, userBId: string): Promise<Chat> {
    const id = randomUUID();
    const chat: Chat = {
      id,
      userAId,
      userBId,
      lastMessageAt: null,
      createdAt: new Date(),
    };
    this.chats.set(id, chat);
    return chat;
  }

  async getChat(chatId: string): Promise<Chat | undefined> {
    return this.chats.get(chatId);
  }

  async getChatByUsers(userAId: string, userBId: string): Promise<Chat | undefined> {
    return Array.from(this.chats.values()).find(
      (c) =>
        (c.userAId === userAId && c.userBId === userBId) ||
        (c.userAId === userBId && c.userBId === userAId)
    );
  }

  async getUserChats(userId: string): Promise<ChatWithDetails[]> {
    const chats = Array.from(this.chats.values())
      .filter((c) => c.userAId === userId || c.userBId === userId)
      .sort((a, b) => {
        const aTime = a.lastMessageAt?.getTime() || 0;
        const bTime = b.lastMessageAt?.getTime() || 0;
        return bTime - aTime;
      });

    const chatsWithDetails = await Promise.all(
      chats.map(async (c) => {
        const otherUserId = c.userAId === userId ? c.userBId : c.userAId;
        const otherUser = this.users.get(otherUserId);
        if (!otherUser) return null;

        const messages = Array.from(this.messages.values())
          .filter((m) => m.chatId === c.id)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

        const lastMessage = messages[0];
        const unreadCount = messages.filter((m) => m.receiverId === userId && !m.read).length;

        return {
          ...c,
          otherUser: this.toPublicUser(otherUser),
          lastMessage,
          unreadCount,
        };
      })
    );

    return chatsWithDetails.filter((c): c is ChatWithDetails => c !== null);
  }

  async createMessage(
    message: InsertMessage,
    chatId: string,
    senderId: string,
    receiverId: string
  ): Promise<Message> {
    const id = randomUUID();
    const newMessage: Message = {
      id,
      chatId,
      senderId,
      receiverId,
      content: message.content,
      read: false,
      createdAt: new Date(),
    };
    this.messages.set(id, newMessage);

    const chat = this.chats.get(chatId);
    if (chat) {
      chat.lastMessageAt = newMessage.createdAt;
      this.chats.set(chatId, chat);
    }

    return newMessage;
  }

  async getMessages(chatId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter((m) => m.chatId === chatId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async markMessageAsRead(messageId: string): Promise<boolean> {
    const message = this.messages.get(messageId);
    if (!message) return false;

    message.read = true;
    this.messages.set(messageId, message);
    return true;
  }

  async createNotification(
    userId: string,
    type: string,
    refId: string | null,
    message: string
  ): Promise<Notification> {
    const id = randomUUID();
    const notification: Notification = {
      id,
      userId,
      type,
      refId,
      message,
      isRead: false,
      createdAt: new Date(),
    };
    this.notifications.set(id, notification);
    return notification;
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async markNotificationAsRead(notificationId: string): Promise<boolean> {
    const notification = this.notifications.get(notificationId);
    if (!notification) return false;

    notification.isRead = true;
    this.notifications.set(notificationId, notification);
    return true;
  }

  async createReport(report: InsertReport, reporterId: string): Promise<Report> {
    const id = randomUUID();
    const newReport: Report = {
      id,
      reporterId,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      createdAt: new Date(),
    };
    this.reports.set(id, newReport);
    return newReport;
  }

  async storeRefreshToken(userId: string, token: string): Promise<void> {
    this.refreshTokens.add(token);
  }

  async removeRefreshToken(token: string): Promise<void> {
    this.refreshTokens.delete(token);
  }

  async isRefreshTokenValid(token: string): Promise<boolean> {
    return this.refreshTokens.has(token);
  }
}

export const storage = new MemStorage();
