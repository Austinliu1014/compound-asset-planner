import { AlertTriangle, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  PlannerConfig,
  RateMode,
  RateStage,
  type CompoundMode,
  type ContributionTiming,
  type InvestmentPeriod,
  type StageValidation,
} from "../types";
import {
  createId,
  formatPercent,
  PRESET_RATES,
  validateRate,
} from "../utils/compound";

interface InputPanelProps {
  config: PlannerConfig;
  stageValidation: StageValidation;
  updateConfig: <Key extends keyof PlannerConfig>(
    key: Key,
    value: PlannerConfig[Key],
  ) => void;
  setConfig: (config: PlannerConfig) => void;
  onReset: () => void;
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
}: NumberFieldProps) {
  return (
    <label className="space-y-1.5">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <div className="flex h-10 items-center rounded-md border border-slate-200 bg-white px-3 focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-100">
        <input
          className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none"
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        {suffix ? <span className="ml-2 text-xs text-slate-400">{suffix}</span> : null}
      </div>
    </label>
  );
}

function ToggleButton<T extends string>({
  value,
  selected,
  label,
  onClick,
}: {
  value: T;
  selected: T;
  label: string;
  onClick: (value: T) => void;
}) {
  const active = value === selected;

  return (
    <button
      className={`h-9 rounded-md px-3 text-sm font-semibold transition ${
        active
          ? "bg-slate-950 text-white shadow-sm"
          : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300"
      }`}
      type="button"
      onClick={() => onClick(value)}
    >
      {label}
    </button>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
      <h2 className="text-sm font-bold text-slate-900">{title}</h2>
    </div>
  );
}

export default function InputPanel({
  config,
  stageValidation,
  updateConfig,
  setConfig,
  onReset,
}: InputPanelProps) {
  const [customRateInput, setCustomRateInput] = useState(6);
  const [newAdditionYear, setNewAdditionYear] = useState(3);
  const [newAdditionAmount, setNewAdditionAmount] = useState(100000);
  const [newAdditionNote, setNewAdditionNote] = useState("奖金");
  const availableRates = [...PRESET_RATES, ...config.customRates].filter(
    (rate, index, list) => list.indexOf(rate) === index,
  );
  const fixedRateWarnings = validateRate(config.annualRate);

  const updateStage = (stage: RateStage) => {
    setConfig({
      ...config,
      stages: config.stages.map((item) => (item.id === stage.id ? stage : item)),
    });
  };

  const addStage = () => {
    const sortedStages = [...config.stages].sort((a, b) => a.endAge - b.endAge);
    const lastStage = sortedStages[sortedStages.length - 1];
    const startAge = lastStage ? lastStage.endAge + 1 : config.currentAge;
    const endAge = Math.min(startAge + 4, config.retirementAge);

    setConfig({
      ...config,
      stages: [
        ...config.stages,
        {
          id: createId(),
          startAge,
          endAge,
          annualRate: config.annualRate,
        },
      ],
    });
  };

  const addCustomRate = () => {
    if (customRateInput <= -100) return;

    const nextCustomRates = config.customRates.includes(customRateInput)
      ? config.customRates
      : [...config.customRates, customRateInput].sort((a, b) => a - b);
    const nextSelectedRates = config.selectedRates.includes(customRateInput)
      ? config.selectedRates
      : [...config.selectedRates, customRateInput].sort((a, b) => a - b);

    setConfig({
      ...config,
      customRates: nextCustomRates,
      selectedRates: nextSelectedRates,
    });
  };

  const toggleRate = (rate: number) => {
    const selectedRates = config.selectedRates.includes(rate)
      ? config.selectedRates.filter((item) => item !== rate)
      : [...config.selectedRates, rate].sort((a, b) => a - b);

    updateConfig("selectedRates", selectedRates);
  };

  const addOneTimeAddition = () => {
    if (newAdditionYear < 1 || newAdditionAmount <= 0) return;

    setConfig({
      ...config,
      oneTimeAdditions: [
        ...config.oneTimeAdditions,
        {
          id: createId(),
          year: Math.round(newAdditionYear),
          amount: newAdditionAmount,
          note: newAdditionNote.trim() || "一次性追加",
        },
      ],
    });
  };

  return (
    <aside className="panel space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
            Planner
          </p>
          <h1 className="mt-1 text-xl font-black text-slate-950">
            个人长期复利资产规划工具
          </h1>
        </div>
        <button
          className="icon-button"
          type="button"
          onClick={onReset}
          title="重置"
          aria-label="重置"
        >
          <RotateCcw size={17} />
        </button>
      </div>

      <section className="space-y-3">
        <SectionTitle title="基础参数" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NumberField
            label="当前年龄"
            min={1}
            max={100}
            value={config.currentAge}
            onChange={(value) => updateConfig("currentAge", value)}
            suffix="岁"
          />
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-slate-500">退休年龄</span>
            <div className="grid grid-cols-3 gap-1">
              {[55, 60, 65].map((age) => (
                <button
                  key={age}
                  className={`h-10 rounded-md text-sm font-bold ${
                    age === config.retirementAge
                      ? "bg-teal-700 text-white"
                      : "border border-slate-200 bg-white text-slate-600"
                  }`}
                  type="button"
                  onClick={() => updateConfig("retirementAge", age)}
                >
                  {age}
                </button>
              ))}
            </div>
          </label>
          <NumberField
            label="初始金额"
            min={0}
            step={1000}
            value={config.initialAmount}
            onChange={(value) => updateConfig("initialAmount", value)}
            suffix="元"
          />
          <NumberField
            label="每月投入"
            min={0}
            step={100}
            value={config.monthlyContribution}
            onChange={(value) => updateConfig("monthlyContribution", value)}
            suffix="元"
          />
          <NumberField
            label="每年投入"
            min={0}
            step={1000}
            value={config.yearlyContribution}
            onChange={(value) => updateConfig("yearlyContribution", value)}
            suffix="元"
          />
          <NumberField
            label="月投入年递增"
            min={0}
            step={0.5}
            value={config.monthlyContributionGrowth}
            onChange={(value) => updateConfig("monthlyContributionGrowth", value)}
            suffix="%"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NumberField
            label="通胀率"
            min={0}
            step={0.1}
            value={config.inflationRate}
            onChange={(value) => updateConfig("inflationRate", value)}
            suffix="%"
          />
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-slate-500">投资周期</span>
            <select
              className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              value={config.investmentPeriod}
              onChange={(event) => {
                const value = event.target.value;
                updateConfig(
                  "investmentPeriod",
                  value === "custom" ? "custom" : (Number(value) as InvestmentPeriod),
                );
              }}
            >
              <option value={5}>5 年</option>
              <option value={10}>10 年</option>
              <option value={20}>20 年</option>
              <option value={30}>30 年</option>
              <option value="custom">自定义</option>
            </select>
          </label>
        </div>

        {config.investmentPeriod === "custom" ? (
          <NumberField
            label="自定义周期"
            min={1}
            max={60}
            value={config.customInvestmentYears}
            onChange={(value) => updateConfig("customInvestmentYears", value)}
            suffix="年"
          />
        ) : null}
      </section>

      <section className="space-y-3">
        <SectionTitle title="复利和投入方式" />
        <div className="flex flex-wrap gap-2">
          <ToggleButton<CompoundMode>
            value="monthly"
            selected={config.compoundMode}
            label="月复利"
            onClick={(value) => updateConfig("compoundMode", value)}
          />
          <ToggleButton<CompoundMode>
            value="yearly"
            selected={config.compoundMode}
            label="年复利"
            onClick={(value) => updateConfig("compoundMode", value)}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-500">月投入时间</span>
            <div className="grid grid-cols-2 gap-1">
              <ToggleButton<ContributionTiming>
                value="start"
                selected={config.monthlyContributionTiming}
                label="月初"
                onClick={(value) => updateConfig("monthlyContributionTiming", value)}
              />
              <ToggleButton<ContributionTiming>
                value="end"
                selected={config.monthlyContributionTiming}
                label="月末"
                onClick={(value) => updateConfig("monthlyContributionTiming", value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-500">年投入时间</span>
            <div className="grid grid-cols-2 gap-1">
              <ToggleButton<ContributionTiming>
                value="start"
                selected={config.yearlyContributionTiming}
                label="年初"
                onClick={(value) => updateConfig("yearlyContributionTiming", value)}
              />
              <ToggleButton<ContributionTiming>
                value="end"
                selected={config.yearlyContributionTiming}
                label="年末"
                onClick={(value) => updateConfig("yearlyContributionTiming", value)}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <SectionTitle title="利率模式" />
        <div className="grid grid-cols-3 gap-1">
          {[
            ["fixed", "固定利率"],
            ["compare", "多利率"],
            ["staged", "分阶段"],
          ].map(([value, label]) => (
            <ToggleButton<RateMode>
              key={value}
              value={value as RateMode}
              selected={config.rateMode}
              label={label}
              onClick={(nextMode) => updateConfig("rateMode", nextMode)}
            />
          ))}
        </div>

        {config.rateMode === "fixed" ? (
          <div className="space-y-2">
            <NumberField
              label="年化收益率"
              min={-99}
              step={0.1}
              value={config.annualRate}
              onChange={(value) => updateConfig("annualRate", value)}
              suffix="%"
            />
            <p className="text-xs text-slate-400">建议长期假设范围：0%-15%</p>
            {fixedRateWarnings.map((message) => (
              <p
                key={message}
                className="flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800"
              >
                <AlertTriangle size={14} />
                {message}
              </p>
            ))}
          </div>
        ) : null}

        {config.rateMode === "compare" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {availableRates.map((rate) => {
                const selected = config.selectedRates.includes(rate);

                return (
                  <button
                    key={rate}
                    className={`rounded-md border px-3 py-2 text-sm font-bold ${
                      selected
                        ? "border-teal-700 bg-teal-700 text-white"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                    type="button"
                    onClick={() => toggleRate(rate)}
                  >
                    {formatPercent(rate, rate % 1 === 0 ? 0 : 1)}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                className="h-10 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                type="number"
                min={-99}
                step={0.1}
                value={customRateInput}
                onChange={(event) => setCustomRateInput(Number(event.target.value))}
              />
              <button className="primary-button" type="button" onClick={addCustomRate}>
                <Plus size={16} />
                添加
              </button>
            </div>
          </div>
        ) : null}

        {config.rateMode === "staged" ? (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="mini-table min-w-[420px]">
                <thead>
                  <tr>
                    <th>开始年龄</th>
                    <th>结束年龄</th>
                    <th>年化收益率</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {config.stages.map((stage) => (
                    <tr key={stage.id}>
                      <td>
                        <input
                          className="table-input"
                          type="number"
                          value={stage.startAge}
                          onChange={(event) =>
                            updateStage({ ...stage, startAge: Number(event.target.value) })
                          }
                        />
                      </td>
                      <td>
                        <input
                          className="table-input"
                          type="number"
                          value={stage.endAge}
                          onChange={(event) =>
                            updateStage({ ...stage, endAge: Number(event.target.value) })
                          }
                        />
                      </td>
                      <td>
                        <input
                          className="table-input"
                          type="number"
                          min={-99}
                          step={0.1}
                          value={stage.annualRate}
                          onChange={(event) =>
                            updateStage({
                              ...stage,
                              annualRate: Number(event.target.value),
                            })
                          }
                        />
                      </td>
                      <td>
                        <button
                          className="icon-button h-8 w-8"
                          type="button"
                          onClick={() =>
                            updateConfig(
                              "stages",
                              config.stages.filter((item) => item.id !== stage.id),
                            )
                          }
                          aria-label="删除阶段"
                          title="删除阶段"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="secondary-button w-full" type="button" onClick={addStage}>
              <Plus size={16} />
              新增阶段
            </button>

            {[...stageValidation.errors, ...stageValidation.warnings].map((message) => (
              <p
                key={message}
                className={`flex items-start gap-2 rounded-md px-3 py-2 text-xs font-medium ${
                  stageValidation.errors.includes(message)
                    ? "bg-rose-50 text-rose-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                <AlertTriangle className="mt-0.5 shrink-0" size={14} />
                {message}
              </p>
            ))}
          </div>
        ) : null}
      </section>

      <section className="space-y-3">
        <SectionTitle title="退休目标反推" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NumberField
            label="目标年龄"
            min={config.currentAge + 1}
            max={100}
            value={config.targetAge}
            onChange={(value) => updateConfig("targetAge", value)}
            suffix="岁"
          />
          <NumberField
            label="目标金额"
            min={0}
            step={10000}
            value={config.targetAmount}
            onChange={(value) => updateConfig("targetAmount", value)}
            suffix="元"
          />
        </div>
      </section>

      <section className="space-y-3">
        <SectionTitle title="一次性追加投入" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[0.8fr_1fr]">
          <NumberField
            label="第几年"
            min={1}
            value={newAdditionYear}
            onChange={setNewAdditionYear}
            suffix="年"
          />
          <NumberField
            label="追加金额"
            min={0}
            step={10000}
            value={newAdditionAmount}
            onChange={setNewAdditionAmount}
            suffix="元"
          />
        </div>
        <div className="flex gap-2">
          <input
            className="h-10 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            value={newAdditionNote}
            onChange={(event) => setNewAdditionNote(event.target.value)}
          />
          <button className="primary-button" type="button" onClick={addOneTimeAddition}>
            <Save size={16} />
            保存
          </button>
        </div>

        {config.oneTimeAdditions.length > 0 ? (
          <div className="space-y-2">
            {config.oneTimeAdditions.map((addition) => (
              <div
                key={addition.id}
                className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2"
              >
                <div className="text-sm">
                  <span className="font-bold text-slate-900">第 {addition.year} 年</span>
                  <span className="mx-2 text-slate-300">/</span>
                  <span className="text-slate-600">{addition.note}</span>
                </div>
                <button
                  className="icon-button h-8 w-8"
                  type="button"
                  onClick={() =>
                    updateConfig(
                      "oneTimeAdditions",
                      config.oneTimeAdditions.filter((item) => item.id !== addition.id),
                    )
                  }
                  aria-label="删除追加投入"
                  title="删除追加投入"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </aside>
  );
}
