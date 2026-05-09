import { useLocation } from "wouter";
import { Leaf, Heart, Shield, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function Landing() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="flex items-center justify-between px-8 py-5 border-b border-border/30">
        <div 
          className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
          onClick={() => setLocation("/")}
          data-testid="logo-link"
        >
          <div className="bg-primary/15 p-2 rounded-full text-primary">
            <Leaf size={22} strokeWidth={1.5} />
          </div>
          <span className="font-semibold text-lg tracking-tight text-foreground">Serene Mind</span>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => setLocation("/sign-in")}
            data-testid="button-sign-in"
          >
            Sign in
          </Button>
          <Button
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={() => setLocation("/sign-up")}
            data-testid="button-sign-up"
          >
            Get started
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-2xl"
        >
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center text-primary mx-auto mb-8">
            <Leaf size={40} strokeWidth={1.2} />
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-foreground leading-tight mb-5">
            A quiet space for your{" "}
            <span className="text-primary">inner world</span>
          </h1>

          <p className="text-lg text-muted-foreground leading-relaxed mb-10 max-w-lg mx-auto">
            Serene Mind is a compassionate AI companion for emotional wellness. Share
            your thoughts, untangle your feelings, and feel heard — without judgment.
          </p>

          <Button
            size="lg"
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-10 h-12 text-base shadow-sm"
            onClick={() => setLocation("/sign-up")}
            data-testid="button-start"
          >
            Begin your sanctuary
          </Button>

          <p className="text-xs text-muted-foreground mt-4">
            Serene Mind is not a licensed therapist. If you are in crisis, please contact a mental health professional.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: "easeOut" }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-3xl w-full"
        >
          {[
            {
              icon: <MessageCircle size={22} strokeWidth={1.5} />,
              title: "Empathetic conversations",
              desc: "Responds with warmth and reflective listening — not clinical coldness.",
            },
            {
              icon: <Shield size={22} strokeWidth={1.5} />,
              title: "Your history, private",
              desc: "Each conversation is tied to your account. Your sanctuary belongs to you.",
            },
            {
              icon: <Heart size={22} strokeWidth={1.5} />,
              title: "Crisis-aware support",
              desc: "Gently surfaces professional resources when you might need them most.",
            },
          ].map((card) => (
            <div
              key={card.title}
              className="bg-card rounded-2xl border border-border/50 p-6 text-left shadow-sm"
            >
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-4">
                {card.icon}
              </div>
              <h3 className="font-semibold text-foreground mb-2">{card.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}
