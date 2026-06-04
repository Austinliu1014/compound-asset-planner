import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Scenario } from "../types";
import { formatCurrency, formatPercent } from "../utils/compound";

interface ScenarioRow extends Scenario {
  retirementAmount: number;
}

interface ScenarioPanelProps {
  rows: ScenarioRow[];
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
}

export default function ScenarioPanel({ rows, onAdd, onRemove }: ScenarioPanelProps) {
  const [name, setName] = useState("自定义方案");

  return (
    <section className="panel">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-black text-slate-950">多方案对比</h2>
        <div className="flex gap-2">
          <input
            className="h-10 min-w-0 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button className="primary-button" type="button" onClick={() => onAdd(name)}>
            <Plus size={16} />
            添加
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="data-table min-w-[760px]">
          <thead>
            <tr>
              <th>方案</th>
              <th>初始金额</th>
              <th>每月投入</th>
              <th>年化收益率</th>
              <th>退休金额</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="font-bold text-slate-900">{row.name}</td>
                <td>{formatCurrency(row.initialAmount)}</td>
                <td>{formatCurrency(row.monthlyContribution)}</td>
                <td>{formatPercent(row.annualRate)}</td>
                <td className="font-bold text-slate-900">
                  {formatCurrency(row.retirementAmount)}
                </td>
                <td>
                  <button
                    className="icon-button h-8 w-8"
                    type="button"
                    title="删除方案"
                    aria-label="删除方案"
                    onClick={() => onRemove(row.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
