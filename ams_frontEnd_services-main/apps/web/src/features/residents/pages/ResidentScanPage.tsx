import { Building2, CheckCircle2, Phone, ShieldAlert, User } from "lucide-react";
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";

type Payload = {
  n: string;   // name
  u: string;   // unit
  b: string;   // block
  s: string;   // society
  c: string | null; // contact
  t: string;   // type: OWNER | TENANT | FAMILY
  on?: string; // owner name
  oc?: string | null; // owner contact
};

function decodePayload(encoded: string): Payload | null {
  try {
    // base64url → standard base64
    const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(b64)) as Payload;
  } catch {
    return null;
  }
}

export function ResidentScanPage() {
  const [searchParams] = useSearchParams();
  const encoded = searchParams.get("d");

  const data = useMemo(() => (encoded ? decodePayload(encoded) : null), [encoded]);

  const initials = data?.n
    ? data.n.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "??";

  const typeColor =
    data?.t === "OWNER"
      ? { bg: "bg-green-100", text: "text-green-700", dot: "bg-green-500" }
      : data?.t === "TENANT"
      ? { bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500" }
      : { bg: "bg-gray-100", text: "text-gray-600", dot: "bg-gray-400" };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Header */}
        <div className="mb-6 flex items-center justify-center gap-2 text-blue-300 text-sm font-medium">
          <Building2 size={16} />
          <span>AMS · Resident Identity</span>
        </div>

        {/* Invalid / missing payload */}
        {!data && (
          <div className="rounded-3xl bg-red-900/40 backdrop-blur-md border border-red-500/30 p-10 text-center">
            <ShieldAlert size={48} className="mx-auto mb-4 text-red-400" />
            <p className="text-white font-semibold text-lg">Invalid QR Code</p>
            <p className="text-white/60 text-sm mt-1">
              This QR code could not be read. Please use a valid resident pass.
            </p>
          </div>
        )}

        {/* Resident card */}
        {data && (
          <div className="rounded-3xl bg-white shadow-2xl overflow-hidden">
            {/* Top color band */}
            <div className="h-2 bg-gradient-to-r from-blue-500 to-blue-700" />

            <div className="p-6">
              {/* Verified stamp */}
              <div className="flex justify-end mb-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 border border-green-200">
                  <CheckCircle2 size={12} />
                  Resident Pass
                </span>
              </div>

              {/* Avatar + name */}
              <div className="flex flex-col items-center text-center pb-5 border-b border-gray-100">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-3xl font-bold text-white shadow-md">
                  {initials}
                </div>
                <h1 className="mt-4 text-2xl font-bold text-gray-900 leading-tight">{data.n}</h1>
                <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${typeColor.bg} ${typeColor.text}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${typeColor.dot}`} />
                  {data.t}
                </span>
              </div>

              {/* Detail rows */}
              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3">
                  <Building2 size={18} className="shrink-0 text-blue-500" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Unit · Block</p>
                    <p className="text-sm font-semibold text-gray-900">{data.u} · {data.b}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3">
                  <Building2 size={18} className="shrink-0 text-blue-500" />
                  <div>
                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Society</p>
                    <p className="text-sm font-semibold text-gray-900">{data.s}</p>
                  </div>
                </div>

                {data.c && (
                  <a
                    href={`tel:${data.c}`}
                    className="flex items-center gap-3 rounded-xl bg-blue-50 px-4 py-3 border border-blue-100 active:bg-blue-100 transition-colors"
                  >
                    <Phone size={18} className="shrink-0 text-blue-600" />
                    <div>
                      <p className="text-xs text-blue-400 font-medium uppercase tracking-wide">Contact</p>
                      <p className="text-sm font-semibold text-blue-700">{data.c}</p>
                    </div>
                    <span className="ml-auto text-xs text-blue-500 font-medium">Tap to call</span>
                  </a>
                )}

                {/* Owner section — shown only for tenants */}
                {data.on && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                    <p className="text-xs text-amber-600 font-semibold uppercase tracking-wide mb-2">Owner</p>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-200 text-xs font-bold text-amber-800">
                        {data.on.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <User size={13} className="text-amber-600 shrink-0" />
                          <p className="text-sm font-semibold text-gray-900 truncate">{data.on}</p>
                        </div>
                        {data.oc && (
                          <a href={`tel:${data.oc}`} className="flex items-center gap-2 mt-0.5">
                            <Phone size={13} className="text-amber-600 shrink-0" />
                            <p className="text-sm text-amber-700">{data.oc}</p>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <p className="mt-5 text-center text-xs text-gray-300">{data.s} · Apartment Management System</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
