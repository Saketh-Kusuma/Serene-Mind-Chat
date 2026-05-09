import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { 
  useGetAnthropicConversation, 
  useCreateAnthropicConversation, 
  getGetAnthropicConversationQueryKey,
  getListAnthropicConversationsQueryKey,
  useListAnthropicConversations
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Send, Leaf, HeartHandshake, Loader2, Info, Calendar, MessageSquare, Sparkles, ShieldAlert } from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer 
} from "recharts";
import { format, subDays, isSameDay } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import CrisisAlertModal from "./CrisisAlertModal";

interface ChatAreaProps {
  activeConversationId: number | null;
  onConversationCreated: (id: number) => void;
}

export default function ChatArea({ activeConversationId, onConversationCreated }: ChatAreaProps) {
  const queryClient = useQueryClient();
  const [inputText, setInputText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingResponse, setStreamingResponse] = useState("");
  const [isCrisisModalOpen, setIsCrisisModalOpen] = useState(false);
  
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

  // Check for crisis in messages
  useEffect(() => {
    const lastMessage = conversation?.messages?.[conversation.messages.length - 1];
    if (lastMessage && lastMessage.role === "user" && isCrisisText(lastMessage.content)) {
      setIsCrisisModalOpen(true);
    }
  }, [conversation?.messages]);

  // Check if text has crisis keywords
  const isCrisisText = (text: string) => {
    const keywords = ["suicide", "crisis", "hotline", "emergency", "911", "988", "kill myself", "end my life", "suicidal"];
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

  const { data: conversations } = useListAnthropicConversations();

  const getDashboardData = () => {
    if (!conversations) return { stats: [], chartData: [] };

    // Stats
    const totalSanctuaries = conversations.length;
    const uniqueDays = new Set(conversations.map(c => format(new Date(c.createdAt), "yyyy-MM-dd"))).size;

    // Last 7 days chart data
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = subDays(new Date(), 6 - i);
      const count = conversations.filter(c => isSameDay(new Date(c.createdAt), date)).length;
      return {
        name: format(date, "EEE"),
        count
      };
    });

    return {
      stats: [
        { label: "Total Sanctuaries", value: totalSanctuaries, icon: <MessageSquare size={16} /> },
        { label: "Mindful Days", value: uniqueDays, icon: <Calendar size={16} /> },
      ],
      chartData: last7Days
    };
  };

  const dashboard = getDashboardData();
  const quotes = [
    "Your feelings are valid, and your journey is uniquely yours.",
    "In the middle of difficulty lies opportunity.",
    "Breathe. You are doing better than you think.",
    "Every moment is a fresh beginning.",
    "Peace comes from within. Do not seek it without."
  ];
  const [randomQuote] = useState(quotes[Math.floor(Math.random() * quotes.length)]);

  if (!activeConversationId && !isStreaming && !streamingResponse) {
    return (
      <div className="flex-1 w-full overflow-y-auto overflow-x-hidden bg-background/30 px-6 py-12 md:px-10">
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="max-w-4xl mx-auto w-full space-y-10"
        >
          {/* Header */}
          <div className="text-center space-y-3">
            <motion.div 
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="inline-flex items-center justify-center w-14 h-14 bg-primary/15 rounded-2xl text-primary mb-2 shadow-sm border border-primary/10"
            >
              <Leaf size={28} strokeWidth={1.5} />
            </motion.div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">Welcome Back</h2>
            <p className="text-muted-foreground max-w-lg mx-auto italic text-sm md:text-base px-4">
              "{randomQuote}"
            </p>
          </div>

          {/* Stats & Activity Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Stats Cards */}
            <div className="md:col-span-1 space-y-4">
              {dashboard.stats.map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 + (i * 0.1) }}
                  className="bg-card p-5 rounded-3xl border border-border/50 shadow-sm flex items-center gap-4"
                >
                  <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                    {stat.icon}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</p>
                    <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                  </div>
                </motion.div>
              ))}
              
              <motion.div
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="bg-red-500/5 p-5 rounded-3xl border border-red-500/10 flex flex-col gap-2"
              >
                <div className="flex items-center gap-2 text-red-600">
                  <ShieldAlert size={16} />
                  <span className="text-xs font-semibold uppercase tracking-wider">Safety Sanctuary</span>
                </div>
                <p className="text-sm text-red-900/70 leading-relaxed mb-1">
                  Immediate support is always available if you need it.
                </p>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="w-full bg-white border-red-200 text-red-600 hover:bg-red-50 rounded-xl h-9 text-xs font-bold"
                  onClick={() => setLocation("/support-network")}
                >
                  Access Support Network
                </Button>
              </motion.div>
              </div>

              {/* Activity Pulse Chart */}            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="md:col-span-2 bg-card p-6 rounded-3xl border border-border/50 shadow-sm flex flex-col min-w-0"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-foreground flex items-center gap-2 truncate">
                  <Calendar size={18} className="text-primary" />
                  Activity Pulse
                </h3>
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-full font-bold uppercase tracking-tighter shrink-0">
                  Last 7 Days
                </span>
              </div>
              <div className="h-48 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboard.chartData}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border)/0.5)" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                      dy={10}
                    />
                    <YAxis hide />
                    <RechartsTooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))", 
                        borderColor: "hsl(var(--border))",
                        borderRadius: "12px",
                        fontSize: "12px"
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="count" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorCount)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>

          {/* New Sanctuary Input */}
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="bg-card p-6 rounded-3xl shadow-md border border-primary/20 max-w-2xl mx-auto w-full flex flex-col items-center"
          >
            <h3 className="text-lg font-semibold mb-4 text-foreground flex items-center gap-2">
              <MessageSquare size={18} className="text-primary" />
              Begin a New Sanctuary
            </h3>
            <div className="w-full bg-background rounded-2xl p-1 shadow-inner flex relative border border-border/50 focus-within:border-primary/50 transition-colors">
              <textarea
                className="w-full bg-transparent border-0 focus:ring-0 resize-none px-4 py-3 h-[52px] text-foreground placeholder:text-muted-foreground outline-none"
                placeholder="What's on your mind today?"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isStreaming}
              />
              <Button 
                size="icon" 
                className="absolute right-2 top-2 h-9 w-9 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shrink-0 transition-transform hover:scale-105"
                onClick={handleSend}
                disabled={!inputText.trim() || isStreaming}
              >
                <Send size={16} />
              </Button>
            </div>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
          >
            <Alert className="bg-transparent border-none text-muted-foreground flex justify-center items-center gap-2 shadow-none py-0">
              <HeartHandshake size={14} className="text-primary/60" />
              <AlertDescription className="text-[11px] font-medium opacity-80 uppercase tracking-widest">
                AI Companion • Not a licensed therapist
              </AlertDescription>
            </Alert>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  const messages = conversation?.messages || [];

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

      <CrisisAlertModal 
        isOpen={isCrisisModalOpen} 
        onClose={() => setIsCrisisModalOpen(false)} 
      />
    </div>
  );
}
