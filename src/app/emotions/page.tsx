import type { Metadata } from "next";
import { EmotionLab } from "@/components/emotions/emotion-lab";

export const metadata: Metadata = { title: "Emotion Lab" };
export default function EmotionsPage() { return <EmotionLab/>; }
