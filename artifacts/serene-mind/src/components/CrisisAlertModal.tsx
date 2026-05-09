import React from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { HeartHandshake, Phone, ShieldAlert, Users, X } from "lucide-react";
import { useSendEmergencyAlert } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

interface CrisisAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  detectedText?: string;
}

export default function CrisisAlertModal({ isOpen, onClose, detectedText }: CrisisAlertModalProps) {
  const { toast } = useToast();
  const sendAlert = useSendEmergencyAlert();

  const handleNotifyContacts = async () => {
    try {
      const result = await sendAlert.mutateAsync();
      toast({
        title: "Alert Sent",
        description: `Your emergency contacts (${result.contactCount}) have been notified. Help is on the way.`,
      });
      onClose();
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Alert Failed",
        description: "We couldn't notify your contacts. Please call emergency services directly.",
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-red-50 border-red-200 shadow-2xl">
        <DialogHeader className="space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-red-600 animate-pulse">
              <ShieldAlert size={32} />
            </div>
          </div>
          <DialogTitle className="text-2xl font-bold text-center text-red-900">
            Safety Sanctuary Activated
          </DialogTitle>
          <DialogDescription className="text-center text-red-800 text-base leading-relaxed">
            It sounds like you're going through a very difficult moment. We're here to help you get the support you need immediately.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-6">
          <Button 
            className="w-full bg-red-600 hover:bg-red-700 text-white h-14 rounded-2xl gap-3 text-lg font-bold shadow-md"
            onClick={() => window.open("tel:988", "_self")}
          >
            <Phone size={24} />
            Call Crisis Lifeline (988)
          </Button>

          <Button 
            variant="outline" 
            className="w-full border-red-300 text-red-900 hover:bg-red-100 h-14 rounded-2xl gap-3 text-lg font-semibold"
            onClick={handleNotifyContacts}
            disabled={sendAlert.isPending}
          >
            <Users size={24} />
            {sendAlert.isPending ? "Sending Alerts..." : "Notify Emergency Contacts"}
          </Button>
          
          <Button 
            variant="ghost" 
            className="w-full text-red-700 hover:bg-red-100/50 h-12 rounded-xl"
            onClick={onClose}
          >
            I'm feeling safe now
          </Button>
        </div>

        <div className="bg-white/50 p-4 rounded-2xl border border-red-100">
          <p className="text-xs text-red-900/70 text-center italic">
            "Your life has immense value. Please allow someone to walk beside you through this shadow."
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
