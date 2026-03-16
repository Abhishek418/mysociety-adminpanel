import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Plus, Receipt, Search, Building2 } from 'lucide-react';

interface Expense {
  id: string;
  title: string;
  amount: number;
  category: string;
  description: string;
  expenseDate: string;
  receiptUrl?: string;
  isDistributed: boolean;
  createdAt: string;
}

export default function ExpensesScreen() {
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    
    // New Expense Form State
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('MAINTENANCE');
    const [description, setDescription] = useState('');
    const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
    const [isDistributed, setIsDistributed] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const fetchExpenses = async () => {
        setLoading(true);
        try {
            const res = await api.get('/expenses');
            setExpenses(res.data);
        } catch (err) {
            console.error("Failed to fetch expenses", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchExpenses();
    }, []);

    const handleCreateExpense = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post('/expenses', {
                title,
                amount: parseFloat(amount),
                category,
                description,
                expenseDate,
                receiptUrl: "", // Assuming no file upload for now
                isDistributed
            });
            alert("Expense recorded successfully.");
            setIsAddModalOpen(false);
            // Reset form
            setTitle(''); setAmount(''); setDescription(''); setIsDistributed(false);
            fetchExpenses();
        } catch (err) {
            console.error(err);
            alert("Failed to create expense.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Expenses</h1>
                    <p className="text-gray-500 dark:text-gray-400">Manage and track your corporate spending across departments.</p>
                </div>
                
                <button 
                    onClick={() => setIsAddModalOpen(true)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium flex gap-2 items-center transition-colors shadow-sm"
                >
                    <Plus size={18} /> New Expense
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Total Spent (All time)</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">
                            ₹{expenses.reduce((sum, e) => sum + e.amount, 0).toLocaleString('en-IN')}
                        </p>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Distributed to Residents</p>
                        <p className="text-3xl font-bold text-indigo-600">
                            {expenses.filter(e => e.isDistributed).length}
                        </p>
                    </div>
                </div>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-gray-200 dark:border-slate-700 shadow-sm flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Total Records</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{expenses.length}</p>
                    </div>
                </div>
            </div>

            {/* Transaction History */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="p-6 border-b border-gray-200 dark:border-slate-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Transaction History</h2>
                    <div className="flex items-center gap-2 px-3 py-1.5 border border-gray-300 dark:border-slate-600 rounded-lg text-sm text-gray-600 dark:text-gray-300">
                        <Search size={16} />
                        <input type="text" placeholder="Search..." className="border-none outline-none bg-transparent" />
                    </div>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-gray-50 dark:bg-slate-900 text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-slate-700">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Date</th>
                                <th className="px-6 py-4 font-semibold">Title & Category</th>
                                <th className="px-6 py-4 font-semibold">Amount</th>
                                <th className="px-6 py-4 font-semibold">Distributed</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading && (
                                <tr>
                                    <td colSpan={4} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">Loading transactions...</td>
                                </tr>
                            )}
                            {!loading && expenses.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">No expenses recorded yet.</td>
                                </tr>
                            )}
                            {expenses.map((exp) => (
                                <tr key={exp.id} className="hover:bg-gray-50 dark:hover:bg-slate-700 dark:bg-slate-900">
                                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400">{new Date(exp.expenseDate).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 pl-0">
                                        <div className="flex items-center gap-3 px-6">
                                            <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                                <Receipt size={18} />
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-900 dark:text-white">{exp.title}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{exp.category}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white">₹{exp.amount.toLocaleString('en-IN')}</td>
                                    <td className="px-6 py-4">
                                        {exp.isDistributed ? (
                                            <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-emerald-100 text-emerald-800">
                                                <Building2 size={12} className="mr-1" /> Added to Bills
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 text-xs">Standard</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add Expense Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md p-6">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Record New Expense</h2>
                        <form onSubmit={handleCreateExpense} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Title</label>
                                <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-emerald-500 focus:border-emerald-500 outline-none" placeholder="e.g. Lift Repair"/>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Amount (₹)</label>
                                    <input type="number" required min="1" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-emerald-500 outline-none"/>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Date</label>
                                    <input type="date" required value={expenseDate} onChange={e => setExpenseDate(e.target.value)} className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-emerald-500 outline-none"/>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Category</label>
                                <select value={category} onChange={e => setCategory(e.target.value)} className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-emerald-500 outline-none">
                                    <option value="MAINTENANCE">Maintenance & Repairs</option>
                                    <option value="UTILITIES">Utilities (Water, Electricity)</option>
                                    <option value="SALARY">Staff Salary</option>
                                    <option value="OTHER">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Description (Optional)</label>
                                <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} className="w-full border border-gray-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-emerald-500 outline-none" placeholder="Add any specific details..."></textarea>
                            </div>
                            <div className="flex items-center gap-2 pt-2">
                                <input type="checkbox" id="distribute" checked={isDistributed} onChange={e => setIsDistributed(e.target.checked)} className="rounded text-emerald-600 focus:ring-emerald-500" />
                                <label htmlFor="distribute" className="text-sm text-gray-700 dark:text-gray-200">Distribute equally among all flats (Add to next bill)</label>
                            </div>
                            
                            <div className="flex gap-3 justify-end pt-4 mt-4 border-t border-gray-100 dark:border-slate-700">
                                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 dark:bg-slate-800 rounded-lg text-sm">Cancel</button>
                                <button type="submit" disabled={submitting} className="px-4 py-2 font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg text-sm">
                                    {submitting ? 'Saving...' : 'Save Expense'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
