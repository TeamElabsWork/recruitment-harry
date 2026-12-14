import { La_Belle_Aurore, Pinyon_Script } from "next/font/google";

/** The diary's own hand: an old, looping copperplate. */
export const elderHand = Pinyon_Script({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-whisper-elder",
});

/** The visitor's hand: quick, slanted, a little untidy. */
export const visitorHand = La_Belle_Aurore({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-whisper-visitor",
});
