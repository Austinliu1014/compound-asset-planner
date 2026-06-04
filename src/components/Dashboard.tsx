import { AlertTriangle, CircleDollarSign, Target, TrendingUp, Wallet } from "lucide-react";
import { InvestmentSummary, PlannerConfig, TargetAnalysis } from "../types";
import { formatCurrency, formatPercent } from "../utils/compound";

interface DashboardProps {
  config: PlannerConfig;
  retirementYears: number;
  focusYears: number;
  retirementSummary: InvestmentSummary;
  focusSummary: InvestmentSummary;
  targetAnalysis: TargetAnalysis;
}

function MetricCard({
  label,
  value,
  helper,
  accent,
}: {
  label: string;
  value: string;
  helper?: string;
  accent: "teal" | "blue" | "amber" | "rose";
}) {
  const accentClass = {
    teal: "border-teal-200 bg-teal-50 text-teal-800",
    blue: "border-blue-200 bg-blue-50 text-blue-800",
    amber: "border-amber-200 bg-amber-50 text-amber-800",
    rose: "border-rose-200 bg-rose-50 text-rose-800",
  }[accent];

  return (
    <div className="metric-card">
      <div className={`inline-flex rounded-md border px-2 py-1 text-xs font-bold ${accentClass}`}>
        {label}
      </div>
      <p className="mt-3 text-2xl font-black text-slate-950">{value}</p>
      {helper ? <p className="mt-1 text-xs font-medium text-slate-500">{helper}</p> : null}
    </div>
  );
}

export default function Dashboard({
  config,
  retirementYears,
  focusYears,
  retirementSummary,
  focusSummary,
  targetAnalysis,
}: DashboardProps) {
  const targetReached = targetAnalysis.gap <= 0;

  return (
    <section className="space-y-4">
      <div className="panel overflow-hidden p-0">
        <div className="dashboard-strip">
          <div>
            <p className="text-sm font-semibold text-slate-500">当前年龄</p>
            <p className="mt-1 text-3xl font-black text-slate-950">{config.currentAge} 岁</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-500">距离退休</p>
            <p className="mt-1 text-3xl font-black text-slate-950">{retirementYears} 年</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-500">当前本金</p>
            <p className="mt-1 text-3xl font-black text-slate-950">
              {formatCurrency(config.initialAmount)}
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-500">每月投入</p>
            <p className="mt-1 text-3xl font-black text-slate-950">
              {formatCurrency(config.monthlyContribution)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="退休时预计资产"
          value={formatCurrency(retirementSummary.finalAmount)}
          helper={`${config.retirementAge} 岁，${retirementYears} 年后`}
          accent="teal"
        />
        <MetricCard
          label="累计投入本金"
          value={formatCurrency(retirementSummary.cumulativePrincipal)}
          helper="含初始金额、定投和追加投入"
          accent="blue"
        />
        <MetricCard
          label="复利收益"
          value={formatCurrency(retirementSummary.cumulativeEarnings)}
          helper={`收益占比 ${formatPercent(retirementSummary.earningsRatio)}`}
          accent="amber"
        />
        <MetricCard
          label="今日购买力"
          value={formatCurrency(retirementSummary.todayValue)}
          helper={`按 ${formatPercent(config.inflationRate)} 通胀折算`}
          accent="rose"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="panel flex items-center gap-4">
          <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-md bg-slate-950 text-white sm:flex">
            <TrendingUp size={26} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-500">当前投资周期</p>
            <p className="mt-1 text-2xl font-black text-slate-950">
              {focusYears} 年后预计 {formatCurrency(focusSummary.finalAmount)}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              年均增长额 {formatCurrency(focusSummary.annualAverageGrowth)}
            </p>
          </div>
        </div>

        <div className="panel flex items-center gap-4">
          <div
            className={`hidden h-14 w-14 shrink-0 items-center justify-center rounded-md text-white sm:flex ${
              targetReached ? "bg-teal-700" : "bg-rose-600"
            }`}
          >
            {targetReached ? <Target size={26} /> : <AlertTriangle size={26} />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-500">退休目标差距</p>
            <p className="mt-1 text-2xl font-black text-slate-950">
              {targetReached ? "已达到目标" : `差 ${formatCurrency(targetAnalysis.gap)}`}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              目标：{config.targetAge} 岁前 {formatCurrency(config.targetAmount)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel flex items-center gap-3">
          <Wallet className="text-teal-700" size={22} />
          <div>
            <p className="text-xs font-semibold text-slate-500">需每月投入</p>
            <p className="text-lg font-black text-slate-950">
              {targetAnalysis.requiredMonthlyContribution === null
                ? "无法反推"
                : formatCurrency(targetAnalysis.requiredMonthlyContribution)}
            </p>
          </div>
        </div>
        <div className="panel flex items-center gap-3">
          <CircleDollarSign className="text-blue-700" size={22} />
          <div>
            <p className="text-xs font-semibold text-slate-500">需固定年化收益率</p>
            <p className="text-lg font-black text-slate-950">
              {targetAnalysis.requiredAnnualRate === null
                ? "无法反推"
                : formatPercent(targetAnalysis.requiredAnnualRate)}
            </p>
          </div>
        </div>
        <div className="panel flex items-center gap-3">
          <TrendingUp className="text-amber-700" size={22} />
          <div>
            <p className="text-xs font-semibold text-slate-500">每年需增加投入</p>
            <p className="text-lg font-black text-slate-950">
              {targetAnalysis.requiredAnnualContributionIncrease === null
                ? "无法反推"
                : formatCurrency(targetAnalysis.requiredAnnualContributionIncrease)}
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
        投资收益率仅为模拟假设，不保证实际收益。
      </p>
    </section>
  );
}
