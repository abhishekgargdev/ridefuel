'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth/context';
import type { MaintenanceRecord, ServiceRecord } from '@/types';
import {
  Wrench,
  Calendar,
  MapPin,
  CheckCircle2,
  Plus,
  Edit2,
  Trash2,
  ClipboardList,
} from 'lucide-react';
import { EmptyBikeState } from '@/components/dashboard/empty-bike-state';
import { ListSkeleton } from '@/components/ui/page-skeleton';
import { ServiceRecordModal } from '@/components/services/service-record-modal';

export default function ServiceHistoryPage() {
  const { activeBike, user } = useAuth();
  const [serviceRecords, setServiceRecords] = useState<ServiceRecord[]>([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceRecord | null>(null);

  const currency = user?.currency || '₹';
  const distanceUnit = user?.distanceUnit || 'km';

  const fetchHistory = useCallback(async () => {
    if (!activeBike) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [srvRes, maintRes] = await Promise.all([
        fetch(`/api/services?bikeId=${activeBike.id}`),
        fetch(`/api/maintenance?bikeId=${activeBike.id}`),
      ]);
      const [srvJson, maintJson] = await Promise.all([srvRes.json(), maintRes.json()]);
      if (srvJson.success) {
        setServiceRecords(srvJson.data || []);
      }
      if (maintJson.success) {
        setMaintenanceRecords(maintJson.data || []);
      }
    } catch (e) {
      console.warn(e);
    } finally {
      setLoading(false);
    }
  }, [activeBike]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDeleteService = async (id: string) => {
    if (!confirm('Are you sure you want to delete this service record?')) return;
    try {
      const res = await fetch(`/api/services/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchHistory();
      }
    } catch {
      alert('Failed to delete service record');
    }
  };

  const totalSpent =
    serviceRecords.reduce((acc, s) => acc + (s.totalCost || 0), 0) +
    maintenanceRecords.reduce((acc, r) => acc + (r.amount || 0), 0);

  if (!activeBike) {
    return <EmptyBikeState />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-slate-100 flex items-center gap-2">
            <Wrench className="w-7 h-7 text-amber-400" />
            Official Service History
          </h1>
          <p className="text-xs text-slate-400">
            Chronological maintenance registry, multi-item service bills, and part replacements for {activeBike?.name}
          </p>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-4">
          <div className="text-left sm:text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">
              Total Servicing Investment
            </span>
            <span className="text-xl font-bold text-amber-400">
              {currency}{totalSpent.toLocaleString()}
            </span>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setEditingService(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-1.5" /> Add Service
          </Button>
        </div>
      </div>

      {loading ? (
        <ListSkeleton count={3} height="h-28" />
      ) : serviceRecords.length === 0 && maintenanceRecords.length === 0 ? (
        <Card className="text-center py-12 space-y-3">
          <Wrench className="w-10 h-10 mx-auto text-slate-600" />
          <div className="text-slate-200 font-semibold text-sm">No service history recorded yet.</div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Log a complete service visit with multiple tasks, parts replaced, labour charges, and next due intervals.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingService(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-1.5" /> Log First Service
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Detailed Multi-Item Service Records */}
          {serviceRecords.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4" /> Detailed Service Bills ({serviceRecords.length})
              </h2>

              {serviceRecords.map((srv) => (
                <Card key={srv.id} className="p-5 border-slate-800 hover:border-slate-700 transition space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Badge variant="amber">{srv.serviceNumber}</Badge>
                        <h3 className="font-bold text-base text-slate-100">{srv.serviceType}</h3>
                        <span className="text-xs text-slate-400 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {srv.odometer.toLocaleString()} {distanceUnit}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{srv.description}</p>

                      <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" /> {srv.serviceDate}
                        </span>
                        {srv.serviceCenter && (
                          <span className="flex items-center gap-1 text-slate-300">
                            <MapPin className="w-3.5 h-3.5 text-amber-400" /> {srv.serviceCenter}
                          </span>
                        )}
                        {(srv.nextServiceOdometer || srv.nextServiceDate) && (
                          <span className="text-amber-400 font-medium">
                            Next service
                            {srv.nextServiceOdometer ? ` @ ${srv.nextServiceOdometer.toLocaleString()} ${distanceUnit}` : ''}
                            {srv.nextServiceDate ? ` (${srv.nextServiceDate})` : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start justify-between sm:flex-col sm:items-end gap-2 shrink-0">
                      <div className="text-left sm:text-right">
                        <div className="text-lg font-black text-slate-100">
                          {currency}{(srv.totalCost || 0).toLocaleString()}
                        </div>
                        <span className="text-[10px] text-emerald-400 font-semibold flex items-center sm:justify-end gap-1 mt-0.5">
                          <CheckCircle2 className="w-3 h-3" /> {srv.items?.length || 0} item(s)
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingService(srv);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
                          title="Edit Service"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteService(srv.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                          title="Delete Service"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Itemized Work & Parts Breakdown */}
                  {srv.items && srv.items.length > 0 && (
                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Work Performed &amp; Parts Replaced
                      </div>
                      <div className="divide-y divide-slate-800/70">
                        {srv.items.map((item, idx) => (
                          <div
                            key={item.id || `${srv.id}-item-${idx}`}
                            className="py-1.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-200">{item.itemName}</span>
                              {item.notes && (
                                <span className="text-slate-400 ml-2 text-[11px]">· {item.notes}</span>
                              )}
                            </div>
                            <div className="shrink-0 font-mono text-slate-300 text-[11px]">
                              {item.quantity !== 1 && (
                                <span className="text-slate-400 mr-2">×{item.quantity}</span>
                              )}
                              <span className="font-semibold text-amber-300">
                                {currency}{(item.totalPrice || 0).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-4 text-[11px] text-slate-400">
                        <span>Parts: <strong className="text-slate-200">{currency}{(srv.partsCost || 0).toLocaleString()}</strong></span>
                        <span>Labour: <strong className="text-slate-200">{currency}{(srv.labourCost || 0).toLocaleString()}</strong></span>
                        {(srv.otherCost || 0) > 0 && (
                          <span>Other: <strong className="text-slate-200">{currency}{srv.otherCost.toLocaleString()}</strong></span>
                        )}
                      </div>
                    </div>
                  )}

                  {srv.notes && (
                    <p className="text-[11px] text-slate-400 italic">Note: {srv.notes}</p>
                  )}
                </Card>
              ))}
            </div>
          )}

          {/* Individual Maintenance Events */}
          {maintenanceRecords.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Individual Maintenance Events ({maintenanceRecords.length})
              </h2>
              {maintenanceRecords.map((rec, index) => (
                <Card key={rec.id} className="p-5 border-slate-800 hover:border-slate-700 transition">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Badge variant="outline">Log #{maintenanceRecords.length - index}</Badge>
                        <h3 className="font-bold text-base text-slate-100">{rec.serviceType}</h3>
                        <span className="text-xs text-slate-400 font-mono bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {rec.odometer.toLocaleString()} {distanceUnit}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{rec.description}</p>

                      <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" /> {rec.date}
                        </span>
                        {rec.workshop && (
                          <span className="flex items-center gap-1 text-slate-300">
                            <MapPin className="w-3.5 h-3.5 text-amber-400" /> {rec.workshop}
                          </span>
                        )}
                        {rec.nextDueOdometer && (
                          <span className="text-amber-400 font-medium">
                            Next check @ {rec.nextDueOdometer.toLocaleString()} {distanceUnit}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-lg font-black text-slate-100">
                        {currency}{rec.amount.toLocaleString()}
                      </div>
                      <span className="text-[10px] text-emerald-400 font-semibold flex items-center sm:justify-end gap-1 mt-0.5">
                        <CheckCircle2 className="w-3 h-3" /> Logged &amp; Verified
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <ServiceRecordModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingService(null);
        }}
        onSuccess={fetchHistory}
        editingRecord={editingService}
      />
    </div>
  );
}
