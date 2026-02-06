
import React, { useState } from 'react';
import { Lock, Mail, ChevronRight } from 'lucide-react';
import { CONFIG } from '../config';

export default function LoginScreen({ onLogin }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const WEBHOOK_URL = CONFIG.WEBHOOK_URL;

            const response = await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${CONFIG.API_TOKEN}`
                },
                body: JSON.stringify({
                    login: {
                        email: email,
                        password: password
                    }
                })
            });

            if (response.ok) {
                const data = await response.json();
                // Assuming the token is directly in the root or inside an object. 
                // Based on standard n8n responses, let's assume it returns a JSON with the token.
                // If the user hasn't specified the structure, I will blindly look for data.token or similar.
                // However, usually n8n returns the last node output.
                // Let's assume the response JSON *is* the object containing the token.

                const token = data.token || data.jwt || data.access_token;
                // We pass the whole data + credentials to keep existing password logic if needed
                onLogin({ ...data, email, password, token });
            } else {
                setError(`Error del servidor: ${response.status} ${response.statusText}`);
            }
        } catch (err) {
            console.error(err);
            setError("Error de conexión o red (posible CORS)");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center h-full p-8 space-y-8">
            <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30 mb-4">
                    <Lock className="text-white" size={32} />
                </div>
                <h2 className="text-2xl font-bold text-white">Bienvenido</h2>
                <p className="text-slate-400 text-sm">Ingresa tus credenciales para continuar</p>
            </div>

            <form onSubmit={handleSubmit} className="w-full space-y-4">
                <div className="space-y-4">
                    <div className="relative group">
                        <Mail className="absolute left-4 top-3.5 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={20} />
                        <input
                            type="email"
                            placeholder="Correo electrónico"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-slate-900/50 border border-slate-700 rounded-xl pl-12 pr-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all"
                            required
                        />
                    </div>
                    <div className="relative group">
                        <Lock className="absolute left-4 top-3.5 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={20} />
                        <input
                            type="password"
                            placeholder="Contraseña"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-slate-900/50 border border-slate-700 rounded-xl pl-12 pr-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all"
                            required
                        />
                    </div>
                </div>

                {error && (
                    <div className="text-red-400 text-xs text-center bg-red-500/10 p-2 rounded-lg border border-red-500/20">
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? (
                        <span>Validando...</span>
                    ) : (
                        <>
                            <span>Ingresar</span>
                            <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </>
                    )}
                </button>
            </form>
        </div>
    );
}
