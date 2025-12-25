import { auth } from "@/auth";
import { Chatbot } from "@/components/client/blocks/chatbot";

export async function ChatbotWrapper() {
  const session = await auth();
  
  return (
    <Chatbot 
      userImage={session?.user?.image || null}
      userName={session?.user?.name || null}
    />
  );
}

