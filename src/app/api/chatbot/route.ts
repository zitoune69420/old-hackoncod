import { NextRequest } from 'next/server';
import { Groq } from 'groq-sdk';
import { auth } from '@/auth';

if (!process.env.GROQ_KEY) {
  console.warn('GROQ_KEY is not set in environment variables');
}

const groq = process.env.GROQ_KEY ? new Groq({
  apiKey: process.env.GROQ_KEY,
}) : null;

// Message système par défaut - peut être personnalisé via CHATBOT_SYSTEM_MESSAGE dans .env
const SYSTEM_MESSAGE = process.env.CHATBOT_SYSTEM_MESSAGE || "Tu es un assistant utile et amical pour Hack on COD, une plateforme de cheats pour Call of Duty. Réponds de manière professionnelle et concise.";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!groq) {
      return new Response(
        JSON.stringify({ error: 'Chatbot service is not configured' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: 'Messages array is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Préparer les messages pour Groq
    const groqMessages = [
      {
        role: "system" as const,
        content: SYSTEM_MESSAGE
      },
      ...messages.map((msg: { role: string; content: string }) => ({
        role: msg.role === "assistant" ? "assistant" as const : "user" as const,
        content: msg.content
      }))
    ];

    // Créer le stream de chat completion
    if (!groq) {
      return new Response(
        JSON.stringify({ error: 'Chatbot service is not configured' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const chatCompletion = await groq.chat.completions.create({
      messages: groqMessages,
      model: "openai/gpt-oss-120b",
      temperature: 1,
      max_completion_tokens: 8192,
      top_p: 1,
      stream: true,
      reasoning_effort: "medium",
      stop: null
    });

    // Créer un ReadableStream pour le streaming
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        
        try {
          for await (const chunk of chatCompletion) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`));
            }
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Chatbot API error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

