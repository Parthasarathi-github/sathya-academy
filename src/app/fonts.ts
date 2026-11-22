import { Fraunces, Noto_Sans_Tamil, Noto_Serif_Tamil, Plus_Jakarta_Sans } from "next/font/google";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz", "SOFT"] });
const notoTamil = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-tamil" });
const notoSerifTamil = Noto_Serif_Tamil({ subsets: ["tamil"], variable: "--font-tamil-serif" });

export const fontVariables = `${jakarta.variable} ${fraunces.variable} ${notoTamil.variable} ${notoSerifTamil.variable}`;
