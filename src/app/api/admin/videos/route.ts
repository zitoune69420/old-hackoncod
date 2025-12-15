import { NextRequest, NextResponse } from 'next/server';
import { getVideos, addVideo, updateVideo, deleteVideo } from '@/lib/database';
import { Video } from '@/types/video';
import { auth } from '@/auth';
import { requireAdmin } from '@/lib/auth-utils';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';

export async function GET(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();

    const videos = await getVideos();
    return NextResponse.json({ videos });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to fetch videos:', error.message);
    }
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const videoData: Omit<Video, 'id' | 'created_at' | 'updated_at'> = await request.json();
    
    // Validation des champs requis
    if (!videoData.title || !videoData.title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    if (!videoData.link || !videoData.link.trim()) {
      return NextResponse.json({ error: 'Link is required' }, { status: 400 });
    }

    // Validation des URLs
    try {
      new URL(videoData.link);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format for link' }, { status: 400 });
    }

    if (videoData.img && videoData.img.trim()) {
      try {
        new URL(videoData.img);
      } catch {
        return NextResponse.json({ error: 'Invalid URL format for img' }, { status: 400 });
      }
    }

    await addVideo(videoData);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.VIDEO_ADD,
      discord_id: session.user.id,
      extra: { video_title: videoData.title }
    }, request);

    return NextResponse.json({ message: 'Video added successfully' }, { status: 201 });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to add video:', error.message);
    }
    return NextResponse.json({ error: 'Failed to add video' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id, ...videoData }: { id: number } & Omit<Video, 'id' | 'created_at' | 'updated_at'> = await request.json();
    
    if (!id || isNaN(Number(id)) || Number(id) <= 0) {
      return NextResponse.json({ error: 'Valid video ID is required' }, { status: 400 });
    }

    if (!videoData.title || !videoData.title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    if (!videoData.link || !videoData.link.trim()) {
      return NextResponse.json({ error: 'Link is required' }, { status: 400 });
    }

    // Validation des URLs
    try {
      new URL(videoData.link);
    } catch {
      return NextResponse.json({ error: 'Invalid URL format for link' }, { status: 400 });
    }

    if (videoData.img && videoData.img.trim()) {
      try {
        new URL(videoData.img);
      } catch {
        return NextResponse.json({ error: 'Invalid URL format for img' }, { status: 400 });
      }
    }

    await updateVideo(Number(id), videoData);

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.VIDEO_EDIT,
      discord_id: session.user.id,
      extra: { video_id: id, video_title: videoData.title }
    }, request);

    return NextResponse.json({ message: 'Video updated successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to update video:', error.message);
    }
    return NextResponse.json({ error: 'Failed to update video' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Vérifier les droits admin
    const adminCheck = await requireAdmin(request);
    if (adminCheck) {
      return adminCheck;
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(Number(id)) || Number(id) <= 0) {
      return NextResponse.json({ error: 'Valid video ID is required' }, { status: 400 });
    }

    await deleteVideo(Number(id));

    // Logger l'action admin
    await logSecurityEventAPI({
      action_type: SecurityActions.VIDEO_DELETE,
      discord_id: session.user.id,
      extra: { video_id: id }
    }, request);

    return NextResponse.json({ message: 'Video deleted successfully' });
  } catch (error) {
    if (process.env.NODE_ENV === 'development' && error instanceof Error) {
      console.error('Failed to delete video:', error.message);
    }
    return NextResponse.json({ error: 'Failed to delete video' }, { status: 500 });
  }
}
