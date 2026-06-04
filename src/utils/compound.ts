import {
  AnnualSnapshot,
  InvestmentSummary,
  MilestoneRow,
  OneTimeAddition,
  RateComparisonRow,
  RateStage,
  StageValidation,
  TargetAnalysis,
  type CompoundMode,
  type ContributionTiming,
} from "../types";

export const PRESET_RATES = [2, 3, 5, 8, 10, 12, 15];
export const DEFAULT_HORIZONS = [5, 10, 20, 30];

export interface SimulationInput {
  currentAge: number;
  years: number;
  initialAmount: number;
  monthlyContribution: number;
  yearlyContribution: number;
  annualRate: number;
  compoundMode: CompoundMode;
  monthlyContributionTiming: ContributionTiming;
  yearlyContributionTiming: ContributionTiming;
  inflationRate: number;
  monthlyContributionGrowth: number;
  oneTimeAdditions: OneTimeAddition[];
  stages?: RateStage[];
  startYear?: number;
}

export interface TargetInput extends SimulationInput {
  targetAmount: number;
}

const clampMoney = (value: number) =>
  Number.isFinite(value) ? Math.max(value, 0) : 0;

export const percentToDecimal = (percent: number) => percent / 100;

export const formatCurrency = (value: number) => {
  const abs = Math.abs(value);

  if (abs >= 100_000_000) {
    return `${(value / 100_000_000).toFixed(2)}亿`;
  }

  if (abs >= 10_000) {
    return `${(value / 10_000).toFixed(1)}万`;
  }

  return `${Math.round(value).toLocaleString("zh-CN")}元`;
};

export const formatPercent = (value: number, digits = 1) =>
  `${value.toFixed(digits)}%`;

export const createId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function validateRate(rate: number) {
  const messages: string[] = [];

  if (rate <= -100) {
    messages.push("利率不能小于或等于 -100%。");
  }

  if (rate > 20) {
    messages.push("该收益率较高，请谨慎作为长期假设。");
  }

  return messages;
}

export function validateStages(
  stages: RateStage[],
  currentAge: number,
  retirementAge: number,
): StageValidation {
  const startAge = Math.floor(currentAge);
  const endAge = Math.ceil(retirementAge);
  const sorted = [...stages].sort((a, b) => a.startAge - b.startAge);
  const errors: string[] = [];
  const warnings: string[] = [];

  if (retirementAge <= currentAge) {
    errors.push("退休年龄必须大于当前年龄。");
    return { valid: false, errors, warnings };
  }

  if (sorted.length === 0) {
    errors.push("请至少添加一个利率阶段。");
    return { valid: false, errors, warnings };
  }

  let cursor = startAge;

  sorted.forEach((stage) => {
    if (stage.endAge < stage.startAge) {
      errors.push(`${stage.startAge}-${stage.endAge} 岁阶段结束年龄不能小于开始年龄。`);
      return;
    }

    validateRate(stage.annualRate).forEach((message) =>
      warnings.push(`${stage.startAge}-${stage.endAge} 岁：${message}`),
    );

    if (stage.endAge < startAge || stage.startAge > endAge) {
      warnings.push(`${stage.startAge}-${stage.endAge} 岁阶段不在当前退休区间内。`);
      return;
    }

    if (stage.startAge > cursor) {
      errors.push(`缺少 ${cursor}-${stage.startAge - 1} 岁的利率阶段。`);
    }

    if (stage.startAge < cursor) {
      errors.push(`${stage.startAge}-${stage.endAge} 岁阶段与前一阶段重叠。`);
    }

    cursor = Math.max(cursor, stage.endAge + 1);
  });

  if (cursor <= endAge) {
    errors.push(`缺少 ${cursor}-${endAge} 岁的利率阶段。`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

function getAnnualRateForAge(
  input: SimulationInput,
  yearIndex: number,
  monthIndex = 0,
) {
  if (!input.stages || input.stages.length === 0) {
    return input.annualRate;
  }

  const age = Math.floor(input.currentAge + yearIndex + monthIndex / 12);
  const stage = input.stages.find(
    (item) => age >= item.startAge && age <= item.endAge,
  );

  return stage?.annualRate ?? input.annualRate;
}

function getOneTimeAmount(additions: OneTimeAddition[], year: number) {
  return additions
    .filter((addition) => addition.year === year)
    .reduce((sum, addition) => sum + clampMoney(addition.amount), 0);
}

function addContribution(
  amount: number,
  state: { balance: number; invested: number; yearContribution: number },
) {
  const contribution = clampMoney(amount);
  state.balance += contribution;
  state.invested += contribution;
  state.yearContribution += contribution;
}

export function simulatePlan(input: SimulationInput): InvestmentSummary {
  const years = Math.max(0, Math.round(input.years));
  const startYear = input.startYear ?? new Date().getFullYear();
  const snapshots: AnnualSnapshot[] = [];
  const state = {
    balance: clampMoney(input.initialAmount),
    invested: clampMoney(input.initialAmount),
    yearContribution: 0,
  };

  for (let yearIndex = 0; yearIndex < years; yearIndex += 1) {
    const yearStartAmount = state.balance;
    state.yearContribution = 0;
    const monthlyContribution =
      clampMoney(input.monthlyContribution) *
      Math.pow(1 + percentToDecimal(input.monthlyContributionGrowth), yearIndex);
    const oneTimeAmount = getOneTimeAmount(input.oneTimeAdditions, yearIndex + 1);

    addContribution(oneTimeAmount, state);

    if (input.yearlyContributionTiming === "start") {
      addContribution(input.yearlyContribution, state);
    }

    if (input.compoundMode === "monthly") {
      for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
        const annualRate = getAnnualRateForAge(input, yearIndex, monthIndex);
        const monthlyRate = percentToDecimal(annualRate) / 12;

        if (input.monthlyContributionTiming === "start") {
          addContribution(monthlyContribution, state);
        }

        state.balance += state.balance * monthlyRate;

        if (input.monthlyContributionTiming === "end") {
          addContribution(monthlyContribution, state);
        }
      }
    } else {
      for (let monthIndex = 0; monthIndex < 12; monthIndex += 1) {
        if (input.monthlyContributionTiming === "start") {
          addContribution(monthlyContribution, state);
        }

        if (input.monthlyContributionTiming === "end") {
          addContribution(monthlyContribution, state);
        }
      }

      const annualRate = percentToDecimal(getAnnualRateForAge(input, yearIndex));
      state.balance += state.balance * annualRate;
    }

    if (input.yearlyContributionTiming === "end") {
      addContribution(input.yearlyContribution, state);
    }

    const annualContribution = state.yearContribution;
    const annualEarnings = state.balance - yearStartAmount - annualContribution;
    const cumulativeEarnings = state.balance - state.invested;

    snapshots.push({
      year: yearIndex + 1,
      calendarYear: startYear + yearIndex,
      currentAge: input.currentAge + yearIndex + 1,
      yearStartAmount,
      annualContribution,
      annualEarnings,
      yearEndAmount: state.balance,
      cumulativePrincipal: state.invested,
      cumulativeEarnings,
    });
  }

  const finalAmount = state.balance;
  const cumulativeEarnings = finalAmount - state.invested;
  const todayValue =
    years > 0
      ? finalAmount / Math.pow(1 + percentToDecimal(input.inflationRate), years)
      : finalAmount;

  return {
    years,
    finalAmount,
    todayValue,
    cumulativePrincipal: state.invested,
    cumulativeEarnings,
    earningsRatio: finalAmount > 0 ? (cumulativeEarnings / finalAmount) * 100 : 0,
    annualAverageGrowth: years > 0 ? (finalAmount - input.initialAmount) / years : 0,
    snapshots,
  };
}

export function getAmountAtYear(summary: InvestmentSummary, years: number) {
  if (years <= 0) {
    return summary.snapshots[0]?.yearStartAmount ?? summary.finalAmount;
  }

  const snapshot = summary.snapshots[Math.min(years, summary.snapshots.length) - 1];
  return snapshot?.yearEndAmount ?? summary.finalAmount;
}

export function buildMilestoneRows(
  input: SimulationInput,
  retirementYears: number,
): MilestoneRow[] {
  const horizons = [...DEFAULT_HORIZONS, retirementYears]
    .filter((year) => year > 0)
    .filter((year, index, list) => list.indexOf(year) === index)
    .sort((a, b) => a - b);
  const maxYears = Math.max(...horizons, 1);
  const summary = simulatePlan({ ...input, years: maxYears });

  return horizons.map((years) => {
    const snapshot =
      summary.snapshots[years - 1] ?? summary.snapshots[summary.snapshots.length - 1];
    const isRetirement = years === retirementYears;

    return {
      label: isRetirement ? `退休年龄/${years}年` : `${years}年`,
      years,
      amount: snapshot?.yearEndAmount ?? summary.finalAmount,
      cumulativePrincipal: snapshot?.cumulativePrincipal ?? summary.cumulativePrincipal,
      cumulativeEarnings: snapshot?.cumulativeEarnings ?? summary.cumulativeEarnings,
      annualAverageGrowth: snapshot
        ? (snapshot.yearEndAmount - input.initialAmount) / years
        : summary.annualAverageGrowth,
    };
  });
}

export function buildRateComparisonRows(
  input: SimulationInput,
  rates: number[],
  retirementYears: number,
): RateComparisonRow[] {
  const years = Math.max(30, retirementYears, 1);

  return rates.map((rate) => {
    const summary = simulatePlan({
      ...input,
      years,
      annualRate: rate,
      stages: undefined,
    });
    const retirementSummary = simulatePlan({
      ...input,
      years: retirementYears,
      annualRate: rate,
      stages: undefined,
    });

    return {
      rate,
      fiveYears: getAmountAtYear(summary, 5),
      tenYears: getAmountAtYear(summary, 10),
      twentyYears: getAmountAtYear(summary, 20),
      thirtyYears: getAmountAtYear(summary, 30),
      retirementAmount: retirementSummary.finalAmount,
      cumulativePrincipal: retirementSummary.cumulativePrincipal,
      cumulativeEarnings: retirementSummary.cumulativeEarnings,
    };
  });
}

export function buildRateChartData(
  input: SimulationInput,
  rates: number[],
  years: number,
) {
  const summaries = rates.map((rate) => ({
    rate,
    summary: simulatePlan({ ...input, annualRate: rate, years, stages: undefined }),
  }));

  return Array.from({ length: years }, (_, index) => {
    const row: Record<string, number | string> = {
      year: `${index + 1}年`,
      age: input.currentAge + index + 1,
    };

    summaries.forEach(({ rate, summary }) => {
      row[`${rate}%`] = summary.snapshots[index]?.yearEndAmount ?? 0;
    });

    return row;
  });
}

function solveWithBinarySearch(
  low: number,
  high: number,
  target: number,
  evaluator: (value: number) => number,
) {
  if (evaluator(high) < target) {
    return null;
  }

  let left = low;
  let right = high;

  for (let index = 0; index < 80; index += 1) {
    const middle = (left + right) / 2;
    const amount = evaluator(middle);

    if (amount >= target) {
      right = middle;
    } else {
      left = middle;
    }
  }

  return right;
}

export function analyzeTarget(input: TargetInput): TargetAnalysis {
  const years = Math.max(0, Math.round(input.years));
  const currentSummary = simulatePlan(input);
  const gap = input.targetAmount - currentSummary.finalAmount;

  if (years <= 0 || input.targetAmount <= 0) {
    return {
      years,
      currentAmount: currentSummary.finalAmount,
      gap,
      requiredMonthlyContribution: null,
      requiredAnnualRate: null,
      requiredAnnualContributionIncrease: null,
    };
  }

  const requiredMonthlyContribution = solveWithBinarySearch(
    0,
    Math.max(input.monthlyContribution * 6, input.targetAmount / Math.max(years, 1), 10_000),
    input.targetAmount,
    (monthlyContribution) =>
      simulatePlan({ ...input, monthlyContribution, years }).finalAmount,
  );

  const requiredAnnualRate = solveWithBinarySearch(
    -99,
    60,
    input.targetAmount,
    (annualRate) =>
      simulatePlan({
        ...input,
        annualRate,
        years,
        stages: undefined,
      }).finalAmount,
  );

  const requiredAnnualContributionIncrease = solveWithBinarySearch(
    0,
    Math.max(input.yearlyContribution * 6, input.targetAmount / Math.max(years, 1), 10_000),
    input.targetAmount,
    (increase) =>
      simulatePlan({
        ...input,
        yearlyContribution: input.yearlyContribution + increase,
        years,
      }).finalAmount,
  );

  return {
    years,
    currentAmount: currentSummary.finalAmount,
    gap,
    requiredMonthlyContribution,
    requiredAnnualRate,
    requiredAnnualContributionIncrease,
  };
}
