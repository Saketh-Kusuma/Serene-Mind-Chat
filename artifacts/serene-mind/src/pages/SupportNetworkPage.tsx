import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import { 
  useListSupportContacts, 
  useAddSupportContact, 
  useDeleteSupportContact,
  useGetCrisisSettings,
  useUpdateCrisisSettings,
  getListSupportContactsQueryKey,
  getGetCrisisSettingsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  HeartHandshake, 
  Plus, 
  Phone, 
  Mail, 
  MapPin, 
  Stethoscope, 
  User, 
  ShieldAlert, 
  Trash2, 
  CheckCircle,
  Loader2,
  AlertTriangle,
  Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function SupportNetworkPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [location, setLocation] = useLocation();
  
  // Parse tab from URL search params
  const searchParams = new URLSearchParams(window.location.search);
  const activeTab = searchParams.get("tab") || "network";

  const handleTabChange = (value: string) => {
    setLocation(`/support-network?tab=${value}`);
  };

  const { data: contacts, isLoading: loadingContacts } = useListSupportContacts();
  const addContact = useAddSupportContact();
  const deleteContact = useDeleteSupportContact();
  
  const { data: settings, isLoading: loadingSettings } = useGetCrisisSettings();
  const updateSettings = useUpdateCrisisSettings();

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newContact, setNewContact] = useState({
    name: "",
    relationship: "",
    phone: "",
    email: "",
    type: "friend" as "friend" | "family" | "professional",
    specialization: "",
    location: "",
    isEmergency: false
  });

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addContact.mutateAsync({ data: newContact });
      queryClient.invalidateQueries({ queryKey: getListSupportContactsQueryKey() });
      setIsAddDialogOpen(false);
      setNewContact({
        name: "",
        relationship: "",
        phone: "",
        email: "",
        type: "friend",
        specialization: "",
        location: "",
        isEmergency: false
      });
      toast({ title: "Contact Added", description: `${newContact.name} has been added to your network.` });
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to add contact" });
    }
  };

  const handleDeleteContact = async (id: number) => {
    try {
      await deleteContact.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListSupportContactsQueryKey() });
      toast({ title: "Contact Removed" });
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to remove contact" });
    }
  };

  const handleUpdateSettings = async (updates: any) => {
    try {
      await updateSettings.mutateAsync({ data: updates });
      queryClient.invalidateQueries({ queryKey: getGetCrisisSettingsQueryKey() });
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to update settings" });
    }
  };

  const professionals = contacts?.filter(c => c.type === 'professional') || [];
  const family = contacts?.filter(c => c.type === 'family') || [];
  const friends = contacts?.filter(c => c.type === 'friend') || [];

  return (
    <div className="flex h-[100dvh] w-full bg-background overflow-hidden text-foreground">
      <Sidebar 
        activeConversationId={null} 
        onSelectConversation={() => setLocation("/chat")} 
      />
      
      <main className="flex-1 flex flex-col h-full bg-background/50 overflow-y-auto p-6 md:p-10 lg:p-12">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-6xl mx-auto w-full space-y-8"
        >
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-red-500/10 rounded-2xl text-red-500 mb-2 shadow-sm border border-red-500/5">
                <HeartHandshake size={24} strokeWidth={1.5} />
              </div>
              <h1 className="text-3xl font-bold tracking-tight">Support Network</h1>
              <p className="text-muted-foreground max-w-lg">
                Your safety is our priority. Manage your trusted professionals, family, and friends who can support you during difficult times.
              </p>
            </div>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 gap-2 h-11 rounded-xl px-6">
                  <Plus size={18} />
                  Add New Contact
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px] bg-card border-border/50">
                <form onSubmit={handleAddContact}>
                  <DialogHeader>
                    <DialogTitle>Add Support Contact</DialogTitle>
                    <DialogDescription>
                      Fill in the details for your trusted support person.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input id="name" value={newContact.name} onChange={e => setNewContact({...newContact, name: e.target.value})} required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="type">Category</Label>
                        <Select value={newContact.type} onValueChange={(v: any) => setNewContact({...newContact, type: v})}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="friend">Friend</SelectItem>
                            <SelectItem value="family">Family</SelectItem>
                            <SelectItem value="professional">Professional</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="relationship">Relationship</Label>
                        <Input id="relationship" value={newContact.relationship} onChange={e => setNewContact({...newContact, relationship: e.target.value})} placeholder="e.g. Brother, Therapist" required />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input id="phone" value={newContact.phone} onChange={e => setNewContact({...newContact, phone: e.target.value})} required />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="email">Email (Optional)</Label>
                        <Input id="email" type="email" value={newContact.email} onChange={e => setNewContact({...newContact, email: e.target.value})} />
                      </div>
                    </div>
                    {newContact.type === 'professional' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="specialization">Specialization</Label>
                          <Input id="specialization" value={newContact.specialization} onChange={e => setNewContact({...newContact, specialization: e.target.value})} placeholder="e.g. Psychologist" />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="location">Location</Label>
                          <Input id="location" value={newContact.location} onChange={e => setNewContact({...newContact, location: e.target.value})} placeholder="Clinic name/City" />
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-2">
                      <Switch 
                        id="isEmergency" 
                        checked={newContact.isEmergency} 
                        onCheckedChange={checked => setNewContact({...newContact, isEmergency: checked})} 
                      />
                      <Label htmlFor="isEmergency" className="text-sm font-medium">Mark as Emergency Contact</Label>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={addContact.isPending}>
                      {addContact.isPending ? <Loader2 className="animate-spin" /> : "Save Contact"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Main Tabs */}
          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="bg-muted/50 p-1 rounded-xl mb-8">
              <TabsTrigger value="network" className="rounded-lg px-6">Support Network</TabsTrigger>
              <TabsTrigger value="helplines" className="rounded-lg px-6">Crisis Helplines</TabsTrigger>
              <TabsTrigger value="settings" className="rounded-lg px-6">Safety & Alerts</TabsTrigger>
            </TabsList>

            <TabsContent value="network" className="space-y-10 focus-visible:outline-none">
              {loadingContacts ? (
                <div className="flex justify-center py-20">
                  <Loader2 className="animate-spin w-8 h-8 text-primary/50" />
                </div>
              ) : (
                <>
                  {/* Professionals */}
                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Stethoscope size={20} className="text-primary" />
                      <h2 className="text-xl font-semibold">Professional Support</h2>
                    </div>
                    {professionals.length === 0 ? (
                      <Card className="border-dashed bg-transparent">
                        <CardContent className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                          <Stethoscope size={40} className="mb-4 opacity-20" />
                          <p>No medical professionals listed yet.</p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {professionals.map(contact => (
                          <ContactCard key={contact.id} contact={contact} onDelete={() => handleDeleteContact(contact.id)} />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Family & Friends */}
                  <section className="space-y-4">
                    <div className="flex items-center gap-2">
                      <User size={20} className="text-primary" />
                      <h2 className="text-xl font-semibold">Family & Friends</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[...family, ...friends].length === 0 ? (
                        <div className="col-span-full">
                          <Card className="border-dashed bg-transparent">
                            <CardContent className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                              <User size={40} className="mb-4 opacity-20" />
                              <p>Start building your personal safety network.</p>
                            </CardContent>
                          </Card>
                        </div>
                      ) : (
                        [...family, ...friends].map(contact => (
                          <ContactCard key={contact.id} contact={contact} onDelete={() => handleDeleteContact(contact.id)} />
                        ))
                      )}
                    </div>
                  </section>
                </>
              )}
            </TabsContent>

            <TabsContent value="helplines" className="space-y-8 focus-visible:outline-none">
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="bg-red-500/5 border-red-500/10">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-red-600">
                      <ShieldAlert size={20} />
                      Immediate Emergency
                    </CardTitle>
                    <CardDescription>Call if you are in immediate danger.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-background rounded-2xl border border-red-500/20 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-bold">911</div>
                        <div>
                          <p className="font-semibold">Local Emergency Services</p>
                          <p className="text-xs text-muted-foreground">Global Standard</p>
                        </div>
                      </div>
                      <Button size="icon" variant="outline" className="rounded-xl border-red-200 hover:bg-red-50 text-red-600">
                        <Phone size={18} />
                      </Button>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-background rounded-2xl border border-red-500/20 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 font-bold">988</div>
                        <div>
                          <p className="font-semibold">Crisis & Suicide Lifeline</p>
                          <p className="text-xs text-muted-foreground">National (USA/Canada)</p>
                        </div>
                      </div>
                      <Button size="icon" variant="outline" className="rounded-xl border-red-200 hover:bg-red-50 text-red-600">
                        <Phone size={18} />
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>International Resources</CardTitle>
                    <CardDescription>Support lines for various countries.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { name: "UK: Samaritans", num: "116 123" },
                      { name: "India: AASRA", num: "91-9820466726" },
                      { name: "Australia: Lifeline", num: "13 11 14" },
                      { name: "EU: Mental Health", num: "116 111" },
                    ].map(res => (
                      <div key={res.name} className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-xl transition-colors">
                        <span className="text-sm font-medium">{res.name}</span>
                        <Badge variant="secondary" className="font-mono">{res.num}</Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </section>
            </TabsContent>

            <TabsContent value="settings" className="space-y-8 focus-visible:outline-none">
              <div className="max-w-2xl">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldAlert size={20} className="text-primary" />
                      Crisis Intervention Settings
                    </CardTitle>
                    <CardDescription>Configure how Serene Mind responds during a crisis.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-8 py-6">
                    {loadingSettings ? (
                      <div className="flex justify-center py-10"><Loader2 className="animate-spin" /></div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <Label className="text-base font-semibold">Enable Emergency Alerts</Label>
                            <p className="text-sm text-muted-foreground">Allow the AI to suggest emergency contacts if a crisis is detected.</p>
                          </div>
                          <Switch 
                            checked={settings?.alertsEnabled} 
                            onCheckedChange={checked => handleUpdateSettings({ alertsEnabled: checked })} 
                          />
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <Label className="text-base font-semibold">Alert Sensitivity</Label>
                            <Badge variant="outline">{settings?.alertSensitivity}/5</Badge>
                          </div>
                          <Slider 
                            value={[settings?.alertSensitivity || 3]} 
                            max={5} 
                            min={1} 
                            step={1} 
                            onValueChange={val => handleUpdateSettings({ alertSensitivity: val[0] })}
                          />
                          <p className="text-xs text-muted-foreground">1: Conservative, 5: Proactive. Higher sensitivity detects subtle signs of distress.</p>
                        </div>

                        <div className="flex items-center justify-between border-t pt-6">
                          <div className="space-y-0.5">
                            <Label className="text-base font-semibold">Silent SOS Mode</Label>
                            <p className="text-sm text-muted-foreground">Trigger alerts discretely without intrusive popups.</p>
                          </div>
                          <Switch 
                            checked={settings?.silentSos} 
                            onCheckedChange={checked => handleUpdateSettings({ silentSos: checked })} 
                          />
                        </div>

                        <div className="flex items-center justify-between border-t pt-6">
                          <div className="space-y-0.5">
                            <Label className="text-base font-semibold">Auto-Alert on Inactivity</Label>
                            <p className="text-sm text-muted-foreground">Notify contacts if you haven't checked in during a crisis window.</p>
                          </div>
                          <Switch 
                            checked={settings?.autoAlertInactivity} 
                            onCheckedChange={checked => handleUpdateSettings({ autoAlertInactivity: checked })} 
                          />
                        </div>

                        <div className="flex items-center justify-between border-t pt-6">
                          <div className="space-y-0.5">
                            <Label className="text-base font-semibold">Live Location Sharing</Label>
                            <p className="text-sm text-muted-foreground">Include your current coordinates in emergency alerts.</p>
                          </div>
                          <Switch 
                            checked={settings?.locationSharing} 
                            onCheckedChange={checked => handleUpdateSettings({ locationSharing: checked })} 
                          />
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </main>
    </div>
  );
}

function ContactCard({ contact, onDelete }: { contact: any, onDelete: () => void }) {
  return (
    <Card className="overflow-hidden group hover:shadow-md transition-all duration-300 border-border/50 bg-card/50 backdrop-blur-sm rounded-2xl">
      <CardHeader className="pb-4">
        <div className="flex justify-between items-start">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-sm border border-primary/5">
            {contact.type === 'professional' ? <Stethoscope size={24} strokeWidth={1.5} /> : <User size={24} strokeWidth={1.5} />}
          </div>
          <div className="flex gap-2">
            {contact.isEmergency && (
              <Badge variant="destructive" className="rounded-lg px-2 text-[10px] uppercase font-bold tracking-tight">SOS</Badge>
            )}
            <button 
              onClick={onDelete}
              className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-xl transition-all opacity-0 group-hover:opacity-100"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
        <div className="mt-4">
          <CardTitle className="text-lg leading-tight">{contact.name}</CardTitle>
          <CardDescription className="flex items-center gap-1.5 mt-1 font-medium text-primary/70 italic">
            {contact.relationship}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pb-6">
        {contact.specialization && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline" className="font-normal border-primary/20 bg-primary/5">{contact.specialization}</Badge>
          </div>
        )}
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-sm text-foreground/80">
            <div className="p-1.5 bg-muted rounded-lg"><Phone size={14} /></div>
            <span className="font-mono">{contact.phone}</span>
          </div>
          {contact.email && (
            <div className="flex items-center gap-3 text-sm text-foreground/80">
              <div className="p-1.5 bg-muted rounded-lg"><Mail size={14} /></div>
              <span className="truncate">{contact.email}</span>
            </div>
          )}
          {contact.location && (
            <div className="flex items-center gap-3 text-sm text-foreground/80">
              <div className="p-1.5 bg-muted rounded-lg"><MapPin size={14} /></div>
              <span>{contact.location}</span>
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="pt-0 border-t border-border/10 bg-muted/20 flex gap-2 p-3">
        <Button size="sm" variant="ghost" className="flex-1 rounded-xl h-10 gap-2 hover:bg-primary hover:text-primary-foreground transition-all">
          <Phone size={14} /> Call
        </Button>
        <Button size="sm" variant="ghost" className="flex-1 rounded-xl h-10 gap-2 hover:bg-primary hover:text-primary-foreground transition-all">
          <Mail size={14} /> Email
        </Button>
      </CardFooter>
    </Card>
  );
}
