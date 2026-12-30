
import { Card, CardHeader, CardContent, CardFooter, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import { ArrowUpRight } from "lucide-react"

interface DashboardCardProps {
  title: string
  value: string
  icon: ReactNode
  footer: ReactNode
  className?: string
  iconClassName?: string
  valueClassName?: string
}
export function DashBoardCard({
  title,
  value,
  icon,
  footer,
  className,
  iconClassName,
  valueClassName,
}: DashboardCardProps) {
  return (
    <Card
      className={cn(
        "bg-card border border-border p-6 rounded-xl shadow-xs relative overflow-hidden group hover:border-hover transition",
        className
      )}
    >
      <CardHeader className="flex flex-row justify-between items-start space-y-0" >
        <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          {title}
        </CardTitle>

        <span className={cn("p-2.5 rounded-lg border border-border ", iconClassName)}>
          {icon}
        </span>
      </CardHeader>

      <CardContent className="pb-2">
        <span className={cn("text-3xl font-black text-card-foreground", valueClassName)}>{value}</span>
      </CardContent>


      <CardFooter className="pt-3  font-semibold text-g-forest-hover text-xs">
        <ArrowUpRight className="w-3.5 h-3.5 mr-1 " />
        {footer}
      </CardFooter>
    </Card>
  )
}