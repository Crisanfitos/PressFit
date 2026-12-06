import { supabase } from '../lib/supabase';
import { formatLocalDateKey, getStartOfWeek, getEndOfWeek } from '../utils/dateUtils';
import { ServiceResponse, ScheduledExercise } from '../types/models';
import { LogService } from './LogService';

export interface WorkoutSession {
    id: string;
    rutina_semanal_id?: string;
    nombre_dia?: string;
    hora_inicio?: string;
    hora_fin?: string;
    fecha_dia?: string;
    completada?: boolean;
    ejercicios_programados?: ScheduledExercise[];
    [key: string]: unknown;
}

export const HistoryService = {
    async getDailyProgress(userId: string, date: Date): Promise<ServiceResponse<WorkoutSession[]>> {
        try {
            const dateStr = formatLocalDateKey(date);

            const { data, error } = await supabase
                .from('rutinas_diarias')
                .select(`
          *,
          rutina_semanal:rutinas_semanales!inner(usuario_id),
          ejercicios_programados (
            *,
            ejercicio:ejercicios (*),
            series (*)
          )
        `)
                .eq('rutina_semanal.usuario_id', userId)
                .eq('fecha_dia', dateStr)
                .not('hora_fin', 'is', null)
                .order('hora_fin', { ascending: false });

            if (error) throw error;
            return { data, error: null };
        } catch (error) {
            LogService.error('Error fetching daily progress:', error);
            return { data: null, error };
        }
    },

    async getWeeklyProgress(userId: string, referenceDate?: Date): Promise<ServiceResponse<WorkoutSession[]>> {
        try {
            const baseQuery = supabase
                .from('rutinas_diarias')
                .select(`
          id,
          nombre_dia,
          hora_inicio,
          hora_fin,
          fecha_dia,
          rutina_semanal:rutinas_semanales!inner(usuario_id),
          ejercicios_programados (
            *,
            ejercicio:ejercicios (*),
            series (*)
          )
        `)
                .eq('rutina_semanal.usuario_id', userId);

            if (referenceDate) {
                const startOfWeekStr = formatLocalDateKey(getStartOfWeek(referenceDate));
                const endOfWeekStr = formatLocalDateKey(getEndOfWeek(referenceDate));
                const { data, error } = await baseQuery
                    .gte('fecha_dia', startOfWeekStr)
                    .lte('fecha_dia', endOfWeekStr)
                    .not('hora_fin', 'is', null);
                if (error) throw error;
                return { data, error: null };
            }

            const startOfWeek = getStartOfWeek(new Date());
            const startOfWeekStr = formatLocalDateKey(startOfWeek);

            const { data, error } = await baseQuery
                .gte('fecha_dia', startOfWeekStr)
                .not('hora_fin', 'is', null);

            if (error) throw error;
            return { data, error: null };
        } catch (error) {
            LogService.error('Error fetching weekly progress:', error);
            return { data: null, error };
        }
    },

    async getMonthlyProgress(
        userId: string,
        year: number | null = null,
        month: number | null = null
    ): Promise<ServiceResponse<WorkoutSession[]>> {
        try {
            const now = new Date();
            const targetYear = year ?? now.getFullYear();
            const targetMonth = month ?? now.getMonth();

            const startOfMonth = new Date(targetYear, targetMonth, 1);
            const endOfMonth = new Date(targetYear, targetMonth + 1, 0);

            const startOfMonthStr = formatLocalDateKey(startOfMonth);
            const endOfMonthStr = formatLocalDateKey(endOfMonth);

            const { data, error } = await supabase
                .from('rutinas_diarias')
                .select(`
          id,
          hora_inicio,
          hora_fin,
          fecha_dia,
          rutina_semanal:rutinas_semanales!inner(usuario_id)
        `)
                .eq('rutina_semanal.usuario_id', userId)
                .gte('fecha_dia', startOfMonthStr)
                .lte('fecha_dia', endOfMonthStr)
                .not('hora_fin', 'is', null);

            if (error) throw error;
            return { data, error: null };
        } catch (error) {
            LogService.error('Error fetching monthly progress:', error);
            return { data: null, error };
        }
    },

    async getExerciseHistory(userId: string, exerciseId: string): Promise<ServiceResponse<any[]>> {
        try {
            const { data, error } = await supabase
                .from('series')
                .select(`
          *,
          ejercicio_programado:ejercicios_programados!inner (
            id,
            ejercicio_id,
            rutina_diaria:rutinas_diarias!inner (
              hora_fin,
              rutina_semanal:rutinas_semanales!inner (
                usuario_id
              )
            )
          )
        `)
                .eq('ejercicio_programado.ejercicio_id', exerciseId)
                .eq('ejercicio_programado.rutina_diaria.rutina_semanal.usuario_id', userId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return { data, error: null };
        } catch (error) {
            LogService.error('Error fetching exercise history:', error);
            return { data: null, error };
        }
    },

    async getCompletedWorkoutsHistory(userId: string): Promise<ServiceResponse<WorkoutSession[]>> {
        try {
            const { data, error } = await supabase
                .from('rutinas_diarias')
                .select(`
          id,
          nombre_dia,
          hora_inicio,
          hora_fin,
          fecha_dia,
          rutina_semanal:rutinas_semanales!inner(usuario_id),
          ejercicios_programados (
            *,
            ejercicio:ejercicios (*),
            series (*)
          )
        `)
                .eq('rutina_semanal.usuario_id', userId)
                .not('fecha_dia', 'is', null)
                .not('hora_fin', 'is', null)
                .order('fecha_dia', { ascending: false })
                .limit(365);

            if (error) throw error;
            return { data, error: null };
        } catch (error) {
            LogService.error('Error fetching completed workouts history:', error);
            return { data: null, error };
        }
    },

    async getLastCompletedWorkoutDate(userId: string): Promise<ServiceResponse<string | null>> {
        try {
            const { data, error } = await supabase
                .from('rutinas_diarias')
                .select(`
          fecha_dia,
          rutina_semanal:rutinas_semanales!inner(usuario_id)
        `)
                .eq('rutina_semanal.usuario_id', userId)
                .not('fecha_dia', 'is', null)
                .not('hora_fin', 'is', null)
                .order('fecha_dia', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error) throw error;
            return { data: (data as { fecha_dia?: string | null } | null)?.fecha_dia || null, error: null };
        } catch (error) {
            LogService.error('Error fetching last completed workout date:', error);
            return { data: null, error };
        }
    },
};
