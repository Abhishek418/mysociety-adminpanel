import { useState } from 'react';
import { Settings as SettingsIcon, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import { useTheme } from '../contexts/ThemeContext';

export default function Settings() {
    const { theme, toggleTheme } = useTheme();
    const [showResetModal, setShowResetModal] = useState(false);
    const [resetConfirmation, setResetConfirmation] = useState('');
    const [isResetting, setIsResetting] = useState(false);

    const handleReset = async () => {
        if (resetConfirmation !== 'RESET') {
            alert('Please type RESET in all caps to confirm.');
            return;
        }

        setIsResetting(true);
        try {
            await api.delete('/admin/config/reset');
            alert('Database has been successfully reset! Reloading application...');
            window.location.href = '/'; // Force a full reload to clear all states
        } catch (error) {
            console.error('Failed to reset database:', error);
            alert('Failed to reset the database. Please check the logs.');
            setIsResetting(false);
            setShowResetModal(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <SettingsIcon className="w-8 h-8 text-blue-600" />
                    Settings
                </h1>
            </div>

            {/* Theme Settings Area */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
                <div className="bg-gray-50 dark:bg-slate-900 px-6 py-4 border-b border-gray-200 dark:border-slate-700">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Preferences</h2>
                </div>
                <div className="p-6 flex items-center justify-between">
                    <div>
                        <h3 className="text-md font-medium text-gray-900 dark:text-white">Dark Mode</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Switch between light and dark themes.</p>
                    </div>
                    <button
                        onClick={toggleTheme}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${theme === 'dark' ? 'bg-blue-600' : 'bg-gray-200 dark:bg-slate-700'}`}
                    >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-slate-800 transition-transform ${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-red-100 overflow-hidden">
                <div className="bg-red-50 px-6 py-4 border-b border-red-100 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    <h2 className="text-lg font-semibold text-red-900">Danger Zone</h2>
                </div>
                
                <div className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h3 className="text-md font-medium text-gray-900 dark:text-white">Factory Reset Database</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-2xl">
                                This will permanently delete all transaction records, society funds, maintenance configurations, and expenses. 
                                Resident profiles and authentication accounts will be preserved. <strong>This action cannot be undone.</strong>
                            </p>
                        </div>
                        <button
                            onClick={() => {
                                setResetConfirmation('');
                                setShowResetModal(true);
                            }}
                            className="whitespace-nowrap px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors"
                        >
                            Reset Database
                        </button>
                    </div>
                </div>
            </div>

            {/* Reset Confirmation Modal */}
            {showResetModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-slate-800 rounded-xl max-w-md w-full p-6 shadow-xl border-t-4 border-red-600">
                        <div className="flex items-center gap-3 mb-4 text-red-600">
                            <AlertTriangle className="w-8 h-8" />
                            <h3 className="text-xl font-bold">Are you absolutely sure?</h3>
                        </div>
                        
                        <p className="text-gray-600 dark:text-gray-300 mb-6 font-medium">
                            This action is <span className="font-bold text-red-600 text-lg uppercase">irreversible</span>.
                            It will wipe all financial data from the system, returning the society to a blank slate.
                        </p>

                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                                Please type <strong>RESET</strong> to confirm.
                            </label>
                            <input
                                type="text"
                                className="w-full px-4 py-3 border-2 border-red-200 rounded-lg focus:ring-red-500 focus:border-red-500 text-red-600 font-bold tracking-widest text-center"
                                placeholder="RESET"
                                value={resetConfirmation}
                                onChange={(e) => setResetConfirmation(e.target.value)}
                            />
                        </div>

                        <div className="flex justify-end gap-3 flex-col sm:flex-row">
                            <button
                                onClick={() => setShowResetModal(false)}
                                disabled={isResetting}
                                className="px-5 py-2.5 text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 dark:bg-slate-700 font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReset}
                                disabled={resetConfirmation !== 'RESET' || isResetting}
                                className="px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium flex justify-center"
                            >
                                {isResetting ? 'Wiping Data...' : 'Permanently Delete Everything'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
