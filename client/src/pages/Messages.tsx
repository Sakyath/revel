import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Search } from "lucide-react";
import type { ChatWithDetails, Message } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

export default function Messages() {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState("");

  const { data: chats, isLoading: chatsLoading } = useQuery<ChatWithDetails[]>({
    queryKey: ["/api/chats"],
  });

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["/api/chats", selectedChatId, "messages"],
    enabled: !!selectedChatId,
  });

  const selectedChat = chats?.find(chat => chat.id === selectedChatId);

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-0 md:px-4 py-0 md:py-6 h-[calc(100vh-3.5rem-4rem)] md:h-[calc(100vh-3.5rem-3rem)]">
        <Card className="h-full flex rounded-none md:rounded-xl overflow-hidden">
          <div className={`w-full md:w-80 lg:w-96 border-r ${selectedChatId ? 'hidden md:block' : 'block'}`}>
            <div className="p-4 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search messages"
                  className="pl-10 bg-muted border-0"
                  data-testid="input-search-messages"
                />
              </div>
            </div>

            <ScrollArea className="h-[calc(100%-5rem)]">
              {chatsLoading ? (
                <div className="p-2 space-y-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-center gap-3 p-3">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-24 mb-2" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : chats && chats.length > 0 ? (
                <div className="p-2">
                  {chats.map((chat) => (
                    <button
                      key={chat.id}
                      onClick={() => setSelectedChatId(chat.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg hover-elevate active-elevate-2 text-left ${
                        selectedChatId === chat.id ? 'bg-accent' : ''
                      }`}
                      data-testid={`button-chat-${chat.id}`}
                    >
                      <div className="relative">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={chat.otherUser.avatarUrl || undefined} />
                          <AvatarFallback>{chat.otherUser.name[0]?.toUpperCase()}</AvatarFallback>
                        </Avatar>
                        {chat.unreadCount > 0 && (
                          <div className="absolute -top-1 -right-1 h-5 w-5 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-semibold">
                            {chat.unreadCount}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-semibold truncate">{chat.otherUser.username}</p>
                          {chat.lastMessage && (
                            <span className="text-xs text-muted-foreground flex-shrink-0">
                              {formatDistanceToNow(new Date(chat.lastMessage.createdAt), { addSuffix: true })}
                            </span>
                          )}
                        </div>
                        {chat.lastMessage && (
                          <p className="text-sm text-muted-foreground truncate">
                            {chat.lastMessage.content}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  <p>No messages yet</p>
                </div>
              )}
            </ScrollArea>
          </div>

          <div className={`flex-1 flex flex-col ${selectedChatId ? 'flex' : 'hidden md:flex'}`}>
            {selectedChatId && selectedChat ? (
              <>
                <div className="p-4 border-b flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    onClick={() => setSelectedChatId(null)}
                    data-testid="button-back"
                  >
                    ←
                  </Button>
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={selectedChat.otherUser.avatarUrl || undefined} />
                    <AvatarFallback>{selectedChat.otherUser.name[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold" data-testid="text-chat-username">{selectedChat.otherUser.username}</p>
                    <p className="text-xs text-muted-foreground">{selectedChat.otherUser.name}</p>
                  </div>
                </div>

                <ScrollArea className="flex-1 p-4">
                  {messagesLoading ? (
                    <div className="space-y-4">
                      {[1, 2, 3].map((i) => (
                        <Skeleton key={i} className="h-16 w-64" />
                      ))}
                    </div>
                  ) : messages && messages.length > 0 ? (
                    <div className="space-y-4">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.senderId === selectedChat.otherUser.id ? 'justify-start' : 'justify-end'}`}
                          data-testid={`message-${message.id}`}
                        >
                          <div
                            className={`max-w-xs px-4 py-2 rounded-2xl ${
                              message.senderId === selectedChat.otherUser.id
                                ? 'bg-muted'
                                : 'bg-primary text-primary-foreground'
                            }`}
                          >
                            <p className="text-sm">{message.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      <p>No messages yet. Start the conversation!</p>
                    </div>
                  )}
                </ScrollArea>

                <div className="p-4 border-t">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Type a message..."
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          setMessageText("");
                        }
                      }}
                      data-testid="input-message"
                    />
                    <Button size="icon" data-testid="button-send">
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <p>Select a conversation to start messaging</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
