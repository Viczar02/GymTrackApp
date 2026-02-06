import React, { useState, useMemo, useEffect } from 'react';
import { Search, Calendar, ChevronDown, ChevronRight, Edit2, Check, X, Trash2, RefreshCw } from 'lucide-react';
import { CONFIG } from '../config';


export default function HistoryScreen({ history, updateExercise, userCredentials }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [dateFilter, setDateFilter] = useState('');
    const [expandedGroups, setExpandedGroups] = useState({});
    const [editingId, setEditingId] = useState(null);
    const [editFormData, setEditFormData] = useState({});

    // Supabase State
    const [exercises, setExercises] = useState(() => {
        const saved = localStorage.getItem('gym_exercises_cache');
        return saved ? JSON.parse(saved) : [];
    });
    const [loading, setLoading] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [error, setError] = useState(null);

    const fetchExercises = async () => {
        setLoading(true);
        setError(null);
        try {
            const WEBHOOK_URL = CONFIG.WEBHOOK_URL;

            const payload = {
                auth: {
                    email: userCredentials?.email,
                    password: userCredentials?.password
                },
                info: {
                    actualizar: true,
                    date: dateFilter ? dateFilter : null
                }
            };

            console.log("Solicitando historial a N8N:", payload);

            const response = await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${CONFIG.API_TOKEN}`
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            const data = await response.json();
            console.log("Datos recibidos de N8N:", data);

            // Validate if data is array (based on Postman image, it's a flat array)
            if (Array.isArray(data)) {
                const formatted = data.map(item => ({
                    id: item.id || Math.random().toString(),
                    exerciseName: item.nombre_ejercicio,
                    setNumber: item.numero_serie,
                    weight: item.peso,
                    reps: item.reps,
                    routineName: item.nombre_rutina,
                    date: item.fecha_dia
                }));
                setExercises(formatted);
                localStorage.setItem('gym_exercises_cache', JSON.stringify(formatted));
                setLastUpdated(new Date());
            } else {
                console.warn("Formato de respuesta inesperado:", data);
                // Fallback or empty if not matching
                // setExercises([]);
            }

        } catch (err) {
            console.error('Error obteniendo historial:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Initial Fetch (Optional - or wait for user click per request "boton de Actualizar")
    // User asked "with a button to Update", imply manual? But initial load is good UX.
    // Let's do initial load + button.
    useEffect(() => {
        fetchExercises();
    }, []);

    // Grouping Logic
    const groupedHistory = useMemo(() => {
        // 1. Filter
        const filtered = exercises.filter(item => {
            const matchesSearch =
                item.exerciseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.routineName.toLowerCase().includes(searchTerm.toLowerCase());

            const itemDate = new Date(item.date).toLocaleDateString('en-CA'); // YYYY-MM-DD
            const matchesDate = dateFilter ? itemDate === dateFilter : true;

            return matchesSearch && matchesDate;
        });

        // 2. Group by Date + Routine
        const groups = {};
        filtered.forEach(item => {
            const dateKey = new Date(item.date).toLocaleDateString();
            const groupKey = `${dateKey} - ${item.routineName}`;

            if (!groups[groupKey]) {
                groups[groupKey] = {
                    date: new Date(item.date),
                    routineName: item.routineName,
                    items: []
                };
            }
            groups[groupKey].items.push(item);
        });

        // Sort groups by date descending
        return Object.entries(groups)
            .sort(([, a], [, b]) => b.date - a.date)
            .map(([key, value]) => ({ key, ...value }));

    }, [exercises, searchTerm, dateFilter]);

    const toggleGroup = (key) => {
        setExpandedGroups(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    const startEditing = (item) => {
        setEditingId(item.id);
        setEditFormData({ ...item });
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditFormData({});
    };

    const saveEditing = (id) => {
        updateExercise(id, editFormData);
        setEditingId(null);
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="space-y-4">

            {/* Filters */}
            <div className="sticky top-0 z-20 space-y-3 pb-2">
                <div className="glass p-3 rounded-2xl shadow-lg border border-white/5 backdrop-blur-xl flex gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-3.5 text-slate-500" size={16} />
                        <input
                            type="text"
                            placeholder="Buscar..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl pl-9 pr-4 py-3 text-sm focus:ring-1 focus:ring-blue-500/50 outline-none placeholder-slate-600 text-slate-200 transition-all"
                        />
                    </div>
                    <div className="relative w-1/3 min-w-[120px]">
                        <div className="relative h-full">
                            <input
                                type="date"
                                value={dateFilter}
                                onChange={(e) => setDateFilter(e.target.value)}
                                className="w-full h-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-blue-500/50 outline-none text-slate-300 [&::-webkit-calendar-picker-indicator]:invert-[0.6]"
                            />
                            {dateFilter && (
                                <button
                                    onClick={() => setDateFilter('')}
                                    className="absolute -top-2 -right-2 bg-slate-700 rounded-full p-1 text-white shadow-md hover:bg-slate-600"
                                >
                                    <X size={12} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Refresh Button - NEW */}
            <div className="flex justify-end px-1">
                <button
                    onClick={fetchExercises}
                    disabled={loading}
                    className="flex items-center gap-2 text-xs font-bold text-blue-400 bg-blue-500/10 px-3 py-1.5 rounded-lg active:scale-95 transition-all disabled:opacity-50"
                >
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                    {loading ? 'Actualizando...' : 'Actualizar Lista'}
                </button>
            </div>


            {/* Error Message */}
            {error && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 mx-1">
                    <p className="text-red-400 text-xs font-medium">Error: {error}</p>
                    {error.includes('Failed to fetch') && (
                        <p className="text-red-400/70 text-[10px] mt-1">
                            Posible error de CORS o bloqueo de red. Verifica que el workflow de n8n esté <strong>Activo</strong> y permita llamadas desde el navegador.
                        </p>
                    )}
                </div>
            )}

            {/* Grouped List */}
            <div className="space-y-4 pb-20">
                {groupedHistory.map((group) => (
                    <div key={group.key} className="glass-card rounded-2xl overflow-hidden border border-slate-700/30">
                        {/* Group Header */}
                        <button
                            onClick={() => toggleGroup(group.key)}
                            className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-slate-800/50 to-slate-800/30 hover:bg-slate-800/70 transition-colors"
                        >
                            <div className="flex flex-col items-start gap-0.5">
                                <span className="font-bold text-slate-100 text-sm tracking-wide">{group.routineName}</span>
                                <span className="text-[10px] uppercase font-bold text-blue-400/80">{group.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                            </div>
                            {expandedGroups[group.key] ?
                                <ChevronDown size={18} className="text-blue-400" /> :
                                <ChevronRight size={18} className="text-slate-500" />
                            }
                        </button>

                        {/* Group Items */}
                        {expandedGroups[group.key] && (
                            <div className="divide-y divide-slate-700/50 bg-slate-900/20">
                                {group.items.map((item) => (
                                    <div key={item.id} className="p-4 hover:bg-white/5 transition-colors group">
                                        {editingId === item.id ? (
                                            <div className="space-y-3 animate-in fade-in zoom-in-95 duration-200">
                                                <div className="flex gap-2">
                                                    <input
                                                        name="exerciseName"
                                                        value={editFormData.exerciseName}
                                                        onChange={handleEditChange}
                                                        className="flex-1 bg-slate-800 border border-blue-500/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                    />
                                                </div>
                                                <div className="grid grid-cols-3 gap-2">
                                                    <input
                                                        type="number"
                                                        name="setNumber"
                                                        value={editFormData.setNumber}
                                                        onChange={handleEditChange}
                                                        className="bg-slate-800 border border-blue-500/50 rounded-lg px-2 py-2 text-sm text-center text-white focus:outline-none"
                                                    />
                                                    <div className="relative">
                                                        <input
                                                            type="number"
                                                            name="weight"
                                                            value={editFormData.weight}
                                                            onChange={handleEditChange}
                                                            className="w-full bg-slate-800 border border-blue-500/50 rounded-lg px-2 py-2 text-sm text-center text-white focus:outline-none"
                                                        />
                                                        <span className="absolute right-1 top-1.5 text-[10px] text-slate-500 font-bold">KG</span>
                                                    </div>
                                                    <div className="relative">
                                                        <input
                                                            type="number"
                                                            name="reps"
                                                            value={editFormData.reps}
                                                            onChange={handleEditChange}
                                                            className="w-full bg-slate-800 border border-blue-500/50 rounded-lg px-2 py-2 text-sm text-center text-white focus:outline-none"
                                                        />
                                                        <span className="absolute right-1 top-1.5 text-[10px] text-slate-500 font-bold">REPS</span>
                                                    </div>
                                                </div>
                                                <div className="flex justify-end gap-3 pt-2">
                                                    <button onClick={cancelEditing} className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-700 transition">Cancelar</button>
                                                    <button onClick={() => saveEditing(item.id)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white shadow-lg shadow-blue-500/20 hover:bg-blue-500 transition">Guardar</button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <p className="font-semibold text-slate-200 text-sm mb-1">{item.exerciseName}</p>
                                                    <div className="flex items-center gap-2 text-xs">
                                                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 font-mono">Set {item.setNumber}</span>
                                                        <span className="text-slate-500">•</span>
                                                        <span className="text-blue-400 font-bold">{item.weight}kg</span>
                                                        <span className="text-slate-500">x</span>
                                                        <span className="text-slate-300">{item.reps}</span>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); startEditing(item); }}
                                                    className="p-2 text-slate-600 opacity-0 group-hover:opacity-100 hover:text-blue-400 active:scale-95 transition-all"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}

                {groupedHistory.length === 0 && (
                    <div className="text-center py-20">
                        <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Calendar size={24} className="text-slate-600" />
                        </div>
                        <p className="text-slate-500 font-medium">No se encontraron registros.</p>
                        <p className="text-xs text-slate-600 mt-1">Intenta cambiar los filtros o agrega una nueva rutina.</p>
                    </div>
                )}
            </div>
        </div >
    );
}
