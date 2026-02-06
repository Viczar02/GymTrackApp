import { useState, useEffect } from 'react';

const DEFAULT_ROUTINE_TYPES = ['Pecho', 'Espalda', 'Pierna', 'Hombro', 'Brazo', 'Cardio'];

export function useExerciseData() {
    // Load routine types from local storage or default
    const [routineTypes, setRoutineTypes] = useState(() => {
        const saved = localStorage.getItem('gym_routine_types');
        return saved ? JSON.parse(saved) : DEFAULT_ROUTINE_TYPES;
    });

    // Load exercises history
    const [history, setHistory] = useState(() => {
        const saved = localStorage.getItem('gym_history');
        return saved ? JSON.parse(saved) : [];
    });

    // Save routine types when changed
    useEffect(() => {
        localStorage.setItem('gym_routine_types', JSON.stringify(routineTypes));
    }, [routineTypes]);

    // Save history when changed
    useEffect(() => {
        localStorage.setItem('gym_history', JSON.stringify(history));
    }, [history]);

    const addRoutineType = (type) => {
        if (!routineTypes.includes(type)) {
            setRoutineTypes([...routineTypes, type]);
        }
    };

    const addExercise = (exerciseData) => {
        const newEntry = {
            id: Date.now().toString(), // Simple ID
            date: new Date().toISOString(), // Current timestamp
            ...exerciseData
        };
        setHistory(prev => [newEntry, ...prev]);
    };

    const updateExercise = (id, updatedData) => {
        setHistory(prev => prev.map(item => item.id === id ? { ...item, ...updatedData } : item));
    };

    return {
        routineTypes,
        history,
        addRoutineType,
        addExercise,
        updateExercise
    };
}
