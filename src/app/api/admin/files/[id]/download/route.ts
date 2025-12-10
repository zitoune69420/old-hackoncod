import { NextRequest, NextResponse } from 'next/server';
import { getFileById } from '@/lib/database';
import { readFile } from 'fs/promises';
import { join, basename, resolve } from 'path';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';

const ADMIN_ROLE_ID = '1182229673405599744';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    
    // Sanitizer l'ID pour éviter path traversal
    const sanitizedId = basename(id).replace(/[^a-zA-Z0-9._-]/g, '');
    if (sanitizedId !== id) {
      return NextResponse.json({ error: 'Invalid file ID' }, { status: 400 });
    }

    const file = await getFileById(sanitizedId);
    
    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Protection contre path traversal : vérifier que le chemin est bien dans le dossier uploads
    const uploadsDir = join(process.cwd(), 'public', 'uploads');
    const filePath = join(uploadsDir, sanitizedId);
    const resolvedPath = resolve(filePath);
    const resolvedUploadsDir = resolve(uploadsDir);

    if (!resolvedPath.startsWith(resolvedUploadsDir)) {
      return NextResponse.json({ error: 'Invalid file path' }, { status: 400 });
    }

    const fileBuffer = await readFile(filePath);

    // Sanitizer le nom de fichier pour l'en-tête Content-Disposition
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');

    return new NextResponse(new Uint8Array(fileBuffer), {
      headers: {
        'Content-Type': file.type,
        'Content-Disposition': `attachment; filename="${safeFileName}"`,
      },
    });
  } catch (error) {
    console.error('Error downloading file:', error);
    return NextResponse.json({ error: 'Failed to download file' }, { status: 500 });
  }
}
