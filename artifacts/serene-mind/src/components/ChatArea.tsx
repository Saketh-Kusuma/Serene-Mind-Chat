import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { 
  useGetAnthropicConversation, 
  useCreateAnthropicConversation, 
  getGetAnthropicConversationQueryKey,
  getListAnthropicConversationsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Send, Leaf, HeartHandshake, Loader2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ChatAreaProps {
  activeConversationId: number | null;
  onConversationCreated: (id: number) => void;
}

export default function ChatArea({ activeConversationId, onConversationCreated }: ChatAreaProps) {
  const queryClient = useQueryClient();
  const [inputText, setInputText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingResponse, setStreamingResponse] = useState("");
  
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: conversation, isLoading } = useGetAnthropicConversation(activeConversationId as number, {
    query: {
      enabled: !!activeConversationId,
      queryKey: activeConversationId ? getGetAnthropicConversationQueryKey(activeConversationId) : ["none"]
    }
  });

  const createConversation = useCreateAnthropicConversation();

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, streamingResponse, activeConversationId]);

  // Check if text has crisis keywords
  const isCrisisText = (text: string) => {
    const keywords = ["suicide", "crisis", "hotline", "emergency", "911", "988"];
    return keywords.some(k => text.toLowerCase().includes(k));
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isStreaming) return;

    let targetId = activeConversationId;
    const userMessage = inputText.trim();
    setInputText("");

    if (!targetId) {
      // Create new conversation first
      try {
        const newConv = await createConversation.mutateAsync({
          data: { title: userMessage.slice(0, 30) + (userMessage.length > 30 ? "..." : "") }
        });
        targetId = newConv.id;
        onConversationCreated(newConv.id);
        queryClient.invalidateQueries({ queryKey: getListAnthropicConversationsQueryKey() });
      } catch (err) {
        console.error("Failed to create conversation", err);
        return;
      }
    }

    if (!targetId) return;

    // Optimistically add user message to cache
    queryClient.setQueryData(getGetAnthropicConversationQueryKey(targetId), (old: any) => {
      if (!old) return old;
      return {
        ...old,
        messages: [
          ...old.messages,
          { id: Date.now(), role: "user", content: userMessage, createdAt: new Date().toISOString() }
        ]
      };
    });

    setIsStreaming(true);
    setStreamingResponse("");

    try {
      const response = await fetch(`/api/anthropic/conversations/${targetId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage }),
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let accumulated = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.slice(6);
              try {
                const data = JSON.parse(dataStr);
                if (data.done) {
                  done = true;
                } else if (data.content) {
                  accumulated += data.content;
                  setStreamingResponse(accumulated);
                }
              } catch (e) {
                // Ignore parsing errors for incomplete chunks
              }
            }
          }
        }
      }

      // Once done, refetch to get the actual message from DB
      queryClient.invalidateQueries({ queryKey: getGetAnthropicConversationQueryKey(targetId) });
    } catch (err) {
      console.error("Stream failed", err);
    } finally {
      setIsStreaming(false);
      setStreamingResponse("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!activeConversationId && !isStreaming && !streamingResponse) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 max-w-2xl mx-auto w-full text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="bg-card p-8 rounded-3xl shadow-sm border border-border/50 max-w-lg w-full mb-8 flex flex-col items-center"
        >
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-6">
            <Leaf size={32} strokeWidth={1.5} />
          </div>
          <h2 className="text-2xl font-semibold mb-3 text-card-foreground">Welcome to Serene Mind</h2>
          <p className="text-muted-foreground leading-relaxed mb-6">
            This is a quiet, safe space for you. Share your thoughts, untangle your feelings, or simply breathe. I'm here to listen without judgment.
          </p>
          <div className="w-full bg-background rounded-xl p-1 shadow-inner flex relative">
            <textarea
              className="w-full bg-transparent border-0 focus:ring-0 resize-none px-4 py-3 h-[52px] text-foreground placeholder:text-muted-foreground"
              placeholder="What's on your mind today?"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isStreaming}
            />
            <Button 
              size="icon" 
              className="absolute right-2 top-2 h-9 w-9 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground shrink-0 transition-transform"
              onClick={handleSend}
              disabled={!inputText.trim() || isStreaming}
            >
              <Send size={16} />
            </Button>
          </div>
        </motion.div>
        
        <Alert className="bg-transparent border-none text-muted-foreground flex justify-center items-center gap-2 shadow-none py-2">
          <HeartHandshake size={16} className="text-primary/60" />
          <AlertDescription className="text-sm">
            Serene Mind is an AI, not a licensed therapist.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const messages = conversation?.messages || [];
  const hasCrisis = messages.some(m => m.role === 'assistant' && isCrisisText(m.content)) || isCrisisText(streamingResponse);

  return (
    <div className="flex-1 flex flex-col h-full w-full relative">
      <div className="flex-shrink-0 p-3 flex justify-center border-b border-border/30 bg-background/80 backdrop-blur-sm z-10 sticky top-0">
        <span className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium tracking-wide">
          <Info size={12} className="opacity-70" />
          Not a licensed therapist. If in crisis, please seek professional help.
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 scroll-smooth">
        <div className="max-w-3xl mx-auto space-y-6">
          {isLoading && activeConversationId && (
            <div className="flex justify-center py-10 text-muted-foreground">
              <Loader2 className="animate-spin" />
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((msg, i) => {
              const isUser = msg.role === "user";
              const showCrisis = !isUser && isCrisisText(msg.content);
              
              return (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className={`flex ${isUser ? "justify-end" : "justify-start"} w-full group`}
                >
                  {!isUser && (
                    <div className="w-8 h-8 rounded-full bg-card border border-border/50 flex items-center justify-center mr-3 mt-1 shrink-0 text-primary">
                      <Leaf size={16} strokeWidth={1.5} />
                    </div>
                  )}
                  
                  <div className={`flex flex-col max-w-[85%] ${isUser ? "items-end" : "items-start"}`}>
                    <div 
                      className={`relative px-5 py-3.5 rounded-2xl leading-relaxed text-sm md:text-base
                        ${isUser 
                          ? "bg-primary text-primary-foreground rounded-tr-sm" 
                          : "bg-card text-card-foreground border border-border/50 rounded-tl-sm shadow-sm"
                        }
                      `}
                    >
                      {isUser ? (
                        msg.content.split('\n').map((line, j) => (
                          <React.Fragment key={j}>
                            {line}
                            {j < msg.content.split('\n').length - 1 && <br />}
                          </React.Fragment>
                        ))
                      ) : (
                        <ReactMarkdown
                          components={{
                            p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                            strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                            em: ({ children }) => <em className="italic">{children}</em>,
                            ul: ({ children }) => <ul className="list-disc list-inside space-y-1 mb-2">{children}</ul>,
                            ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 mb-2">{children}</ol>,
                            li: ({ children }) => <li>{children}</li>,
                            code: ({ children }) => <code className="bg-muted/50 rounded px-1 py-0.5 text-xs font-mono">{children}</code>,
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      )}
                    </div>
                    
                    <div className="flex items-center mt-1.5 px-1 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-muted-foreground">
                      {format(new Date(msg.createdAt), "h:mm a")}
                    </div>

                    {showCrisis && (
                      <Alert className="mt-3 bg-destructive/10 border-destructive/20 text-destructive-foreground max-w-sm rounded-xl py-3 px-4">
                        <HeartHandshake className="h-4 w-4 text-destructive" />
                        <AlertDescription className="text-sm text-destructive ml-2 font-medium">
                          It sounds like you might be going through a very difficult time. Please know you are not alone. You can reach the National Suicide Prevention Lifeline at 988.
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                </motion.div>
              );
            })}

            {isStreaming && streamingResponse && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start w-full group"
              >
                <div className="w-8 h-8 rounded-full bg-card border border-border/50 flex items-center justify-center mr-3 mt-1 shrink-0 text-primary">
                  <Leaf size={16} strokeWidth={1.5} />
                </div>
                <div className="flex flex-col max-w-[85%] items-start">
                  <div className="relative px-5 py-3.5 rounded-2xl leading-relaxed text-sm md:text-base bg-card text-card-foreground border border-border/50 rounded-tl-sm shadow-sm">
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                        strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                        em: ({ children }) => <em className="italic">{children}</em>,
                        ul: ({ children }) => <ul className="list-disc list-inside space-y-1 mb-2">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 mb-2">{children}</ol>,
                        li: ({ children }) => <li>{children}</li>,
                        code: ({ children }) => <code className="bg-muted/50 rounded px-1 py-0.5 text-xs font-mono">{children}</code>,
                      }}
                    >
                      {streamingResponse}
                    </ReactMarkdown>
                    <span className="inline-block w-1.5 h-4 ml-1 bg-primary/50 animate-pulse align-middle"></span>
                  </div>
                  {isCrisisText(streamingResponse) && (
                    <Alert className="mt-3 bg-destructive/10 border-destructive/20 text-destructive-foreground max-w-sm rounded-xl py-3 px-4">
                      <HeartHandshake className="h-4 w-4 text-destructive" />
                      <AlertDescription className="text-sm text-destructive ml-2 font-medium">
                        It sounds like you might be going through a very difficult time. Please know you are not alone. You can reach the National Suicide Prevention Lifeline at 988.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={bottomRef} className="h-4" />
        </div>
      </div>

      <div className="p-4 bg-background/80 backdrop-blur-md border-t border-border/40 shrink-0">
        <div className="max-w-3xl mx-auto">
          <form 
            onSubmit={handleSend}
            className="relative flex items-end bg-card rounded-2xl shadow-sm border border-border/60 focus-within:ring-1 focus-within:ring-primary/20 transition-shadow overflow-hidden"
          >
            <textarea
              className="w-full max-h-48 min-h-[56px] py-4 pl-5 pr-14 bg-transparent border-0 focus:ring-0 resize-none text-foreground placeholder:text-muted-foreground outline-none scrollbar-thin"
              placeholder="Gently share your thoughts..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isStreaming}
              rows={1}
            />
            <Button 
              type="submit"
              size="icon" 
              className="absolute right-2 bottom-2 h-10 w-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shrink-0 transition-all disabled:opacity-50"
              disabled={!inputText.trim() || isStreaming}
            >
              {isStreaming && !streamingResponse ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} className={inputText.trim() ? "translate-x-0.5 -translate-y-0.5" : ""} />
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
