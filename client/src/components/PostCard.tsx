import { useState } from "react";
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import type { PostWithAuthor } from "@shared/schema";
import { Link } from "wouter";

interface PostCardProps {
  post: PostWithAuthor;
  onLike: (postId: string) => void;
  onComment: (postId: string) => void;
}

export function PostCard({ post, onLike, onComment }: PostCardProps) {
  const [showFullCaption, setShowFullCaption] = useState(false);
  const captionLines = post.caption.split('\n');
  const shouldTruncate = captionLines.length > 3 || post.caption.length > 200;

  return (
    <Card className="rounded-xl overflow-hidden">
      <div className="p-4 flex items-center justify-between">
        <Link href={`/profile/${post.author.username}`}>
          <div className="flex items-center gap-3 hover-elevate active-elevate-2 cursor-pointer p-2 -m-2 rounded-md">
            <Avatar className="h-10 w-10">
              <AvatarImage src={post.author.avatarUrl || undefined} />
              <AvatarFallback>{post.author.name[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold">{post.author.username}</p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
              </p>
            </div>
          </div>
        </Link>
        <Button size="icon" variant="ghost" data-testid={`button-post-menu-${post.id}`}>
          <MoreHorizontal className="h-5 w-5" />
        </Button>
      </div>

      {post.imageUrl && (
        <div className="relative w-full aspect-square bg-muted">
          <img
            src={post.imageUrl}
            alt="Post"
            className="w-full h-full object-cover"
            data-testid={`img-post-${post.id}`}
          />
        </div>
      )}

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onLike(post.id)}
              data-testid={`button-like-${post.id}`}
              className="hover-elevate active-elevate-2"
            >
              <Heart className={`h-6 w-6 ${post.isLiked ? 'fill-red-500 text-red-500' : ''}`} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onComment(post.id)}
              data-testid={`button-comment-${post.id}`}
              className="hover-elevate active-elevate-2"
            >
              <MessageCircle className="h-6 w-6" />
            </Button>
            <Button size="icon" variant="ghost" data-testid={`button-share-${post.id}`} className="hover-elevate active-elevate-2">
              <Send className="h-6 w-6" />
            </Button>
          </div>
          <Button size="icon" variant="ghost" data-testid={`button-bookmark-${post.id}`} className="hover-elevate active-elevate-2">
            <Bookmark className="h-6 w-6" />
          </Button>
        </div>

        {post.likeCount > 0 && (
          <p className="text-sm font-semibold" data-testid={`text-likes-${post.id}`}>
            {post.likeCount.toLocaleString()} {post.likeCount === 1 ? 'like' : 'likes'}
          </p>
        )}

        <div className="space-y-1">
          <p className="text-base leading-relaxed">
            <Link href={`/profile/${post.author.username}`}>
              <span className="font-semibold mr-2 hover:underline cursor-pointer">
                {post.author.username}
              </span>
            </Link>
            <span className={!showFullCaption && shouldTruncate ? 'line-clamp-3' : ''}>
              {post.caption}
            </span>
          </p>
          {shouldTruncate && !showFullCaption && (
            <button
              onClick={() => setShowFullCaption(true)}
              className="text-sm text-muted-foreground hover:text-foreground"
              data-testid={`button-read-more-${post.id}`}
            >
              Read more
            </button>
          )}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {post.tags.map((tag, idx) => (
                <span key={idx} className="text-sm text-primary hover:underline cursor-pointer">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {post.commentCount > 0 && (
          <button
            onClick={() => onComment(post.id)}
            className="text-sm text-muted-foreground hover:text-foreground"
            data-testid={`button-view-comments-${post.id}`}
          >
            View all {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
          </button>
        )}
      </div>
    </Card>
  );
}
