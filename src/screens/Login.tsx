import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Building2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function LoginScreen() {
    const navigate = useNavigate();
    const [username, setUsername] = useState('abhisheky418@gmail.com'); // Defaulting for ease of use
    const [password, setPassword] = useState('admin123'); // Defaulting for ease of use
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Authenticate with Supabase
            const { data, error: authError } = await supabase.auth.signInWithPassword({
                email: username, // Reusing 'username' state conceptually as email
                password,
            });

            if (authError) {
                throw authError;
            }

            // If successful, Supabase gives us a session with a JWT access_token.
            // Our Spring Backend expects this JWT in the Authorization header.
            if (data.session?.access_token) {
                localStorage.setItem('admin_token', data.session.access_token);
                // Also optionally store the user object if needed later
                localStorage.setItem('admin_user', JSON.stringify(data.user));

                navigate('/');
            } else {
                throw new Error("No access token returned");
            }

        } catch (err: any) {
            console.error('Login failed', err);
            setError(err.message || 'Invalid credentials or network error.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-900 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 bg-white dark:bg-slate-800 p-10 rounded-2xl shadow-xl">
                <div className="text-center">
                    <div className="mx-auto h-16 w-16 bg-emerald-100 flex items-center justify-center rounded-full mb-4">
                        <Building2 className="h-8 w-8 text-emerald-600" />
                    </div>
                    <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white">
                        Admin Login
                    </h2>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                        Secure access to your society management dashboard
                    </p>
                </div>

                <form className="mt-8 space-y-6" onSubmit={handleLogin}>
                    {error && (
                        <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm text-center">
                            {error}
                        </div>
                    )}
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Email Address</label>
                            <input
                                type="email"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="mt-1 appearance-none relative block w-full px-3 py-3 border border-gray-300 dark:border-slate-600 placeholder-gray-500 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 focus:z-10 sm:text-sm"
                                placeholder="Enter your username"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Password</label>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="mt-1 appearance-none relative block w-full px-3 py-3 border border-gray-300 dark:border-slate-600 placeholder-gray-500 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 focus:z-10 sm:text-sm"
                                placeholder="Enter your password"
                            />
                        </div>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={loading}
                            className={`group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white ${loading ? 'bg-emerald-400' : 'bg-emerald-600 hover:bg-emerald-700'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors`}
                        >
                            <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                                <Lock className={`h-5 w-5 ${loading ? 'text-emerald-300' : 'text-emerald-500 group-hover:text-emerald-400'}`} />
                            </span>
                            {loading ? 'Authenticating...' : 'Sign in to Dashboard'}
                        </button>
                    </div>
                </form>

                <div className="mt-6 border-t border-gray-200 dark:border-slate-700 pt-6 text-center text-xs text-gray-500 dark:text-gray-400 flex flex-col gap-2">
                    <p>System Version 2.4.0 • Support Center</p>
                    <p>© 2024 Society Maintenance Management. All rights reserved.</p>
                </div>
            </div>
        </div>
    );
}
