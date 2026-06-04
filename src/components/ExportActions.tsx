import { Download, FileSpreadsheet } from "lucide-react";

interface ExportActionsProps {
  onExportCsv: () => void;
  onExportExcel: () => void;
}

export default function ExportActions({
  onExportCsv,
  onExportExcel,
}: ExportActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <button className="secondary-button" type="button" onClick={onExportCsv}>
        <Download size={16} />
        导出 CSV
      </button>
      <button className="secondary-button" type="button" onClick={onExportExcel}>
        <FileSpreadsheet size={16} />
        导出 Excel
      </button>
    </div>
  );
}
