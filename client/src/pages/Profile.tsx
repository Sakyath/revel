import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { AppLayout } from "@/components/AppLayout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, MapPin, Link as LinkIcon, Grid3x3, Heart } from "lucide-react";
import type { UserProfile, PostWithAuthor } from "@shared/schema";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateUserSchema, type UpdateUser } from "@shared/schema";
import { useState } from "react";

export default function Profile() {
  const [, params] = useRoute("/profile/:username");
  const username = params?.username || "";
  const { user: currentUser, updateUser } = useAuth();
  const { toast } = useToast();
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/users", username],
    enabled: !!username,
  });

  const { data: posts } = useQuery<PostWithAuthor[]>({
    queryKey: ["/api/users", username, "posts"],
    enabled: !!username,
  });

  const isOwnProfile = currentUser?.username === username;

  const followMutation = useMutation({
    mutationFn: async () => {
      if (profile?.isFollowing) {
        return await apiRequest("DELETE", `/api/users/${username}/follow`, undefined);
      } else {
        return await apiRequest("POST", `/api/users/${username}/follow`, undefined);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", username] });
      toast({
        title: profile?.isFollowing ? "Unfollowed" : "Following",
        description: profile?.isFollowing
          ? `You unfollowed ${username}`
          : `You are now following ${username}`,
      });
    },
  });

  const form = useForm<UpdateUser>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      name: profile?.name || "",
      bio: profile?.bio || "",
      website: profile?.website || "",
      location: profile?.location || "",
      avatarUrl: profile?.avatarUrl || "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: UpdateUser) => {
      return await apiRequest("PUT", "/api/users/me", data);
    },
    onSuccess: (data) => {
      updateUser(data);
      queryClient.invalidateQueries({ queryKey: ["/api/users", username] });
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });
      setEditDialogOpen(false);
    },
  });

  if (isLoading || !profile) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto px-4 py-6">
          <Skeleton className="h-32 w-32 rounded-full mx-auto" />
          <Skeleton className="h-8 w-48 mx-auto mt-4" />
          <Skeleton className="h-20 w-full mt-6" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6 md:gap-12 items-center md:items-start mb-8">
          <Avatar className="h-32 w-32 md:h-40 md:w-40">
            <AvatarImage src={profile.avatarUrl || undefined} />
            <AvatarFallback className="text-4xl">{profile.name[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>

          <div className="flex-1 text-center md:text-left space-y-4">
            <div className="flex flex-col md:flex-row items-center gap-4">
              <h1 className="text-2xl font-semibold" data-testid="text-username">{profile.username}</h1>
              {isOwnProfile ? (
                <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary" data-testid="button-edit-profile">
                      Edit Profile
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Edit Profile</DialogTitle>
                    </DialogHeader>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit((data) => updateMutation.mutate(data))} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Name</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid="input-edit-name" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="bio"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Bio</FormLabel>
                              <FormControl>
                                <Textarea {...field} value={field.value || ""} data-testid="input-edit-bio" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="website"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Website</FormLabel>
                              <FormControl>
                                <Input {...field} value={field.value || ""} data-testid="input-edit-website" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="location"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Location</FormLabel>
                              <FormControl>
                                <Input {...field} value={field.value || ""} data-testid="input-edit-location" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-profile">
                          {updateMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              ) : (
                <div className="flex gap-2">
                  <Button
                    variant={profile.isFollowing ? "secondary" : "default"}
                    onClick={() => followMutation.mutate()}
                    disabled={followMutation.isPending}
                    data-testid="button-follow"
                  >
                    {profile.isFollowing ? "Following" : "Follow"}
                  </Button>
                  <Button variant="secondary" data-testid="button-message">Message</Button>
                </div>
              )}
            </div>

            <div className="flex justify-center md:justify-start gap-6 text-sm">
              <div data-testid="text-posts-count">
                <span className="font-semibold">{profile.postsCount}</span> posts
              </div>
              <div data-testid="text-followers-count">
                <span className="font-semibold">{profile.followersCount}</span> followers
              </div>
              <div data-testid="text-following-count">
                <span className="font-semibold">{profile.followingCount}</span> following
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-semibold text-base">{profile.name}</h2>
              {profile.bio && (
                <p className="text-sm leading-relaxed whitespace-pre-wrap" data-testid="text-bio">
                  {profile.bio}
                </p>
              )}
              {profile.website && (
                <div className="flex items-center gap-2 text-sm text-primary">
                  <LinkIcon className="h-4 w-4" />
                  <a href={profile.website} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {profile.website}
                  </a>
                </div>
              )}
              {profile.location && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{profile.location}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <Tabs defaultValue="posts" className="w-full">
          <TabsList className="w-full justify-center border-t">
            <TabsTrigger value="posts" className="flex-1" data-testid="tab-posts">
              <Grid3x3 className="h-4 w-4 mr-2" />
              Posts
            </TabsTrigger>
            <TabsTrigger value="liked" className="flex-1" data-testid="tab-liked">
              <Heart className="h-4 w-4 mr-2" />
              Liked
            </TabsTrigger>
          </TabsList>
          <TabsContent value="posts" className="mt-6">
            {posts && posts.length > 0 ? (
              <div className="grid grid-cols-3 gap-1 md:gap-2">
                {posts.map((post) => (
                  <Card
                    key={post.id}
                    className="aspect-square overflow-hidden cursor-pointer hover-elevate rounded-md"
                    data-testid={`card-post-${post.id}`}
                  >
                    <img
                      src={post.imageUrl || ""}
                      alt={post.caption}
                      className="w-full h-full object-cover"
                    />
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground" data-testid="text-no-posts">
                  No posts yet
                </p>
              </div>
            )}
          </TabsContent>
          <TabsContent value="liked" className="mt-6">
            <div className="text-center py-12">
              <p className="text-muted-foreground">Liked posts will appear here</p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
