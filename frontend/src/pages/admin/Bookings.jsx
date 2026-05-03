// src/pages/admin/Bookings.jsx
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { adminApi, courtApi } from "../../api/index";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import Pagination from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useConfirm } from "../../components/ui/ConfirmDialog";

const STATUSES = ["all", "pending", "confirmed", "completed", "rejected"];

// ── Approve modal ─────────────────────────────────────────────
function ApproveModal({ booking, open, onClose, onApprove }) {
  const { data: courts = [], isLoading: courtsLoading } = useQuery({
    queryKey: ["admin-courts"],
    queryFn:  () => courtApi.getAll({ limit: 10 }),
    select:   (r) => r.data.data || [],
    enabled:  open,
  });

  const court = courts.find((c) => c.status === "active") ?? courts[0] ?? null;

  const handleApprove = () => {
    if (!court) { toast.error("Court not found. Ensure the court is active."); return; }
    onApprove(court.id);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Approve Booking"
      subtitle={`Confirm ${booking?.name}'s reservation.`}
      footer={
        <>
          <button onClick={onClose}
            className="px-4 py-2 text-sm font-medium border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button onClick={handleApprove} disabled={courtsLoading || !court}
            className="px-5 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors">
            Confirm Booking
          </button>
        </>
      }
    >
      {booking && (
        <div className="space-y-3">
          <div className="bg-gray-50 rounded-lg p-4 text-sm">
            <p>
              <span className="font-semibold">{booking.name}</span>
              {" — "}{booking.sport_type} · {booking.requested_date} · {String(booking.requested_time || "").slice(0,5)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500 mb-1.5">Assigned Court</p>
            {courtsLoading ? (
              <div className="h-11 bg-gray-100 rounded-lg animate-pulse" />
            ) : court ? (
              <div className="flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-lg bg-gray-50 text-sm">
                <span className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
                <span className="font-medium text-gray-800">{court.court_name}</span>
                <span className="ml-auto text-gray-400">Rs. {Number(court.hourly_rate).toLocaleString()}/hr</span>
              </div>
            ) : (
              <p className="text-red-500 text-sm">No active court found.</p>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function Bookings() {
  const [status,           setStatus]           = useState("all");
  const [page,             setPage]             = useState(1);
  const [approvingId,      setApprovingId]      = useState(null);
  const [approvingBooking, setApprovingBooking] = useState(null);
  const qc = useQueryClient();
  const { confirm, ConfirmUI } = useConfirm();

  const { data, isLoading } = useQuery({
    queryKey:        ["adminBookings", status, page],
    queryFn:         () => adminApi.getBookings({
      status: status === "all" ? undefined : status,
      page,
      limit: 10,
    }),
    select:          (r) => r.data,
    placeholderData: (prev) => prev,
  });

  const bookings   = data?.data       || [];
  const pagination = data?.pagination || {};

  const { data: allData } = useQuery({
    queryKey: ["adminBookings", "all", 1],
    queryFn:  () => adminApi.getBookings({ limit: 1 }),
    select:   (r) => r.data,
  });

  const invalidateBookings = () => {
    qc.invalidateQueries({ queryKey: ["adminBookings"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const approveMut = useMutation({
    mutationFn: ({ id, court_id }) => adminApi.approveBooking(id, { court_id: Number(court_id) }),
    onSuccess: () => {
      toast.success("Booking confirmed!");
      invalidateBookings();
      setApprovingId(null);
      setApprovingBooking(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to approve."),
  });

  const rejectMut = useMutation({
    mutationFn: (id) => adminApi.rejectBooking(id),
    onSuccess:  () => { toast.success("Booking rejected."); invalidateBookings(); },
    onError:    (err) => toast.error(err.response?.data?.message || "Failed to reject."),
  });

  const completeMut = useMutation({
    mutationFn: (id) => adminApi.completeBooking(id),
    onSuccess:  () => { toast.success("Booking completed!"); invalidateBookings(); },
    onError:    (err) => toast.error(err.response?.data?.message || "Failed to complete."),
  });

  const handleReject = async (b) => {
    const ok = await confirm({
      title:        "Reject Booking",
      message:      `Reject ${b.name}'s ${b.sport_type} booking for ${b.requested_date} at ${String(b.requested_time || "").slice(0,5)}? The slot will be freed.`,
      confirmLabel: "Reject Booking",
    });
    if (!ok) return;
    rejectMut.mutate(b.id);
  };

  const handleComplete = async (b) => {
    const ok = await confirm({
      title:        "Mark as Completed",
      message:      `Mark ${b.name}'s booking as completed? This cannot be undone.`,
      confirmLabel: "Mark Completed",
      confirmClass: "px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors",
    });
    if (!ok) return;
    completeMut.mutate(b.id);
  };

  return (
    <div>
      {ConfirmUI}

      <div className="mb-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-1">Operations</p>
        <h1 className="font-display font-black uppercase text-4xl text-gray-900">Bookings</h1>
        <p className="text-sm text-gray-400 mt-1">Approve, reject, and complete reservations.</p>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {STATUSES.map((s) => {
          const active = status === s;
          return (
            <button key={s} onClick={() => { setStatus(s); setPage(1); }}
              className={`px-4 py-2 rounded-full text-sm font-semibold capitalize transition-all
                ${active
                  ? "bg-gray-900 text-white"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-gray-400"}`}>
              {s}
              {s === "all" && allData?.pagination?.total != null && (
                <span className={`ml-1.5 text-xs font-bold ${active ? "text-white/70" : "text-gray-400"}`}>
                  {allData.pagination.total}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-50">
                {["ID","Customer","Sport","Date / Time","Duration","Status","Actions"].map((h) => (
                  <th key={h} className="text-left px-5 py-3.5 text-[11px] font-bold uppercase tracking-widest text-gray-400 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <TableSkeleton rows={5} cols={7} />
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center text-gray-400 text-sm">
                    No {status !== "all" ? status : ""} bookings found.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <motion.tr key={b.id}
                    initial={{ opacity:0 }} animate={{ opacity:1 }}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors">

                    <td className="px-5 py-4 text-xs font-bold text-red-600 whitespace-nowrap">{b.display_id}</td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600 flex-shrink-0">
                          {b.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 whitespace-nowrap">{b.name}</p>
                          <p className="text-xs text-gray-400">{b.email} · {b.phone}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="flex items-center gap-1.5 text-sm whitespace-nowrap">
                        {b.sport_type === "basketball" ? "🏀" : "🏓"}
                        <span className="capitalize font-medium text-gray-700">{b.sport_type}</span>
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600 whitespace-nowrap">
                      {b.requested_date} · {String(b.requested_time || "").slice(0,5)}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-700 font-medium whitespace-nowrap">
                      {b.duration}h
                    </td>

                    <td className="px-5 py-4"><Badge status={b.status} /></td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        {b.status === "pending" && (
                          <>
                            <button
                              onClick={() => { setApprovingId(b.id); setApprovingBooking(b); }}
                              className="px-3.5 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition-colors">
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(b)}
                              disabled={rejectMut.isPending}
                              className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-60">
                              Reject
                            </button>
                          </>
                        )}
                        {b.status === "confirmed" && (
                          <button
                            onClick={() => handleComplete(b)}
                            disabled={completeMut.isPending}
                            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-60">
                            Complete
                          </button>
                        )}
                        {(b.status === "completed" || b.status === "rejected") && (
                          <span className="text-gray-300 text-sm">—</span>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-5 pb-5">
            <Pagination
              page={page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPage={setPage}
            />
          </div>
        )}
        {bookings.length > 0 && (
          <div className="px-5 pb-4 text-xs text-gray-400">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </div>
        )}
      </div>

      <ApproveModal
        open={!!approvingId}
        booking={approvingBooking}
        onClose={() => { setApprovingId(null); setApprovingBooking(null); }}
        onApprove={(court_id) => approveMut.mutate({ id: approvingId, court_id })}
      />
    </div>
  );
}