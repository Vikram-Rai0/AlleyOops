import { useState, useMemo, useCallback }             from "react";
import { useQuery, useMutation, useQueryClient }      from "@tanstack/react-query";
import { useForm }                                    from "react-hook-form";
import { z }                                         from "zod";
import { zodResolver }                               from "@hookform/resolvers/zod";
import { courtApi }                                  from "../../api/index";
import { errMsg }                                    from "../../utils/helpers";
import { CRIMSON, GREEN, AMBER }                     from "../../constants/brand";
import Highlight                                     from "../../components/ui/Highlight";
import Badge                                         from "../../components/ui/Badge";
import Modal                                         from "../../components/ui/Modal";
import { FormGroup, Input, Select }                  from "../../components/ui/Input";
import { PageLoader }                                from "../../components/ui/Spinner";
import Spinner                                       from "../../components/ui/Spinner";
import { useConfirm }                                from "../../hooks/useConfirm";
import {
  Pencil, Search, X, Building2, Zap,
  CheckCircle2, AlertCircle, DollarSign,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../hooks/useSocket";
import { usePageVisible } from "../../hooks/usePageVisible";

// ── Schema ─────────────────────────────────────────────────────
const editSchema = z
  .object({
    court_name:  z.string().min(2, "Name must be at least 2 characters").optional(),
    hourly_rate: z.coerce.number().min(0, "Rate cannot be negative").optional(),
    status:      z.enum(["active", "inactive"]).optional(),
  })
  .refine(
    (d) =>
      d.court_name  !== undefined ||
      d.hourly_rate !== undefined ||
      d.status      !== undefined,
    { message: "At least one field must be changed." },
  );

// ── Edit form ──────────────────────────────────────────────────
function EditCourtForm({ court, onSave, formId }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver:      zodResolver(editSchema),
    defaultValues: {
      court_name:  court.court_name,
      hourly_rate: court.hourly_rate,
      status:      court.status,
    },
  });

  return (
    <form id={formId} onSubmit={handleSubmit(onSave)} className="space-y-4" noValidate>
      <FormGroup label="Court Name" error={errors.court_name?.message}>
        <Input {...register("court_name")} error={!!errors.court_name} />
      </FormGroup>
      <div className="grid grid-cols-2 gap-3">
        <FormGroup label="Status" error={errors.status?.message}>
          <Select {...register("status")}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </FormGroup>
        <FormGroup label="Rate (Rs / Hr)" error={errors.hourly_rate?.message}>
          <Input
            {...register("hourly_rate")}
            type="number"
            min="0"
            error={!!errors.hourly_rate}
          />
        </FormGroup>
      </div>
      {errors.root && (
        <p className="text-destructive text-xs">{errors.root.message}</p>
      )}
    </form>
  );
}

// ── CourtCard (mobile) ─────────────────────────────────────────
function CourtCard({ court, onEdit, onToggle, togglingId, query }) {
  const isActive = court.status === "active";
  return (
    <div
      className="rounded-lg border border-border bg-card p-4 shadow-card
                 transition hover:shadow-elevated"
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="grid h-10 w-10 flex-none place-items-center rounded-lg"
            style={{
              background: isActive ? `${GREEN}15` : "hsl(var(--muted))",
              color:      isActive ? GREEN         : "hsl(var(--muted-foreground))",
            }}
            aria-hidden="true"
          >
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              <Highlight text={court.court_name} query={query} />
            </p>
            <p className="text-xs text-muted-foreground capitalize">
              <Highlight text={court.sport_type} query={query} />
              {court.sport_type === "basketball" && (
                <span className="ml-1 text-muted-foreground/50">(+ pickleball)</span>
              )}
            </p>
          </div>
        </div>
        <Badge status={court.status} />
      </div>

      {/* Stats row */}
      <div className="mt-3 flex items-center gap-4 text-sm">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <DollarSign className="h-3.5 w-3.5" />
          <span className="font-medium text-foreground">
            Rs. {Number(court.hourly_rate).toLocaleString()}
          </span>
          <span>/hr</span>
        </span>
        <span
          className="flex items-center gap-1 text-xs font-medium"
          style={{ color: isActive ? GREEN : AMBER }}
        >
          {isActive
            ? <><CheckCircle2 className="h-3.5 w-3.5" /> Accepting bookings</>
            : <><AlertCircle  className="h-3.5 w-3.5" /> Not accepting bookings</>}
        </span>
      </div>

      {/* Actions */}
      <div className="mt-4 flex items-center gap-2 border-t border-border pt-3">
        <button
          onClick={() => onEdit(court)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border
                     bg-background px-3 py-1.5 text-xs font-semibold text-foreground
                     transition hover:bg-muted focus-visible:outline-none
                     focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Pencil className="h-3 w-3" /> Edit
        </button>
        <button
          onClick={() => onToggle(court)}
          disabled={togglingId === court.id}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5
                     text-xs font-semibold text-white transition hover:opacity-90
                     disabled:opacity-50 focus-visible:outline-none
                     focus-visible:ring-2 focus-visible:ring-ring"
          style={{ background: isActive ? CRIMSON : GREEN }}
        >
          {togglingId === court.id ? (
            <Spinner size={12} />
          ) : (
            <Zap className="h-3 w-3" />
          )}
          {isActive ? "Deactivate" : "Activate"}
        </button>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function Courts() {
  const qc = useQueryClient();
  const { admin } = useAuth();
  const pageVisible = usePageVisible();
  const [editCourt,  setEditCourt]  = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [searchRaw,  setSearchRaw]  = useState("");
  const { confirm, ConfirmUI }      = useConfirm();

  const invalidateCourts = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["admin-courts"] });
    qc.invalidateQueries({ queryKey: ["publicCourts"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  }, [qc]);

  useSocket({
    isAuthenticated: !!admin,
    publicCourtEvents: true,
    onCourtUpdated: invalidateCourts,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-courts"],
    queryFn:  () => courtApi.getAll({ limit: 100 }),
    select:   (r) => r.data.data,
    staleTime: 15_000,
    refetchInterval: pageVisible ? 15_000 : false,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-courts"] });
    qc.invalidateQueries({ queryKey: ["publicCourts"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };

  // ── Client-side search ────────────────────────────────────
  const courts = useMemo(() => {
    const all = data || [];
    const q   = searchRaw.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (c) =>
        c.court_name?.toLowerCase().includes(q) ||
        c.sport_type?.toLowerCase().includes(q) ||
        String(c.hourly_rate).includes(q),
    );
  }, [data, searchRaw]);

  // ── Mutations ─────────────────────────────────────────────
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => courtApi.update(id, data),
    onSuccess:  () => { toast.success("Court updated!"); setEditCourt(null); invalidate(); },
    onError:    (e) => toast.error(errMsg(e)),
  });

  const toggleMut = useMutation({
    mutationFn: (id) => courtApi.toggle(id),
    onMutate: async (id) => {
      setTogglingId(id);
      await qc.cancelQueries({ queryKey: ["admin-courts"] });
      const prev = qc.getQueryData(["admin-courts"]);
      qc.setQueryData(["admin-courts"], (old) => {
        if (!old?.data?.data) return old;
        return {
          ...old,
          data: {
            ...old.data,
            data: old.data.data.map((c) =>
              c.id === id
                ? { ...c, status: c.status === "active" ? "inactive" : "active" }
                : c,
            ),
          },
        };
      });
      return { prev };
    },
    onError:   (e, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(["admin-courts"], ctx.prev);
      toast.error(errMsg(e));
    },
    onSuccess: () => toast.success("Status updated."),
    onSettled: () => { setTogglingId(null); invalidate(); },
  });

  const handleToggle = async (c) => {
    if (c.status === "active") {
      const ok = await confirm({
        title:        "Deactivate Court",
        message:      `Deactivating "${c.court_name}" will prevent new bookings. Existing bookings are unaffected. Continue?`,
        confirmLabel: "Deactivate",
        confirmClass: "px-4 py-2 text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors",
      });
      if (!ok) return;
    }
    toggleMut.mutate(c.id);
  };

  // ── Derived stats ─────────────────────────────────────────
  const allCourts   = data || [];
  const activeCnt   = allCourts.filter((c) => c.status === "active").length;
  const inactiveCnt = allCourts.filter((c) => c.status !== "active").length;

  return (
    <div className="space-y-6">
      {ConfirmUI}

      {/* ── Page header ────────────────────────────────────── */}
      <div className="hidden md:block">
        <span className="label-eyebrow">Inventory</span>
        <h1 className="mt-1 font-display text-4xl tracking-wide">Courts</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Single-court system — update settings or toggle availability.
        </p>
      </div>
      <div className="md:hidden">
        <span className="label-eyebrow">Inventory</span>
        <h1 className="mt-1 font-display text-3xl tracking-wide">Courts</h1>
      </div>

      {/* ── Summary stat cards ─────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: "Total Courts", value: allCourts.length, color: CRIMSON, icon: <Building2  className="h-4 w-4" /> },
          { label: "Active",       value: activeCnt,        color: GREEN,   icon: <CheckCircle2 className="h-4 w-4" /> },
          { label: "Inactive",     value: inactiveCnt,      color: AMBER,   icon: <AlertCircle  className="h-4 w-4" /> },
        ].map(({ label, value, color, icon }) => (
          <div
            key={label}
            className="group relative overflow-hidden rounded-lg border border-border
                       bg-card p-3 sm:p-4 shadow-card transition hover:-translate-y-0.5
                       hover:shadow-elevated"
          >
            <div
              className="pointer-events-none absolute -right-4 -top-4 h-16 w-16
                         rounded-full opacity-[0.08] blur-xl"
              style={{ background: color }}
              aria-hidden="true"
            />
            <div className="relative flex items-start justify-between gap-2">
              <div>
                <span className="label-eyebrow text-[10px]">{label}</span>
               {isLoading ? (
  <div className="mt-1 h-7 w-10 rounded-md bg-gray-100 animate-pulse" />
) : (
  <div className="mt-1 font-display text-2xl sm:text-3xl leading-none tracking-tight">
    {value}
  </div>
)}
              </div>
              <div
                className="grid h-8 w-8 flex-none place-items-center rounded-lg
                           transition-transform group-hover:scale-110"
                style={{ background: `${color}18`, color }}
                aria-hidden="true"
              >
                {icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Info banner ────────────────────────────────────── */}
      <div
        className="flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm"
        style={{ background: "#FEF3C7", borderColor: "#FDE68A", color: AMBER }}
      >
        <span className="mt-0.5 flex-shrink-0 text-base" aria-hidden="true">ℹ️</span>
        <p>
          This system operates a single shared court. You can update its details or
          toggle its active status, but cannot create additional courts.
        </p>
      </div>

      {/* ── Search + table wrapper ─────────────────────────── */}
      <section
        className="overflow-hidden rounded-lg border border-border bg-card shadow-card"
        aria-label="Courts"
      >
        <div
          className="flex flex-col gap-3 border-b border-border px-4 py-3
                     sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-4"
        >
          <h2 className="font-display text-lg sm:text-xl">Court Inventory</h2>

          <div className="relative flex items-center sm:ml-auto sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchRaw}
              onChange={(e) => setSearchRaw(e.target.value)}
              placeholder="Search courts…"
              aria-label="Search courts"
              className={[
                "h-9 w-full rounded-lg border bg-background pl-8 pr-8 text-sm",
                "transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground",
                "focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent",
                searchRaw ? "border-ring" : "border-input",
              ].join(" ")}
            />
            {searchRaw && (
              <button
                type="button"
                onClick={() => setSearchRaw("")}
                aria-label="Clear search"
                className="absolute right-2.5 rounded p-0.5 text-muted-foreground
                           transition-colors hover:text-foreground focus-visible:outline-none
                           focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="py-16"><PageLoader /></div>
        ) : isError ? (
          <div className="py-14 text-center text-sm text-destructive">
            Failed to load courts. Please refresh.
          </div>
        ) : courts.length === 0 ? (
          <div className="py-14 text-center text-sm text-muted-foreground">
            {searchRaw
              ? `No courts matched "${searchRaw}".`
              : "No court record found. Run the database migration to seed the court."}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-sm">
                <thead className="bg-off-white text-left">
                  <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                    {["Court Name", "Sport", "Rate / Hr", "Status", "Actions"].map((h) => (
                      <th key={h} className="whitespace-nowrap px-5 py-3 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  
                    {courts.map((c) => (
                      <tr
                        key={c.id}
                        className="transition hover:bg-off-white/60"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="grid h-9 w-9 flex-none place-items-center rounded-lg"
                              style={{
                                background: c.status === "active" ? `${GREEN}15` : "hsl(var(--muted))",
                                color:      c.status === "active" ? GREEN        : "hsl(var(--muted-foreground))",
                              }}
                              aria-hidden="true"
                            >
                              <Building2 className="h-4 w-4" />
                            </div>
                            <span className="font-semibold text-foreground">
                              <Highlight text={c.court_name} query={searchRaw} />
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className="inline-flex items-center gap-1 rounded-full
                                       px-2.5 py-0.5 text-xs font-semibold capitalize"
                            style={
                              c.sport_type === "basketball"
                                ? { background: `${CRIMSON}15`, color: CRIMSON }
                                : { background: `${GREEN}15`,   color: GREEN   }
                            }
                          >
                            {c.sport_type === "basketball" ? "" : ""}
                            <Highlight text={c.sport_type} query={searchRaw} />
                          </span>
                          {c.sport_type === "basketball" && (
                            <span className="ml-2 text-xs text-muted-foreground">+ pickleball</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground">
                              Rs.{" "}
                              <Highlight
                                text={Number(c.hourly_rate).toLocaleString()}
                                query={searchRaw}
                              />
                            </span>
                            <span className="text-xs text-muted-foreground">/hr</span>
                          </div>
                        </td>
                        <td className="px-5 py-4"><Badge status={c.status} /></td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setEditCourt(c)}
                              className="inline-flex items-center gap-1.5 rounded-lg
                                         border border-border bg-background px-3 py-1.5
                                         text-xs font-semibold text-foreground transition
                                         hover:bg-muted focus-visible:outline-none
                                         focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </button>
                            <button
                              onClick={() => handleToggle(c)}
                              disabled={togglingId === c.id}
                              className="inline-flex items-center gap-1.5 rounded-lg
                                         px-3 py-1.5 text-xs font-semibold text-white
                                         transition hover:opacity-90 disabled:opacity-50
                                         focus-visible:outline-none focus-visible:ring-2
                                         focus-visible:ring-ring"
                              style={{ background: c.status === "active" ? CRIMSON : GREEN }}
                            >
                              {togglingId === c.id
                                ? <Spinner size={12} />
                                : <Zap className="h-3 w-3" />}
                              {c.status === "active" ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="grid gap-3 p-3 sm:hidden">
              
                {courts.map((c) => (
                  <CourtCard
                    key={c.id}
                    court={c}
                    query={searchRaw}
                    onEdit={setEditCourt}
                    onToggle={handleToggle}
                    togglingId={togglingId}
                  />
                ))}
              
            </div>
          </>
        )}

        {!isLoading && !isError && (
          <div
            className="flex items-center justify-between border-t border-border
                       px-5 py-3 text-sm text-muted-foreground"
          >
            <span>
              {searchRaw ? (
                <>
                  <strong className="text-foreground">{courts.length}</strong> of{" "}
                  {allCourts.length} court{allCourts.length !== 1 ? "s" : ""} match
                  {courts.length === 1 ? "es" : ""}{" "}
                  "<strong className="text-foreground">{searchRaw}</strong>"
                </>
              ) : (
                <>
                  <strong className="text-foreground">{allCourts.length}</strong>{" "}
                  court{allCourts.length !== 1 ? "s" : ""} total
                </>
              )}
            </span>
            {searchRaw && (
              <button
                onClick={() => setSearchRaw("")}
                className="flex items-center gap-1 text-xs font-medium transition
                           hover:text-foreground focus-visible:outline-none
                           focus-visible:ring-1 focus-visible:ring-ring"
                style={{ color: CRIMSON }}
              >
                <X className="h-3 w-3" /> Clear filter
              </button>
            )}
          </div>
        )}
      </section>

      {/* Edit Modal */}
      <Modal
        open={!!editCourt}
        onClose={() => setEditCourt(null)}
        title="Edit Court"
        subtitle={editCourt?.court_name ?? ""}
        footer={
          <>
            <button
              onClick={() => setEditCourt(null)}
              className="rounded-lg border border-border bg-background px-4 py-2.5
                         text-sm font-semibold transition hover:bg-muted"
            >
              Cancel
            </button>
            <button
              form="court-edit-form"
              type="submit"
              disabled={updateMut.isPending}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5
                         text-sm font-semibold text-white transition hover:opacity-90
                         disabled:opacity-60"
              style={{ background: CRIMSON }}
            >
              {updateMut.isPending && <Spinner size={14} />}
              Save Changes
            </button>
          </>
        }
      >
        {editCourt && (
          <EditCourtForm
            court={editCourt}
            formId="court-edit-form"
            onSave={(d) => updateMut.mutate({ id: editCourt.id, data: d })}
          />
        )}
      </Modal>
    </div>
  );
}