import { addSecurityLog } from './database';
import { headers } from 'next/headers';
import { NextRequest } from 'next/server';

interface LogContext {
  action_type: string;
  action_id?: string;
  discord_id?: string;
  ip?: string;
  user_agent?: string;
  browser_id?: string;
  path?: string;
  referrer?: string;
  extra?: any;
}

// Rate limiting pour éviter de spammer la DB
const logCache = new Map<string, number>();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const MAX_LOGS_PER_WINDOW = 10; // Max 10 logs par minute par IP

function shouldRateLimit(ip: string): boolean {
  const now = Date.now();
  const key = `log_${ip}`;
  const lastLog = logCache.get(key) || 0;
  
  if (now - lastLog < RATE_LIMIT_WINDOW) {
    const logsInWindow = Array.from(logCache.entries())
      .filter(([k, time]) => k.startsWith(`log_${ip}`) && now - time < RATE_LIMIT_WINDOW)
      .length;
    
    if (logsInWindow >= MAX_LOGS_PER_WINDOW) {
      return true;
    }
  }
  
  logCache.set(key, now);
  return false;
}

// Fonction pour extraire les informations de la requête
function extractRequestInfo(request?: NextRequest, headers?: Headers): Partial<LogContext> {
  const info: Partial<LogContext> = {};
  
  if (request) {
    info.ip = request.ip || 
              request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
              request.headers.get('x-real-ip') ||
              'unknown';
    info.user_agent = request.headers.get('user-agent') || undefined;
    info.referrer = request.headers.get('referer') || undefined;
    info.path = request.url ? new URL(request.url).pathname : undefined;
  } else if (headers) {
    info.ip = headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
              headers.get('x-real-ip') ||
              'unknown';
    info.user_agent = headers.get('user-agent') || undefined;
    info.referrer = headers.get('referer') || undefined;
  }
  
  return info;
}

// Fonction principale pour logger
export async function logSecurityEvent(
  context: LogContext,
  request?: NextRequest,
  serverHeaders?: Headers
): Promise<void> {
  try {
    const requestInfo = extractRequestInfo(request, serverHeaders);
    
    // Merge les informations de la requête avec le contexte
    const logData = {
      ...context,
      ...requestInfo,
      browser_id: context.browser_id || generateBrowserId(requestInfo.user_agent, requestInfo.ip)
    };
    
    // Rate limiting
    if (shouldRateLimit(logData.ip || 'unknown')) {
      console.log('Security log rate limited for IP:', logData.ip);
      return;
    }
    
    await addSecurityLog(logData);
  } catch (error) {
    console.error('Error logging security event:', error);
  }
}

// Fonction pour logger depuis un composant serveur
export async function logSecurityEventServer(
  context: LogContext
): Promise<void> {
  try {
    const headersList = await headers();
    await logSecurityEvent(context, undefined, headersList);
  } catch (error) {
    console.error('Error logging security event from server:', error);
  }
}

// Fonction pour logger depuis une API route
export async function logSecurityEventAPI(
  context: LogContext,
  request: NextRequest
): Promise<void> {
  try {
    await logSecurityEvent(context, request);
  } catch (error) {
    console.error('Error logging security event from API:', error);
  }
}

// Générer un ID de navigateur basé sur l'user agent et l'IP
function generateBrowserId(userAgent?: string, ip?: string): string {
  const ua = userAgent || 'unknown';
  const ipStr = ip || 'unknown';
  // Créer un hash simple basé sur l'user agent et l'IP
  return Buffer.from(`${ua}-${ipStr}`).toString('base64').substring(0, 16);
}

// Actions prédéfinies pour éviter les typos
export const SecurityActions = {
  SIGNIN: 'signin',
  SIGNOUT: 'signout',
  ADMIN_ACCESS: 'admin_access',
  ADMIN_ACTION: 'admin_action',
  FILE_UPLOAD: 'file_upload',
  FILE_DELETE: 'file_delete',
  CHEAT_ADD: 'cheat_add',
  CHEAT_EDIT: 'cheat_edit',
  CHEAT_DELETE: 'cheat_delete',
  GAME_ADD: 'game_add',
  GAME_EDIT: 'game_edit',
  GAME_DELETE: 'game_delete',
  VIDEO_ADD: 'video_add',
  VIDEO_EDIT: 'video_edit',
  VIDEO_DELETE: 'video_delete',
  REVIEW_ADD: 'review_add',
  REVIEW_EDIT: 'review_edit',
  REVIEW_DELETE: 'review_delete',
  BLACKLIST_ADD: 'blacklist_add',
  BLACKLIST_REMOVE: 'blacklist_remove',
  ERROR: 'error',
  SUSPICIOUS_ACTIVITY: 'suspicious_activity'
} as const;
