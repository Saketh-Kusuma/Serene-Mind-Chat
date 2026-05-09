import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import MoodTracker from "@/components/MoodTracker";

export default function MoodTrackerPage() {
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);

  return (
    <div className="flex h-[100dvh] w-full bg-background overflow-hidden text-foreground">
      <Sidebar 
        activeConversationId={activeConversationId} 
        onSelectConversation={setActiveConversationId} 
      />
      <main className="flex-1 flex flex-col h-full bg-background/50 relative">
        <MoodTracker />
      </main>
    </div>
  );
}
