import type { Metadata } from "next";
import { ChatWorkspace } from "@/components/chat/workspace";
import "./chat.css";

export const metadata: Metadata = { title: "Conversation" };
export default function ChatPage() { return <ChatWorkspace/>; }
