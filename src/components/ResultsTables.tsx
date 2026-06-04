import {
  AnnualSnapshot,
  MilestoneRow,
  PlannerConfig,
  RateComparisonRow,
  RateStage,
} from "../types";
import { formatCurrency, formatPercent } from "../utils/compound";

interface ResultsTablesProps {
  config: PlannerConfig;
  milestones: MilestoneRow[];
  rateRows: RateComparisonRow[];
  stageRows: Array<RateStage & { amount: number }>;
  annualRows: AnnualSnapshot[];
}

function MoneyCell({ value }: { value: number }) {
  return <span className="font-bold text-slate-900">{formatCurrency(value)}</span>;
}

export default function ResultsTables({
  config,
  milestones,
  rateRows,
  stageRows,
  annualRows,
}: ResultsTablesProps) {
  return (
    <div className="space-y-4">
      <section className="panel">
        <h2 className="mb-4 text-base font-black text-slate-950">复利计算表</h2>
        <div className="overflow-x-auto">
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>
                <th>周期</th>
                <th>预计金额</th>
                <th>累计本金</th>
                <th>累计收益</th>
                <th>年均增长额</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td>
                    <MoneyCell value={row.amount} />
                  </td>
                  <td>{formatCurrency(row.cumulativePrincipal)}</td>
                  <td>{formatCurrency(row.cumulativeEarnings)}</td>
                  <td>{formatCurrency(row.annualAverageGrowth)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {config.rateMode === "compare" ? (
        <section className="panel">
          <h2 className="mb-4 text-base font-black text-slate-950">多利率对比表</h2>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[980px]">
              <thead>
                <tr>
                  <th>年化利率</th>
                  <th>5年金额</th>
                  <th>10年金额</th>
                  <th>20年金额</th>
                  <th>30年金额</th>
                  <th>退休年龄金额</th>
                  <th>累计投入本金</th>
                  <th>复利收益</th>
                </tr>
              </thead>
              <tbody>
                {rateRows.map((row) => (
                  <tr key={row.rate}>
                    <td>{formatPercent(row.rate, row.rate % 1 === 0 ? 0 : 1)}</td>
                    <td>{formatCurrency(row.fiveYears)}</td>
                    <td>{formatCurrency(row.tenYears)}</td>
                    <td>{formatCurrency(row.twentyYears)}</td>
                    <td>{formatCurrency(row.thirtyYears)}</td>
                    <td>
                      <MoneyCell value={row.retirementAmount} />
                    </td>
                    <td>{formatCurrency(row.cumulativePrincipal)}</td>
                    <td>{formatCurrency(row.cumulativeEarnings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {config.rateMode === "staged" ? (
        <section className="panel">
          <h2 className="mb-4 text-base font-black text-slate-950">分阶段利率表</h2>
          <div className="overflow-x-auto">
            <table className="data-table min-w-[640px]">
              <thead>
                <tr>
                  <th>阶段</th>
                  <th>年龄范围</th>
                  <th>年化收益率</th>
                  <th>预计阶段期末金额</th>
                </tr>
              </thead>
              <tbody>
                {stageRows.map((row, index) => (
                  <tr key={row.id}>
                    <td>阶段 {index + 1}</td>
                    <td>
                      {row.startAge}-{row.endAge} 岁
                    </td>
                    <td>{formatPercent(row.annualRate)}</td>
                    <td>
                      <MoneyCell value={row.amount} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="panel">
        <h2 className="mb-4 text-base font-black text-slate-950">年度明细</h2>
        <div className="max-h-[520px] overflow-auto">
          <table className="data-table min-w-[1020px]">
            <thead>
              <tr>
                <th>当前年份</th>
                <th>当前年龄</th>
                <th>年初金额</th>
                <th>当年投入金额</th>
                <th>当年收益金额</th>
                <th>年末金额</th>
                <th>累计投入本金</th>
                <th>累计收益</th>
              </tr>
            </thead>
            <tbody>
              {annualRows.map((row) => (
                <tr key={row.year}>
                  <td>{row.calendarYear}</td>
                  <td>{row.currentAge} 岁</td>
                  <td>{formatCurrency(row.yearStartAmount)}</td>
                  <td>{formatCurrency(row.annualContribution)}</td>
                  <td>{formatCurrency(row.annualEarnings)}</td>
                  <td>
                    <MoneyCell value={row.yearEndAmount} />
                  </td>
                  <td>{formatCurrency(row.cumulativePrincipal)}</td>
                  <td>{formatCurrency(row.cumulativeEarnings)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
