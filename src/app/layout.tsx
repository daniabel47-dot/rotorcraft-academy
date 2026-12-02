import type { Metadata } from "next";
import "./globals.css";
import { ContentSecurityGuard } from "@/components/security/ContentSecurityGuard";
import { SubjectAvailabilitySync } from "@/components/layout/SubjectAvailabilitySync";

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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var t = localStorage.getItem('rotorcraft_theme_mode');
                  if (t === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="bg-canvas text-slate-900 min-h-screen">
        <SubjectAvailabilitySync />
        {children}
        <ContentSecurityGuard />
      </body>
    </html>
  );
}
