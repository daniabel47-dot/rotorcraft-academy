import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rotorcraft Academy | SACAA PPL(H) Ground School Exam Prep",
  description: "Specialized online ground school and SACAA mock examination platform built exclusively for helicopter flight students, instructors, and Approved Training Organizations (ATOs).",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-canvas text-slate-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
