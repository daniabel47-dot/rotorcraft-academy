"use client";

import React, { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SUBJECTS, DEFAULT_ACTIVE_SUBJECT_CODE } from "@/lib/data/subjects";

function HistoryIndexContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const requestedSubject = searchParams.get("subject")?.toUpperCase();
    const targetSubject = SUBJECTS.find((s) => s.code === requestedSubject)
      ? requestedSubject
      : DEFAULT_ACTIVE_SUBJECT_CODE;
    router.replace(`/student/history/${targetSubject}`);
  }, [router, searchParams]);

  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="text-center space-y-2">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Loading subject test attempt record...</p>
      </div>
    </div>
  );
}

export default function HistoryIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center space-y-2">
            <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Loading subject test attempt record...</p>
          </div>
        </div>
      }
    >
      <HistoryIndexContent />
    </Suspense>
  );
}
