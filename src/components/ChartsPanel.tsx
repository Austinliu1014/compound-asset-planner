import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ReactNode } from "react";
import { InvestmentSummary, PlannerConfig, RateStage, TargetAnalysis } from "../types";
import { formatCurrency, formatPercent } from "../utils/compound";

interface ChartsPanelProps {
  config: PlannerConfig;
  summary: InvestmentSummary;
  rateChartData: Record<string, number | string>[];
  inputComparisonData: Record<string, number | string>[];
  selectedRates: number[];
  targetAnalysis: TargetAnalysis;
}

const COLORS = ["#0f766e", "#2563eb", "#f59e0b", "#dc2626", "#7c3aed", "#16a34a", "#0891b2"];

function moneyTooltip(value: unknown) {
  return formatCurrency(Number(value));
}

function ChartShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel space-y-4">
      <h2 className="text-base font-black text-slate-950">{title}</h2>
      <div className="h-[320px]">{children}</div>
    </section>
  );
}

export default function ChartsPanel({
  config,
  summary,
  rateChartData,
  inputComparisonData,
  selectedRates,
  targetAnalysis,
}: ChartsPanelProps) {
  const assetData = summary.snapshots.map((snapshot) => ({
    year: `${snapshot.year}年`,
    age: snapshot.currentAge,
    资产: snapshot.yearEndAmount,
    本金: snapshot.cumulativePrincipal,
    收益: snapshot.cumulativeEarnings,
  }));
  const pieData = [
    { name: "累计投入本金", value: Math.max(summary.cumulativePrincipal, 0) },
    { name: "复利收益", value: Math.max(summary.cumulativeEarnings, 0) },
  ];
  const targetData = [
    { name: "当前方案", amount: targetAnalysis.currentAmount },
    { name: "目标金额", amount: config.targetAmount },
  ];

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartShell title={config.rateMode === "compare" ? "不同利率资产增长曲线" : "资产增长曲线"}>
        <ResponsiveContainer width="100%" height="100%">
          {config.rateMode === "compare" ? (
            <LineChart data={rateChartData} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="year" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(value) => formatCurrency(Number(value))} width={70} />
              <Tooltip formatter={moneyTooltip} />
              <Legend />
              {selectedRates.map((rate, index) => (
                <Line
                  key={rate}
                  dataKey={`${rate}%`}
                  type="monotone"
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2.5}
                  dot={false}
                />
              ))}
            </LineChart>
          ) : (
            <AreaChart data={assetData} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="assetFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#0f766e" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#0f766e" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="year" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(value) => formatCurrency(Number(value))} width={70} />
              <Tooltip formatter={moneyTooltip} />
              <Area
                dataKey="资产"
                type="monotone"
                stroke="#0f766e"
                strokeWidth={2.5}
                fill="url(#assetFill)"
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </ChartShell>

      <ChartShell title="本金与收益占比">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              innerRadius={72}
              outerRadius={104}
              paddingAngle={3}
              labelLine={false}
              label={({ percent }) => formatPercent(percent * 100)}
            >
              {pieData.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index]} />
              ))}
            </Pie>
            <Tooltip formatter={moneyTooltip} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartShell>

      <ChartShell title="不同投入金额对比">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={inputComparisonData}
            margin={{ left: 8, right: 8, top: 10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="year" tick={{ fontSize: 12 }} />
            <YAxis tickFormatter={(value) => formatCurrency(Number(value))} width={70} />
            <Tooltip formatter={moneyTooltip} />
            <Legend />
            {Object.keys(inputComparisonData[0] ?? {})
              .filter((key) => key !== "year")
              .map((key, index) => (
                <Line
                  key={key}
                  dataKey={key}
                  type="monotone"
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2.4}
                  dot={false}
                />
              ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartShell>

      <ChartShell title="退休目标差距">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={targetData} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tickFormatter={(value) => formatCurrency(Number(value))} width={70} />
            <Tooltip formatter={moneyTooltip} />
            <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
              {targetData.map((entry, index) => (
                <Cell key={entry.name} fill={index === 0 ? "#2563eb" : "#0f766e"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartShell>

      {config.rateMode === "staged" ? (
        <section className="panel xl:col-span-2">
          <h2 className="text-base font-black text-slate-950">分阶段利率说明</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {config.stages.map((stage: RateStage, index) => (
              <span
                key={stage.id}
                className="rounded-md border px-3 py-2 text-sm font-bold"
                style={{
                  borderColor: COLORS[index % COLORS.length],
                  color: COLORS[index % COLORS.length],
                  backgroundColor: "#ffffff",
                }}
              >
                {stage.startAge}-{stage.endAge} 岁：{formatPercent(stage.annualRate)}
              </span>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
