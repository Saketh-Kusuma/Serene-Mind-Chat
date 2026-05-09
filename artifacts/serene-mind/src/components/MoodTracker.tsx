import React, { useState } from "react";
import { 
  useGetMoodHistory, 
  useAddMoodEntry, 
  useGetMoodAnalytics, 
  useGetMoodInsights,
  getGetMoodHistoryQueryKey,
  getGetMoodAnalyticsQueryKey,
  getGetMoodInsightsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Smile, 
  Meh, 
  Frown, 
  Angry, 
  AlertCircle, 
  Moon, 
  Save, 
  Loader2, 
  TrendingUp, 
  PieChart as PieChartIcon, 
  Activity, 
  History, 
  Sparkles, 
  Quote, 
  Wind,
  Plus
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from "recharts";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const MOODS = [
  { emoji: "😊", label: "Happy", value: "happy", color: "#10b981" },
  { emoji: "😌", label: "Calm", value: "calm", color: "#6366f1" },
  { emoji: "😔", label: "Sad", value: "sad", color: "#6b7280" },
  { emoji: "😡", label: "Angry", value: "angry", color: "#ef4444" },
  { emoji: "😰", label: "Anxious", value: "anxious", color: "#f59e0b" },
  { emoji: "😴", label: "Tired", value: "tired", color: "#8b5cf6" },
];

const COLORS = ["#10b981", "#6366f1", "#f59e0b", "#ef4444", "#8b5cf6", "#6b7280"];

export default function MoodTracker() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: history, isLoading: historyLoading } = useGetMoodHistory();
  const { data: analytics, isLoading: analyticsLoading } = useGetMoodAnalytics();
  const { data: insights, isLoading: insightsLoading } = useGetMoodInsights();
  const addMood = useAddMoodEntry();

  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [stressLevel, setStressLevel] = useState([5]);
  const [sleepHours, setSleepHours] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLogForm, setShowLogForm] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMood || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await addMood.mutateAsync({
        data: {
          mood: selectedMood,
          note,
          stressLevel: stressLevel[0],
          sleepHours: parseInt(sleepHours) || 0,
        }
      });
      
      toast({
        title: "Mood logged",
        description: "Your emotional snapshot has been saved.",
      });
      
      // Reset form
      setSelectedMood(null);
      setNote("");
      setStressLevel([5]);
      setSleepHours("");
      setShowLogForm(false);
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: getGetMoodHistoryQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetMoodAnalyticsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetMoodInsightsQueryKey() });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Log failed",
        description: "We couldn't save your entry. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 w-full overflow-y-auto bg-background/30 px-6 py-12 md:px-10">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl mx-auto w-full space-y-10"
      >
        {/* Header with quick stats */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Emotional Insights</h1>
            <p className="text-muted-foreground mt-1">Track your mood, identify patterns, and nurture your well-being.</p>
          </div>
          
          <div className="flex gap-4">
            <div className="bg-primary/5 border border-primary/10 rounded-2xl px-5 py-3 text-center">
              <p className="text-[10px] uppercase tracking-widest text-primary font-bold">Current Streak</p>
              <p className="text-2xl font-bold text-foreground flex items-center justify-center gap-2">
                <Sparkles size={18} className="text-primary" />
                {insights?.streak || 0} Days
              </p>
            </div>
            <Button 
              onClick={() => setShowLogForm(!showLogForm)}
              className="h-full rounded-2xl px-6 py-4 flex items-center gap-2"
            >
              <Plus size={18} />
              Log Mood
            </Button>
          </div>
        </div>

        {/* Mood Logging Form Overlay/Dropdown */}
        <AnimatePresence>
          {showLogForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <Card className="border-primary/20 bg-primary/5 shadow-lg rounded-3xl overflow-hidden">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Smile className="text-primary" />
                    How are you feeling right now?
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                      {MOODS.map((mood) => (
                        <button
                          key={mood.value}
                          type="button"
                          onClick={() => setSelectedMood(mood.value)}
                          className={`flex flex-col items-center gap-2 p-4 rounded-2xl transition-all border ${
                            selectedMood === mood.value 
                              ? "bg-primary text-primary-foreground border-primary scale-105 shadow-md" 
                              : "bg-background border-border hover:border-primary/50"
                          }`}
                        >
                          <span className="text-2xl">{mood.emoji}</span>
                          <span className="text-xs font-medium">{mood.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Stress Level: {stressLevel[0]}/10</Label>
                          <Slider 
                            value={stressLevel} 
                            onValueChange={setStressLevel} 
                            max={10} 
                            step={1} 
                            className="py-4"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="sleep" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Hours Slept</Label>
                          <div className="flex items-center gap-3">
                            <Moon size={18} className="text-muted-foreground" />
                            <Input 
                              id="sleep" 
                              type="number" 
                              placeholder="e.g. 8" 
                              value={sleepHours}
                              onChange={(e) => setSleepHours(e.target.value)}
                              className="bg-background rounded-xl border-border/50"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="note" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Journal Note (Optional)</Label>
                        <Textarea 
                          id="note" 
                          placeholder="What's contributing to this feeling?" 
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          className="bg-background rounded-xl border-border/50 h-32 resize-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                      <Button variant="ghost" type="button" onClick={() => setShowLogForm(false)}>Cancel</Button>
                      <Button type="submit" disabled={!selectedMood || isSubmitting} className="rounded-xl px-8">
                        {isSubmitting ? <Loader2 size={18} className="animate-spin mr-2" /> : <Save size={18} className="mr-2" />}
                        Save Entry
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Analytics Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Weekly Trend Chart */}
            <Card className="rounded-3xl border-border/50 shadow-sm overflow-hidden bg-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp size={18} className="text-primary" />
                    Weekly Mood Trend
                  </CardTitle>
                  <CardDescription>Average emotional well-being over the last 7 days</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.weeklyTrend || []}>
                    <defs>
                      <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                    <YAxis hide domain={[0, 6]} />
                    <Tooltip 
                      contentStyle={{ borderRadius: "16px", border: "none", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="moodScore" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3} 
                      fill="url(#moodGradient)" 
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Mood Frequency */}
              <Card className="rounded-3xl border-border/50 shadow-sm bg-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <PieChartIcon size={18} className="text-primary" />
                    Emotional Balance
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics?.moodFrequency || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="count"
                        nameKey="mood"
                      >
                        {analytics?.moodFrequency?.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap justify-center gap-4 mt-2">
                    {analytics?.moodFrequency?.map((entry, index) => (
                      <div key={entry.mood} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="text-[10px] uppercase font-bold text-muted-foreground">{entry.mood}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Stress Chart */}
              <Card className="rounded-3xl border-border/50 shadow-sm bg-card">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity size={18} className="text-destructive" />
                    Stress Patterns
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.stressGraph || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                      <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <YAxis hide domain={[0, 10]} />
                      <Tooltip />
                      <Bar dataKey="level" fill="#ef4444" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* History Table */}
            <Card className="rounded-3xl border-border/50 shadow-sm bg-card overflow-hidden">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <History size={18} className="text-primary" />
                  Recent Reflections
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/30 border-y border-border/50">
                        <th className="px-6 py-4 text-left font-bold uppercase tracking-wider text-[10px] text-muted-foreground">Mood</th>
                        <th className="px-6 py-4 text-left font-bold uppercase tracking-wider text-[10px] text-muted-foreground">Note</th>
                        <th className="px-6 py-4 text-left font-bold uppercase tracking-wider text-[10px] text-muted-foreground">Stress</th>
                        <th className="px-6 py-4 text-left font-bold uppercase tracking-wider text-[10px] text-muted-foreground">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {history?.map((entry) => (
                        <tr key={entry.id} className="hover:bg-muted/10 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-xl">{MOODS.find(m => m.value === entry.mood)?.emoji || "✨"}</span>
                              <span className="capitalize font-medium">{entry.mood}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 max-w-xs">
                            <p className="truncate italic text-muted-foreground">"{entry.note || "No note recorded"}"</p>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                              entry.stressLevel > 7 ? "bg-destructive/10 text-destructive" : 
                              entry.stressLevel > 4 ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"
                            }`}>
                              {entry.stressLevel}/10
                            </span>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground text-[11px]">
                            {format(new Date(entry.createdAt), "MMM d, h:mm a")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Widgets Column */}
          <div className="space-y-8">
            {/* AI Insights */}
            <Card className="rounded-3xl border-primary/20 bg-primary/5 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-primary">
                  <Sparkles size={18} />
                  AI Sanctuaries
                </CardTitle>
                <CardDescription>Personalized patterns from your data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {insightsLoading ? (
                  <div className="flex justify-center py-8"><Loader2 size={24} className="animate-spin text-primary" /></div>
                ) : (
                  insights?.insights.map((insight, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="bg-card/50 p-4 rounded-2xl border border-primary/10 text-sm leading-relaxed"
                    >
                      {insight}
                    </motion.div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Motivational Quote */}
            <Card className="rounded-3xl border-border/50 bg-amber-500/5 shadow-sm relative overflow-hidden group">
              <div className="absolute top-[-10px] left-[-10px] text-amber-500/10 transition-transform group-hover:scale-110">
                <Quote size={80} />
              </div>
              <CardContent className="pt-8 pb-6 px-8 text-center space-y-4 relative z-10">
                <p className="text-base italic font-serif leading-relaxed text-foreground/80">
                  "Healing is not linear, and every step forward—no matter how small—is a victory for the soul."
                </p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-600/60">— Serene Guide</p>
              </CardContent>
            </Card>

            {/* Breathing Exercise Mini-Widget */}
            <Card className="rounded-3xl border-emerald-500/20 bg-emerald-500/5 shadow-sm overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2 text-emerald-600">
                  <Wind size={18} />
                  Moment of Calm
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center py-6 gap-4">
                <motion.div 
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                  className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30"
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-500/40" />
                </motion.div>
                <div className="text-center">
                  <p className="text-sm font-medium text-emerald-800">Breath in... Breath out...</p>
                  <p className="text-[11px] text-emerald-600/70">Focus on the expansion of your lungs.</p>
                </div>
              </CardContent>
            </Card>

            {/* Daily Emotional Summary */}
            <Card className="rounded-3xl border-border/50 shadow-sm bg-card">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity size={18} className="text-primary" />
                  Daily Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed italic">
                  {insights?.dailySummary}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
