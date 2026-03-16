import { useEffect, useState, useMemo } from 'react';
import { Wallet, TrendingUp, TrendingDown, Eye, EyeOff, ArrowUpCircle, ArrowDownCircle, RefreshCw, ArrowDownUp, Edit2, X } from 'lucide-react';
import { api } from '../lib/api';

interface FundAuditEntry {
    id: string;
    amount: number;
    type: 'ADDITION' | 'DEDUCTION';
    referenceId: string | null;
    description: string;
    createdAt: string;
    createdBy: string | null;
}

function formatAmount(amount: number) {
    return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(iso: string) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ', ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function getTypeIcon(type: string) {
    if (type === 'ADDITION') return <ArrowUpCircle size={20} className="text-emerald-500 flex-shrink-0" />;
    return <ArrowDownCircle size={20} className="text-red-500 flex-shrink-0" />;
}

function getTypeLabel(description: string) {
    if (description.startsWith('Maintenance received') || description.startsWith('Manual cash payment')) return 'Payment Received';
    if (description.startsWith('Expense Added')) return 'Expense Deducted';
    if (description.startsWith('Fund adjusted') || description.startsWith('Manual')) return 'Manual Adjustment';
    return 'Transaction';
}

export default function SocietyFundLedger() {
    const [entries, setEntries] = useState<FundAuditEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [realBalance, setRealBalance] = useState<number>(0);
    const [showDetails, setShowDetails] = useState(false);
    const [filter, setFilter] = useState<'all' | 'ADDITION' | 'DEDUCTION'>('all');
    const [search, setSearch] = useState('');
    const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

    const [showAdjustModal, setShowAdjustModal] = useState(false);
    const [adjustType, setAdjustType] = useState<'ADD' | 'SUBTRACT'>('ADD');
    const [adjustAmount, setAdjustAmount] = useState('');
    const [adjustRemarks, setAdjustRemarks] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const fetchLedgerAndBalance = async () => {
        setLoading(true);
        try {
            const [auditRes, summaryRes] = await Promise.all([
                api.get('/dashboard/fund/audit'),
                api.get('/dashboard/summary')
            ]);
            // Sort oldest first
            const sorted = [...auditRes.data].sort(
                (a: FundAuditEntry, b: FundAuditEntry) =>
                    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            );
            setEntries(sorted);
            setRealBalance(summaryRes.data.societyFund || 0);
        } catch (err) {
            console.error('Failed to fetch ledger data', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchLedgerAndBalance(); }, []);

    // Compute running balance backward from realBalance
    const entriesWithBalance = useMemo(() => {
        if (entries.length === 0) return [];
        
        const result = new Array(entries.length);
        let current = realBalance;

        // Traverse from newest to oldest
        for (let i = entries.length - 1; i >= 0; i--) {
            const e = entries[i];
            result[i] = { ...e, runningBalance: current };
            
            // Revert this transaction for the previous running balance
            if (e.type === 'ADDITION') current -= e.amount;
            else current += e.amount;
        }

        return result;
    }, [entries, realBalance]);

    const currentBalance = realBalance;

    const totalAdded = entries.filter(e => e.type === 'ADDITION').reduce((s, e) => s + e.amount, 0);
    const totalDeducted = entries.filter(e => e.type === 'DEDUCTION').reduce((s, e) => s + e.amount, 0);

    const handleAdjustSubmit = async () => {
        const amount = parseFloat(adjustAmount);
        if (isNaN(amount) || amount <= 0) {
            alert('Please enter a valid amount.');
            return;
        }
        if (!adjustRemarks.trim()) {
            alert('Please enter remarks.');
            return;
        }

        setSubmitting(true);
        try {
            await api.put('/admin/config/fund', {
                amount,
                type: adjustType,
                remarks: adjustRemarks.trim()
            });
            setShowAdjustModal(false);
            setAdjustAmount('');
            setAdjustRemarks('');
            fetchLedgerAndBalance();
        } catch (err) {
            console.error('Failed to adjust fund', err);
            alert('Failed to adjust fund. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    // Apply filter + search, then sort
    const displayed = useMemo(() => {
        let list = [...entriesWithBalance];
        if (filter !== 'all') list = list.filter(e => e.type === filter);
        if (search.trim()) {
            const q = search.toLowerCase();
            list = list.filter(e => e.description.toLowerCase().includes(q));
        }
        // sort by createdAt
        list.sort((a, b) => {
            const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
            return sortOrder === 'desc' ? -diff : diff;
        });
        return list;
    }, [entriesWithBalance, filter, search, sortOrder]);

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Society Fund Ledger</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">All fund transactions and running balance</p>
                </div>
                <div className="flex items-center gap-3">
                    {/* Display Details toggle */}
                    <button
                        onClick={() => setShowDetails(v => !v)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg border font-medium text-sm transition-colors cursor-pointer ${
                            showDetails
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900'
                        }`}
                    >
                        {showDetails ? <Eye size={16} /> : <EyeOff size={16} />}
                        Display Details
                    </button>
                    <button
                        onClick={fetchLedgerAndBalance}
                        className="p-2 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 transition-colors cursor-pointer"
                        title="Refresh"
                    >
                        <RefreshCw size={16} />
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm p-6 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0">
                        <Wallet size={24} className="text-blue-600" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Current Balance</p>
                            <button 
                                onClick={() => setShowAdjustModal(true)}
                                className="text-blue-600 hover:text-blue-800 transition-colors p-1 rounded-md hover:bg-blue-50"
                                title="Adjust Fund Balance"
                            >
                                <Edit2 size={14} />
                            </button>
                        </div>
                        <p className={`text-2xl font-bold mt-0.5 ${currentBalance >= 0 ? 'text-gray-900 dark:text-white' : 'text-red-600'}`}>
                            {formatAmount(currentBalance)}
                        </p>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm p-6 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0">
                        <TrendingUp size={24} className="text-emerald-600" />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total Added</p>
                        <p className="text-2xl font-bold text-emerald-600 mt-0.5">{formatAmount(totalAdded)}</p>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm p-6 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                        <TrendingDown size={24} className="text-red-500" />
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Total Deducted</p>
                        <p className="text-2xl font-bold text-red-500 mt-0.5">{formatAmount(totalDeducted)}</p>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-4 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm p-4">
                <div className="flex gap-1">
                    {(['all', 'ADDITION', 'DEDUCTION'] as const).map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                                filter === f
                                    ? f === 'all' ? 'bg-gray-800 text-white'
                                        : f === 'ADDITION' ? 'bg-emerald-600 text-white'
                                        : 'bg-red-500 text-white'
                                    : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600 dark:bg-slate-700'
                            }`}
                        >
                            {f === 'all' ? 'All' : f === 'ADDITION' ? '+ Additions' : '− Deductions'}
                        </button>
                    ))}
                </div>
                <input
                    type="text"
                    placeholder="Search transactions..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="ml-auto border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm w-56 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
                {/* Sort order toggle */}
                <button
                    onClick={() => setSortOrder(o => o === 'desc' ? 'asc' : 'desc')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                    title={sortOrder === 'desc' ? 'Showing newest first' : 'Showing oldest first'}
                >
                    <ArrowDownUp size={14} />
                    {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
                </button>
            </div>

            {/* Ledger Table */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm overflow-hidden">
                {loading ? (
                    <div className="px-6 py-16 text-center text-gray-500 dark:text-gray-400">Loading ledger...</div>
                ) : displayed.length === 0 ? (
                    <div className="px-6 py-16 text-center text-gray-500 dark:text-gray-400">No transactions found.</div>
                ) : (
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300">
                            <tr>
                                <th className="px-6 py-3 text-left font-semibold">Date & Time</th>
                                <th className="px-6 py-3 text-left font-semibold">Description</th>
                                <th className="px-6 py-3 text-left font-semibold">Type</th>
                                <th className="px-6 py-3 text-right font-semibold">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {displayed.map((entry) => (
                                <tr key={entry.id} className="hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 transition-colors">
                                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                        {formatDate(entry.createdAt)}
                                    </td>
                                    <td className="px-6 py-4 text-gray-700 dark:text-gray-200 max-w-xs">
                                        {entry.description}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            {getTypeIcon(entry.type)}
                                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                                                entry.type === 'ADDITION'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-red-50 text-red-600'
                                            }`}>
                                                {getTypeLabel(entry.description)}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <span className={`text-base font-bold ${
                                            entry.type === 'ADDITION' ? 'text-emerald-600' : 'text-red-500'
                                        }`}>
                                            {entry.type === 'ADDITION' ? '+' : '−'}
                                            {formatAmount(entry.amount)}
                                        </span>
                                        {/* Running balance shown when toggle is ON */}
                                        {showDetails && (
                                            <div className={`text-xs mt-1 font-medium ${
                                                entry.runningBalance >= 0 ? 'text-gray-400' : 'text-red-400'
                                            }`}>
                                                Balance: {formatAmount(entry.runningBalance)}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {/* Footer: total count */}
                {!loading && displayed.length > 0 && (
                    <div className="px-6 py-3 border-t border-gray-100 dark:border-slate-700 text-xs text-gray-400">
                        Showing {displayed.length} transaction{displayed.length !== 1 ? 's' : ''}
                    </div>
                )}
            </div>

            {/* Manual Adjustment Modal */}
            {showAdjustModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-md shadow-2xl border border-gray-200 dark:border-slate-700">
                        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100 dark:border-slate-700">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Adjust Society Fund</h2>
                            <button onClick={() => setShowAdjustModal(false)} className="text-gray-400 hover:text-gray-600 dark:text-gray-300 transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Adjustment Type</label>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setAdjustType('ADD')}
                                        className={`flex-1 py-2 rounded-lg text-sm font-medium border ${
                                            adjustType === 'ADD'
                                                ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                                                : 'bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900'
                                        }`}
                                    >
                                        Add to Fund
                                    </button>
                                    <button
                                        onClick={() => setAdjustType('SUBTRACT')}
                                        className={`flex-1 py-2 rounded-lg text-sm font-medium border ${
                                            adjustType === 'SUBTRACT'
                                                ? 'bg-red-50 border-red-500 text-red-700'
                                                : 'bg-white dark:bg-slate-800 border-gray-300 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900'
                                        }`}
                                    >
                                        Subtract from Fund
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Amount</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">₹</span>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="0.00"
                                        value={adjustAmount}
                                        onChange={e => setAdjustAmount(e.target.value)}
                                        className="w-full pl-8 pr-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                    />
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    New Balance will be: {formatAmount(adjustType === 'ADD' ? currentBalance + (parseFloat(adjustAmount) || 0) : currentBalance - (parseFloat(adjustAmount) || 0))}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Remarks / Reason</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Correcting previous entry..."
                                    value={adjustRemarks}
                                    onChange={e => setAdjustRemarks(e.target.value)}
                                    className="w-full px-4 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => setShowAdjustModal(false)}
                                    className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAdjustSubmit}
                                    disabled={submitting || !adjustAmount || parseFloat(adjustAmount) <= 0 || !adjustRemarks.trim()}
                                    className="flex-1 px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                                >
                                    {submitting ? 'Saving...' : 'Confirm'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
