export type CompoundMode = "monthly" | "yearly";
export type ContributionTiming = "start" | "end";
export type RateMode = "fixed" | "compare" | "staged";
export type InvestmentPeriod = 5 | 10 | 20 | 30 | "custom";

export interface RateStage {
  id: string;
  startAge: number;
  endAge: number;
  annualRate: number;
}

export interface OneTimeAddition {
  id: string;
  year: number;
  amount: number;
  note: string;
}

export interface PlannerConfig {
  currentAge: number;
  retirementAge: number;
  initialAmount: number;
  monthlyContribution: number;
  yearlyContribution: number;
  annualRate: number;
  investmentPeriod: InvestmentPeriod;
  customInvestmentYears: number;
  compoundMode: CompoundMode;
  monthlyContributionTiming: ContributionTiming;
  yearlyContributionTiming: ContributionTiming;
  rateMode: RateMode;
  selectedRates: number[];
  customRates: number[];
  stages: RateStage[];
  inflationRate: number;
  monthlyContributionGrowth: number;
  targetAge: number;
  targetAmount: number;
  oneTimeAdditions: OneTimeAddition[];
}

export interface Scenario {
  id: string;
  name: string;
  initialAmount: number;
  monthlyContribution: number;
  annualRate: number;
}

export interface AnnualSnapshot {
  year: number;
  calendarYear: number;
  currentAge: number;
  yearStartAmount: number;
  annualContribution: number;
  annualEarnings: number;
  yearEndAmount: number;
  cumulativePrincipal: number;
  cumulativeEarnings: number;
}

export interface InvestmentSummary {
  years: number;
  finalAmount: number;
  todayValue: number;
  cumulativePrincipal: number;
  cumulativeEarnings: number;
  earningsRatio: number;
  annualAverageGrowth: number;
  snapshots: AnnualSnapshot[];
}

export interface MilestoneRow {
  label: string;
  years: number;
  amount: number;
  cumulativePrincipal: number;
  cumulativeEarnings: number;
  annualAverageGrowth: number;
}

export interface RateComparisonRow {
  rate: number;
  fiveYears: number;
  tenYears: number;
  twentyYears: number;
  thirtyYears: number;
  retirementAmount: number;
  cumulativePrincipal: number;
  cumulativeEarnings: number;
}

export interface StageValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface TargetAnalysis {
  years: number;
  currentAmount: number;
  gap: number;
  requiredMonthlyContribution: number | null;
  requiredAnnualRate: number | null;
  requiredAnnualContributionIncrease: number | null;
}
