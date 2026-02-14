import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon?: LucideIcon;
  trend?: "up" | "down" | "neutral";
  className?: string;
  variant?: "default" | "primary" | "secondary";
}

export function StatCard({ 
  title, 
  value, 
  subValue, 
  icon: Icon, 
  variant = "default",
  className 
}: StatCardProps) {
  return (
    <div className={cn(
      "relative overflow-hidden rounded-2xl p-6 transition-all duration-300",
      variant === "default" && "bg-white border border-border shadow-sm hover:shadow-md",
      variant === "primary" && "bg-primary text-primary-foreground shadow-lg shadow-primary/25",
      variant === "secondary" && "bg-secondary text-secondary-foreground border border-border/50",
      className
    )}>
      <div className="relative z-10 flex justify-between items-start">
        <div>
          <p className={cn(
            "text-sm font-medium mb-1",
            variant === "primary" ? "text-primary-foreground/80" : "text-muted-foreground"
          )}>
            {title}
          </p>
          <h3 className={cn(
            "text-2xl font-bold font-display tracking-tight",
             variant === "primary" ? "text-primary-foreground" : "text-foreground"
          )}>
            {value}
          </h3>
          {subValue && (
            <p className={cn(
              "text-sm mt-1",
              variant === "primary" ? "text-primary-foreground/70" : "text-muted-foreground"
            )}>
              {subValue}
            </p>
          )}
        </div>
        {Icon && (
          <div className={cn(
            "p-2 rounded-lg",
            variant === "primary" ? "bg-white/20" : "bg-secondary"
          )}>
            <Icon className={cn(
              "w-5 h-5",
              variant === "primary" ? "text-white" : "text-primary"
            )} />
          </div>
        )}
      </div>
      
      {/* Decorative gradient for primary cards */}
      {variant === "primary" && (
        <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
      )}
    </div>
  );
}
