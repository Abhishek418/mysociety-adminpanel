import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Clock, Check, X, Image as ImageIcon } from 'lucide-react';

interface PaymentSubmission {
  id: string;
  maintenanceId: string;
  amount: number;
  proofUrl?: string;
  status: string;
  createdAt: string;
  profiles?: {
    fullName: string;
    flatNumber: string;
  };
}

export default function ApprovalsScreen() {
    const [pending, setPending] = useState<PaymentSubmission[]>([]);
    const [loading, setLoading] = useState(true);
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [rejectReason, setRejectReason] = useState('');

    const fetchPending = async () => {
        setLoading(true);
        try {
            const res = await api.get('/admin/payments/pending');
            setPending(res.data);
        } catch (err) {
            console.error("Failed to fetch pending payments", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPending();
    }, []);

    const handleApprove = async (id: string) => {
        try {
            await api.post(`/admin/payments/${id}/approve`);
            setPending(prev => prev.filter(p => p.id !== id));
            alert("Payment Approved");
        } catch (err) {
            console.error(err);
            alert("Failed to approve payment");
        }
    };

    const handleReject = async (id: string) => {
        if (!rejectReason) {
            alert("Please provide a rejection reason.");
            return;
        }
        try {
            await api.post(`/admin/payments/${id}/reject`, { reason: rejectReason });
            setPending(prev => prev.filter(p => p.id !== id));
            setRejectingId(null);
            setRejectReason('');
            alert("Payment Rejected");
        } catch (err) {
            console.error(err);
            alert("Failed to reject payment");
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payment Approvals</h1>
                    <p className="text-gray-500 dark:text-gray-400">Review and authorize resident payment claims</p>
                </div>
                
                <div className="flex bg-white dark:bg-slate-800 rounded-lg p-1 border border-gray-200 dark:border-slate-700">
                     <button className="px-4 py-2 bg-emerald-50 text-emerald-700 font-medium rounded-md text-sm">
                        Pending Queue ({pending.length})
                     </button>
                     <button className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 font-medium rounded-md text-sm">
                        Approval History
                     </button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Pending Amount</p>
                    <p className="text-3xl font-bold text-amber-500 mt-2">
                        ₹{pending.reduce((sum, p) => sum + (p.amount || 0), 0).toLocaleString('en-IN')}
                    </p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Queue Size</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{pending.length} Payments</p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Avg. Processing</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">-- Hours</p>
                </div>
            </div>

            {/* Approvals List */}
            <div className="space-y-4">
                {loading && <p className="text-gray-500 dark:text-gray-400 text-center py-8">Loading queue...</p>}
                
                {!loading && pending.length === 0 && (
                     <div className="bg-white dark:bg-slate-800 p-12 rounded-xl border border-gray-200 dark:border-slate-700 text-center shadow-sm">
                        <Check className="mx-auto h-12 w-12 text-emerald-400 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">All caught up!</h3>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">There are no pending payments to review.</p>
                     </div>
                )}

                {pending.map((item) => (
                    <div key={item.id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 p-6 flex flex-col md:flex-row gap-6 items-start md:items-center">
                        {/* Transaction Icon / Image Preview Placeholder */}
                        <div className="h-24 w-24 flex-shrink-0 bg-gray-100 dark:bg-slate-800 rounded-lg flex flex-col items-center justify-center text-gray-400 overflow-hidden relative group">
                            {item.proofUrl ? (
                                <img src={item.proofUrl} alt="Proof" className="w-full h-full object-cover" />
                            ) : (
                                <ImageIcon size={32} />
                            )}
                            <div className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center text-white text-xs font-semibold cursor-pointer">
                                View Proof
                            </div>
                        </div>

                        {/* Details */}
                        <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                    Flat {item.profiles?.flatNumber || 'Unknown'} - {item.profiles?.fullName || 'Resident'}
                                </h3>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                    <Clock size={12} className="mr-1" /> Pending
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 dark:text-gray-300">
                                <div><span className="text-gray-400">Amount:</span> <span className="font-semibold text-gray-900 dark:text-white">₹{item.amount.toLocaleString('en-IN')}</span></div>
                                <div><span className="text-gray-400">Submitted:</span> {new Date(item.createdAt).toLocaleDateString()}</div>
                                <div className="col-span-2"><span className="text-gray-400">Maintenance ID:</span> <span className="font-mono text-xs">{item.maintenanceId}</span></div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col gap-3 min-w-[140px]">
                            {rejectingId === item.id ? (
                                <div className="flex flex-col gap-2">
                                    <input 
                                        type="text" 
                                        placeholder="Reason for rejection..." 
                                        value={rejectReason}
                                        onChange={(e) => setRejectReason(e.target.value)}
                                        className="text-sm border border-gray-300 dark:border-slate-600 rounded px-2 py-1 w-full"
                                    />
                                    <div className="flex gap-2">
                                        <button onClick={() => setRejectingId(null)} className="flex-1 py-1 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-600 dark:bg-slate-700 text-gray-700 dark:text-gray-200 rounded text-sm font-medium">Cancel</button>
                                        <button onClick={() => handleReject(item.id)} className="flex-1 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium">Confirm</button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <button 
                                        onClick={() => handleApprove(item.id)}
                                        className="w-full flex justify-center items-center gap-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors"
                                    >
                                        <Check size={18} /> Approve
                                    </button>
                                    <button 
                                        onClick={() => setRejectingId(item.id)}
                                        className="w-full flex justify-center items-center gap-2 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-gray-700 dark:text-gray-200 rounded-lg font-medium transition-colors"
                                    >
                                        <X size={18} /> Reject
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
