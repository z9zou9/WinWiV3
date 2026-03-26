import { Offer, useTrackOfferClick } from "@workspace/api-client-react";
import { Gamepad2, Smartphone, ClipboardList, MonitorPlay, ShoppingCart, Target, ArrowRight } from "lucide-react";

interface OfferCardProps {
  offer: Offer;
}

export function OfferCard({ offer }: OfferCardProps) {
  const trackClick = useTrackOfferClick();

  const handleStartOffer = async () => {
    try {
      const result = await trackClick.mutateAsync({ offerId: offer.id });
      // Open the tracking URL in a new tab
      window.open(result.trackingUrl, '_blank');
    } catch (error) {
      console.error("Failed to track click", error);
      // Fallback to direct URL if tracking fails but we still want them to go
      window.open(offer.offerUrl, '_blank');
    }
  };

  const CategoryIcon = {
    games: Gamepad2,
    apps: Smartphone,
    surveys: ClipboardList,
    videos: MonitorPlay,
    tasks: Target,
    shopping: ShoppingCart
  }[offer.category] || Target;

  return (
    <div className="group relative flex flex-col bg-card rounded-3xl p-5 border border-border hover:border-primary/50 shadow-lg shadow-black/20 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 hover:-translate-y-1 overflow-hidden">
      {/* Shine effect on hover */}
      <div className="absolute inset-0 bg-gradient-to-tr from-primary/0 via-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
      
      <div className="flex items-start gap-4 mb-4 relative z-10">
        <div className="w-16 h-16 rounded-2xl bg-secondary flex-shrink-0 flex items-center justify-center overflow-hidden border border-border shadow-inner">
          {offer.imageUrl ? (
            <img src={offer.imageUrl} alt={offer.title} className="w-full h-full object-cover" />
          ) : (
            <CategoryIcon className="w-8 h-8 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display font-bold text-lg leading-tight truncate text-foreground group-hover:text-primary transition-colors">
            {offer.title}
          </h3>
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
            {offer.description}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-5 relative z-10">
        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground uppercase tracking-wider">
          {offer.category}
        </span>
        {offer.difficulty && (
          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium uppercase tracking-wider
            ${offer.difficulty === 'easy' ? 'bg-emerald-500/10 text-emerald-400' : 
              offer.difficulty === 'medium' ? 'bg-yellow-500/10 text-yellow-400' : 
              'bg-red-500/10 text-red-400'}`}>
            {offer.difficulty}
          </span>
        )}
      </div>

      <div className="mt-auto pt-4 border-t border-border/50 flex items-center justify-between relative z-10">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Reward</span>
          <span className="text-xl font-bold text-primary">${offer.payout.toFixed(2)}</span>
        </div>
        
        <button 
          onClick={handleStartOffer}
          disabled={trackClick.isPending}
          className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground hover:shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all group/btn"
        >
          {trackClick.isPending ? (
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <ArrowRight className="w-6 h-6 group-hover/btn:translate-x-0.5 transition-transform" />
          )}
        </button>
      </div>
    </div>
  );
}
