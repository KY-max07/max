import { Pixelify_Sans, Space_Grotesk } from "next/font/google";

export const doto = Pixelify_Sans({
  variable: "--font-doto",
  subsets: ["latin"],
  weight: ["400"],
});

export const serif = Space_Grotesk({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
});