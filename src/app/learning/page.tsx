import type { Metadata } from "next";
import { LearningLab } from "@/components/learning/learning-lab";

export const metadata: Metadata = { title: "Learning Lab" };
export default function LearningPage() { return <LearningLab/>; }
