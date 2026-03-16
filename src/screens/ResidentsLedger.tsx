import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { Users, CheckCircle, AlertCircle, Search, MoreVertical, X, Wallet } from 'lucide-react';

interface LedgerStats {
    totalResidents: number;
    fullyPaidCount: number;
    totalOutstanding: number;
}

interface LedgerRow {
    flatNumber: string;
    residentName: string;
    months: Record<number, string | null>;
    totalPending: number;
}

const MONTH_LABELS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const FULL_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const currentYear = new Date().getFullYear();
const YEARS = [currentYear - 2, currentYear - 1, currentYear];

export default function ResidentsLedger() {
    const [year, setYear] = useState(currentYear);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [stats, setStats] = useState<LedgerStats | null>(null);
    const [rows, setRows] = useState<LedgerRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const pageSize = 10;

    // Action menu state
    const [openMenuFlat, setOpenMenuFlat] = useState<string | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    // Modal state
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedRow, setSelectedRow] = useState<LedgerRow | null>(null);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentMode, setPaymentMode] = useState('Cash');
    const [paymentRemarks, setPaymentRemarks] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [statsRes, ledgerRes] = await Promise.all([
                api.get(`/admin/residents/ledger/stats?year=${year}`),
                api.get(`/admin/residents/ledger?year=${year}&search=${encodeURIComponent(search)}&status=${statusFilter}`)
            ]);
            setStats(statsRes.data);
            setRows(ledgerRes.data);
            setPage(0);
        } catch (err) {
            console.error("Failed to fetch ledger data", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [year, statusFilter]);

    // debounce search
    useEffect(() => {
        const timer = setTimeout(fetchData, 400);
        return () => clearTimeout(timer);
    }, [search]);

    // Close dropdown on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setOpenMenuFlat(null);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const paginatedRows = rows.slice(page * pageSize, (page + 1) * pageSize);
    const totalPages = Math.ceil(rows.length / pageSize);



    const getLastBillMonth = (row: LedgerRow) => {
        for (let m = 12; m >= 1; m--) {
            if (row.months[m] !== null) return m;
        }
        return null;
    };

    const openPaymentModal = (row: LedgerRow) => {
        setSelectedRow(row);
        setOpenMenuFlat(null);
        setPaymentAmount(row.totalPending > 0 ? row.totalPending.toString() : '');
        setPaymentMode('Cash');
        setPaymentRemarks('');
        setShowPaymentModal(true);
    };

    const handleRecordPayment = async () => {
        if (!selectedRow) return;
        setSubmitting(true);
        try {
            await api.post('/admin/residents/record-payment', {
                flatNumber: selectedRow.flatNumber,
                year,
                amount: parseFloat(paymentAmount) || 0,
                paymentMode,
                remarks: paymentRemarks,
            });
            setShowPaymentModal(false);
            fetchData(); // refresh
        } catch (err) {
            console.error('Failed to record payment', err);
            alert('Failed to record payment. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusIcon = (status: string | null) => {
        if (status === 'paid') return <span className="inline-block w-5 h-5 rounded-full bg-emerald-500 text-white text-xs flex items-center justify-center">✓</span>;
        if (status === 'pending') return <span className="inline-block w-5 h-5 rounded-full bg-amber-500 text-white text-xs flex items-center justify-center">!</span>;
        return <span className="inline-block w-5 h-5 rounded-full border-2 border-gray-300 dark:border-slate-600"></span>;
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    };

    const getAvatarColor = (name: string) => {
        const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-indigo-500'];
        let hash = 0;
        for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
        return colors[Math.abs(hash) % colors.length];
    };

    // Compute pending info for the modal
    const modalPendingMonths = selectedRow
        ? Object.entries(selectedRow.months)
            .filter(([, s]) => s === 'pending')
            .map(([m]) => parseInt(m))
        : [];
    const modalLastBillMonth = selectedRow ? getLastBillMonth(selectedRow) : null;

    return (
        <div className="max-w-[1400px] mx-auto space-y-6">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Residents & Maintenance Ledger</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Track payment status for all residents</p>
                </div>
                <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search by Flat or Name..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10 pr-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm w-72 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                </div>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Total Residents</p>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalResidents}</p>
                        </div>
                        <div className="h-14 w-14 bg-blue-50 rounded-full flex items-center justify-center">
                            <Users size={24} className="text-blue-500" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Fully Paid ({year})</p>
                            <p className="text-3xl font-bold text-emerald-600">{stats.fullyPaidCount}</p>
                        </div>
                        <div className="h-14 w-14 bg-emerald-50 rounded-full flex items-center justify-center">
                            <CheckCircle size={24} className="text-emerald-500" />
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Total Outstanding ({year})</p>
                            <p className="text-3xl font-bold text-red-500">₹{stats.totalOutstanding.toLocaleString('en-IN')}</p>
                        </div>
                        <div className="h-14 w-14 bg-red-50 rounded-full flex items-center justify-center">
                            <AlertCircle size={24} className="text-red-500" />
                        </div>
                    </div>
                </div>
            )}

            {/* Filters Row */}
            <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-4 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
                <div className="flex items-center gap-6">
                    {/* Year Tabs */}
                    <div className="flex items-center gap-1">
                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mr-2">Select Year</span>
                        {YEARS.map(y => (
                            <button
                                key={y}
                                onClick={() => setYear(y)}
                                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                                    y === year
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600 dark:bg-slate-700'
                                }`}
                            >
                                {y}
                            </button>
                        ))}
                    </div>

                    {/* Status Filter */}
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Status Filter</span>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-slate-800 focus:ring-emerald-500 focus:border-emerald-500"
                        >
                            <option value="all">All Statuses</option>
                            <option value="fully_paid">Fully Paid</option>
                            <option value="has_pending">Has Pending</option>
                        </select>
                    </div>
                </div>

                {/* Legend */}
                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span> Paid</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span> Pending</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full border-2 border-gray-300 dark:border-slate-600 inline-block"></span> N/A</span>
                </div>
            </div>

            {/* Ledger Table */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-gray-50 dark:bg-slate-900 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700">
                            <tr>
                                <th className="px-4 py-3 font-semibold w-28">Flat No.</th>
                                <th className="px-4 py-3 font-semibold w-44">Resident Name</th>
                                {MONTH_LABELS.map(m => (
                                    <th key={m} className="px-2 py-3 font-semibold text-center text-xs w-12">{m}</th>
                                ))}
                                <th className="px-4 py-3 font-semibold text-center w-16">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading && (
                                <tr><td colSpan={15} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">Loading ledger...</td></tr>
                            )}
                            {!loading && paginatedRows.length === 0 && (
                                <tr><td colSpan={15} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">No residents found.</td></tr>
                            )}
                            {!loading && paginatedRows.map((row) => (
                                <tr key={row.flatNumber} className="hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 transition-colors">
                                    <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">{row.flatNumber}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-7 h-7 rounded-full ${getAvatarColor(row.residentName)} flex items-center justify-center text-white text-xs font-bold`}>
                                                {getInitials(row.residentName)}
                                            </div>
                                            <span className="text-gray-700 dark:text-gray-200">{row.residentName}</span>
                                        </div>
                                    </td>
                                    {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                                        <td key={m} className="px-2 py-3 text-center">
                                            {getStatusIcon(row.months[m])}
                                        </td>
                                    ))}
                                    <td className="px-4 py-3 text-center relative">
                                        <button
                                            className="text-gray-400 hover:text-gray-600 dark:text-gray-300"
                                            onClick={() => setOpenMenuFlat(openMenuFlat === row.flatNumber ? null : row.flatNumber)}
                                        >
                                            <MoreVertical size={16} />
                                        </button>
                                        {openMenuFlat === row.flatNumber && (
                                            <div ref={menuRef} className="absolute right-4 top-10 z-20 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-lg py-1 w-48">
                                                <button
                                                    onClick={() => openPaymentModal(row)}
                                                    className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2"
                                                >
                                                    <Wallet size={14} />
                                                    Record Manual Payment
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {rows.length > 0 && (
                    <div className="px-6 py-4 border-t border-gray-200 dark:border-slate-700 flex items-center justify-between">
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Showing {page * pageSize + 1}-{Math.min((page + 1) * pageSize, rows.length)} of {rows.length} residents
                        </p>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setPage(p => Math.max(0, p - 1))}
                                disabled={page === 0}
                                className="px-3 py-1.5 rounded-lg text-sm border border-gray-300 dark:border-slate-600 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 transition-colors"
                            >
                                ‹
                            </button>
                            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                let pageNum: number;
                                if (totalPages <= 5) {
                                    pageNum = i;
                                } else if (page < 3) {
                                    pageNum = i;
                                } else if (page > totalPages - 4) {
                                    pageNum = totalPages - 5 + i;
                                } else {
                                    pageNum = page - 2 + i;
                                }
                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => setPage(pageNum)}
                                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                                            page === pageNum
                                                ? 'bg-emerald-600 text-white'
                                                : 'border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900'
                                        }`}
                                    >
                                        {pageNum + 1}
                                    </button>
                                );
                            })}
                            {totalPages > 5 && page < totalPages - 3 && (
                                <>
                                    <span className="px-1 text-gray-400">…</span>
                                    <button
                                        onClick={() => setPage(totalPages - 1)}
                                        className="px-3 py-1.5 rounded-lg text-sm border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 transition-colors"
                                    >
                                        {totalPages}
                                    </button>
                                </>
                            )}
                            <button
                                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                                disabled={page >= totalPages - 1}
                                className="px-3 py-1.5 rounded-lg text-sm border border-gray-300 dark:border-slate-600 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 transition-colors"
                            >
                                ›
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Manual Payment Modal */}
            {showPaymentModal && selectedRow && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-[#1a2332] rounded-2xl w-full max-w-lg shadow-2xl border border-gray-700/50">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between px-6 pt-6 pb-4">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 bg-amber-500/20 rounded-lg flex items-center justify-center">
                                    <Wallet size={18} className="text-amber-400" />
                                </div>
                                <h2 className="text-lg font-bold text-amber-400">Manual Payment Update</h2>
                            </div>
                            <button
                                onClick={() => setShowPaymentModal(false)}
                                className="text-gray-400 hover:text-white transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="px-6 pb-6 space-y-5">
                            {/* Resident/Flat */}
                            <div>
                                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                                    Select Resident / Flat
                                </label>
                                <div className="bg-[#0f1923] border border-gray-600/50 rounded-xl px-4 py-3 text-gray-200 text-sm">
                                    {selectedRow.flatNumber} ({selectedRow.residentName})
                                </div>
                            </div>

                            {/* Pending Info Card */}
                            <div className="bg-[#0f1923] border border-gray-600/30 rounded-xl px-5 py-4 flex justify-between items-center">
                                <div>
                                    <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
                                        Pending Months
                                    </p>
                                    <p className="text-sm text-gray-300">
                                        {modalPendingMonths.length > 0
                                            ? modalPendingMonths.map(m => FULL_MONTHS[m - 1]).join(', ')
                                            : 'None'
                                        }
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                        Last Bill Date
                                    </p>
                                    <p className="text-sm text-gray-200">
                                        {modalLastBillMonth
                                            ? `${FULL_MONTHS[modalLastBillMonth - 1]} 1, ${year}`
                                            : 'N/A'
                                        }
                                    </p>
                                </div>
                            </div>

                            {/* Amount & Mode */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                                        Amount Received
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">₹</span>
                                        <input
                                            type="number"
                                            value={paymentAmount}
                                            onChange={(e) => setPaymentAmount(e.target.value)}
                                            placeholder="0"
                                            className="w-full bg-[#0f1923] border border-gray-600/50 rounded-xl pl-8 pr-4 py-3 text-gray-200 text-sm focus:ring-amber-500 focus:border-amber-500 outline-none"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                                        Payment Mode
                                    </label>
                                    <select
                                        value={paymentMode}
                                        onChange={(e) => setPaymentMode(e.target.value)}
                                        className="w-full bg-[#0f1923] border border-gray-600/50 rounded-xl px-4 py-3 text-gray-200 text-sm focus:ring-amber-500 focus:border-amber-500 outline-none appearance-none"
                                    >
                                        <option value="Cash">Cash</option>
                                        <option value="UPI">UPI</option>
                                        <option value="Bank Transfer">Bank Transfer</option>
                                        <option value="Cheque">Cheque</option>
                                    </select>
                                </div>
                            </div>

                            {/* Notes / Remarks */}
                            <div>
                                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                                    Notes / Remarks
                                </label>
                                <textarea
                                    value={paymentRemarks}
                                    onChange={(e) => setPaymentRemarks(e.target.value)}
                                    placeholder="Add payment reference or remarks..."
                                    rows={3}
                                    className="w-full bg-[#0f1923] border border-gray-600/50 rounded-xl px-4 py-3 text-gray-200 text-sm resize-none focus:ring-amber-500 focus:border-amber-500 outline-none"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 pt-1">
                                <button
                                    onClick={() => setShowPaymentModal(false)}
                                    className="flex-1 px-4 py-3 rounded-xl border border-gray-600 text-gray-300 font-medium text-sm hover:bg-gray-700/30 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleRecordPayment}
                                    disabled={submitting || modalPendingMonths.length === 0}
                                    className="flex-1 px-4 py-3 rounded-xl bg-amber-500 text-gray-900 dark:text-white font-bold text-sm hover:bg-amber-400 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                                >
                                    <CheckCircle size={16} />
                                    {submitting ? 'Recording...' : 'Record Cash Payment'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
