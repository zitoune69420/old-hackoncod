import { NextRequest, NextResponse } from 'next/server';
import { getVideos, addVideo, updateVideo, deleteVideo } from '@/lib/database';
import { Video } from '@/types/video';

export async function GET() {
  try {
    const videos = await getVideos();
    return NextResponse.json({ videos });
  } catch (error) {
    console.error('Error fetching videos:', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const videoData: Omit<Video, 'id' | 'created_at' | 'updated_at'> = await request.json();
    await addVideo(videoData);
    return NextResponse.json({ message: 'Video added successfully' }, { status: 201 });
  } catch (error) {
    console.error('Error adding video:', error);
    return NextResponse.json({ error: 'Failed to add video' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, ...videoData }: { id: number } & Omit<Video, 'id' | 'created_at' | 'updated_at'> = await request.json();
    if (!id) {
      return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
    }
    await updateVideo(id, videoData);
    return NextResponse.json({ message: 'Video updated successfully' });
  } catch (error) {
    console.error('Error updating video:', error);
    return NextResponse.json({ error: 'Failed to update video' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Video ID is required' }, { status: 400 });
    }

    await deleteVideo(Number(id));
    return NextResponse.json({ message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Error deleting video:', error);
    return NextResponse.json({ error: 'Failed to delete video' }, { status: 500 });
  }
}
