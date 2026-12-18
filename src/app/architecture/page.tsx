import type { Metadata } from "next";
import { Architecture } from "@/components/cognition/architecture";

export const metadata: Metadata = { title: "Architecture" };
export default function ArchitecturePage() { return <Architecture/>; }
