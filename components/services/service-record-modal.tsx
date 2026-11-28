'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { useAuth } from '@/lib/auth/context';
import { syncManager } from '@/lib/offline/sync-manager';
import type { ServiceItem, ServiceRecord } from '@/types';
import { AlertCircle, Check, Database, Plus, Trash2, Wrench } from 'lucide-react';

const SERVICE_TYPE_OPTIONS = [
  'Scheduled Service',
  'General Service',
  'Oil & Filter Service',
  'Running Repair',
  'Periodic Inspection',
  'Custom Service',
];

const QUICK_SERVICE_TASKS = [
  'Engine Oil',
  'Oil Filter',
  'Air Filter',
  'Chain Lubrication',
  'Chain Cleaning',
  'Brake Inspection',
  'Brake Pads',
  'Spark Plug',
  'Coolant',
  'Tyres',
  'Battery',
  'Clutch Cable',
  'Bike Wash',
  'General Checkup',
];

interface EditableServiceItem extends ServiceItem {
  id: string;
}

interface ServiceRecordModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editingRecord?: ServiceRecord | null;
}

function createRowId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `srv_item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function defaultServiceNumber(): string {
  return `SRV-${String(Date.now()).slice(-4)}`;
}

export function ServiceRecordModal({
  open,
  onClose,
  onSuccess,
  editingRecord = null,
}: ServiceRecordModalProps) {
  const { activeBike, user } = useAuth();
  const currency = user?.currency || '₹';
  const distanceUnit = user?.distanceUnit || 'km';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  const [serviceNumber, setServiceNumber] = useState(defaultServiceNumber());
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [odometer, setOdometer] = useState<number>(activeBike?.currentOdometer || 0);
  const [serviceCenter, setServiceCenter] = useState('');
  const [serviceType, setServiceType] = useState('Scheduled Service');
  const [labourCost, setLabourCost] = useState<number>(0);
  const [otherCost, setOtherCost] = useState<number>(0);
  const [manualTotalCost, setManualTotalCost] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [nextServiceDate, setNextServiceDate] = useState('');
  const [nextServiceOdometer, setNextServiceOdometer] = useState<string>('');
  const [items, setItems] = useState<EditableServiceItem[]>([
    {
      id: createRowId(),
      itemName: '',
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
      notes: '',
    },
  ]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setOfflineNotice(null);

    if (editingRecord) {
      setServiceNumber(editingRecord.serviceNumber || defaultServiceNumber());
      setServiceDate(editingRecord.serviceDate);
      setOdometer(editingRecord.odometer);
      setServiceCenter(editingRecord.serviceCenter || '');
      setServiceType(editingRecord.serviceType || 'Scheduled Service');
      setLabourCost(editingRecord.labourCost || 0);
      setOtherCost(editingRecord.otherCost || 0);
      setDescription(editingRecord.description || '');
      setNotes(editingRecord.notes || '');
      setNextServiceDate(editingRecord.nextServiceDate || '');
      setNextServiceOdometer(
        editingRecord.nextServiceOdometer !== undefined ? String(editingRecord.nextServiceOdometer) : ''
      );

      const loadedItems: EditableServiceItem[] =
        editingRecord.items && editingRecord.items.length > 0
          ? editingRecord.items.map((item) => ({
              id: item.id || createRowId(),
              itemName: item.itemName,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
              notes: item.notes || '',
            }))
          : [
              {
                id: createRowId(),
                itemName: '',
                quantity: 1,
                unitPrice: 0,
                totalPrice: 0,
                notes: '',
              },
            ];
      setItems(loadedItems);

      const computedParts = loadedItems.reduce((sum, i) => sum + (Number(i.totalPrice) || 0), 0);
      const computedSum = computedParts + (editingRecord.labourCost || 0) + (editingRecord.otherCost || 0);
      setManualTotalCost(
        Math.abs((editingRecord.totalCost || 0) - computedSum) > 0.01 ? editingRecord.totalCost : null
      );
    } else {
      setServiceNumber(defaultServiceNumber());
      setServiceDate(new Date().toISOString().split('T')[0]);
      setOdometer(activeBike?.currentOdometer || 0);
      setServiceCenter('');
      setServiceType('Scheduled Service');
      setLabourCost(0);
      setOtherCost(0);
      setManualTotalCost(null);
      setDescription('');
      setNotes('');
      setNextServiceDate('');
      setNextServiceOdometer('');
      setItems([
        {
          id: createRowId(),
          itemName: '',
          quantity: 1,
          unitPrice: 0,
          totalPrice: 0,
          notes: '',
        },
      ]);
    }
  }, [open, editingRecord, activeBike?.currentOdometer]);

  const partsCost = useMemo(
    () => Number(items.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0).toFixed(2)),
    [items]
  );

  const calculatedTotal = useMemo(
    () => Number((partsCost + (Number(labourCost) || 0) + (Number(otherCost) || 0)).toFixed(2)),
    [partsCost, labourCost, otherCost]
  );

  const effectiveTotalCost = manualTotalCost !== null ? manualTotalCost : calculatedTotal;

  const isQuickTaskActive = (task: string) =>
    items.some((item) => item.itemName.trim().toLowerCase() === task.toLowerCase());

  const toggleQuickTask = (task: string) => {
    const existingIndex = items.findIndex(
      (item) => item.itemName.trim().toLowerCase() === task.toLowerCase()
    );

    if (existingIndex >= 0) {
      const next = items.filter((_, idx) => idx !== existingIndex);
      setItems(
        next.length > 0
          ? next
          : [
              {
                id: createRowId(),
                itemName: '',
                quantity: 1,
                unitPrice: 0,
                totalPrice: 0,
                notes: '',
              },
            ]
      );
      return;
    }

    // Fill first blank row if one exists, otherwise append a new row
    const blankIndex = items.findIndex((item) => item.itemName.trim() === '');
    if (blankIndex >= 0) {
      setItems((prev) =>
        prev.map((item, idx) => (idx === blankIndex ? { ...item, itemName: task } : item))
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          id: createRowId(),
          itemName: task,
          quantity: 1,
          unitPrice: 0,
          totalPrice: 0,
          notes: '',
        },
      ]);
    }
  };

  const addEmptyItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        id: createRowId(),
        itemName: '',
        quantity: 1,
        unitPrice: 0,
        totalPrice: 0,
        notes: '',
      },
    ]);
  };

  const updateItemRow = (
    id: string,
    field: keyof EditableServiceItem,
    rawValue: string | number
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: rawValue };
        if (field === 'quantity' || field === 'unitPrice') {
          const qty = Number(field === 'quantity' ? rawValue : updated.quantity) || 0;
          const unit = Number(field === 'unitPrice' ? rawValue : updated.unitPrice) || 0;
          updated.totalPrice = Number((qty * unit).toFixed(2));
        }
        return updated;
      })
    );
  };

  const removeItemRow = (id: string) => {
    setItems((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return filtered.length > 0
        ? filtered
        : [
            {
              id: createRowId(),
              itemName: '',
              quantity: 1,
              unitPrice: 0,
              totalPrice: 0,
              notes: '',
            },
          ];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBike) return;

    const validItems = items
      .filter((item) => item.itemName.trim().length > 0)
      .map((item) => ({
        id: item.id,
        itemName: item.itemName.trim(),
        quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,
        unitPrice: Number(item.unitPrice) || 0,
        totalPrice: Number(item.totalPrice) || 0,
        notes: item.notes?.trim() || undefined,
      }));

    const resolvedDescription =
      description.trim() ||
      (validItems.length > 0
        ? validItems.map((i) => i.itemName).join(', ')
        : serviceType);

    if (validItems.length === 0 && !description.trim()) {
      setError('Add at least one service item/task or enter a summary description.');
      return;
    }

    setLoading(true);
    setError(null);
    setOfflineNotice(null);

    const payload = {
      bikeId: activeBike.id,
      serviceNumber: serviceNumber.trim() || defaultServiceNumber(),
      serviceDate,
      odometer: Number(odometer) || 0,
      serviceCenter: serviceCenter.trim() || 'Authorized Service Center',
      serviceType: serviceType.trim() || 'Scheduled Service',
      totalCost: Number(effectiveTotalCost) || 0,
      labourCost: Number(labourCost) || 0,
      partsCost,
      otherCost: Number(otherCost) || 0,
      description: resolvedDescription,
      notes: notes.trim() || undefined,
      items: validItems,
      nextServiceDate: nextServiceDate || undefined,
      nextServiceOdometer:
        nextServiceOdometer.trim() !== '' ? Number(nextServiceOdometer) : undefined,
    };

    try {
      if (editingRecord) {
        const res = await fetch(`/api/services/${editingRecord.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Failed to update service record');
        }
        onSuccess();
        onClose();
        return;
      }

      const res = await syncManager.submitAction({
        entityType: 'service',
        actionType: 'create',
        endpoint: '/api/services',
        method: 'POST',
        payload,
        description: `Service ${payload.serviceNumber}: ${validItems.length || 1} item(s) @ ${currency}${payload.totalCost}`,
        bikeId: activeBike.id,
      });

      if (!res.success) {
        throw new Error(res.error || 'Failed to save service record');
      }

      onSuccess();
      if (res.offlineQueued) {
        setOfflineNotice(res.message);
        setTimeout(() => {
          setOfflineNotice(null);
          onClose();
        }, 1500);
      } else {
        onClose();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error saving service record');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => !isOpen && onClose()}
      title={editingRecord ? 'Edit Service Details' : 'Log Motorcycle Service'}
      description={`Add multiple tasks, parts, and costs for ${activeBike?.name || 'your bike'} in one service`}
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {offlineNotice && (
          <div className="flex items-center gap-2 p-3 text-xs bg-amber-500/15 border border-amber-500/30 text-amber-300 rounded-xl">
            <Database className="w-4 h-4 shrink-0 text-amber-400" />
            <span>{offlineNotice}</span>
          </div>
        )}

        {/* Service Visit Metadata */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="col-span-2 sm:col-span-1">
            <Label required>Date</Label>
            <Input
              type="date"
              value={serviceDate}
              onChange={(e) => setServiceDate(e.target.value)}
              required
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label required>Odometer ({distanceUnit})</Label>
            <Input
              type="number"
              min={0}
              value={odometer}
              onChange={(e) => setOdometer(Number(e.target.value))}
              required
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label required>Service Type</Label>
            <select
              value={SERVICE_TYPE_OPTIONS.includes(serviceType) ? serviceType : 'Custom Service'}
              onChange={(e) => setServiceType(e.target.value)}
              className="flex h-11 w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 focus:border-amber-500 focus:outline-none"
            >
              {SERVICE_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label>Invoice / SRV #</Label>
            <Input
              value={serviceNumber}
              onChange={(e) => setServiceNumber(e.target.value)}
              placeholder="SRV-001"
            />
          </div>
        </div>

        <div>
          <Label required>Service Center / Mechanic</Label>
          <Input
            value={serviceCenter}
            onChange={(e) => setServiceCenter(e.target.value)}
            placeholder="e.g. Royal Enfield Authorized Service, Local Mechanic, Home DIY"
            required
          />
        </div>

        {/* Multi-Item Tasks & Parts Section */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <Label className="mb-0 text-amber-300">
                Tasks Performed &amp; Parts Replaced (Multi-Item)
              </Label>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tap quick tasks to add multiple items at once, or add custom rows below
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 self-start sm:self-auto">
              {items.filter((i) => i.itemName.trim()).length} item(s)
            </span>
          </div>

          {/* Quick-Add Checklist Chips */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SERVICE_TASKS.map((task) => {
              const active = isQuickTaskActive(task);
              return (
                <button
                  key={task}
                  type="button"
                  onClick={() => toggleQuickTask(task)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    active
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                  }`}
                >
                  {active ? <Check className="w-3 h-3 text-amber-400" /> : <Plus className="w-3 h-3 text-slate-500" />}
                  {task}
                </button>
              );
            })}
          </div>

          {/* Dynamic Item Rows */}
          <div className="space-y-2.5 pt-1">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-2.5 space-y-2"
              >
                <div className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-12 sm:col-span-5">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Item / Work #{idx + 1}
                    </label>
                    <input
                      type="text"
                      value={item.itemName}
                      onChange={(e) => updateItemRow(item.id, 'itemName', e.target.value)}
                      placeholder="e.g. Motul 15W50 Engine Oil"
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="col-span-4 sm:col-span-2">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Qty
                    </label>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={item.quantity}
                      onChange={(e) => updateItemRow(item.id, 'quantity', e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="col-span-4 sm:col-span-2">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Price ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => updateItemRow(item.id, 'unitPrice', e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="col-span-3 sm:col-span-2">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Total ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.totalPrice}
                      onChange={(e) => updateItemRow(item.id, 'totalPrice', Number(e.target.value))}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs font-semibold text-amber-300 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="col-span-1 flex justify-end pt-4">
                    <button
                      type="button"
                      onClick={() => removeItemRow(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={item.notes || ''}
                    onChange={(e) => updateItemRow(item.id, 'notes', e.target.value)}
                    placeholder="Optional item note (e.g. OEM part, cleaned & lubed, replaced)"
                    className="flex h-8 w-full rounded-lg border border-slate-800/70 bg-slate-950/60 px-2.5 text-[11px] text-slate-300 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addEmptyItemRow}
            className="w-full text-xs border-dashed"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Another Part / Service Task
          </Button>
        </div>

        {/* Cost Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <Label>Parts Cost ({currency})</Label>
            <Input type="number" value={partsCost} readOnly className="opacity-80 cursor-default" />
          </div>
          <div>
            <Label>Labour Cost ({currency})</Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={labourCost}
              onChange={(e) => setLabourCost(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <Label>Other Cost ({currency})</Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={otherCost}
              onChange={(e) => setOtherCost(Number(e.target.value) || 0)}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label required className="mb-0">
                Total ({currency})
              </Label>
              {manualTotalCost !== null && (
                <button
                  type="button"
                  onClick={() => setManualTotalCost(null)}
                  className="text-[10px] text-amber-400 hover:underline font-semibold"
                >
                  Auto
                </button>
              )}
            </div>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={effectiveTotalCost}
              onChange={(e) => setManualTotalCost(Number(e.target.value) || 0)}
              required
            />
          </div>
        </div>

        {/* Summary & Next Service Schedule */}
        <div>
          <Label>Service Summary (Auto-filled from items if left blank)</Label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Periodic 10,000 km service with oil, filter & chain adjustment"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Label>Next Due Odometer ({distanceUnit})</Label>
            <Input
              type="number"
              min={0}
              value={nextServiceOdometer}
              onChange={(e) => setNextServiceOdometer(e.target.value)}
              placeholder="e.g. 15000"
            />
          </div>
          <div>
            <Label>Next Due Date</Label>
            <Input
              type="date"
              value={nextServiceDate}
              onChange={(e) => setNextServiceDate(e.target.value)}
            />
          </div>
          <div>
            <Label>Notes</Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any mechanic remarks"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} variant="primary">
            <Wrench className="w-4 h-4 mr-1.5" />
            {editingRecord ? 'Update Service' : 'Save Service Record'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
