"use client";

import React, { useState } from "react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { 
  X, 
  Download, 
  FileSpreadsheet, 
  ShieldCheck, 
  GraduationCap, 
  Building2, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Check, 
  Key, 
  Lock, 
  Unlock,
  Sliders,
  Sparkles,
  Info
} from "lucide-react";
import { 
  USER_ROLE_KEY_DEFINITIONS, 
  TEMPLATE_COLUMNS, 
  ROTORCRAFT_USER_IMPORT_TEMPLATE_CSV,
  downloadUserImportTemplate 
} from "@/lib/userTemplate";

interface UserTemplateGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UserTemplateGuideModal({ isOpen, onClose }: UserTemplateGuideModalProps) {
  const [activeTab, setActiveTab] = useState<"roles" | "columns" | "preview">("roles");
  const [hasCopied, setHasCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyCsv = () => {
    navigator.clipboard.writeText(ROTORCRAFT_USER_IMPORT_TEMPLATE_CSV);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2500);
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn">
        <div 
          className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-canvas-border dark:border-slate-800 shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="p-6 border-b border-canvas-border dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-400 border border-cyan-300 dark:border-cyan-800">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-100 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
                    IMPORT REFERENCE &amp; SPECIFICATION
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs font-mono text-slate-500">rotorcraft_user_import_template.csv</span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                  User Keys &amp; Import Template Guide
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Detailed specification of user role keys, permission attributes, and access scopes for bulk provisioning.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                onClick={downloadUserImportTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-bold transition-all shadow-glow cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Template</span>
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="px-6 border-b border-canvas-border dark:border-slate-800 flex items-center gap-4 bg-white dark:bg-slate-900 text-xs font-bold">
            <button
              onClick={() => setActiveTab("roles")}
              className={`py-3.5 border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === "roles"
                  ? "border-cyan-500 text-cyan-600 dark:text-cyan-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Key className="w-4 h-4" />
              <span>User Role Keys &amp; Access Rights</span>
            </button>
            <button
              onClick={() => setActiveTab("columns")}
              className={`py-3.5 border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === "columns"
                  ? "border-cyan-500 text-cyan-600 dark:text-cyan-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>CSV Columns &amp; Data Fields</span>
            </button>
            <button
              onClick={() => setActiveTab("preview")}
              className={`py-3.5 border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === "preview"
                  ? "border-cyan-500 text-cyan-600 dark:text-cyan-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Copy className="w-4 h-4" />
              <span>Raw Template Preview</span>
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800 dark:text-slate-200">
            {/* TAB 1: User Roles & Access Rights */}
            {activeTab === "roles" && (
              <div className="space-y-6 animate-fadeIn">
                <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
                    <span className="font-bold">What is a User Key?</span> The <code className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-950 dark:text-blue-100 font-mono font-bold">Role</code> column in the import template dictates the portal routing, test engine entitlements, and supervisory capabilities of the account. Below is what each key means and what each key has access to.
                  </div>
                </div>

                <div className="grid gap-5">
                  {USER_ROLE_KEY_DEFINITIONS.map((def) => {
                    const isStudent = def.role === "STUDENT";
                    const isAto = def.role === "ATO_MANAGER";
                    const isAdmin = def.role === "ADMIN";

                    return (
                      <div 
                        key={def.role}
                        className={`rounded-2xl border p-5 transition-all ${
                          isStudent 
                            ? "bg-cyan-50/20 dark:bg-cyan-950/10 border-cyan-200 dark:border-cyan-900/60"
                            : isAto 
                            ? "bg-amber-50/20 dark:bg-amber-950/10 border-amber-200 dark:border-amber-900/60"
                            : "bg-purple-50/20 dark:bg-purple-950/10 border-purple-200 dark:border-purple-900/60"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2.5">
                            <span className={`font-mono text-xs font-black px-2.5 py-1 rounded-md border ${def.badgeClass}`}>
                              {def.badge}
                            </span>
                            <span className="font-bold text-sm text-slate-900 dark:text-white">
                              {def.title}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-400">
                            Key Value: <strong className="text-slate-800 dark:text-slate-200 font-bold">{def.role}</strong>
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed font-medium">
                          <span className="font-bold text-slate-900 dark:text-slate-200">Meaning:</span> {def.meaning}
                        </p>

                        <div className="grid md:grid-cols-2 gap-4">
                          {/* Access & Capabilities */}
                          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>What this key has access to:</span>
                            </h4>
                            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                              {def.accessList.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-emerald-500 font-bold text-xs mt-0.5">•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Security & Restrictions */}
                          <div className="p-3.5 rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-2 flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5" />
                              <span>Security Boundaries &amp; Restrictions:</span>
                            </h4>
                            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                              {def.restrictions.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-rose-500 font-bold text-xs mt-0.5">•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Additional Permission Attributes */}
                <div className="pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                    Additional Permission &amp; Entitlement Keys
                  </h3>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-1">
                        <Key className="w-3.5 h-3.5 text-cyan-600" />
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">Can Add Users</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Values: <strong className="text-slate-700 dark:text-slate-200">YES</strong> | <strong className="text-slate-700 dark:text-slate-200">NO</strong>. Controls whether an Admin or ATO Manager can enroll or invite new users.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-1">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">Super ATO</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Values: <strong className="text-slate-700 dark:text-slate-200">YES</strong> | <strong className="text-slate-700 dark:text-slate-200">NO</strong>. Admin-only privilege granting ATO Managers access to the Super ATO Console (<code className="text-amber-500">/ato/account</code>).
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2 mb-1">
                        <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">Assigned Subjects</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Values: <strong className="text-slate-700 dark:text-slate-200">ALL</strong> or semicolon-separated codes (e.g. <code className="text-cyan-500">POF_H;ATG_H</code>).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: CSV Columns Specification */}
            {activeTab === "columns" && (
              <div className="space-y-4 animate-fadeIn">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  The CSV file must contain the following 11 column headers in row 1 (or immediately following comment lines beginning with <code className="text-cyan-600 font-bold">#</code>):
                </p>

                <div className="rounded-xl border border-canvas-border dark:border-slate-800 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-950/70 border-b border-canvas-border dark:border-slate-800 text-slate-500 font-mono text-[11px]">
                      <tr>
                        <th className="p-3">#</th>
                        <th className="p-3">Column Header</th>
                        <th className="p-3">Required?</th>
                        <th className="p-3">Allowed / Expected Values</th>
                        <th className="p-3">Operational Purpose &amp; Default</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {TEMPLATE_COLUMNS.map((col, idx) => (
                        <tr key={col.header} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                          <td className="p-3 font-mono text-slate-400 font-bold">{idx + 1}</td>
                          <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">{col.header}</td>
                          <td className="p-3">
                            {col.required ? (
                              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300">
                                REQUIRED
                              </span>
                            ) : (
                              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                OPTIONAL
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-mono text-[11px] text-cyan-700 dark:text-cyan-400">{col.allowedValues}</td>
                          <td className="p-3 text-slate-600 dark:text-slate-300">{col.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: Raw Template Preview */}
            {activeTab === "preview" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Direct representation of <strong className="font-mono text-slate-800 dark:text-slate-200">rotorcraft_user_import_template.csv</strong>:
                  </span>
                  <button
                    onClick={handleCopyCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {hasCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-emerald-500">Copied to Clipboard</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy CSV Content</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-[420px] border border-slate-800">
                  <pre>{ROTORCRAFT_USER_IMPORT_TEMPLATE_CSV}</pre>
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="p-4 border-t border-canvas-border dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Lines starting with &apos;#&apos; are skipped by both Admin and ATO CSV uploaders.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={downloadUserImportTemplate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 text-xs font-bold transition-all shadow-glow cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download rotorcraft_user_import_template.csv</span>
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
