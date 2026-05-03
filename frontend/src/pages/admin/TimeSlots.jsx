// src/pages/admin/TimeSlots.jsx
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, addDays } from "date-fns";
import { slotApi } from "../../api/index";
import Modal from "../../components/ui/Modal";
import { FormGroup, Input } from "../../components/ui/Input";
import { PageLoader } from "../../components/ui/Spinner";
import Spinner from "../../components/ui/Spinner";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import { Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import toast from "react-hot-toast";
import { errMsg } from "../../utils/helpers";

// ── Schema ────────────────────────────────────────────────────
const templateSchema = z.object({
  start_time: z.string().min(1, "Start time required"),
  end_time:   z.string().min(1, "End time required"),
}).refine((d) => d.start_time < d.end_time, {
  message: "Start time must be before end time",
  path: ["end_time"],
});

// ── Date constants ────────────────────────────────────────────
const TODAY_STR     = format(new Date(),           "yyyy-MM-dd");
const TOMORROW_STR  = format(addDays(new Date(),1), "yyyy-MM-dd");
const DAY_AFTER_STR = format(addDays(new Date(),2), "yyyy-MM-dd");

const DAY_TABS = [
  { label: "Today",     value: TODAY_STR,     sub: format(new Date(),           "EEE, MMM d") },
  { label: "Tomorrow",  value: TOMORROW_STR,  sub: format(addDays(new Date(),1), "EEE, MMM d") },
  { label: "Day After", value: DAY_AFTER_STR, sub: format(addDays(new Date(),2), "EEE, MMM d") },
];

// ── Template form ─────────────────────────────────────────────
function TemplateForm({ onSave }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(templateSchema),
    defaultValues: { start_time: "07:00", end_time: "08:00" },
  });
  return (
    <form id="template-form" onSubmit={handleSubmit(onSave)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <FormGroup label="Start time" required error={errors.start_time?.message}>
          <Input {...register("start_time")} type="time" />
        </FormGroup>
        <FormGroup label="End time" required error={errors.end_time?.message}>
          <Input {...register("end_time")} type="time" />
        </FormGroup>
      </div>
      {errors.end_time?.message && (
        <p className="text-red-500 text-xs -mt-2">{errors.end_time.message}</p>
      )}
      <p className="text-xs text-gray-400">
        This slot repeats every day. Toggle it on/off per date below.
      </p>
    </form>
  );
}

// ── Day toggle pill ───────────────────────────────────────────
function DayToggle({ template, date, label, sub, toggleMut }) {
  const isToday     = date === TODAY_STR;
  const isTomorrow  = date === TOMORROW_STR;
  const status      = isToday
    ? template.today_status
    : isTomorrow
    ? template.tomorrow_status
    : template.day_after_status;

  const isActive  = status === "available";
  const isLocked  = status === "pending" || status === "booked";
  const isPending = toggleMut.isPending &&
    toggleMut.variables?.template_id === template.id &&
    toggleMut.variables?.date === date;

  return (
    <button
      type="button"
      disabled={isLocked || isPending}
      onClick={() => toggleMut.mutate({ template_id: template.id, date })}
      title={isLocked ? `Cannot toggle — slot is ${status}` : `Toggle ${label}`}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all
        ${isLocked
          ? "border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed"
          : isActive
            ? "border-green-300 bg-green-50 text-green-700 hover:bg-green-100"
            : "border-gray-200 bg-gray-50 text-gray-400 hover:border-gray-400 hover:text-gray-600"
        }`}
    >
      {isPending ? (
        <Spinner size={13} />
      ) : isActive ? (
        <ToggleRight size={15} className="text-green-600" />
      ) : (
        <ToggleLeft size={15} />
      )}
      <span className="flex flex-col items-start leading-tight">
        <span>{label}</span>
        <span className="font-normal text-[10px] opacity-60">{sub}</span>
      </span>
      <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase
        ${isLocked
          ? "bg-amber-100 text-amber-600"
          : isActive
            ? "bg-green-100 text-green-700"
            : "bg-gray-100 text-gray-400"
        }`}>
        {isLocked ? status : isActive ? "on" : "off"}
      </span>
    </button>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function TimeSlots() {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const { confirm, ConfirmUI } = useConfirm();

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin-templates"] });

  const { data, isLoading } = useQuery({
    queryKey:        ["admin-templates"],
    queryFn:         () => slotApi.listTemplates(),
    select:          (r) => r.data.data,
    refetchInterval: 30_000,
  });

  const templates = data?.templates || [];

  const createMut = useMutation({
    mutationFn: (d) => slotApi.createTemplate(d),
    onSuccess: () => { toast.success("Slot template created!"); setAddOpen(false); invalidate(); },
    onError:   (e) => toast.error(errMsg(e)),
  });

  const deleteMut = useMutation({
    mutationFn: (id) => slotApi.deleteTemplate(id),
    onSuccess: () => { toast.success("Template deleted."); invalidate(); },
    onError:   (e) => toast.error(errMsg(e)),
  });

  const toggleMut = useMutation({
    mutationFn: (data) => slotApi.toggleInstance(data),
    onSuccess: (_, vars) => {
      const dayLabel =
        vars.date === TODAY_STR    ? "today"     :
        vars.date === TOMORROW_STR ? "tomorrow"  : "day after";
      toast.success(`Slot toggled for ${dayLabel}.`);
      invalidate();
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const handleDelete = async (t) => {
    const ok = await confirm({
      title:        "Delete Template",
      message:      `Delete the ${String(t.start_time).slice(0,5)}–${String(t.end_time).slice(0,5)} slot template? All future available instances will be removed.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    deleteMut.mutate(t.id);
  };

  return (
    <div>
      {ConfirmUI}

      {/* Header */}
      <div className="mb-6">
        <p className="text-[11px] font-bold tracking-widest uppercase text-gray-400 mb-1">Schedule</p>
        <h1 className="font-display font-black text-4xl uppercase tracking-tight">Time Slots</h1>
        <p className="text-sm text-gray-500 mt-1">
          Create recurring slot templates. Toggle availability per day.
        </p>
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-between mb-5">
        <p className="text-xs text-gray-400">
          Slots auto-generate for{" "}
          <span className="font-semibold text-gray-600">today</span>,{" "}
          <span className="font-semibold text-gray-600">tomorrow</span>, and{" "}
          <span className="font-semibold text-gray-600">day after</span> from active templates.
        </p>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-all hover:shadow-md"
        >
          <Plus size={15} /> New Template
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <PageLoader />
        ) : templates.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">
            No slot templates yet.{" "}
            <button onClick={() => setAddOpen(true)} className="text-red-600 font-semibold hover:underline">
              Create your first one.
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  {["Time", "Today", "Tomorrow", "Day After", "Delete"].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-[11px] font-bold tracking-widest uppercase text-gray-400 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {templates.map((t) => (
                  <tr key={t.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">

                    {/* Time */}
                    <td className="px-5 py-4 font-mono text-xs text-gray-700 whitespace-nowrap">
                      {String(t.start_time).slice(0,5)} – {String(t.end_time).slice(0,5)}
                    </td>

                    {/* Today */}
                    <td className="px-5 py-4">
                      <DayToggle template={t} date={TODAY_STR}     label={DAY_TABS[0].label} sub={DAY_TABS[0].sub} toggleMut={toggleMut} />
                    </td>

                    {/* Tomorrow */}
                    <td className="px-5 py-4">
                      <DayToggle template={t} date={TOMORROW_STR}  label={DAY_TABS[1].label} sub={DAY_TABS[1].sub} toggleMut={toggleMut} />
                    </td>

                    {/* Day After */}
                    <td className="px-5 py-4">
                      <DayToggle template={t} date={DAY_AFTER_STR} label={DAY_TABS[2].label} sub={DAY_TABS[2].sub} toggleMut={toggleMut} />
                    </td>

                    {/* Delete */}
                    <td className="px-5 py-4">
                      <button
                        onClick={() => handleDelete(t)}
                        disabled={deleteMut.isPending && deleteMut.variables === t.id}
                        className="flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 border border-red-200 hover:border-red-400 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="New Slot Template"
        subtitle="Time only — repeats every day automatically."
        footer={
          <>
            <button onClick={() => setAddOpen(false)}
              className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button form="template-form" type="submit" disabled={createMut.isPending}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-60">
              {createMut.isPending && <Spinner size={14} />} Create Template
            </button>
          </>
        }
      >
        <TemplateForm onSave={(d) => createMut.mutate(d)} />
      </Modal>
    </div>
  );
}