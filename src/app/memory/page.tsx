import type { Metadata } from "next";
import { MemoryExplorer } from "@/components/memory/memory-explorer";

export const metadata: Metadata = { title: "Memory Explorer" };
export default function MemoryPage() { return <MemoryExplorer/>; }
