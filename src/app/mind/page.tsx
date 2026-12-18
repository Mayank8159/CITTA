import type { Metadata } from "next";
import { MindLab } from "@/components/cognition/mind-lab";

export const metadata: Metadata = { title: "Live Mind Lab" };
export default function MindPage() { return <MindLab/>; }
