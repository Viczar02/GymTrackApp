import React, { useState, useEffect, useRef } from 'react';
import { Mic, Save, ChevronDown, Check, Activity } from 'lucide-react';
import { CONFIG } from '../config';

export default function InputScreen({ routineTypes, addRoutineType, addExercise, history, userCredentials }) {
    const [formData, setFormData] = useState({
        routineName: '',
        customRoutineName: '',
        exerciseName: '',
        setNumber: 1,
        weight: '',
        reps: ''
    });

    const [isRecording, setIsRecording] = useState(false);
    const [transcription, setTranscription] = useState('');
    const [lastAdded, setLastAdded] = useState(null);
    const recognitionRef = useRef(null);
    const formDataRef = useRef(formData);

    // Keep ref synced with state for access in callbacks
    useEffect(() => {
        formDataRef.current = formData;
    }, [formData]);

    useEffect(() => {
        if (routineTypes.length > 0 && !formData.routineName) {
            setFormData(prev => ({ ...prev, routineName: routineTypes[0] }));
        }
    }, [routineTypes]);

    useEffect(() => {
        if (lastAdded && lastAdded.exerciseName === formData.exerciseName) {
            setFormData(prev => ({ ...prev, setNumber: parseInt(lastAdded.setNumber) + 1 }));
        }
    }, [lastAdded]);


    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleRoutineChange = (e) => {
        const value = e.target.value;
        setFormData(prev => ({
            ...prev,
            routineName: value,
            customRoutineName: value === 'Otro' ? '' : ''
        }));
    };

    const sendToN8N = async (text) => {
        try {
            const WEBHOOK_URL = CONFIG.WEBHOOK_URL;

            // Get current routine name from ref
            const currentRoutine = formDataRef.current.routineName === 'Otro'
                ? formDataRef.current.customRoutineName
                : formDataRef.current.routineName;

            const fullText = `${currentRoutine} ${text}`;
            console.log("Enviando transcripción a N8N:", fullText);

            // Fire and forget
            fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': userCredentials?.token ? `Bearer ${userCredentials.token}` : '',
                },
                body: JSON.stringify({
                    auth: {
                        email: userCredentials?.email,
                        password: userCredentials?.password
                    },
                    info: {
                        transcript: fullText,
                        timestamp: new Date().toISOString()
                    }
                })
            }).then(response => {
                if (response.ok) {
                    console.log("Enviado exitosamente a N8N (Audio)");
                } else {
                    console.error("Error enviando a N8N (Audio):", response.statusText);
                }
            }).catch(error => {
                console.error("Error de red enviando a N8N (Audio):", error);
            });

        } catch (error) {
            console.error("Error general en sendToN8N:", error);
        }
    };

    const sendManualDataToN8N = async (data) => {
        try {
            const WEBHOOK_URL = CONFIG.WEBHOOK_URL;

            const payload = {
                auth: {
                    email: userCredentials?.email,
                    password: userCredentials?.password
                },
                info: {
                    p_routine: data.routineName,
                    p_exercise: data.exerciseName,
                    p_serie: parseInt(data.setNumber),
                    p_weight: parseFloat(data.weight),
                    p_reps: parseInt(data.reps)
                }
            };

            console.log("Enviando datos manuales a N8N:", payload);

            fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${CONFIG.API_TOKEN}`
                },
                body: JSON.stringify(payload)
            }).then(response => {
                if (response.ok) {
                    console.log("Enviado exitosamente a N8N (Manual)");
                } else {
                    console.error("Error enviando a N8N (Manual):", response.statusText);
                }
            }).catch(error => {
                console.error("Error de red enviando a N8N (Manual):", error);
            });
        } catch (error) {
            console.error("Error en sendManualDataToN8N:", error);
        }
    };

    const handleAudioInput = () => {
        if (isRecording) {
            // Manual Stop
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
            setIsRecording(false);
        } else {
            // Start Recording
            setTranscription(''); // Clear previous transcription
            setIsRecording(true);

            if ('webkitSpeechRecognition' in window) {
                const recognition = new window.webkitSpeechRecognition();
                recognitionRef.current = recognition;

                recognition.lang = 'es-ES';
                recognition.continuous = true; // Continuous listening
                recognition.interimResults = true; // Show results as they are spoken

                recognition.onresult = (event) => {
                    let finalTranscript = '';
                    for (let i = event.resultIndex; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            finalTranscript += event.results[i][0].transcript;
                            // Send final chunk to N8N if needed or accumulate
                            sendToN8N(event.results[i][0].transcript);
                        } else {
                            // Interim results (optional to show)
                        }
                    }
                    // For simply showing what is being heard (accumulated logic might be needed if we want full history)
                    // But usually for "continuous=true", results accumulate. 
                    // Let's simplified: just grab the latest available transcript or concatenate.

                    // Actually, with continuous=true, onresult is called multiple times.
                    // Let's rebuild the full transcript from the event
                    let interimTranscript = '';
                    let fullTranscript = '';

                    for (let i = 0; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            fullTranscript += event.results[i][0].transcript;
                        } else {
                            interimTranscript += event.results[i][0].transcript;
                        }
                    }
                    setTranscription(fullTranscript + interimTranscript);
                };

                recognition.onerror = (event) => {
                    console.error("Speech recognition error", event.error);
                    setIsRecording(false);
                };

                recognition.onend = () => {
                    // If manual stop (isRecording became false via click), do nothing.
                    // If unexpected stop but we think we are recording, maybe restart?
                    // For now, let's sync state to false to be safe unless we want "always on" until click.
                    // User said: "UNICAMENTE desactivarse cuando se haga click".
                    // So if it stops but isRecording is true, we should restart it.
                    if (isRecording) {
                        try {
                            recognition.start();
                        } catch (e) {
                            // potential error if already started
                        }
                    }
                };

                recognition.start();
            } else {
                // Fallback simulation
                setTranscription("Simulación: Iniciando grabación...");
                setTimeout(() => {
                    setTranscription("Simulación: Ejercicio detectado...");
                    setTimeout(() => {
                        const simulatedText = "Press de Banca 100kg";
                        setTranscription(simulatedText);
                        sendToN8N(simulatedText);
                        // Don't auto stop in simulation to match logic, wait for user click
                    }, 1500);
                }, 1000);
            }
        }
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
        };
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        let finalRoutineName = formData.routineName;
        if (formData.routineName === 'Otro') {
            if (formData.customRoutineName.trim()) {
                finalRoutineName = formData.customRoutineName.trim();
                addRoutineType(finalRoutineName);
            } else {
                alert("Por favor ingrese el nombre de la rutina");
                return;
            }
        }

        const newExercise = {
            routineName: finalRoutineName,
            exerciseName: formData.exerciseName,
            setNumber: formData.setNumber,
            weight: formData.weight,
            reps: formData.reps
        };

        addExercise(newExercise);
        sendManualDataToN8N(newExercise);
        setLastAdded(newExercise);

        setFormData(prev => ({
            ...prev,
            weight: '',
            reps: '',
            routineName: formData.routineName === 'Otro' ? finalRoutineName : formData.routineName
        }));

        if (formData.routineName === 'Otro') {
            setTimeout(() => setFormData(prev => ({ ...prev, routineName: finalRoutineName })), 100);
        }
    };

    return (
        <div className="space-y-6">

            {/* Routine Selection - Moved to Top */}
            <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
                <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-300">Rutina</label>
                    <div className="relative">
                        <select
                            name="routineName"
                            value={formData.routineName}
                            onChange={handleRoutineChange}
                            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3.5 text-slate-200 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 outline-none appearance-none transition-all placeholder-slate-500"
                        >
                            {routineTypes.map(type => (
                                <option key={type} value={type} className="bg-slate-900 text-slate-300">{type}</option>
                            ))}
                            <option value="Otro" className="bg-slate-900 text-blue-400">Otro (Agregar nueva)</option>
                        </select>
                        <ChevronDown className="absolute right-4 top-4 text-slate-500 pointer-events-none" size={16} />
                    </div>
                    {formData.routineName === 'Otro' && (
                        <input
                            type="text"
                            name="customRoutineName"
                            placeholder="Nombre de la nueva rutina"
                            value={formData.customRoutineName}
                            onChange={handleChange}
                            className="mt-2 w-full bg-blue-500/10 border border-blue-500/30 rounded-xl px-4 py-3 text-blue-200 placeholder-blue-400/50 focus:outline-none animate-in fade-in slide-in-from-top-1"
                            autoFocus
                        />
                    )}
                </div>
            </div>

            {/* Audio Input Section */}
            <div className="relative group perspective">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-500"></div>
                <div className="relative bg-slate-800/80 backdrop-blur-md rounded-2xl p-6 text-center border border-white/10 shadow-2xl overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -translate-y-16 translate-x-12 blur-2xl"></div>

                    <h3 className="text-lg font-semibold mb-2 text-white flex items-center justify-center gap-2">
                        <Activity size={18} className="text-blue-400" />
                        Entrada de Voz
                    </h3>
                    <p className="text-xs text-slate-400 mb-5 max-w-[200px] mx-auto">Selecciona tu rutina arriba, luego toca el micrófono y di tu ejercicio</p>

                    <button
                        onClick={handleAudioInput}
                        className={`relative rounded-full p-0 mx-auto w-20 h-20 flex items-center justify-center transition-all duration-300 group-hover:scale-105 ${isRecording ? 'bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.5)]' : 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-[0_0_20px_rgba(59,130,246,0.3)]'}`}
                    >
                        {isRecording && <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-30"></span>}
                        <Mic size={32} className="text-white relative z-10" />
                    </button>
                    <p className={`text-xs mt-4 font-medium transition-all ${isRecording ? 'text-red-400 animate-pulse' : 'text-slate-500'}`}>
                        {isRecording ? 'Grabando... (Click para detener)' : 'Click para empezar a grabar'}
                    </p>

                    {/* Transcription Box */}
                    {(transcription || isRecording) && (
                        <div className="mt-4 bg-slate-900/50 rounded-xl p-3 border border-slate-700/50 text-left animate-in fade-in slide-in-from-top-2">
                            <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">Transcripción</p>
                            <p className="text-sm text-slate-200 min-h-[20px] whitespace-pre-wrap">
                                {transcription || <span className="text-slate-600 italic">Escuchando...</span>}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Manual Input Form */}
            <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 opacity-50"></div>

                <h3 className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-4">Registro Manual</h3>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Routine Type - REMOVED FROM FORM, MOVED TO TOP */}

                    {/* Exercise Name */}
                    <div className="space-y-1">
                        <label className="text-sm font-medium text-slate-300">Ejercicio</label>
                        <input
                            type="text"
                            name="exerciseName"
                            value={formData.exerciseName}
                            onChange={handleChange}
                            placeholder="Ej: Press de Banca"
                            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3.5 text-slate-100 placeholder-slate-600 focus:ring-2 focus:ring-blue-500/50 outline-none transition-all"
                            required
                        />
                    </div>

                    {/* Grid for Set, Weight, Reps */}
                    <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-500 text-center block">Serie</label>
                            <input
                                type="number"
                                name="setNumber"
                                value={formData.setNumber}
                                onChange={handleChange}
                                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl p-3 text-center text-slate-100 focus:ring-2 focus:ring-blue-500/50 outline-none font-medium"
                                min="1"
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-500 text-center block">Kilos</label>
                            <input
                                type="number"
                                name="weight"
                                value={formData.weight}
                                onChange={handleChange}
                                placeholder="0"
                                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl p-3 text-center text-slate-100 focus:ring-2 focus:ring-blue-500/50 outline-none font-medium"
                                step="0.5"
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-500 text-center block">Reps</label>
                            <input
                                type="number"
                                name="reps"
                                value={formData.reps}
                                onChange={handleChange}
                                placeholder="0"
                                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl p-3 text-center text-slate-100 focus:ring-2 focus:ring-blue-500/50 outline-none font-medium"
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold py-4 px-4 rounded-xl shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 hover:scale-[1.01] transition-all active:scale-[0.98] flex items-center justify-center gap-2 mt-2"
                    >
                        <Save size={20} />
                        Guardar Registro
                    </button>
                </form>
            </div>

            {/* Quick Last Added View */}
            {lastAdded && (
                <div className="glass bg-emerald-500/10 border-emerald-500/20 rounded-xl p-4 flex items-center justify-between animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div>
                        <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider mb-0.5">Agregado Exitosamente</p>
                        <p className="font-semibold text-emerald-100">{lastAdded.exerciseName}</p>
                        <p className="text-xs text-emerald-300/80 mt-0.5">Serie {lastAdded.setNumber} • {lastAdded.weight}kg x {lastAdded.reps}</p>
                    </div>
                    <div className="bg-emerald-500/20 p-2.5 rounded-full ring-1 ring-emerald-500/30">
                        <Check size={18} className="text-emerald-400" />
                    </div>
                </div>
            )}
        </div>
    );
}
