import { AppLayout } from "@/components/layout/AppLayout";
import {
  useAdminListOffers,
  useAdminCreateOffer,
  useAdminDeleteOffer,
  type CreateOfferRequest,
} from "@workspace/api-client-react";
import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

type OfferCategory = "games" | "apps" | "surveys" | "tasks" | "shopping" | "videos";
type OfferDifficulty = "easy" | "medium" | "hard";

interface OfferFormData extends Omit<CreateOfferRequest, "payout"> {
  category: OfferCategory;
  difficulty: OfferDifficulty;
  imageUrl: string;
  payout: number;
}

const CATEGORIES: OfferCategory[] = ["games", "apps", "surveys", "tasks", "shopping", "videos"];

export default function AdminOffers() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useAdminListOffers({ limit: 100 });
  const createOffer = useAdminCreateOffer();
  const deleteOffer = useAdminDeleteOffer();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState<OfferFormData>({
    title: "",
    description: "",
    category: "games",
    payout: 1.00,
    offerUrl: "",
    imageUrl: "",
    difficulty: "medium",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createOffer.mutateAsync({ data: formData });
    setIsCreateOpen(false);
    setFormData({ title: "", description: "", category: "games", payout: 1.00, offerUrl: "", imageUrl: "", difficulty: "medium" });
    queryClient.invalidateQueries({ queryKey: ["/api/admin/offers"] });
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this offer?")) {
      await deleteOffer.mutateAsync({ offerId: id });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/offers"] });
    }
  };

  return (
    <AppLayout requireAdmin>
      <div className="space-y-8 pb-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-display font-bold mb-2">Manage Offers</h1>
            <p className="text-muted-foreground">Create, edit, and remove offers from the platform.</p>
          </div>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-semibold rounded-xl hover:shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all"
          >
            <Plus className="w-5 h-5" /> Add Offer
          </button>
        </div>

        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
            <div className="bg-card w-full max-w-lg rounded-3xl border border-border shadow-2xl flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between p-6 border-b border-border">
                <h2 className="text-xl font-display font-bold">Create New Offer</h2>
                <button onClick={() => setIsCreateOpen(false)} className="p-2 hover:bg-secondary rounded-full text-muted-foreground">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto">
                <form id="offerForm" onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Title</label>
                    <input required value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className="w-full mt-1 bg-background border border-border rounded-lg p-3 text-sm focus:border-primary focus:outline-none" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Description</label>
                    <textarea required value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full mt-1 bg-background border border-border rounded-lg p-3 text-sm focus:border-primary focus:outline-none" rows={3} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Category</label>
                      <select
                        value={formData.category}
                        onChange={e => setFormData({ ...formData, category: e.target.value as OfferCategory })}
                        className="w-full mt-1 bg-background border border-border rounded-lg p-3 text-sm focus:border-primary focus:outline-none"
                      >
                        {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Payout ($)</label>
                      <input type="number" step="0.01" min="0.01" required value={formData.payout} onChange={e => setFormData({ ...formData, payout: parseFloat(e.target.value) })} className="w-full mt-1 bg-background border border-border rounded-lg p-3 text-sm focus:border-primary focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Offer Tracking URL</label>
                    <input required type="url" value={formData.offerUrl} onChange={e => setFormData({ ...formData, offerUrl: e.target.value })} className="w-full mt-1 bg-background border border-border rounded-lg p-3 text-sm focus:border-primary focus:outline-none" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Image URL (Optional)</label>
                    <input type="url" value={formData.imageUrl} onChange={e => setFormData({ ...formData, imageUrl: e.target.value })} className="w-full mt-1 bg-background border border-border rounded-lg p-3 text-sm focus:border-primary focus:outline-none" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Difficulty</label>
                    <select
                      value={formData.difficulty}
                      onChange={e => setFormData({ ...formData, difficulty: e.target.value as OfferDifficulty })}
                      className="w-full mt-1 bg-background border border-border rounded-lg p-3 text-sm focus:border-primary focus:outline-none"
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                    </select>
                  </div>
                </form>
              </div>
              <div className="p-6 border-t border-border flex justify-end gap-3">
                <button onClick={() => setIsCreateOpen(false)} className="px-4 py-2 font-medium bg-secondary rounded-lg">Cancel</button>
                <button type="submit" form="offerForm" disabled={createOffer.isPending} className="px-4 py-2 font-medium bg-primary text-primary-foreground rounded-lg disabled:opacity-50">
                  {createOffer.isPending ? "Creating..." : "Create Offer"}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-card rounded-3xl border border-border overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/50 border-b border-border">
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">ID</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Offer Info</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Category</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Payout</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">Loading...</td></tr>
                ) : data?.items.map(offer => (
                  <tr key={offer.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-muted-foreground">#{offer.id}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-secondary overflow-hidden shrink-0 border border-border">
                          {offer.imageUrl && <img src={offer.imageUrl} alt="" className="w-full h-full object-cover" />}
                        </div>
                        <div>
                          <p className="font-bold text-foreground text-sm line-clamp-1">{offer.title}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1 max-w-[200px]">{offer.offerUrl}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm capitalize">{offer.category}</td>
                    <td className="px-6 py-4 font-bold text-primary">${offer.payout.toFixed(2)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${offer.isActive ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                        {offer.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => handleDelete(offer.id)} className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
