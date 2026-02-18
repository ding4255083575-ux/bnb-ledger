import { useState } from "react";
import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { useStats } from "@/hooks/use-stats";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  DollarSign, CreditCard, Wallet, Landmark, TrendingUp, TrendingDown 
} from "lucide-react";
import { format } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "@/lib/i18n";

export default function Dashboard() {
  const { language } = useAuth();
  const t = useTranslation(language);
  const [range, setRange] = useState("thisMonth");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  
  const getDateRange = () => {
    const now = new Date();
    const start = new Date();
    const end = new Date();
    
    if (range === "thisMonth") {
      start.setDate(1);
    } else if (range === "lastMonth") {
      start.setMonth(start.getMonth() - 1);
      start.setDate(1);
      end.setDate(0);
    } else if (range === "thisYear") {
      start.setMonth(0, 1);
    } else if (range === "allTime") {
      return {};
    } else if (range === "custom" && customFrom && customTo) {
      return { from: customFrom, to: customTo };
    }
    
    return {
      from: format(start, "yyyy-MM-dd"),
      to: format(end, "yyyy-MM-dd"),
    };
  };
  
  const { data: stats, isLoading } = useStats(getDateRange());

  const incomeByCurrencyData = stats ? [
    { name: 'USD', value: stats.incomeByCurrency.USD || 0 },
    { name: 'CRC', value: stats.incomeByCurrency.CRC || 0 },
  ] : [];

  const COLORS = ['#10B981', '#F59E0B', '#3B82F6', '#EF4444'];

  return (
    <Layout>
      <PageHeader title={t("dashboard.title")}>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={range} onValueChange={setRange}>
            <SelectTrigger className="w-[160px]" data-testid="select-date-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="thisMonth">{t("dashboard.thisMonth")}</SelectItem>
              <SelectItem value="lastMonth">{t("dashboard.lastMonth")}</SelectItem>
              <SelectItem value="thisYear">{t("dashboard.thisYear")}</SelectItem>
              <SelectItem value="allTime">{t("dashboard.allTime")}</SelectItem>
              <SelectItem value="custom">{t("dashboard.dateRange")}</SelectItem>
            </SelectContent>
          </Select>
          {range === "custom" && (
            <>
              <Input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="w-[150px]"
                data-testid="input-date-from"
              />
              <Input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="w-[150px]"
                data-testid="input-date-to"
              />
            </>
          )}
        </div>
      </PageHeader>

      {isLoading ? (
        <DashboardSkeleton />
      ) : stats ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title={t("dashboard.income")}
              value={`$${stats.incomeByCurrency.USD.toLocaleString()}`}
              subValue={`₡${stats.incomeByCurrency.CRC.toLocaleString()}`}
              icon={TrendingUp}
              className="border-green-100 dark:border-green-900"
            />
            <StatCard
              title={t("dashboard.expenses")}
              value={`$${stats.expensesByCurrency.USD.toLocaleString()}`}
              subValue={`₡${stats.expensesByCurrency.CRC.toLocaleString()}`}
              icon={TrendingDown}
              className="border-red-100 dark:border-red-900"
            />
            <StatCard
              title={t("dashboard.netProfit")}
              value={`$${stats.netProfitByCurrency.USD.toLocaleString()}`}
              subValue={`₡${stats.netProfitByCurrency.CRC.toLocaleString()}`}
              icon={DollarSign}
            />
            <StatCard
              title={t("dashboard.usdEquivalent")}
              value={`$${Math.round(stats.usdEquivalentTotal).toLocaleString()}`}
              variant="primary"
              icon={Wallet}
            />
          </div>

          <div>
            <h2 className="text-xl font-display font-semibold mb-4 text-foreground/80" data-testid="text-balances-title">{t("dashboard.balances")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.balances.map((balance) => (
                <div key={balance.paymentMethod} className="bg-white dark:bg-card p-5 rounded-xl border border-border/60 shadow-sm flex flex-col justify-between" data-testid={`card-balance-${balance.paymentMethod}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="p-2 bg-secondary rounded-lg text-primary">
                      {getPaymentIcon(balance.paymentMethod)}
                    </div>
                    <span className="font-semibold">{balance.paymentMethod}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">USD</span>
                      <span className="font-medium">${balance.usdAmount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">CRC</span>
                      <span className="font-medium">₡{balance.crcAmount.toLocaleString()}</span>
                    </div>
                    <div className="border-t border-dashed border-border mt-2 pt-2 flex justify-between gap-2 font-bold text-primary">
                      <span>{t("dashboard.totalUsdEquiv")}</span>
                      <span>${Math.round(balance.usdEquivalent).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-card p-6 rounded-2xl border border-border/50 shadow-sm">
              <h3 className="text-lg font-semibold mb-6">{t("dashboard.income")} (USD vs CRC)</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={incomeByCurrencyData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                      {incomeByCurrencyData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => Number(value).toLocaleString()} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-card p-6 rounded-2xl border border-border/50 shadow-sm">
              <h3 className="text-lg font-semibold mb-6">{t("dashboard.balances")}</h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.balances} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <XAxis dataKey="paymentMethod" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} />
                    <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="usdEquivalent" fill="#047857" radius={[6, 6, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </Layout>
  );
}

function getPaymentIcon(method: string) {
  switch (method) {
    case 'Cash': return <DollarSign className="w-4 h-4" />;
    case 'CreditCard': return <CreditCard className="w-4 h-4" />;
    case 'PayPal': return <Wallet className="w-4 h-4" />;
    case 'SINPE': return <Landmark className="w-4 h-4" />;
    default: return <DollarSign className="w-4 h-4" />;
  }
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (<Skeleton key={i} className="h-32 rounded-2xl" />))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (<Skeleton key={i} className="h-40 rounded-xl" />))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <Skeleton className="h-[350px] rounded-2xl" />
        <Skeleton className="h-[350px] rounded-2xl" />
      </div>
    </div>
  );
}
