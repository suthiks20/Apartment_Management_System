import { Card } from "@ams/ui";
import {
  Car,
  ClipboardList,
  FileText,
  ParkingSquare,
  UserPlus,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const ACTIONS = [
  {
    label:  "Add Resident",
    to:     "/residents",
    state:  { openAdd: true },
    icon:   UserPlus,
    color:  "text-blue-600 dark:text-blue-400",
    bg:     "bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/50",
    border: "border-blue-100 dark:border-blue-900",
  },
  {
    label:  "Add Tenant",
    to:     "/residents",
    state:  { openAdd: true },
    icon:   Users,
    color:  "text-green-600 dark:text-green-400",
    bg:     "bg-green-50 hover:bg-green-100 dark:bg-green-950/50 dark:hover:bg-green-900/50",
    border: "border-green-100 dark:border-green-900",
  },
  {
    label:  "Add Visitor",
    to:     "/visitors/checkin",
    state:  {},
    icon:   Car,
    color:  "text-indigo-600 dark:text-indigo-400",
    bg:     "bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/50",
    border: "border-indigo-100 dark:border-indigo-900",
  },
  {
    label:  "Complaint",
    to:     "/complaints/new",
    state:  {},
    icon:   ClipboardList,
    color:  "text-amber-600 dark:text-amber-400",
    bg:     "bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-900/50",
    border: "border-amber-100 dark:border-amber-900",
  },
  {
    label:  "Parking Mgmt",
    to:     "/residents/parking",
    state:  {},
    icon:   ParkingSquare,
    color:  "text-slate-600 dark:text-slate-400",
    bg:     "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700",
    border: "border-slate-200 dark:border-slate-700",
  },
  {
    label:  "Leases",
    to:     "/residents/leases",
    state:  {},
    icon:   FileText,
    color:  "text-purple-600 dark:text-purple-400",
    bg:     "bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/50 dark:hover:bg-purple-900/50",
    border: "border-purple-100 dark:border-purple-900",
  },
] as const;

export function QuickActions() {
  const navigate = useNavigate();

  return (
    <Card className="flex h-full flex-col p-5">
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Quick Actions</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Common operations</p>
      </div>

      <div className="mt-4 grid flex-1 auto-rows-fr grid-cols-2 gap-2.5">
        {ACTIONS.map(a => {
          const Icon = a.icon;
          return (
            <button
              key={a.label}
              onClick={() => navigate(a.to, { state: a.state })}
              className={`group relative flex flex-col items-center justify-center gap-2 rounded-xl border px-3 py-5 text-center transition-all duration-150 hover:scale-[1.03] hover:shadow-md ${a.bg} ${a.border}`}
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${a.border} bg-white/60 dark:bg-white/5`}>
                <Icon size={20} className={a.color} />
              </div>
              <span className={`text-xs font-semibold leading-tight ${a.color}`}>{a.label}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
