import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Settings, Play, CheckCircle } from 'lucide-react';

interface Stats {
  total: number;
  collected: number;
  paidCount: number;
  pendingCount: number;
  progress: number;
}

interface FlatRecord {
  flatNumber: string;
  residentName: string;
  month: number;
  year: number;
  totalAmount: number;
  status: string;
  id?: string;
}

const now = new Date();
const CURRENT_MONTH = now.getMonth() + 1;
const CURRENT_YEAR = now.getFullYear();

export default function MaintenanceScreen() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [flats, setFlats] = useState<FlatRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
    const [configForm, setConfigForm] = useState({
        month: CURRENT_MONTH,
        year: CURRENT_YEAR,
        amount: 4500,
        dueDate: 7
    });

    // Generate Modal Stack
    const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
    const [generateForm, setGenerateForm] = useState({
        month: CURRENT_MONTH,
        year: CURRENT_YEAR
    });
    const [generating, setGenerating] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [statsRes, flatsRes] = await Promise.all([
                api.get(`/maintenance/stats?month=${CURRENT_MONTH}&year=${CURRENT_YEAR}`),
                api.get(`/maintenance?month=${CURRENT_MONTH}&year=${CURRENT_YEAR}`)
            ]);
            setStats(statsRes.data);
            setFlats(flatsRes.data);
        } catch (err) {
            console.error("Failed to fetch maintenance data", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleForceMarkPaid = async (recordId: string) => {
        if (!confirm("Are you sure you want to force mark this maintenance as paid?")) return;
        try {
            await api.post(`/maintenance/${recordId}/mark-paid`);
            alert("Successfully marked as paid.");
            fetchData(); // Refresh list
        } catch (err) {
            console.error(err);
            alert("Failed to update status.");
        }
    };

    const handleGenerateSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setGenerating(true);
        try {
            await api.post('/admin/payments/maintenance/generate', generateForm);
            alert("Bills generated successfully for " + generateForm.month + "/" + generateForm.year);
            setIsGenerateModalOpen(false);
            fetchData();
        } catch (err: any) {
            console.error(err);
            const msg = err.response?.data || "Failed to generate bills. Please ensure a configuration exists for this month.";
            alert(msg);
        } finally {
            setGenerating(false);
        }
    };

    const handleConfigureSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/admin/config/maintenance', configForm);
            alert("Maintenance cycle configured successfully.");
            setIsConfigModalOpen(false);
            fetchData();
        } catch (err) {
            console.error(err);
            alert("Failed to save configuration.");
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Maintenance Hub</h1>
                    <p className="text-gray-500 dark:text-gray-400">Manage monthly cycle for {CURRENT_MONTH}/{CURRENT_YEAR}</p>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => setIsGenerateModalOpen(true)} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium flex gap-2 items-center transition-colors">
                        <Play size={18} /> Generate Bills
                    </button>
                    <button 
                        onClick={() => setIsConfigModalOpen(true)}
                        className="px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 text-gray-700 dark:text-gray-200 rounded-lg font-medium flex gap-2 items-center transition-colors"
                    >
                        <Settings size={18} /> Configure Cycle
                    </button>
                </div>
            </div>

            {/* Stats */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Total Paid (Collected)</p>
                            <p className="text-3xl font-bold text-emerald-600">₹{stats.collected.toLocaleString('en-IN')}</p>
                            <p className="text-sm text-gray-400 mt-2">{stats.paidCount} Flats have paid</p>
                        </div>
                        <div className="h-16 w-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500">
                             <CheckCircle size={32} />
                        </div>
                    </div>
                    
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Total Pending</p>
                            <p className="text-3xl font-bold text-amber-500">₹{(stats.total - stats.collected).toLocaleString('en-IN')}</p>
                            <p className="text-sm text-gray-400 mt-2">{stats.pendingCount} Flats pending</p>
                        </div>
                         <div className="h-16 w-16 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 font-bold text-xl">
                             !
                        </div>
                    </div>
                </div>
            )}

            {/* List */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="p-6 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Flat Collection Ledger</h2>
                    {loading && <span className="text-sm text-gray-500 dark:text-gray-400">Loading details...</span>}
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-gray-50 dark:bg-slate-900 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Flat No.</th>
                                <th className="px-6 py-4 font-semibold">Resident</th>
                                <th className="px-6 py-4 font-semibold">Amount</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                                <th className="px-6 py-4 font-semibold">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {flats.length === 0 && !loading && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">No maintenance records found for this cycle.</td>
                                </tr>
                            )}
                            {flats.map((flat, i) => (
                                <tr key={i} className="hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900">
                                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">{flat.flatNumber}</td>
                                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{flat.residentName}</td>
                                    <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">₹{flat.totalAmount.toLocaleString('en-IN')}</td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ flat.status.toLowerCase() === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                            {flat.status.toUpperCase()}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        {flat.status.toLowerCase() !== 'paid' && flat.id && (
                                            <button 
                                                onClick={() => handleForceMarkPaid(flat.id!)}
                                                className="text-xs text-indigo-600 hover:text-indigo-900 font-semibold cursor-pointer"
                                            >
                                                Force Paid
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Generate Bills Modal */}
            {isGenerateModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-xl max-w-sm w-full p-6 shadow-xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Generate Bills</h3>
                            <button onClick={() => setIsGenerateModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:text-gray-300 cursor-pointer">✕</button>
                        </div>
                        
                        <form onSubmit={handleGenerateSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Month (1-12)</label>
                                    <input 
                                        type="number" 
                                        min="1" max="12"
                                        required
                                        value={generateForm.month}
                                        onChange={(e) => setGenerateForm({...generateForm, month: parseInt(e.target.value)})}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Year</label>
                                    <input 
                                        type="number" 
                                        required
                                        value={generateForm.year}
                                        onChange={(e) => setGenerateForm({...generateForm, year: parseInt(e.target.value)})}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                    />
                                </div>
                            </div>
                            
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                                Note: This requires a pre-existing maintenance configuration for the selected month to determine the bill amount and due date.
                            </p>

                            <div className="pt-2 flex gap-3">
                                <button 
                                    type="button"
                                    onClick={() => setIsGenerateModalOpen(false)}
                                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 cursor-pointer mb-1"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    disabled={generating}
                                    className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50 cursor-pointer mb-1"
                                >
                                    {generating ? 'Generating...' : 'Generate'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Configuration Modal */}
            {isConfigModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-xl max-w-md w-full p-6 shadow-xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Configure Maintenance</h3>
                            <button onClick={() => setIsConfigModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:text-gray-300 cursor-pointer">✕</button>
                        </div>
                        
                        <form onSubmit={handleConfigureSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Month (1-12)</label>
                                    <input 
                                        type="number" 
                                        min="1" max="12"
                                        required
                                        value={configForm.month}
                                        onChange={(e) => setConfigForm({...configForm, month: parseInt(e.target.value)})}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Year</label>
                                    <input 
                                        type="number" 
                                        required
                                        value={configForm.year}
                                        onChange={(e) => setConfigForm({...configForm, year: parseInt(e.target.value)})}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                    />
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Base Amount (₹)</label>
                                <input 
                                    type="number" 
                                    required
                                    value={configForm.amount}
                                    onChange={(e) => setConfigForm({...configForm, amount: parseFloat(e.target.value)})}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Due Date (Day of Month)</label>
                                <input 
                                    type="number" 
                                    min="1" max="31"
                                    required
                                    value={configForm.dueDate}
                                    onChange={(e) => setConfigForm({...configForm, dueDate: parseInt(e.target.value)})}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                                    placeholder="e.g. 7"
                                />
                            </div>
                            
                            <div className="pt-4 flex gap-3">
                                <button 
                                    type="button"
                                    onClick={() => setIsConfigModalOpen(false)}
                                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900 cursor-pointer mb-1"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 cursor-pointer mb-1"
                                >
                                    Save Config
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
