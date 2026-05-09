import { useState, useEffect } from "react";
import { useUser } from "@clerk/react";
import { useLocation } from "wouter";
import { ChevronLeft, User, Mail, Save, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

export default function Profile() {
  const { user, isLoaded } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || "");
      setLastName(user.lastName || "");
    }
  }, [user]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isUpdating) return;

    setIsUpdating(true);
    setIsSuccess(false);

    try {
      await user.update({
        firstName,
        lastName,
      });
      
      setIsSuccess(true);
      toast({
        title: "Profile updated",
        description: "Your sanctuary details have been saved.",
      });
      
      setTimeout(() => setIsSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to update profile", err);
      toast({
        variant: "destructive",
        title: "Update failed",
        description: "We couldn't save your changes. Please try again.",
      });
    } finally {
      setIsUpdating(true); // Wait for Clerk to refresh
      setTimeout(() => setIsUpdating(false), 500);
    }
  };

  if (!isLoaded || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center p-6 md:p-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-xl w-full"
      >
        <Button 
          variant="ghost" 
          className="mb-8 gap-2 text-muted-foreground hover:text-foreground"
          onClick={() => setLocation("/chat")}
        >
          <ChevronLeft size={18} />
          Back to Sanctuary
        </Button>

        <div className="bg-card rounded-3xl border border-border/50 shadow-sm p-8 md:p-10">
          <div className="flex items-center gap-4 mb-10">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm border border-primary/5">
              <User size={32} strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Your Profile</h1>
              <p className="text-muted-foreground text-sm">Personalize your journey with Serene Mind.</p>
            </div>
          </div>

          <form onSubmit={handleUpdate} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="firstName" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">
                  First Name
                </Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Your first name"
                  className="bg-background/50 border-border/50 rounded-xl h-12 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">
                  Last Name
                </Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Your last name"
                  className="bg-background/50 border-border/50 rounded-xl h-12 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground ml-1">
                Email Address (Read-only)
              </Label>
              <div className="relative">
                <Input
                  id="email"
                  value={user.emailAddresses[0]?.emailAddress || ""}
                  readOnly
                  className="bg-muted/30 border-border/30 rounded-xl h-12 text-muted-foreground cursor-not-allowed pl-10"
                />
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50" />
              </div>
              <p className="text-[10px] text-muted-foreground/60 mt-1 ml-1 italic">
                Email cannot be changed here for security reasons.
              </p>
            </div>

            <div className="pt-4">
              <Button 
                type="submit" 
                className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md transition-all active:scale-[0.98] disabled:opacity-70"
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <>
                    <Loader2 size={18} className="animate-spin mr-2" />
                    Saving Changes...
                  </>
                ) : isSuccess ? (
                  <>
                    <CheckCircle size={18} className="mr-2" />
                    Saved Successfully
                  </>
                ) : (
                  <>
                    <Save size={18} className="mr-2" />
                    Save Sanctuary Details
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>

        <div className="mt-8 p-6 bg-primary/5 rounded-2xl border border-primary/10">
          <h3 className="text-sm font-semibold text-primary mb-1 uppercase tracking-wider">Mindfulness Note</h3>
          <p className="text-xs text-muted-foreground leading-relaxed italic">
            "Identity is a journey, not a destination. Allow yourself the grace to evolve as you walk through your sanctuary."
          </p>
        </div>
      </motion.div>
    </div>
  );
}
