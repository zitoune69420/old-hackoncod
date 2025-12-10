import { NextRequest, NextResponse } from 'next/server';
import { getVideos, addVideo, updateVideo, deleteVideo } from '@/lib/database';
import { Video } from '@/types/video';
import { auth } from '@/auth';
import { hasRole } from '@/lib/roles';
import { logSecurityEventAPI, SecurityActions } from '@/lib/security-logger';

const ADMIN_ROLE_ID = '1182229673405599744';

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const videos = await getVideos();
    return NextResponse.json({ videos });
  } catch (error) {
    console.error('Error fetching videos:', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
    console.error('Error adding video:', error);
    return NextResponse.json({ error: 'Failed to add video' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
    console.error('Error updating video:', error);
    return NextResponse.json({ error: 'Failed to update video' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = await hasRole(ADMIN_ROLE_ID);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
    console.error('Error deleting video:', error);
    return NextResponse.json({ error: 'Failed to delete video' }, { status: 500 });
  }
}
