import { useMemo, useState } from "react";
import { Button, Card } from "@ams/ui";
import { formatCurrency, normalizeList } from "@ams/utils";
import { useQuery } from "@tanstack/react-query";
import { BarChart2, Download, FileBarChart, FileText, PieChart, TrendingUp, type LucideIcon } from "lucide-react";
import { utils, writeFile } from "xlsx";
import { financialsApi } from "@/api/financials.api";
import { useScope } from "@/app/scope/ScopeProvider";

type InvoiceRow = Record<string, unknown>;
type ExpenseRow = Record<string, unknown>;

type ReportItem = {
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  slug: string;
  last: string;
  previewRows: Array<{ label: string; value: string }>;
  downloadRows: Array<[string, string]>;
};

function toAmount(value: unknown) {
  const numericValue = Number(value ?? 0);
  return Number.isFinite(numericValue) ? numericValue : 0;
}

function getRecordDate(value?: unknown) {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "string") {
    const parsedDate = new Date(value);
    if (!Number.isNaN(parsedDate.getTime())) return parsedDate;
  }

  return null;
}

function formatExportDate(value?: unknown) {
  const date = getRecordDate(value);
  if (!date) return "-";
  return date.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}

function getTextValue(value: unknown, fallback = "-") {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
}

const INDIAN_CURRENCY_FORMAT = '₹ #,##,##0.00';

function getMaxColumnWidths(rows: Array<Array<string | number>>) {
  const widths: number[] = [];

  rows.forEach((row) => {
    row.forEach((value, index) => {
      const text = typeof value === "number" ? String(value) : value === null || value === undefined ? "" : String(value);
      widths[index] = Math.max(widths[index] ?? 10, Math.min(30, text.length + 2));
    });
  });

  return widths.map((wch) => ({ wch: Math.max(12, wch) }));
}

function isSummaryLabel(value: unknown) {
  return (
    typeof value === "string" &&
    /^(Total|Average|Grand|Yearly Totals|Total Taxable|Total GST)/i.test(value)
  );
}

function getCurrencyColumns(slug: string) {
  switch (slug) {
    case "monthly-revenue":
      return [1, 2, 3];
    case "collection-summary":
      return [4, 5, 6];
    case "expense-statement":
      return [3, 4, 5];
    case "gst-report":
      return [3, 4, 6];
    case "defaulters":
      return [3];
    case "annual-summary":
      return [1, 2, 3];
    default:
      return [];
  }
}

function applyWorksheetFormatting(
  worksheet: Record<string, unknown>,
  rows: Array<Array<string | number>>,
  headerRowIndex: number,
  currencyColumns: number[]
) {
  worksheet["!cols"] = getMaxColumnWidths(rows);
  worksheet["!sheetViews"] = [
    {
      pane: {
        ySplit: headerRowIndex,
        topLeftCell: `A${headerRowIndex + 1}`,
        activePane: "bottomLeft",
      },
    },
  ];

  rows.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      const cellRef = utils.encode_cell({ c: colIndex, r: rowIndex });
      const cell = worksheet[cellRef] as Record<string, unknown> | undefined;
      if (!cell) return;

      const isHeaderRow = rowIndex === headerRowIndex - 1;

      if (isHeaderRow) {
        cell.s = {
          ...(cell.s as Record<string, unknown> | undefined),
          font: {
            ...((cell.s as Record<string, unknown>)?.font as Record<string, unknown> | undefined),
            bold: true,
          },
        };
      }

      if (currencyColumns.includes(colIndex) && typeof cell.v === "number") {
        cell.z = INDIAN_CURRENCY_FORMAT;
      }
    });
  });
}

function getOutstandingAmount(invoice: InvoiceRow) {
  return toAmount(invoice.balance_due) || Math.max(toAmount(invoice.total_amount) - toAmount(invoice.paid_amount), 0);
}

function buildReportWorkbookRows(report: ReportItem, invoices: InvoiceRow[], expenses: ExpenseRow[], scopeLabel: string) {
  const totalRevenue = invoices.reduce((sum, invoice) => sum + toAmount(invoice.total_amount), 0);
  const collected = invoices.reduce((sum, invoice) => sum + toAmount(invoice.paid_amount), 0);
  const pending = invoices.reduce((sum, invoice) => sum + getOutstandingAmount(invoice), 0);
  const overdueCount = invoices.filter((invoice) => String(invoice.status ?? "").toUpperCase() === "OVERDUE").length;
  const totalExpenses = expenses.reduce((sum, expense) => sum + toAmount(expense.amount), 0);
  const gstAmount = expenses.reduce((sum, expense) => sum + toAmount(expense.gst_amount), 0);
  const rows: Array<Array<string | number>> = [];

  const metadataRows = [
    [report.title, ""],
    ["Generated For", scopeLabel],
    ["Generated At", new Date().toLocaleString("en-US")],
    [],
  ];
  rows.push(...metadataRows);

  switch (report.slug) {
    case "monthly-revenue": {
      const monthKeys = Array.from(
        new Set(
          invoices
            .map((invoice) => {
              const date = getRecordDate(invoice.invoice_date ?? invoice.created_at ?? invoice.due_date);
              if (!date) return null;
              return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
            })
            .filter(Boolean)
        )
      ).sort();

      const buckets = monthKeys.map((key) => {
        const [year, month] = key.split("-");
        const d = new Date(Number(year), Number(month) - 1, 1);
        return { key, month: d.toLocaleString("en-US", { month: "short", year: "numeric" }) };
      });

      rows.push([
        "Month",
        "Revenue",
        "Collected",
        "Outstanding",
        "Total Invoices",
        "Paid Invoices",
        "Pending Invoices",
        "Collection %",
      ]);

      let totalRevenueForSheet = 0;
      let totalCollectedForSheet = 0;
      let totalOutstandingForSheet = 0;
      let totalInvoicesForSheet = 0;
      let totalPaidInvoicesForSheet = 0;
      let totalPendingInvoicesForSheet = 0;

      buckets.forEach((bucket) => {
        const monthInvoices = invoices.filter((invoice) => {
          const date = getRecordDate(invoice.invoice_date ?? invoice.created_at ?? invoice.due_date);
          if (!date) return false;
          return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` === bucket.key;
        });

        const revenue = monthInvoices.reduce((sum, invoice) => sum + toAmount(invoice.total_amount), 0);
        const collectedMonth = monthInvoices.reduce((sum, invoice) => sum + toAmount(invoice.paid_amount), 0);
        const outstandingMonth = revenue - collectedMonth;
        const totalInvoicesMonth = monthInvoices.length;
        const paidInvoicesMonth = monthInvoices.filter(
          (invoice) =>
            String(invoice.status ?? "").toUpperCase() === "PAID" || toAmount(invoice.paid_amount) >= toAmount(invoice.total_amount)
        ).length;
        const pendingInvoicesMonth = totalInvoicesMonth - paidInvoicesMonth;
        const collectionPct = revenue > 0 ? Number(((collectedMonth / revenue) * 100).toFixed(2)) : 0;

        totalRevenueForSheet += revenue;
        totalCollectedForSheet += collectedMonth;
        totalOutstandingForSheet += outstandingMonth;
        totalInvoicesForSheet += totalInvoicesMonth;
        totalPaidInvoicesForSheet += paidInvoicesMonth;
        totalPendingInvoicesForSheet += pendingInvoicesMonth;

        rows.push([
          bucket.month,
          revenue,
          collectedMonth,
          outstandingMonth,
          totalInvoicesMonth,
          paidInvoicesMonth,
          pendingInvoicesMonth,
          `${collectionPct.toFixed(2)}%`,
        ]);
      });

      rows.push([]);
      rows.push(["Total Revenue", totalRevenueForSheet]);
      rows.push(["Total Collected Amount", totalCollectedForSheet]);
      rows.push(["Total Outstanding Amount", totalOutstandingForSheet]);
      rows.push(["Total Invoices", totalInvoicesForSheet]);
      rows.push(["Total Paid Invoices", totalPaidInvoicesForSheet]);
      rows.push(["Total Pending Invoices", totalPendingInvoicesForSheet]);
      rows.push([
        "Average Collection %",
        totalRevenueForSheet > 0 ? `${((totalCollectedForSheet / totalRevenueForSheet) * 100).toFixed(2)}%` : "0.00%",
      ]);
      break;
    }
    case "collection-summary": {
      rows.push(["Metric", "Value"]);
      rows.push(["Collected", collected]);
      rows.push(["Outstanding", pending]);
      rows.push(["Overdue Invoices", overdueCount]);
      rows.push([]);
      rows.push(["Invoice Date", "Invoice No", "Resident", "Unit", "Total", "Collected", "Outstanding", "Status"]);
      invoices.forEach((invoice) => {
        rows.push([
          formatExportDate(invoice.invoice_date ?? invoice.created_at),
          getTextValue(invoice.invoice_number ?? invoice.id),
          getTextValue(invoice.resident_name ?? invoice.resident_id),
          getTextValue(invoice.unit_name ?? invoice.unit_id),
          toAmount(invoice.total_amount),
          toAmount(invoice.paid_amount),
          getOutstandingAmount(invoice),
          getTextValue(invoice.status ?? "PENDING"),
        ]);
      });
      rows.push([]);
      rows.push(["Status", "Count", "Outstanding"]);
      const groupedStatuses = invoices.reduce<Record<string, { count: number; outstanding: number }>>((acc, invoice) => {
        const status = String(invoice.status ?? "Unspecified");
        const entry = acc[status] ?? { count: 0, outstanding: 0 };
        entry.count += 1;
        entry.outstanding += toAmount(invoice.balance_due) || Math.max(toAmount(invoice.total_amount) - toAmount(invoice.paid_amount), 0);
        acc[status] = entry;
        return acc;
      }, {});
      Object.entries(groupedStatuses).forEach(([status, values]) => {
        rows.push([status, values.count, values.outstanding]);
      });
      break;
    }
    case "expense-statement": {
      const totalExpensesForSheet = expenses.reduce((sum, expense) => sum + toAmount(expense.amount), 0);
      const totalGstForSheet = expenses.reduce((sum, expense) => sum + toAmount(expense.gst_amount), 0);

      rows.push(["Expense Date", "Category", "Description", "Amount", "GST", "Total Cost"]);
      expenses.forEach((expense) => {
        const amount = toAmount(expense.amount);
        const gst = toAmount(expense.gst_amount);
        rows.push([
          formatExportDate(expense.expense_date ?? expense.created_at),
          getTextValue(expense.category_name ?? expense.category ?? "Other"),
          getTextValue(expense.description ?? expense.notes),
          amount,
          gst,
          amount + gst,
        ]);
      });

      rows.push([]);
      rows.push(["Total Expenses", totalExpensesForSheet]);
      rows.push(["Total GST", totalGstForSheet]);
      rows.push(["Grand Total Cost", totalExpensesForSheet + totalGstForSheet]);
      break;
    }
    case "gst-report": {
      const totalTaxableAmount = expenses.reduce((sum, expense) => sum + toAmount(expense.amount), 0);
      const totalGstAmount = expenses.reduce((sum, expense) => sum + toAmount(expense.gst_amount), 0);

      rows.push([
        "Expense Date",
        "Category",
        "Description",
        "Taxable Amount",
        "GST Amount",
        "GST %",
        "Total Amount",
      ]);
      expenses.forEach((expense) => {
        const taxable = toAmount(expense.amount);
        const gst = toAmount(expense.gst_amount);
        const gstPercent = taxable > 0 ? `${((gst / taxable) * 100).toFixed(2)}%` : "0.00%";

        rows.push([
          formatExportDate(expense.expense_date ?? expense.created_at),
          getTextValue(expense.category_name ?? expense.category ?? "Other"),
          getTextValue(expense.description ?? expense.notes),
          taxable,
          gst,
          gstPercent,
          taxable + gst,
        ]);
      });

      rows.push([]);
      rows.push(["Total Taxable Amount", totalTaxableAmount]);
      rows.push(["Total GST Amount", totalGstAmount]);
      rows.push([
        "Average GST %",
        totalTaxableAmount > 0 ? `${((totalGstAmount / totalTaxableAmount) * 100).toFixed(2)}%` : "0.00%",
      ]);
      rows.push(["Total Amount Including GST", totalTaxableAmount + totalGstAmount]);
      break;
    }
    case "defaulters": {
      rows.push(["Invoice Ref", "Resident", "Unit", "Outstanding Balance", "Due Date", "Status"]);
      invoices.filter((invoice) => String(invoice.status ?? "").toUpperCase() === "OVERDUE").forEach((invoice) => {
        rows.push([
          getTextValue(invoice.invoice_number ?? invoice.id),
          getTextValue(invoice.resident_name ?? invoice.resident_id),
          getTextValue(invoice.unit_name ?? invoice.unit_id),
          getOutstandingAmount(invoice),
          formatExportDate(invoice.due_date ?? invoice.invoice_date ?? invoice.created_at),
          getTextValue(invoice.status ?? "OVERDUE"),
        ]);
      });
      break;
    }
    case "annual-summary": {
      const monthBuckets = Array.from({ length: 12 }, (_, index) => {
        const date = new Date();
        date.setMonth(date.getMonth() - (11 - index));
        return {
          key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
          label: date.toLocaleString("en-US", { month: "short", year: "numeric" }),
        };
      });

      rows.push(["Period", "Revenue", "Expenses", "Net"]);
      monthBuckets.forEach((bucket) => {
        const monthInvoices = invoices.filter((invoice) => {
          const date = getRecordDate(invoice.invoice_date ?? invoice.created_at);
          if (!date) return false;
          return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` === bucket.key;
        });
        const monthExpenses = expenses.filter((expense) => {
          const date = getRecordDate(expense.expense_date ?? expense.created_at);
          if (!date) return false;
          return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` === bucket.key;
        });
        const monthRevenue = monthInvoices.reduce((sum, invoice) => sum + toAmount(invoice.total_amount), 0);
        const monthExpense = monthExpenses.reduce((sum, expense) => sum + toAmount(expense.amount), 0);
        rows.push([bucket.label, monthRevenue, monthExpense, monthRevenue - monthExpense]);
      });
      break;
    }
    default: {
      rows.push(["Metric", "Value"]);
      report.downloadRows.forEach(([label, value]) => rows.push([label, value]));
      break;
    }
  }

  return rows;
}

function buildReports(invoices: InvoiceRow[], expenses: ExpenseRow[], scopeLabel: string): ReportItem[] {
  const totalRevenue = invoices.reduce((sum, invoice) => sum + toAmount(invoice.total_amount), 0);
  const collected = invoices.reduce((sum, invoice) => sum + toAmount(invoice.paid_amount), 0);
  const pending = invoices.reduce((sum, invoice) => {
    const balanceDue = toAmount(invoice.balance_due) || Math.max(toAmount(invoice.total_amount) - toAmount(invoice.paid_amount), 0);
    return sum + balanceDue;
  }, 0);
  const overdueCount = invoices.filter((invoice) => String(invoice.status ?? "").toUpperCase() === "OVERDUE").length;
  const totalExpenses = expenses.reduce((sum, expense) => sum + toAmount(expense.amount), 0);
  const gstAmount = expenses.reduce((sum, expense) => sum + toAmount(expense.gst_amount), 0);
  const latestDate = [...invoices, ...expenses].reduce<string | null>((latest, record) => {
    const candidate = String((record.invoice_date ?? record.expense_date ?? record.created_at) ?? "");
    if (!candidate) return latest;
    return latest && latest > candidate ? latest : candidate;
  }, null);
  const lastLabel = latestDate ? new Date(latestDate).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "No data";

  return [
    {
      title: "Monthly Revenue Report",
      description: "Detailed breakdown of income for the current scope.",
      icon: TrendingUp,
      color: "bg-blue-100 text-blue-700",
      slug: "monthly-revenue",
      last: lastLabel,
      previewRows: [
        { label: "Total Revenue", value: formatCurrency(totalRevenue) },
        { label: "Collected Amount", value: formatCurrency(collected) },
        { label: "Pending Amount", value: formatCurrency(pending) },
      ],
      downloadRows: [
        ["Scope", scopeLabel],
        ["Total Revenue", formatCurrency(totalRevenue)],
        ["Collected Amount", formatCurrency(collected)],
        ["Pending Amount", formatCurrency(pending)],
      ],
    },
    {
      title: "Collection Summary",
      description: "Summary of paid versus outstanding receivables.",
      icon: BarChart2,
      color: "bg-green-100 text-green-700",
      slug: "collection-summary",
      last: lastLabel,
      previewRows: [
        { label: "Collected", value: formatCurrency(collected) },
        { label: "Outstanding", value: formatCurrency(pending) },
        { label: "Overdue Invoices", value: String(overdueCount) },
      ],
      downloadRows: [
        ["Scope", scopeLabel],
        ["Collected", formatCurrency(collected)],
        ["Outstanding", formatCurrency(pending)],
        ["Overdue Invoices", String(overdueCount)],
      ],
    },
    {
      title: "Expense Statement",
      description: "All expenses grouped by category and amount.",
      icon: FileText,
      color: "bg-amber-100 text-amber-700",
      slug: "expense-statement",
      last: lastLabel,
      previewRows: [
        { label: "Total Expenses", value: formatCurrency(totalExpenses) },
        { label: "GST Amount", value: formatCurrency(gstAmount) },
        { label: "Expense Count", value: String(expenses.length) },
      ],
      downloadRows: [
        ["Scope", scopeLabel],
        ["Total Expenses", formatCurrency(totalExpenses)],
        ["GST Amount", formatCurrency(gstAmount)],
        ["Expense Count", String(expenses.length)],
      ],
    },
    {
      title: "GST Filing Report",
      description: "Tax-ready amount summary derived from expense data.",
      icon: FileBarChart,
      color: "bg-purple-100 text-purple-700",
      slug: "gst-report",
      last: lastLabel,
      previewRows: [
        { label: "Taxable Amount", value: formatCurrency(totalExpenses) },
        { label: "GST Collected", value: formatCurrency(gstAmount) },
        { label: "Scope", value: scopeLabel },
      ],
      downloadRows: [
        ["Scope", scopeLabel],
        ["Taxable Amount", formatCurrency(totalExpenses)],
        ["GST Collected", formatCurrency(gstAmount)],
      ],
    },
    {
      title: "Defaulter Report",
      description: "Residents with overdue payments and outstanding balances.",
      icon: PieChart,
      color: "bg-red-100 text-red-700",
      slug: "defaulters",
      last: lastLabel,
      previewRows: [
        { label: "Overdue Invoices", value: String(overdueCount) },
        { label: "Outstanding Balance", value: formatCurrency(pending) },
        { label: "Selected Scope", value: scopeLabel },
      ],
      downloadRows: [
        ["Scope", scopeLabel],
        ["Overdue Invoices", String(overdueCount)],
        ["Outstanding Balance", formatCurrency(pending)],
      ],
    },
    {
      title: "Annual Finance Summary",
      description: "Year-to-date revenue, expenses, and balance overview.",
      icon: FileBarChart,
      color: "bg-gray-100 text-gray-700",
      slug: "annual-summary",
      last: lastLabel,
      previewRows: [
        { label: "Revenue", value: formatCurrency(totalRevenue) },
        { label: "Expenses", value: formatCurrency(totalExpenses) },
        { label: "Net Position", value: formatCurrency(totalRevenue - totalExpenses) },
      ],
      downloadRows: [
        ["Scope", scopeLabel],
        ["Revenue", formatCurrency(totalRevenue)],
        ["Expenses", formatCurrency(totalExpenses)],
        ["Net Position", formatCurrency(totalRevenue - totalExpenses)],
      ],
    },
  ];
}

export function FinancialReportsPage() {
  const { queryParams } = useScope();
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  const { data: invoicesRaw, isLoading: invoicesLoading, isError: invoicesError } = useQuery({
    queryKey: ["financial-reports-invoices", queryParams.society_id ?? "all"],
    queryFn: () => financialsApi.getAllInvoices({ society_id: queryParams.society_id }),
    enabled: Boolean(queryParams.society_id),
    retry: false,
  });

  const { data: expensesRaw, isLoading: expensesLoading, isError: expensesError } = useQuery({
    queryKey: ["financial-reports-expenses", queryParams.society_id ?? "all"],
    queryFn: () => financialsApi.getAllExpenses({ society_id: queryParams.society_id }),
    enabled: Boolean(queryParams.society_id),
    retry: false,
  });

  const invoices = useMemo(() => normalizeList<InvoiceRow>(invoicesRaw ?? []), [invoicesRaw]);
  const expenses = useMemo(() => normalizeList<ExpenseRow>(expensesRaw ?? []), [expensesRaw]);
  const scopeLabel = queryParams.society_id ? `Society #${queryParams.society_id}` : "All societies";

  const reports = useMemo(() => buildReports(invoices, expenses, scopeLabel), [expenses, invoices, scopeLabel]);
  const activeReport = reports.find((report) => report.slug === selectedReport) ?? reports[0];

  const handlePreview = (report: ReportItem) => {
    setSelectedReport(report.slug);
  };

  const handleDownload = (report: ReportItem) => {
    const workbookRows = buildReportWorkbookRows(report, invoices, expenses, scopeLabel);
    const worksheet = utils.aoa_to_sheet(workbookRows);
    const currencyColumns = getCurrencyColumns(report.slug);
    applyWorksheetFormatting(worksheet, workbookRows, 5, currencyColumns);

    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, worksheet, report.title.slice(0, 31));
    writeFile(workbook, `${report.slug}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-gray-500">Finance / Financial Reports</p>
        <h1 className="text-2xl font-bold text-gray-900">Financial Reports</h1>
        <p className="mt-1 text-sm text-gray-500">Generate and download society financial reports</p>
      </div>

      {invoicesError || expensesError ? (
        <Card className="border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Unable to load report data for the selected society. Please refresh and try again.
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {reports.map((report) => (
          <Card key={report.title} className="p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className={`rounded-lg p-2.5 ${report.color}`}>
                <report.icon size={20} />
              </div>
              <span className="text-xs text-gray-400">{report.last}</span>
            </div>
            <h3 className="mt-3 font-semibold text-gray-900">{report.title}</h3>
            <p className="mt-1 text-sm text-gray-500">{report.description}</p>
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" className="flex-1 text-xs h-8" onClick={() => handlePreview(report)}>Preview</Button>
              <Button className="flex-1 text-xs h-8" onClick={() => handleDownload(report)}><Download size={12} className="mr-1" />Download</Button>
            </div>
          </Card>
        ))}
      </div>

      {activeReport ? (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-gray-900">{activeReport.title}</h3>
              <p className="text-sm text-gray-500">Preview for {scopeLabel}</p>
            </div>
            <span className="text-xs text-gray-400">{activeReport.last}</span>
          </div>
          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {activeReport.previewRows.map((row) => (
                <div key={row.label} className="rounded-lg border border-gray-200 bg-white p-3">
                  <p className="text-xs uppercase tracking-wide text-gray-400">{row.label}</p>
                  <p className="mt-1 font-semibold text-gray-900">{row.value}</p>
                </div>
              ))}
            </div>
            {invoicesLoading || expensesLoading ? <p className="mt-4 text-sm text-gray-500">Generating report preview...</p> : null}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
