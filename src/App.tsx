import { useEffect, useMemo, useState } from "react";
import ChartsPanel from "./components/ChartsPanel";
import Dashboard from "./components/Dashboard";
import ExportActions from "./components/ExportActions";
import InputPanel from "./components/InputPanel";
import ResultsTables from "./components/ResultsTables";
import ScenarioPanel from "./components/ScenarioPanel";
import {
  OneTimeAddition,
  PlannerConfig,
  Scenario,
  type InvestmentPeriod,
} from "./types";
import {
  analyzeTarget,
  buildMilestoneRows,
  buildRateChartData,
  buildRateComparisonRows,
  createId,
  formatCurrency,
  formatPercent,
  PRESET_RATES,
  simulatePlan,
  validateStages,
  type SimulationInput,
} from "./utils/compound";
import { exportCsv, exportExcel, type ExportRow } from "./utils/export";

const CONFIG_KEY = "compound-asset-planner-config";
const SCENARIOS_KEY = "compound-asset-planner-scenarios";

function defaultAdditions(): OneTimeAddition[] {
  return [];
}

function defaultConfig(): PlannerConfig {
  return {
    currentAge: 36,
    retirementAge: 60,
    initialAmount: 100000,
    monthlyContribution: 3000,
    yearlyContribution: 0,
    annualRate: 8,
    investmentPeriod: 20,
    customInvestmentYears: 24,
    compoundMode: "monthly",
    monthlyContributionTiming: "end",
    yearlyContributionTiming: "end",
    rateMode: "fixed",
    selectedRates: PRESET_RATES,
    customRates: [],
    stages: [
      { id: createId(), startAge: 36, endAge: 45, annualRate: 10 },
      { id: createId(), startAge: 46, endAge: 55, annualRate: 7 },
      { id: createId(), startAge: 56, endAge: 60, annualRate: 4 },
    ],
    inflationRate: 2.5,
    monthlyContributionGrowth: 0,
    targetAge: 60,
    targetAmount: 5000000,
    oneTimeAdditions: defaultAdditions(),
  };
}

function defaultScenarios(): Scenario[] {
  return [
    {
      id: createId(),
      name: "保守型",
      initialAmount: 100000,
      monthlyContribution: 1000,
      annualRate: 5,
    },
    {
      id: createId(),
      name: "平衡型",
      initialAmount: 100000,
      monthlyContribution: 3000,
      annualRate: 8,
    },
    {
      id: createId(),
      name: "进取型",
      initialAmount: 100000,
      monthlyContribution: 5000,
      annualRate: 12,
    },
  ];
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

function getInvestmentYears(config: PlannerConfig) {
  return config.investmentPeriod === "custom"
    ? Math.max(1, Math.round(config.customInvestmentYears))
    : (config.investmentPeriod as Exclude<InvestmentPeriod, "custom">);
}

function toSimulationInput(
  config: PlannerConfig,
  years: number,
  primaryAnnualRate: number,
): SimulationInput {
  return {
    currentAge: config.currentAge,
    years,
    initialAmount: config.initialAmount,
    monthlyContribution: config.monthlyContribution,
    yearlyContribution: config.yearlyContribution,
    annualRate: primaryAnnualRate,
    compoundMode: config.compoundMode,
    monthlyContributionTiming: config.monthlyContributionTiming,
    yearlyContributionTiming: config.yearlyContributionTiming,
    inflationRate: config.inflationRate,
    monthlyContributionGrowth: config.monthlyContributionGrowth,
    oneTimeAdditions: config.oneTimeAdditions,
    stages: config.rateMode === "staged" ? config.stages : undefined,
    startYear: new Date().getFullYear(),
  };
}

function buildInputComparisonData(input: SimulationInput, years: number) {
  const amounts = [1000, 3000, 5000, input.monthlyContribution]
    .filter((value, index, list) => value >= 0 && list.indexOf(value) === index)
    .sort((a, b) => a - b);
  const summaries = amounts.map((amount) => ({
    label: `月投${amount}`,
    summary: simulatePlan({ ...input, monthlyContribution: amount, years }),
  }));

  return Array.from({ length: Math.max(years, 1) }, (_, index) => {
    const row: Record<string, number | string> = {
      year: `${index + 1}年`,
    };

    summaries.forEach(({ label, summary }) => {
      row[label] = summary.snapshots[index]?.yearEndAmount ?? 0;
    });

    return row;
  });
}

function numberRow(label: string, value: number): ExportRow {
  return {
    指标: label,
    金额: Math.round(value),
    显示值: formatCurrency(value),
  };
}

export default function App() {
  const [config, setConfig] = useState<PlannerConfig>(() =>
    loadFromStorage(CONFIG_KEY, defaultConfig()),
  );
  const [scenarios, setScenarios] = useState<Scenario[]>(() =>
    loadFromStorage(SCENARIOS_KEY, defaultScenarios()),
  );

  useEffect(() => {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem(SCENARIOS_KEY, JSON.stringify(scenarios));
  }, [scenarios]);

  const updateConfig = <Key extends keyof PlannerConfig>(
    key: Key,
    value: PlannerConfig[Key],
  ) => {
    setConfig((previous) => ({ ...previous, [key]: value }));
  };

  const selectedRates =
    config.selectedRates.length > 0 ? config.selectedRates : [config.annualRate];
  const primaryAnnualRate =
    config.rateMode === "compare" ? selectedRates[0] : config.annualRate;
  const retirementYears = Math.max(1, Math.round(config.retirementAge - config.currentAge));
  const focusYears = getInvestmentYears(config);
  const stageValidation = useMemo(
    () => validateStages(config.stages, config.currentAge, config.retirementAge),
    [config.currentAge, config.retirementAge, config.stages],
  );

  const baseInput = useMemo(
    () => toSimulationInput(config, retirementYears, primaryAnnualRate),
    [config, primaryAnnualRate, retirementYears],
  );

  const retirementSummary = useMemo(
    () => simulatePlan({ ...baseInput, years: retirementYears }),
    [baseInput, retirementYears],
  );
  const focusSummary = useMemo(
    () => simulatePlan({ ...baseInput, years: focusYears }),
    [baseInput, focusYears],
  );
  const milestones = useMemo(
    () => buildMilestoneRows(baseInput, retirementYears),
    [baseInput, retirementYears],
  );
  const rateRows = useMemo(
    () => buildRateComparisonRows(baseInput, selectedRates, retirementYears),
    [baseInput, selectedRates, retirementYears],
  );
  const chartYears = Math.max(retirementYears, focusYears, 5);
  const rateChartData = useMemo(
    () => buildRateChartData(baseInput, selectedRates, chartYears),
    [baseInput, selectedRates, chartYears],
  );
  const inputComparisonData = useMemo(
    () => buildInputComparisonData(baseInput, chartYears),
    [baseInput, chartYears],
  );
  const targetAnalysis = useMemo(
    () =>
      analyzeTarget({
        ...baseInput,
        years: Math.max(0, Math.round(config.targetAge - config.currentAge)),
        targetAmount: config.targetAmount,
      }),
    [baseInput, config.currentAge, config.targetAge, config.targetAmount],
  );
  const stageRows = useMemo(
    () =>
      [...config.stages]
        .sort((a, b) => a.startAge - b.startAge)
        .map((stage) => {
          const years = Math.min(
            retirementYears,
            Math.max(1, Math.ceil(stage.endAge + 1 - config.currentAge)),
          );
          return {
            ...stage,
            amount: simulatePlan({ ...baseInput, years }).finalAmount,
          };
        }),
    [baseInput, config.currentAge, config.stages, retirementYears],
  );
  const scenarioRows = useMemo(
    () =>
      scenarios.map((scenario) => ({
        ...scenario,
        retirementAmount: simulatePlan({
          ...baseInput,
          years: retirementYears,
          initialAmount: scenario.initialAmount,
          monthlyContribution: scenario.monthlyContribution,
          annualRate: scenario.annualRate,
          stages: undefined,
        }).finalAmount,
      })),
    [baseInput, retirementYears, scenarios],
  );

  const addScenario = (name: string) => {
    const trimmedName = name.trim() || "自定义方案";

    setScenarios((previous) => [
      ...previous,
      {
        id: createId(),
        name: trimmedName,
        initialAmount: config.initialAmount,
        monthlyContribution: config.monthlyContribution,
        annualRate: primaryAnnualRate,
      },
    ]);
  };

  const resetAll = () => {
    setConfig(defaultConfig());
    setScenarios(defaultScenarios());
  };

  const annualExportRows = retirementSummary.snapshots.map((row) => ({
    当前年份: row.calendarYear,
    当前年龄: row.currentAge,
    年初金额: Math.round(row.yearStartAmount),
    当年投入金额: Math.round(row.annualContribution),
    当年收益金额: Math.round(row.annualEarnings),
    年末金额: Math.round(row.yearEndAmount),
    累计投入本金: Math.round(row.cumulativePrincipal),
    累计收益: Math.round(row.cumulativeEarnings),
  }));
  const milestoneExportRows = milestones.map((row) => ({
    周期: row.label,
    年数: row.years,
    预计金额: Math.round(row.amount),
    累计本金: Math.round(row.cumulativePrincipal),
    累计收益: Math.round(row.cumulativeEarnings),
    年均增长额: Math.round(row.annualAverageGrowth),
  }));
  const rateExportRows = rateRows.map((row) => ({
    年化利率: formatPercent(row.rate),
    "5年金额": Math.round(row.fiveYears),
    "10年金额": Math.round(row.tenYears),
    "20年金额": Math.round(row.twentyYears),
    "30年金额": Math.round(row.thirtyYears),
    退休年龄金额: Math.round(row.retirementAmount),
    累计投入本金: Math.round(row.cumulativePrincipal),
    复利收益: Math.round(row.cumulativeEarnings),
  }));
  const stageExportRows = stageRows.map((row, index) => ({
    阶段: `阶段 ${index + 1}`,
    年龄范围: `${row.startAge}-${row.endAge}`,
    年化收益率: formatPercent(row.annualRate),
    预计阶段期末金额: Math.round(row.amount),
  }));
  const scenarioExportRows = scenarioRows.map((row) => ({
    方案: row.name,
    初始金额: row.initialAmount,
    每月投入: row.monthlyContribution,
    年化收益率: formatPercent(row.annualRate),
    退休金额: Math.round(row.retirementAmount),
  }));

  const exportSummaryRows = [
    numberRow("退休时预计资产", retirementSummary.finalAmount),
    numberRow("累计投入本金", retirementSummary.cumulativePrincipal),
    numberRow("复利收益", retirementSummary.cumulativeEarnings),
    numberRow("今日购买力", retirementSummary.todayValue),
    numberRow("目标差距", targetAnalysis.gap),
  ];

  return (
    <main className="min-h-screen bg-app text-slate-950">
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-5 px-4 py-5 lg:px-6">
        <header className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white px-4 py-4 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
              Compound Planning
            </p>
            <p className="mt-1 text-lg font-black text-slate-950">
              长期复利资产规划仪表盘
            </p>
          </div>
          <ExportActions
            onExportCsv={() => exportCsv(annualExportRows, "复利年度明细.csv")}
            onExportExcel={() =>
              exportExcel(
                {
                  概览: exportSummaryRows,
                  年度明细: annualExportRows,
                  复利计算表: milestoneExportRows,
                  多利率对比: rateExportRows,
                  分阶段利率: stageExportRows,
                  多方案对比: scenarioExportRows,
                },
                "个人长期复利资产规划.xls",
              )
            }
          />
        </header>

        <div className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
          <div className="min-w-0 xl:sticky xl:top-5 xl:h-[calc(100vh-2.5rem)] xl:overflow-auto">
            <InputPanel
              config={config}
              stageValidation={stageValidation}
              updateConfig={updateConfig}
              setConfig={setConfig}
              onReset={resetAll}
            />
          </div>

          <div className="min-w-0 space-y-5">
            <Dashboard
              config={config}
              retirementYears={retirementYears}
              focusYears={focusYears}
              retirementSummary={retirementSummary}
              focusSummary={focusSummary}
              targetAnalysis={targetAnalysis}
            />

            <ChartsPanel
              config={config}
              summary={retirementSummary}
              rateChartData={rateChartData}
              inputComparisonData={inputComparisonData}
              selectedRates={selectedRates}
              targetAnalysis={targetAnalysis}
            />

            <ResultsTables
              config={config}
              milestones={milestones}
              rateRows={rateRows}
              stageRows={stageRows}
              annualRows={retirementSummary.snapshots}
            />

            <ScenarioPanel
              rows={scenarioRows}
              onAdd={addScenario}
              onRemove={(id) =>
                setScenarios((previous) => previous.filter((scenario) => scenario.id !== id))
              }
            />
          </div>
        </div>
      </div>
    </main>
  );
}
