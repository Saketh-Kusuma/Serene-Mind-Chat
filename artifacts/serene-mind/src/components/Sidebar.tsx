import { useState } from "react";
import { useListAnthropicConversations, useDeleteAnthropicConversation, getListAnthropicConversationsQueryKey } from "@workspace/api-client-react";
import { Leaf, Plus, Trash2, LogOut, Settings, BarChart2, HeartHandshake, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useClerk, useUser } from "@clerk/react";
import { useLocation } from "wouter";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface SidebarProps {
  activeConversationId: number | null;
  onSelectConversation: (id: number | null) => void;
}

export default function Sidebar({ activeConversationId, onSelectConversation }: SidebarProps) {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { data: conversations, isLoading } = useListAnthropicConversations();
  const deleteConversation = useDeleteAnthropicConversation();
  const { signOut } = useClerk();
  const { user } = useUser();

  const [conversationToDelete, setConversationToDelete] = useState<number | null>(null);

  const handleDelete = () => {
    if (!conversationToDelete) return;
    deleteConversation.mutate({ id: conversationToDelete }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAnthropicConversationsQueryKey() });
        if (activeConversationId === conversationToDelete) {
          onSelectConversation(null);
        }
        setConversationToDelete(null);
      }
    });
  };

  const displayName = user?.firstName || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "You";

  return (
    <div className="w-72 bg-sidebar border-r border-sidebar-border flex flex-col h-full shrink-0">
      <div 
        className="p-4 flex items-center gap-3 text-sidebar-foreground border-b border-sidebar-border/50 shrink-0 cursor-pointer hover:bg-sidebar-accent/30 transition-colors duration-200"
        onClick={() => onSelectConversation(null)}
        data-testid="logo-link"
      >
        <div className="bg-primary/20 p-2 rounded-full text-primary">
          <Leaf size={24} strokeWidth={1.5} />
        </div>
        <h1 className="font-semibold text-lg tracking-tight">Serene Mind</h1>
      </div>

      <div className="p-4 shrink-0 space-y-2">
        <Button
          onClick={() => {
            onSelectConversation(null);
            setLocation("/chat");
          }}
          className="w-full justify-start gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-none h-11 rounded-xl"
          data-testid="button-new-conversation"
        >
          <Plus size={18} />
          New Sanctuary
        </Button>
        <Button
          onClick={() => {
            onSelectConversation(null);
            setLocation("/mood-tracker");
          }}
          variant="ghost"
          className="w-full justify-start gap-2 text-sidebar-foreground/70 hover:text-primary hover:bg-primary/10 font-medium h-11 rounded-xl transition-all"
          data-testid="button-mood-tracker"
        >
          <BarChart2 size={18} />
          Mood Tracker
        </Button>
        <Button
          onClick={() => {
            onSelectConversation(null);
            setLocation("/support-network");
          }}
          variant="ghost"
          className="w-full justify-start gap-2 text-sidebar-foreground/70 hover:text-primary hover:bg-primary/10 font-medium h-11 rounded-xl transition-all text-red-500 hover:text-red-600 hover:bg-red-50"
          data-testid="button-support-network"
        >
          <HeartHandshake size={18} />
          Support Network
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
        {isLoading ? (
          <div className="space-y-2 p-2">
            <Skeleton className="h-12 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
          </div>
        ) : !conversations?.length ? (
          <div className="text-center py-8 px-4 text-sidebar-foreground/60 text-sm">
            <p>Your journey begins here. Create a new conversation to start.</p>
          </div>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              className={`group flex items-center justify-between px-3 py-3 rounded-lg cursor-pointer transition-colors duration-200 ${
                activeConversationId === conv.id
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
              onClick={() => onSelectConversation(conv.id)}
              data-testid={`card-conversation-${conv.id}`}
            >
              <div className="flex flex-col gap-1 overflow-hidden">
                <span className="truncate text-sm font-medium pr-2">
                  {conv.title || "A mindful moment"}
                </span>
                <span className="text-[11px] opacity-60">
                  {format(new Date(conv.createdAt), "MMM d, yyyy")}
                </span>
              </div>
              <button
                className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-destructive/10 hover:text-destructive rounded-md transition-all shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  setConversationToDelete(conv.id);
                }}
                title="Delete conversation"
                data-testid={`button-delete-${conv.id}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="px-4 pb-4">
        <Button
          onClick={() => setLocation("/support-network?tab=helplines")}
          className="w-full justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold shadow-lg h-12 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
          data-testid="button-sos"
        >
          <ShieldAlert size={20} className="animate-pulse" />
          EMERGENCY SOS
        </Button>
      </div>

      <div className="p-3 border-t border-sidebar-border/50 shrink-0 space-y-1">
        <button
          onClick={() => setLocation("/profile")}
          className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-sidebar-accent/50 transition-colors group"
          data-testid="button-profile"
        >
          <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-primary text-sm font-semibold shrink-0 group-hover:bg-primary/25 transition-colors">
            {displayName[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-medium text-sidebar-foreground truncate">{displayName}</p>
            <p className="text-[10px] text-sidebar-foreground/50 truncate">
              View Profile
            </p>
          </div>
          <Settings size={16} className="text-sidebar-foreground/40 group-hover:text-sidebar-foreground transition-colors" />
        </button>

        <button
          onClick={() => signOut({ redirectUrl: "/" })}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sidebar-foreground/60 hover:text-destructive hover:bg-destructive/5 transition-colors"
          title="Sign out"
          data-testid="button-sign-out"
        >
          <LogOut size={16} />
          <span className="text-xs font-medium">Sign out from Sanctuary</span>
        </button>
      </div>

      <AlertDialog open={!!conversationToDelete} onOpenChange={(open) => !open && setConversationToDelete(null)}>
        <AlertDialogContent className="bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This conversation will be permanently removed from your sanctuary.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              Yes, remove it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
