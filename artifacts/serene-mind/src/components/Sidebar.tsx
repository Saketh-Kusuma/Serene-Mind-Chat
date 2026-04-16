import { useState } from "react";
import { useListAnthropicConversations, useDeleteAnthropicConversation, getListAnthropicConversationsQueryKey } from "@workspace/api-client-react";
import { Leaf, Plus, Trash2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useClerk, useUser } from "@clerk/react";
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
      <div className="p-4 flex items-center gap-3 text-sidebar-foreground border-b border-sidebar-border/50 shrink-0">
        <div className="bg-primary/20 p-2 rounded-full text-primary">
          <Leaf size={24} strokeWidth={1.5} />
        </div>
        <h1 className="font-semibold text-lg tracking-tight">Serene Mind</h1>
      </div>

      <div className="p-4 shrink-0">
        <Button
          onClick={() => onSelectConversation(null)}
          className="w-full justify-start gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-none h-11"
          data-testid="button-new-conversation"
        >
          <Plus size={18} />
          New Sanctuary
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

      <div className="p-3 border-t border-sidebar-border/50 shrink-0">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center text-primary text-sm font-semibold shrink-0">
            {displayName[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">{displayName}</p>
            <p className="text-[11px] text-sidebar-foreground/50 truncate">
              {user?.emailAddresses?.[0]?.emailAddress}
            </p>
          </div>
          <button
            onClick={() => signOut({ redirectUrl: "/" })}
            className="p-1.5 text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 rounded-md transition-colors shrink-0"
            title="Sign out"
            data-testid="button-sign-out"
          >
            <LogOut size={16} />
          </button>
        </div>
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
