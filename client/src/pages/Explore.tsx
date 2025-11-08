import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, TrendingUp } from "lucide-react";
import type { PostWithAuthor, PublicUser } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Link } from "wouter";

export default function Explore() {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: trendingPosts, isLoading: postsLoading } = useQuery<PostWithAuthor[]>({
    queryKey: ["/api/explore"],
  });

  const { data: suggestedUsers, isLoading: usersLoading } = useQuery<PublicUser[]>({
    queryKey: ["/api/users/suggested"],
  });

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search posts and users..."
              className="pl-10 h-12 bg-muted border-0"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-explore-search"
            />
          </div>
        </div>

        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="w-full">
            <TabsTrigger value="posts" className="flex-1" data-testid="tab-posts">
              <TrendingUp className="h-4 w-4 mr-2" />
              Trending Posts
            </TabsTrigger>
            <TabsTrigger value="users" className="flex-1" data-testid="tab-users">
              Suggested Users
            </TabsTrigger>
          </TabsList>

          <TabsContent value="posts" className="mt-6">
            {postsLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="aspect-square" />
                ))}
              </div>
            ) : trendingPosts && trendingPosts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {trendingPosts.map((post) => (
                  <Card
                    key={post.id}
                    className="aspect-square overflow-hidden cursor-pointer hover-elevate group relative rounded-lg"
                    data-testid={`card-trending-post-${post.id}`}
                  >
                    <img
                      src={post.imageUrl || ""}
                      alt={post.caption}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                      <div className="text-center">
                        <p className="font-semibold">{post.likeCount} likes</p>
                        <p className="text-sm">{post.commentCount} comments</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No trending posts yet</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="users" className="mt-6">
            {usersLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-32 mb-2" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                    <Skeleton className="h-9 w-20" />
                  </div>
                ))}
              </div>
            ) : suggestedUsers && suggestedUsers.length > 0 ? (
              <div className="space-y-4">
                {suggestedUsers.map((user) => (
                  <Card key={user.id} className="p-4">
                    <div className="flex items-center gap-3">
                      <Link href={`/profile/${user.username}`}>
                        <Avatar className="h-12 w-12 cursor-pointer">
                          <AvatarImage src={user.avatarUrl || undefined} />
                          <AvatarFallback>{user.name[0]?.toUpperCase()}</AvatarFallback>
                        </Avatar>
                      </Link>
                      <div className="flex-1">
                        <Link href={`/profile/${user.username}`}>
                          <p className="font-semibold hover:underline cursor-pointer" data-testid={`text-username-${user.id}`}>
                            {user.username}
                          </p>
                        </Link>
                        <p className="text-sm text-muted-foreground">{user.name}</p>
                        {user.bio && (
                          <p className="text-sm text-muted-foreground line-clamp-1">{user.bio}</p>
                        )}
                      </div>
                      <Button variant="default" data-testid={`button-follow-${user.id}`}>
                        Follow
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No suggested users</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
