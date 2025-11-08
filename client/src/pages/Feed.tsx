import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { PostCard } from "@/components/PostCard";
import { AppLayout } from "@/components/AppLayout";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PostWithAuthor } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocation } from "wouter";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

interface FeedPage {
  posts: PostWithAuthor[];
  nextCursor: string | null;
  hasMore: boolean;
}

export default function Feed() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const { 
    data, 
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery<FeedPage>({
    queryKey: ["/api/feed"],
    queryFn: async ({ pageParam }) => {
      const url = pageParam 
        ? `/api/feed?cursor=${pageParam}&limit=20`
        : "/api/feed?limit=20";
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) throw new Error("Failed to fetch feed");
      return response.json();
    },
    getNextPageParam: (lastPage) => lastPage?.hasMore ? lastPage.nextCursor : undefined,
    initialPageParam: undefined as string | undefined,
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const posts = data?.pages.flatMap((page) => page.posts) || [];

  const likeMutation = useMutation({
    mutationFn: async (postId: string) => {
      const post = posts.find(p => p.id === postId);
      if (post?.isLiked) {
        return await apiRequest("DELETE", `/api/posts/${postId}/like`, undefined);
      } else {
        return await apiRequest("POST", `/api/posts/${postId}/like`, undefined);
      }
    },
    onMutate: async (postId: string) => {
      await queryClient.cancelQueries({ queryKey: ["/api/feed"] });
      const previousData = queryClient.getQueryData(["/api/feed"]);

      queryClient.setQueryData(["/api/feed"], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((page: FeedPage) => ({
            ...page,
            posts: page.posts.map((post: PostWithAuthor) => {
              if (post.id === postId) {
                return {
                  ...post,
                  isLiked: !post.isLiked,
                  likeCount: post.isLiked ? post.likeCount - 1 : post.likeCount + 1,
                };
              }
              return post;
            }),
          })),
        };
      });

      return { previousData };
    },
    onError: (error: Error, postId, context) => {
      queryClient.setQueryData(["/api/feed"], context?.previousData);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleComment = (postId: string) => {
    setLocation(`/post/${postId}`);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="aspect-square w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ))}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {posts.length > 0 ? (
          <>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onLike={() => likeMutation.mutate(post.id)}
                onComment={handleComment}
              />
            ))}
            
            <div ref={loadMoreRef} className="py-4">
              {isFetchingNextPage ? (
                <div className="space-y-3">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="aspect-square w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : hasNextPage ? (
                <div className="text-center">
                  <Button 
                    variant="outline" 
                    onClick={() => fetchNextPage()}
                    data-testid="button-load-more"
                  >
                    Load More
                  </Button>
                </div>
              ) : (
                <div className="text-center text-muted-foreground">
                  <p>You've reached the end</p>
                </div>
              )}
            </div>
          </>
        ) : !isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground" data-testid="text-empty-feed">
              No posts yet. Follow some users to see their posts here!
            </p>
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
}
