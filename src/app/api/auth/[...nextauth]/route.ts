import { handlers } from "@/auth"
import { storeRequestInfo } from "@/auth"
import { NextRequest } from "next/server"
import { generateFingerprint } from "@/lib/fingerprint"

// Wrapper pour capturer les informations de requête
export async function GET(request: NextRequest) {
  // Extraire l'IP et le User-Agent
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
             request.headers.get('x-real-ip') ||
             'unknown'
  
  const userAgent = request.headers.get('user-agent') || 'unknown'
  
  // Générer le fingerprint complet avec tous les headers disponibles
  const fingerprint = await generateFingerprint(request.headers);
  
  // Stocker les informations pour utilisation dans les callbacks (avec fingerprint)
  const tempId = `temp_${Date.now()}_${Math.random().toString(36).substring(7)}`
  storeRequestInfo(tempId, ip, userAgent, fingerprint)
  
  // Ajouter l'ID aux headers
  request.headers.set('x-temp-session-id', tempId)
  
  return handlers.GET(request)
}

export async function POST(request: NextRequest) {
  // Extraire l'IP et le User-Agent
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
             request.headers.get('x-real-ip') ||
             'unknown'
  
  const userAgent = request.headers.get('user-agent') || 'unknown'
  
  // Générer le fingerprint complet avec tous les headers disponibles
  const fingerprint = await generateFingerprint(request.headers);
  
  // Stocker les informations pour utilisation dans les callbacks (avec fingerprint)
  const tempId = `temp_${Date.now()}_${Math.random().toString(36).substring(7)}`
  storeRequestInfo(tempId, ip, userAgent, fingerprint)
  
  // Ajouter l'ID aux headers
  request.headers.set('x-temp-session-id', tempId)
  
  return handlers.POST(request)
}