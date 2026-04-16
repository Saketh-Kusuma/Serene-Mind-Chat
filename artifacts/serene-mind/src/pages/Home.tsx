import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import ChatArea from "@/components/ChatArea";

export default function Home() {
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);

  return (
    <div className="flex h-[100dvh] w-full bg-background overflow-hidden text-foreground">
      <Sidebar 
        activeConversationId={activeConversationId} 
        onSelectConversation={setActiveConversationId} 
      />
      <main className="flex-1 flex flex-col h-full bg-background/50 relative">
        <ChatArea 
          activeConversationId={activeConversationId} 
          onConversationCreated={setActiveConversationId} 
        />
      </main>
    </div>
  );
}
