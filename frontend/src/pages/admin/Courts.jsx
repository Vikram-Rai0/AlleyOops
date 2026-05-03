// src/pages/admin/Courts.jsx
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { courtApi } from "../../api/index";
import { errMsg } from "../../utils/helpers";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import { FormGroup, Input, Select } from "../../components/ui/Input";
import { PageLoader } from "../../components/ui/Spinner";
import Spinner from "../../components/ui/Spinner";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import { Pencil } from "lucide-react";
import toast from "react-hot-toast";

// ── Schema ─────────────────────────────────────────────────────
const editSchema = z.object({
  court_name: z.string().min(2, "Name must be at least 2 characters").optional(),
  hourly_rate: z.coerce.number().min(0, "Rate cannot be negative").optional(),
  status: z.enum(["active", "inactive"]).optional(),
}).refine(
  (d) => d.court_name !== undefined || d.hourly_rate !== undefined || d.status !== undefined,
  { message: "At least one field must be changed." },
);

// ── Edit form ──────────────────────────────────────────────────
function EditCourtForm({ court, onSave, formId }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: {
      court_name: court.court_name,
      hourly_rate: court.hourly_rate,
      status: court.status,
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
          <Input {...register("hourly_rate")} type="number" min="0" error={!!errors.hourly_rate} />
        </FormGroup>
      </div>
      {errors.root && <p className="text-red-500 text-xs">{errors.root.message}</p>}
    </form>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function Courts() {
  const qc = useQueryClient();
  const [editCourt, setEditCourt] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const { confirm, ConfirmUI } = useConfirm();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-courts"],
    queryFn: () => courtApi.getAll({ limit: 10 }),
    select: (r) => r.data.data,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin-courts"] });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => courtApi.update(id, data),
    onSuccess: () => { toast.success("Court updated!"); setEditCourt(null); invalidate(); },
    onError: (e) => toast.error(errMsg(e)),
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
              c.id === id ? { ...c, status: c.status === "active" ? "inactive" : "active" } : c,
            ),
          },
        };
      });
      return { prev };
    },
    onError: (e, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData(["admin-courts"], ctx.prev);
      toast.error(errMsg(e));
    },
    onSuccess: () => toast.success("Status updated."),
    onSettled: () => { setTogglingId(null); invalidate(); },
  });

  const handleToggle = async (court) => {
    const isDeactivating = court.status === "active";
    if (isDeactivating) {
      const ok = await confirm({
        title: "Deactivate Court",
        message: `Deactivating "${court.court_name}" will prevent new bookings from being created. Existing bookings are unaffected. Continue?`,
        confirmLabel: "Deactivate",
        confirmClass: "px-4 py-2 text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors",
      });
      if (!ok) return;
    }
    toggleMut.mutate(court.id);
  };

  const courts = data || [];
  const court = courts[0] ?? null;

  return (
    <div>
      {ConfirmUI}

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="text-[11px] font-bold tracking-widest uppercase text-gray-400 mb-1">Inventory</p>
          <h1 className="font-display font-black text-4xl uppercase tracking-tight text-gray-900">Court</h1>
          <p className="text-sm text-gray-500 mt-1">
            Single-court system — update settings or toggle availability.
          </p>
        </div>
      </div>

      {/* Info banner */}
      <div className="mb-5 flex items-center gap-2.5 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 text-sm text-amber-700">
        <span className="text-base">ℹ️</span>
        <p>This system operates a single shared court. You can update its details or toggle its active status, but cannot create additional courts.</p>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <PageLoader />
        ) : isError ? (
          <div className="py-14 text-center text-red-500 text-sm">
            Failed to load court. Please refresh.
          </div>
        ) : !court ? (
          <div className="py-14 text-center text-gray-400 text-sm">
            No court record found. Run the database migration to seed the court.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  {["Court Name", "Sport", "Rate / Hr", "Status", "Actions"].map((h) => (
                    <th key={h} className="text-left px-5 py-3.5 text-[11px] font-bold tracking-widest uppercase text-gray-400 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <motion.tr key={court.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-4 font-semibold text-gray-800">{court.court_name}</td>
                  <td className="px-5 py-4 text-gray-600">
                    <span className="capitalize">
                      {court.sport_type === "basketball" ? "🏀 " : "🏓 "}{court.sport_type}
                    </span>
                    <span className="ml-2 text-xs text-gray-400">(+ pickleball)</span>
                  </td>
                  <td className="px-5 py-4 text-gray-700 font-medium">
                    Rs. {Number(court.hourly_rate).toLocaleString()}
                  </td>
                  <td className="px-5 py-4">
                    <Badge status={court.status} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditCourt(court)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800 px-3 py-1.5 border border-gray-200 rounded-lg hover:border-gray-400 transition-colors"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      <button
                        onClick={() => handleToggle(court)}
                        disabled={togglingId === court.id}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors border disabled:opacity-50
                          ${court.status === "active"
                            ? "bg-red-600 text-white border-red-600 hover:bg-red-700"
                            : "border-green-600 text-green-600 hover:bg-green-50"}`}
                      >
                        {togglingId === court.id
                          ? <Spinner size={12} />
                          : court.status === "active" ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </motion.tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <Modal
        open={!!editCourt}
        onClose={() => setEditCourt(null)}
        title="Edit Court"
        subtitle={editCourt?.court_name ?? ""}
        footer={
          <>
            <button onClick={() => setEditCourt(null)}
              className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button form="court-edit-form" type="submit" disabled={updateMut.isPending}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 disabled:opacity-60">
              {updateMut.isPending && <Spinner size={14} />} Save Changes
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