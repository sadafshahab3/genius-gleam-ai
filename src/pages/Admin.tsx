import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface KnowledgeBaseItem {
  id: string;
  title: string;
  content: string;
  category: string | null;
  source_file: string | null;
  created_at: string;
}

const Admin = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeBaseItem[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    checkAdminAndFetch();
  }, []);

  const checkAdminAndFetch = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
        return;
      }

      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .single();

      if (roleData?.role !== "admin") {
        toast.error("Access denied. Admin privileges required.");
        navigate("/");
        return;
      }

      setIsAdmin(true);
      await fetchKnowledgeBase();
    } catch (error) {
      console.error("Admin check error:", error);
      navigate("/");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchKnowledgeBase = async () => {
    try {
      const { data, error } = await supabase
        .from("knowledge_base")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setKnowledgeBase(data || []);
    } catch (error) {
      console.error("Failed to fetch knowledge base:", error);
      toast.error("Failed to load knowledge base");
    }
  };

  const addKnowledgeItem = async () => {
    if (!newTitle.trim() || !newContent.trim()) {
      toast.error("Title and content are required");
      return;
    }

    try {
      const { error } = await supabase.from("knowledge_base").insert({
        title: newTitle.trim(),
        content: newContent.trim(),
        category: newCategory.trim() || null,
      });

      if (error) throw error;

      toast.success("Knowledge base item added");
      setNewTitle("");
      setNewContent("");
      setNewCategory("");
      await fetchKnowledgeBase();
    } catch (error) {
      console.error("Failed to add knowledge item:", error);
      toast.error("Failed to add knowledge base item");
    }
  };

  const deleteKnowledgeItem = async (id: string) => {
    try {
      const { error } = await supabase
        .from("knowledge_base")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast.success("Knowledge base item deleted");
      await fetchKnowledgeBase();
    } catch (error) {
      console.error("Failed to delete knowledge item:", error);
      toast.error("Failed to delete knowledge base item");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-6">
      <div className="container mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <Button variant="outline" onClick={() => navigate("/")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Chat
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Add Knowledge Base Item */}
          <Card>
            <CardHeader>
              <CardTitle>Add Knowledge Base Item</CardTitle>
              <CardDescription>
                Add troubleshooting guides and documentation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., PLC Connection Troubleshooting"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="e.g., PLC, Camera, Defects"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Step-by-step troubleshooting guide..."
                  className="min-h-[200px]"
                />
              </div>

              <Button onClick={addKnowledgeItem} className="w-full">
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Button>
            </CardContent>
          </Card>

          {/* Knowledge Base List */}
          <Card>
            <CardHeader>
              <CardTitle>Knowledge Base ({knowledgeBase.length})</CardTitle>
              <CardDescription>
                Manage existing troubleshooting guides
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px] pr-4">
                {knowledgeBase.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    No knowledge base items yet
                  </p>
                ) : (
                  <div className="space-y-4">
                    {knowledgeBase.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 border border-border rounded-lg space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground truncate">
                              {item.title}
                            </h3>
                            {item.category && (
                              <p className="text-xs text-muted-foreground">
                                Category: {item.category}
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteKnowledgeItem(item.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-3">
                          {item.content}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Added: {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Admin;
