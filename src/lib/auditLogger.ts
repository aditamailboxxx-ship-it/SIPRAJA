import { createClient } from '@/lib/dbClient';
import { supabase } from '@/lib/dbClient';
import { getSimkerdaSession, SimkerdaUser } from '@/lib/simkerdaAuth';

export type AppModule = 
  | 'AUTH' 
  | 'SIMKERDA' 
  | 'OTDA_LPPD' 
  | 'OTDA_FASILITASI' 
  | 'MONOGRAFI' 
  | 'KINERJA' 
  | 'PENGATURAN_SISTEM';

export interface LogActionParams {
  module: AppModule;
  action: string;
  entityId?: string;
  details?: Record<string, any>;
  actorEmail?: string;
}

export interface AuditLogPayload {
  nama_pengguna?: string;
  role?: string;
  instansi?: string;
  modul?: 'AUTH' | 'ADPEM' | 'SIMKERDA' | 'OTDA' | 'ADMIN' | 'MONOGRAFI' | 'LPPD' | 'OTDA_LPPD' | 'OTDA_FASILITASI' | 'KINERJA' | 'PENGATURAN_SISTEM' | string;
  aksi?: string;
  id_rekord?: string;
  detail_metadata?: Record<string, any>;
  // For backwards compatibility:
  action?: string;
  module?: 'AUTH' | 'OTDA_FASILITASI' | 'SIMKERDA' | 'MONOGRAFI' | 'ADPEM' | 'SETTINGS' | 'LPPD' | 'OTDA_LPPD' | 'KINERJA' | 'PENGATURAN_SISTEM' | string;
  record_id?: string;
  details?: Record<string, any>;
  actorEmail?: string;
  entityId?: string;
}

export interface AuditLogItem {
  id?: string;
  user_id?: string | null;
  user_email?: string | null;
  nama_pengguna: string;
  user_name: string;
  role: string;
  user_role: string;
  instansi: string;
  institution_name: string;
  aksi: string;
  action: string;
  modul: string;
  module: string;
  entity?: string;
  entity_id?: string | null;
  id_rekord?: string | null;
  record_id?: string | null;
  detail_metadata?: Record<string, any>;
  details?: Record<string, any>;
  user_agent?: string | null;
  created_at: string;
}

const LOCAL_AUDIT_KEY = 'govsphere_audit_logs_cache';

export const DEFAULT_AUDIT_LOGS: AuditLogItem[] = [];

function getLocalAuditLogs(): AuditLogItem[] {
  if (typeof window === 'undefined') return DEFAULT_AUDIT_LOGS;
  try {
    const stored = localStorage.getItem(LOCAL_AUDIT_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_AUDIT_LOGS;
}

function saveLocalAuditLog(entry: AuditLogItem): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getLocalAuditLogs();
    const updated = [entry, ...existing.filter((e) => e.id !== entry.id)].slice(0, 150);
    localStorage.setItem(LOCAL_AUDIT_KEY, JSON.stringify(updated));
  } catch {}
}

/**
 * Universal Audit Activity Logger for GovSphere
 * Accepts any AppModule and logs to Supabase audit_logs with local storage cache
 */
export const logUserActivity = async ({
  module,
  action,
  entityId,
  details = {},
  actorEmail
}: LogActionParams): Promise<void> => {
  try {
    let sessionUser: SimkerdaUser | null = null;
    try {
      sessionUser = getSimkerdaSession();
    } catch {}

    let authUser: any = null;
    try {
      const { data } = await supabase.auth.getUser();
      authUser = data?.user;
    } catch {}

    const email = actorEmail || authUser?.email || sessionUser?.email || 'Tamu / Anonim';
    const userName = sessionUser?.name || authUser?.user_metadata?.full_name || email;
    const role = sessionUser?.role || authUser?.user_metadata?.role || 'TAMU';
    const instansi = sessionUser?.instansi_opd || sessionUser?.institution || sessionUser?.subUnit || 'Pemerintah Kota Bontang';

    const logEntry: AuditLogItem = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      user_id: authUser?.id || sessionUser?.id || null,
      user_email: email,
      nama_pengguna: userName,
      user_name: userName,
      role: role,
      user_role: role,
      instansi: instansi,
      institution_name: instansi,
      aksi: action,
      action: `[${module}] ${action}`,
      modul: module,
      module: module,
      entity: module.toLowerCase(),
      entity_id: entityId || null,
      id_rekord: entityId || null,
      record_id: entityId || null,
      detail_metadata: {
        ...details,
        user_email: email,
        timestamp: new Date().toISOString()
      },
      details: {
        ...details,
        user_email: email,
        timestamp: new Date().toISOString()
      },
      user_agent: typeof window !== 'undefined' ? navigator.userAgent : 'Server-Agent',
      created_at: new Date().toISOString()
    };

    saveLocalAuditLog(logEntry);

    const { error } = await supabase.from('audit_logs').insert([
      {
        user_id: logEntry.user_id,
        user_email: email,
        nama_pengguna: userName,
        user_name: userName,
        role: role,
        user_role: role,
        instansi: instansi,
        institution_name: instansi,
        action: `[${module}] ${action}`,
        aksi: action,
        module: module,
        modul: module,
        entity: module.toLowerCase(),
        entity_id: entityId || null,
        id_rekord: entityId || null,
        record_id: entityId || null,
        details: {
          ...details,
          timestamp: new Date().toISOString()
        },
        detail_metadata: {
          ...details,
          timestamp: new Date().toISOString()
        },
        user_agent: logEntry.user_agent,
        created_at: new Date().toISOString()
      }
    ]);

    if (error) {
      console.warn('[AuditLogger] Supabase audit_logs insert notice:', error.message);
    }
  } catch (err) {
    console.error('Audit log recording failed:', err);
  }
};

/**
 * Backwards compatible logActivity caller
 */
export async function logActivity(payload: AuditLogPayload): Promise<void> {
  const mod = (payload.module || payload.modul || 'AUTH') as AppModule;
  const act = payload.action || payload.aksi || 'ACTIVITY';
  const entId = payload.entityId || payload.record_id || payload.id_rekord;
  const det = payload.details || payload.detail_metadata || {};

  await logUserActivity({
    module: mod,
    action: act,
    entityId: entId,
    details: det,
    actorEmail: payload.actorEmail
  });
}

export interface AuditLogFilterOptions {
  startDate?: string;
  endDate?: string;
  selectedModul?: string;
  selectedRole?: string;
  searchQuery?: string;
}

/**
 * Fetch all audit logs with database query and local cache merge, supporting date range filter
 */
export async function fetchAuditLogsFromSupabase(options?: AuditLogFilterOptions): Promise<AuditLogItem[]> {
  try {
    let query = supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false });

    if (options?.startDate) {
      query = query.gte('created_at', `${options.startDate}T00:00:00.000Z`);
    }
    if (options?.endDate) {
      query = query.lte('created_at', `${options.endDate}T23:59:59.999Z`);
    }
    if (options?.selectedModul && options.selectedModul !== 'ALL') {
      query = query.or(`modul.eq.${options.selectedModul},module.eq.${options.selectedModul}`);
    }
    if (options?.selectedRole && options.selectedRole !== 'ALL') {
      query = query.or(`role.eq.${options.selectedRole},user_role.eq.${options.selectedRole}`);
    }

    const { data, error } = await query.limit(300);

    if (!error && data && data.length > 0) {
      return data.map((item: any) => ({
        id: item.id || `log-${Math.random()}`,
        user_id: item.user_id,
        user_email: item.user_email || item.email || null,
        nama_pengguna: item.nama_pengguna || item.user_name || item.user_email || 'Pengguna',
        user_name: item.nama_pengguna || item.user_name || item.user_email || 'Pengguna',
        role: item.role || item.user_role || 'USER',
        user_role: item.role || item.user_role || 'USER',
        instansi: item.instansi || item.institution_name || '-',
        institution_name: item.instansi || item.institution_name || '-',
        aksi: item.aksi || item.action || 'ACTIVITY',
        action: item.action || item.aksi || 'ACTIVITY',
        modul: item.modul || item.module || (item.entity ? item.entity.toUpperCase() : 'AUTH'),
        module: item.module || item.modul || (item.entity ? item.entity.toUpperCase() : 'AUTH'),
        entity: item.entity,
        entity_id: item.entity_id || item.id_rekord || item.record_id,
        id_rekord: item.id_rekord || item.record_id || item.entity_id,
        record_id: item.id_rekord || item.record_id || item.entity_id,
        detail_metadata: typeof item.detail_metadata === 'object' && item.detail_metadata !== null ? item.detail_metadata : (typeof item.details === 'object' && item.details !== null ? item.details : {}),
        details: typeof item.details === 'object' && item.details !== null ? item.details : (typeof item.detail_metadata === 'object' && item.detail_metadata !== null ? item.detail_metadata : {}),
        user_agent: item.user_agent,
        created_at: item.created_at || new Date().toISOString(),
      }));
    }
  } catch (err) {
    console.warn('[AuditLogger] Error querying remote audit_logs table, using local cache:', err);
  }

  // Fallback to merged local storage
  let localLogs = getLocalAuditLogs();
  if (options?.startDate) {
    const startTs = new Date(`${options.startDate}T00:00:00.000Z`).getTime();
    localLogs = localLogs.filter((l) => new Date(l.created_at).getTime() >= startTs);
  }
  if (options?.endDate) {
    const endTs = new Date(`${options.endDate}T23:59:59.999Z`).getTime();
    localLogs = localLogs.filter((l) => new Date(l.created_at).getTime() <= endTs);
  }
  if (options?.selectedModul && options.selectedModul !== 'ALL') {
    localLogs = localLogs.filter((l) => (l.modul || l.module) === options.selectedModul);
  }
  if (options?.selectedRole && options.selectedRole !== 'ALL') {
    localLogs = localLogs.filter((l) => (l.role || l.user_role) === options.selectedRole);
  }
  return localLogs;
}
