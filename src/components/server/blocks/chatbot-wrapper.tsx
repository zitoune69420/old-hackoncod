import dynamic from "next/dynamic";
import { auth } from "@/auth";

const Chatbot = dynamic(
  () => import("@/components/client/blocks/chatbot").then((m) => m.Chatbot)
);

export async function ChatbotWrapper() {
  const session = await auth();
  
  return (
    <Chatbot 
      userImage={session?.user?.image || null}
      userName={session?.user?.name || null}
    />
  );
}

