'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { useAuth } from '@/lib/auth/context';
import { syncManager } from '@/lib/offline/sync-manager';
import { JsonAutofillPanel, type JsonAutofillResult } from '@/components/ui/json-autofill-panel';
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
  { code: 'OIL-01', description: 'Engine Oil' },
  { code: 'FLT-01', description: 'Oil Filter' },
  { code: 'AIR-01', description: 'Air Filter' },
  { code: 'CHN-01', description: 'Chain Lubrication' },
  { code: 'CHN-02', description: 'Chain Cleaning' },
  { code: 'BRK-01', description: 'Brake Inspection' },
  { code: 'BRK-02', description: 'Brake Pads' },
  { code: 'SPK-01', description: 'Spark Plug' },
  { code: 'CLT-01', description: 'Coolant' },
  { code: 'TYR-01', description: 'Tyres' },
  { code: 'BAT-01', description: 'Battery' },
  { code: 'CBL-01', description: 'Clutch Cable' },
  { code: 'WSH-01', description: 'Bike Wash' },
  { code: 'CHK-01', description: 'General Checkup' },
];

const SAMPLE_SERVICE_JSON = {
  serviceNumber: 'SRV-2045',
  serviceDate: '2026-11-28',
  odometer: 12500,
  serviceCenter: 'Royal Enfield Authorized Service Center',
  serviceType: 'Scheduled Service',
  labourCost: 650,
  otherCost: 120,
  nextServiceOdometer: 17500,
  nextServiceDate: '2027-05-28',
  description: 'Periodic 12,500 km service with synthetic oil, oil filter, and chain care',
  notes: 'All torque specs and valve clearances checked.',
  items: [
    {
      code: 'ENG-15W50',
      description: 'Motul 7100 15W50 Engine Oil',
      qty: 2.5,
      price: 620,
      discountAmount: 50,
      cgstSgst: 18,
      cgst: 135,
      sgst: 135,
      igst: 0,
      customerAmount: 1770,
      amount: 1770,
      notes: '2.5L sump capacity',
    },
    {
      code: 'OEM-FLT-09',
      description: 'Oil Filter & O-Ring Kit',
      qty: 1,
      price: 200,
      discountAmount: 0,
      cgstSgst: 18,
      cgst: 18,
      sgst: 18,
      igst: 0,
      customerAmount: 236,
      amount: 236,
      notes: 'OEM genuine replacement',
    },
    {
      code: 'CHN-LUBE-01',
      description: 'Chain Cleaning & Lubrication',
      qty: 1,
      price: 250,
      discountAmount: 25,
      cgstSgst: 18,
      cgst: 20.25,
      sgst: 20.25,
      igst: 0,
      customerAmount: 265.5,
      amount: 265.5,
      notes: 'Cleaned and lubed',
    },
  ],
};

interface EditableServiceItem extends ServiceItem {
  id: string;
  customerManual?: boolean;
}

interface ServiceRecordModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editingRecord?: ServiceRecord | null;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function createRowId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `srv_item_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyItem(overrides: Partial<EditableServiceItem> = {}): EditableServiceItem {
  return {
    id: createRowId(),
    code: '',
    itemName: '',
    description: '',
    quantity: 1,
    unitPrice: 0,
    discountAmount: 0,
    cgstSgstRate: 0,
    cgst: 0,
    sgst: 0,
    igst: 0,
    customerAmount: 0,
    totalPrice: 0,
    notes: '',
    customerManual: false,
    ...overrides,
  };
}

function defaultServiceNumber(): string {
  return `SRV-${String(Date.now()).slice(-4)}`;
}

function parseNumeric(value: unknown, fallback = 0): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[%₹$,\s]/g, '').trim();
    if (!cleaned) return fallback;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : fallback;
  }
  return fallback;
}

function recomputeItemAmounts(
  item: EditableServiceItem,
  recalculateGstFromRate: boolean
): EditableServiceItem {
  const qty = Math.max(0, Number(item.quantity) || 0);
  const price = Math.max(0, Number(item.unitPrice) || 0);
  const discount = Math.max(0, Number(item.discountAmount) || 0);
  const taxable = Math.max(0, round2(qty * price - discount));

  let cgst = Math.max(0, Number(item.cgst) || 0);
  let sgst = Math.max(0, Number(item.sgst) || 0);
  const igst = Math.max(0, Number(item.igst) || 0);
  const rate = Math.max(0, Number(item.cgstSgstRate) || 0);

  if (recalculateGstFromRate) {
    if (rate > 0) {
      const half = round2((taxable * (rate / 2)) / 100);
      cgst = half;
      sgst = half;
    } else {
      cgst = 0;
      sgst = 0;
    }
  }

  const amount = round2(taxable + cgst + sgst + igst);
  const customerAmount = item.customerManual ? Number(item.customerAmount) || 0 : amount;

  return {
    ...item,
    cgst,
    sgst,
    igst,
    totalPrice: amount,
    customerAmount,
  };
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
  const [items, setItems] = useState<EditableServiceItem[]>([createEmptyItem()]);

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
          ? editingRecord.items.map((item) => {
              const amount = Number(item.totalPrice) || 0;
              const custAmt =
                item.customerAmount !== undefined ? Number(item.customerAmount) : amount;
              return createEmptyItem({
                id: item.id || createRowId(),
                code: item.code || '',
                itemName: item.itemName,
                description: item.description || item.itemName,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                discountAmount: item.discountAmount || 0,
                cgstSgstRate: item.cgstSgstRate || 0,
                cgst: item.cgst || 0,
                sgst: item.sgst || 0,
                igst: item.igst || 0,
                customerAmount: custAmt,
                totalPrice: amount,
                notes: item.notes || '',
                customerManual: Math.abs(custAmt - amount) > 0.01,
              });
            })
          : [createEmptyItem()];
      setItems(loadedItems);

      const computedCustomerParts = loadedItems.reduce(
        (sum, i) => sum + (Number(i.customerAmount ?? i.totalPrice) || 0),
        0
      );
      const computedSum =
        computedCustomerParts + (editingRecord.labourCost || 0) + (editingRecord.otherCost || 0);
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
      setItems([createEmptyItem()]);
    }
  }, [open, editingRecord, activeBike?.currentOdometer]);

  const partsCost = useMemo(
    () => round2(items.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0)),
    [items]
  );

  const customerItemsTotal = useMemo(
    () =>
      round2(
        items.reduce((sum, item) => sum + (Number(item.customerAmount ?? item.totalPrice) || 0), 0)
      ),
    [items]
  );

  const taxSummary = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        acc.discount += Number(item.discountAmount) || 0;
        acc.cgst += Number(item.cgst) || 0;
        acc.sgst += Number(item.sgst) || 0;
        acc.igst += Number(item.igst) || 0;
        return acc;
      },
      { discount: 0, cgst: 0, sgst: 0, igst: 0 }
    );
  }, [items]);

  const calculatedTotal = useMemo(
    () =>
      round2(customerItemsTotal + (Number(labourCost) || 0) + (Number(otherCost) || 0)),
    [customerItemsTotal, labourCost, otherCost]
  );

  const effectiveTotalCost = manualTotalCost !== null ? manualTotalCost : calculatedTotal;

  const isQuickTaskActive = (taskDescription: string) =>
    items.some(
      (item) =>
        (item.description || item.itemName).trim().toLowerCase() ===
        taskDescription.trim().toLowerCase()
    );

  const toggleQuickTask = (task: { code: string; description: string }) => {
    const existingIndex = items.findIndex(
      (item) =>
        (item.description || item.itemName).trim().toLowerCase() ===
        task.description.trim().toLowerCase()
    );

    if (existingIndex >= 0) {
      const next = items.filter((_, idx) => idx !== existingIndex);
      setItems(next.length > 0 ? next : [createEmptyItem()]);
      return;
    }

    const blankIndex = items.findIndex(
      (item) => (item.description || item.itemName).trim() === ''
    );
    if (blankIndex >= 0) {
      setItems((prev) =>
        prev.map((item, idx) =>
          idx === blankIndex
            ? {
                ...item,
                code: item.code || task.code,
                itemName: task.description,
                description: task.description,
              }
            : item
        )
      );
    } else {
      setItems((prev) => [
        ...prev,
        createEmptyItem({
          code: task.code,
          itemName: task.description,
          description: task.description,
        }),
      ]);
    }
  };

  const addEmptyItemRow = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const updateItemRow = (
    id: string,
    field: keyof EditableServiceItem,
    rawValue: string | number
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        if (field === 'description' || field === 'itemName') {
          const text = String(rawValue);
          return { ...item, description: text, itemName: text };
        }

        if (field === 'code' || field === 'notes') {
          return { ...item, [field]: String(rawValue) };
        }

        const num = Number(rawValue);
        const safeNum = Number.isFinite(num) ? num : 0;

        if (field === 'customerAmount') {
          return { ...item, customerAmount: safeNum, customerManual: true };
        }

        if (field === 'totalPrice') {
          return {
            ...item,
            totalPrice: safeNum,
            customerAmount: item.customerManual ? item.customerAmount : safeNum,
          };
        }

        const updated: EditableServiceItem = { ...item, [field]: safeNum };

        if (
          field === 'quantity' ||
          field === 'unitPrice' ||
          field === 'discountAmount' ||
          field === 'cgstSgstRate'
        ) {
          return recomputeItemAmounts(updated, true);
        }

        if (field === 'cgst' || field === 'sgst' || field === 'igst') {
          return recomputeItemAmounts(updated, false);
        }

        return updated;
      })
    );
  };

  const removeItemRow = (id: string) => {
    setItems((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return filtered.length > 0 ? filtered : [createEmptyItem()];
    });
  };

  const handleApplyJson = (parsed: unknown): JsonAutofillResult => {
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, message: 'JSON must be a service object or an array of service items.' };
    }

    const rawItemsArray = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as Record<string, unknown>).items)
      ? ((parsed as Record<string, unknown>).items as unknown[])
      : null;

    if (!Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      if (typeof obj.serviceNumber === 'string' && obj.serviceNumber.trim()) {
        setServiceNumber(obj.serviceNumber.trim());
      }
      if (typeof obj.serviceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.serviceDate.trim())) {
        setServiceDate(obj.serviceDate.trim());
      }
      if (obj.odometer !== undefined) setOdometer(parseNumeric(obj.odometer, odometer));
      if (typeof obj.serviceCenter === 'string') setServiceCenter(obj.serviceCenter);
      if (typeof obj.serviceType === 'string' && obj.serviceType.trim()) {
        setServiceType(obj.serviceType.trim());
      }
      if (obj.labourCost !== undefined) setLabourCost(parseNumeric(obj.labourCost, 0));
      if (obj.otherCost !== undefined) setOtherCost(parseNumeric(obj.otherCost, 0));
      if (typeof obj.description === 'string') setDescription(obj.description);
      if (typeof obj.notes === 'string') setNotes(obj.notes);
      if (typeof obj.nextServiceDate === 'string') setNextServiceDate(obj.nextServiceDate);
      if (obj.nextServiceOdometer !== undefined && obj.nextServiceOdometer !== '') {
        setNextServiceOdometer(String(parseNumeric(obj.nextServiceOdometer, 0)));
      }
      if (obj.totalCost !== undefined) {
        setManualTotalCost(parseNumeric(obj.totalCost, 0));
      } else {
        setManualTotalCost(null);
      }
    }

    if (rawItemsArray && rawItemsArray.length > 0) {
      const mappedItems: EditableServiceItem[] = rawItemsArray
        .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
        .map((entry) => {
          const desc = String(entry.description ?? entry.itemName ?? '').trim();
          const qty = Math.max(0.1, parseNumeric(entry.qty ?? entry.quantity, 1));
          const price = Math.max(0, parseNumeric(entry.price ?? entry.unitPrice, 0));
          const discountAmount = Math.max(
            0,
            parseNumeric(entry.discountAmount ?? entry.discount ?? entry.discount_amount, 0)
          );
          const cgstSgstRate = Math.max(
            0,
            parseNumeric(entry.cgstSgst ?? entry.cgstSgstRate ?? entry.gstRate ?? entry.cgst_sgst, 0)
          );

          const hasExplicitTax =
            entry.cgst !== undefined || entry.sgst !== undefined || entry.igst !== undefined;
          const taxable = Math.max(0, round2(qty * price - discountAmount));
          const autoHalfTax =
            cgstSgstRate > 0 ? round2((taxable * (cgstSgstRate / 2)) / 100) : 0;

          const cgst =
            entry.cgst !== undefined ? Math.max(0, parseNumeric(entry.cgst, 0)) : autoHalfTax;
          const sgst =
            entry.sgst !== undefined ? Math.max(0, parseNumeric(entry.sgst, 0)) : autoHalfTax;
          const igst = Math.max(0, parseNumeric(entry.igst, 0));

          const computedAmount = round2(taxable + cgst + sgst + igst);
          const hasExplicitAmount =
            entry.amount !== undefined || entry.totalPrice !== undefined || entry.total !== undefined;
          const amount = hasExplicitAmount
            ? Math.max(0, parseNumeric(entry.amount ?? entry.totalPrice ?? entry.total, computedAmount))
            : computedAmount;

          const hasCustomerAmount =
            entry.customerAmount !== undefined || entry.customer_amount !== undefined;
          const customerAmount = hasCustomerAmount
            ? Math.max(0, parseNumeric(entry.customerAmount ?? entry.customer_amount, amount))
            : amount;

          return createEmptyItem({
            code: typeof entry.code === 'string' ? entry.code.trim() : '',
            itemName: desc,
            description: desc,
            quantity: qty,
            unitPrice: price,
            discountAmount,
            cgstSgstRate,
            cgst: hasExplicitTax ? cgst : autoHalfTax,
            sgst: hasExplicitTax ? sgst : autoHalfTax,
            igst,
            totalPrice: amount,
            customerAmount,
            notes: typeof entry.notes === 'string' ? entry.notes : '',
            customerManual: hasCustomerAmount && Math.abs(customerAmount - amount) > 0.01,
          });
        });

      if (mappedItems.length > 0) {
        setItems(mappedItems);
      }
      return {
        ok: true,
        message: `Auto-filled ${mappedItems.length} item(s) from JSON. Review and submit when ready.`,
      };
    }

    return {
      ok: true,
      message: 'Service details auto-filled from JSON. Review and submit when ready.',
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBike) return;

    const validItems = items
      .filter((item) => (item.description || item.itemName).trim().length > 0)
      .map((item) => {
        const desc = (item.description || item.itemName).trim();
        return {
          id: item.id,
          code: item.code?.trim() || undefined,
          itemName: desc,
          description: desc,
          quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,
          unitPrice: Number(item.unitPrice) || 0,
          discountAmount: Number(item.discountAmount) || 0,
          cgstSgstRate: Number(item.cgstSgstRate) || 0,
          cgst: Number(item.cgst) || 0,
          sgst: Number(item.sgst) || 0,
          igst: Number(item.igst) || 0,
          customerAmount:
            item.customerAmount !== undefined ? Number(item.customerAmount) : Number(item.totalPrice) || 0,
          totalPrice: Number(item.totalPrice) || 0,
          notes: item.notes?.trim() || undefined,
        };
      });

    const resolvedDescription =
      description.trim() ||
      (validItems.length > 0
        ? validItems.map((i) => i.description || i.itemName).join(', ')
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
      description={`Add multiple itemized tasks with GST/discounts or import from JSON for ${activeBike?.name || 'your bike'}`}
      className="max-w-4xl"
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

        {/* JSON Auto-Fill + Sample Copy / Download */}
        <JsonAutofillPanel
          title="Import Service Data from JSON"
          description="Paste invoice JSON or upload a .json file to auto-fill all fields and line items"
          sampleData={SAMPLE_SERVICE_JSON}
          sampleFilename="service-invoice-sample.json"
          onApply={handleApplyJson}
        />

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
                Itemized Work, Parts &amp; Tax Breakdown
              </Label>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tap quick tasks or add rows with Code, Description, Qty, Price, Discount, CGST/SGST/IGST, Customer Amt &amp; Amount
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 self-start sm:self-auto">
              {items.filter((i) => (i.description || i.itemName).trim()).length} item(s)
            </span>
          </div>

          {/* Quick-Add Checklist Chips */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SERVICE_TASKS.map((task) => {
              const active = isQuickTaskActive(task.description);
              return (
                <button
                  key={task.code}
                  type="button"
                  onClick={() => toggleQuickTask(task)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    active
                      ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                  }`}
                >
                  {active ? (
                    <Check className="w-3 h-3 text-amber-400" />
                  ) : (
                    <Plus className="w-3 h-3 text-slate-500" />
                  )}
                  {task.description}
                </button>
              );
            })}
          </div>

          {/* Dynamic Item Rows */}
          <div className="space-y-3 pt-1">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800/70">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    Item #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItemRow(item.id)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                    title="Remove item"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>

                {/* Row 1: Code, Description, Qty, Price, Discount */}
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-4 sm:col-span-2">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Code
                    </label>
                    <input
                      type="text"
                      value={item.code || ''}
                      onChange={(e) => updateItemRow(item.id, 'code', e.target.value)}
                      placeholder="ENG-01"
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="col-span-8 sm:col-span-4">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={item.description ?? item.itemName}
                      onChange={(e) => updateItemRow(item.id, 'description', e.target.value)}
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

                  <div className="col-span-4 sm:col-span-2">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Discount ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.discountAmount ?? 0}
                      onChange={(e) => updateItemRow(item.id, 'discountAmount', e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Row 2: CGST/SGST %, CGST, SGST, IGST, Customer Amount, Amount */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      CGST/SGST %
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={item.cgstSgstRate ?? 0}
                      onChange={(e) => updateItemRow(item.id, 'cgstSgstRate', e.target.value)}
                      placeholder="18"
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      CGST ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.cgst ?? 0}
                      onChange={(e) => updateItemRow(item.id, 'cgst', e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      SGST ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.sgst ?? 0}
                      onChange={(e) => updateItemRow(item.id, 'sgst', e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      IGST ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.igst ?? 0}
                      onChange={(e) => updateItemRow(item.id, 'igst', e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Customer Amt ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.customerAmount ?? item.totalPrice}
                      onChange={(e) => updateItemRow(item.id, 'customerAmount', e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs font-semibold text-emerald-300 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                      Amount ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.totalPrice}
                      onChange={(e) => updateItemRow(item.id, 'totalPrice', e.target.value)}
                      className="flex h-9 w-full rounded-lg border border-slate-800 bg-slate-950 px-2 text-xs font-semibold text-amber-300 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={item.notes || ''}
                    onChange={(e) => updateItemRow(item.id, 'notes', e.target.value)}
                    placeholder="Optional item note (e.g. OEM part, warranty claim, replaced)"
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

          {(taxSummary.discount > 0 ||
            taxSummary.cgst > 0 ||
            taxSummary.sgst > 0 ||
            taxSummary.igst > 0) && (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-400">
              <span>
                Discount: <strong className="text-slate-200">{currency}{round2(taxSummary.discount).toLocaleString()}</strong>
              </span>
              <span>
                CGST: <strong className="text-slate-200">{currency}{round2(taxSummary.cgst).toLocaleString()}</strong>
              </span>
              <span>
                SGST: <strong className="text-slate-200">{currency}{round2(taxSummary.sgst).toLocaleString()}</strong>
              </span>
              <span>
                IGST: <strong className="text-slate-200">{currency}{round2(taxSummary.igst).toLocaleString()}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Cost Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <Label>Items Amount ({currency})</Label>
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
                Customer Total ({currency})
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
