import { getCurrentUser } from "@/lib/session";
import { FloatingChatWidget } from "@/components/floating-chat-widget";

export async function FloatingChatShell() {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }
  return <FloatingChatWidget />;
}

