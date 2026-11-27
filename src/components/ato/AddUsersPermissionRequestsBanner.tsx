"use client";

import React, { useState, useEffect } from "react";
import { UserManager } from "@/lib/userManager";
import { UserProfile } from "@/types";
import { Check, CheckCircle2, Clock, ShieldCheck, UserPlus, X } from "lucide-react";

interface AddUsersPermissionRequestsBannerProps {
  actor: UserProfile | null;
  onResolved?: () => void;
}

export function AddUsersPermissionRequestsBanner({
  actor,
  onResolved,
}: AddUsersPermissionRequestsBannerProps) {
  const [requests, setRequests] = useState<UserProfile[]>([]);
  const [feedback, setFeedback] = useState<{ type: "approved" | "denied"; message: string } | null>(null);

  useEffect(() => {
    const sync = () => {
      if (!actor || !UserManager.isSuperAto(actor)) {
        setRequests([]);
        return;
      }
      setRequests(UserManager.getPendingAddUsersPermissionRequests(actor));
    };

    sync();
    window.addEventListener("rotorcraft_users_updated", sync);
    window.addEventListener("rotorcraft_profile_updated", sync);
    window.addEventListener("rotorcraft_admin_notifications_updated", sync);
    return () => {
      window.removeEventListener("rotorcraft_users_updated", sync);
      window.removeEventListener("rotorcraft_profile_updated", sync);
      window.removeEventListener("rotorcraft_admin_notifications_updated", sync);
    };
  }, [actor]);

  if (!actor || !UserManager.isSuperAto(actor)) {
    return null;
  }

  if (requests.length === 0 && !feedback) {
    return null;
  }

  const handleApprove = (reqUser: UserProfile) => {
    UserManager.approveAddUsersPermission(reqUser.id, actor);
    setRequests(UserManager.getPendingAddUsersPermissionRequests(actor));
    setFeedback({
      type: "approved",
      message: `Approved! ${reqUser.name} can now add and enroll users.`,
    });
    setTimeout(() => setFeedback(null), 5000);
    onResolved?.();
  };

  const handleDeny = (reqUser: UserProfile) => {
    UserManager.denyAddUsersPermission(reqUser.id, actor, `Request declined by ${actor.name}.`);
    setRequests(UserManager.getPendingAddUsersPermissionRequests(actor));
    setFeedback({
      type: "denied",
      message: `Denied add-users permission request from ${reqUser.name}.`,
    });
    setTimeout(() => setFeedback(null), 5000);
    onResolved?.();
  };

  const formatTime = (iso?: string) => {
    if (!iso) return "Just now";
    try {
      return new Date(iso).toLocaleString("en-ZA", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-3 animate-fadeIn">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 shadow-xs ${
            feedback.type === "approved"
              ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200"
              : "bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {requests.length > 0 && (
        <div className="bg-cyan-50/90 dark:bg-cyan-950/40 rounded-2xl border-2 border-cyan-400 dark:border-cyan-700 p-5 shadow-sm space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-500 text-indigo-950 font-bold flex-shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-sm text-indigo-950 dark:text-cyan-100">
                    {requests.length} Pending &ldquo;Can Add Users&rdquo; Access{" "}
                    {requests.length === 1 ? "Request" : "Requests"}
                  </h3>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-200 dark:bg-cyan-900 text-cyan-950 dark:text-cyan-200 uppercase">
                    Super ATO Action
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Staff members below are requesting permission to enroll students and provision accounts.
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-cyan-200/70 dark:divide-cyan-800/60 bg-white dark:bg-slate-900 rounded-xl border border-cyan-200 dark:border-cyan-800/80 overflow-hidden">
            {requests.map((reqUser) => (
              <div
                key={reqUser.id}
                className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-cyan-300 font-bold text-xs flex items-center justify-center flex-shrink-0">
                    {reqUser.avatarInitials || reqUser.name?.slice(0, 2).toUpperCase() || "AT"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                        {reqUser.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {reqUser.role}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTime(reqUser.add_users_requested_at)}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {reqUser.email} • {reqUser.flightSchool || reqUser.ato_name || "Flight Academy"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApprove(reqUser)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeny(reqUser)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Deny</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
