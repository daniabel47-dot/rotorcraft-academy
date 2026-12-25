"use client";

import React, { useState, useEffect } from "react";
import { RegisteredSchool, SchoolBrandingConfig, UserProfile } from "@/types";
import { SchoolManager } from "@/lib/schoolManager";
import { UserManager } from "@/lib/userManager";
import { PackageLockedPanel } from "@/components/ato/PackageLockedPanel";
import {
  Palette,
  Upload,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Trash2,
} from "lucide-react";

const ACCENT_PRESETS = [
  { label: "Deep Indigo", value: "#1e1b4b" },
  { label: "Aviation Cyan", value: "#0e7490" },
  { label: "Emerald Flight", value: "#047857" },
  { label: "Slate Navy", value: "#0f172a" },
  { label: "Crimson Wings", value: "#991b1b" },
  { label: "Amber Gold", value: "#b45309" },
];

interface CertificateBrandingPanelProps {
  activeAto: UserProfile;
  school?: RegisteredSchool;
  onSaved?: (msg: string) => void;
}

export function CertificateBrandingPanel({
  activeAto,
  school,
  onSaved,
}: CertificateBrandingPanelProps) {
  const pkgCtx = UserManager.getPackageContextForUser(activeAto);
  const canBrand = pkgCtx.entitlements.features.customCertificateBranding;

  const [logoDataUrl, setLogoDataUrl] = useState(school?.branding?.logoDataUrl || "");
  const [accentColor, setAccentColor] = useState(school?.branding?.accentColor || "#1e1b4b");
  const [certificateTitle, setCertificateTitle] = useState(
    school?.branding?.certificateTitle || school?.name || activeAto.flightSchool || ""
  );
  const [certificateTagline, setCertificateTagline] = useState(
    school?.branding?.certificateTagline || "SACAA PPL(H) Ground Theory Readiness Clearance Certificate"
  );
  const [signatoryName, setSignatoryName] = useState(
    school?.branding?.signatoryName || activeAto.name || ""
  );
  const [signatoryTitle, setSignatoryTitle] = useState(
    school?.branding?.signatoryTitle || activeAto.companyTitle || "Chief Flight Instructor (CFI)"
  );
  const [signatoryLicense, setSignatoryLicense] = useState(
    school?.branding?.signatoryLicense || activeAto.cfiLicenseNumber || ""
  );
  const [footerNote, setFooterNote] = useState(school?.branding?.footerNote || "");

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!school?.branding) return;
    setLogoDataUrl(school.branding.logoDataUrl || "");
    setAccentColor(school.branding.accentColor || "#1e1b4b");
    setCertificateTitle(school.branding.certificateTitle || school.name || "");
    setCertificateTagline(
      school.branding.certificateTagline || "SACAA PPL(H) Ground Theory Readiness Clearance Certificate"
    );
    setSignatoryName(school.branding.signatoryName || activeAto.name || "");
    setSignatoryTitle(
      school.branding.signatoryTitle || activeAto.companyTitle || "Chief Flight Instructor (CFI)"
    );
    setSignatoryLicense(school.branding.signatoryLicense || activeAto.cfiLicenseNumber || "");
    setFooterNote(school.branding.footerNote || "");
  }, [school, activeAto.name, activeAto.companyTitle, activeAto.cfiLicenseNumber]);

  if (!canBrand) {
    return (
      <PackageLockedPanel
        currentTier={pkgCtx.entitlements.tier}
        requiredTier="ATO_PRO"
        featureTitle="Custom Flight School Branding on Certificates"
        featureDescription="Replace the standard Rotorcraft Academy certificate header with your flight school's official logo, brand colors, Chief Flight Instructor signatory details, and SACAA ATO footer."
        highlights={[
          "Upload your flight school logo (PNG, JPG, or SVG) directly onto SACAA PDF sign-offs",
          "Customize certificate accent color, header title, and accreditation tagline",
          "Pre-fill your Chief Flight Instructor signatory name, title, and SACAA license number",
          "Applies automatically to every Ground Readiness PDF exported from /ato/reports",
        ]}
      />
    );
  }

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setStatusMsg({ type: "error", text: "Logo file must be under 500 KB for fast PDF rendering." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
        setStatusMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    const brandingPayload: SchoolBrandingConfig = {
      logoDataUrl: logoDataUrl || undefined,
      accentColor: accentColor || "#1e1b4b",
      certificateTitle: certificateTitle.trim() || undefined,
      certificateTagline: certificateTagline.trim() || undefined,
      signatoryName: signatoryName.trim() || undefined,
      signatoryTitle: signatoryTitle.trim() || undefined,
      signatoryLicense: signatoryLicense.trim() || undefined,
      footerNote: footerNote.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    try {
      let targetSchool = school;
      if (!targetSchool) {
        const schoolName = (activeAto.flightSchool || activeAto.ato_name || `${activeAto.name}'s Flight School`).trim();
        const created = await SchoolManager.createSchool(
          {
            name: schoolName,
            atoNumber: activeAto.ato_id,
            packageTier:
              pkgCtx.entitlements.tier === "ATO_ENTERPRISE" ? "ATO_ENTERPRISE" : "ATO_PRO",
            branding: brandingPayload,
          },
          { id: activeAto.id, name: activeAto.name }
        );
        if (created.error) {
          setStatusMsg({ type: "error", text: created.error });
          setSaving(false);
          return;
        }
        targetSchool = created.school;
      } else {
        const res = await SchoolManager.updateSchool(targetSchool.id, {
          branding: brandingPayload,
        });
        if (res.error) {
          setStatusMsg({ type: "error", text: res.error });
          setSaving(false);
          return;
        }
      }

      setStatusMsg({
        type: "success",
        text: "Custom flight school certificate branding saved! All PDF clearance sign-offs now reflect your school identity.",
      });
      onSaved?.("Custom certificate branding updated.");
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err?.message || "Failed to save branding settings." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-canvas-border dark:border-slate-800 p-6 shadow-card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-indigo-950 dark:text-white flex items-center gap-2">
                <span>Custom Flight School Certificate Branding</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 uppercase">
                  {pkgCtx.entitlements.definition.shortLabel}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                Customize the header logo, accent color, and authorized CFI signatory block printed on SACAA CAR 61.02 Clearance PDFs.
              </p>
            </div>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              statusMsg.type === "success"
                ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                : "bg-rose-50 border border-rose-200 text-rose-800"
            }`}
          >
            {statusMsg.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Logo Upload */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Flight School Logo (PNG / JPG / SVG, max 500 KB)
            </label>
            <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex flex-col items-center justify-center gap-3 min-h-[120px]">
              {logoDataUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoDataUrl}
                    alt="School Logo Preview"
                    className="max-h-16 max-w-[200px] object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setLogoDataUrl("")}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Custom Logo</span>
                  </button>
                </>
              ) : (
                <span className="text-xs text-slate-400">No custom logo uploaded (uses Rotorcraft default)</span>
              )}
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-900 hover:bg-indigo-800 text-cyan-300 font-bold text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{logoDataUrl ? "Replace Logo" : "Upload School Logo"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Certificate Accent Color
            </label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setAccentColor(preset.value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    accentColor === preset.value
                      ? "border-cyan-500 ring-2 ring-cyan-500/30 bg-cyan-50 dark:bg-cyan-950/40"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: preset.value }}
                  />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-9 h-9 rounded cursor-pointer border border-slate-300"
              />
              <input
                type="text"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs w-32"
              />
            </div>
          </div>
        </div>

        {/* Text Fields */}
        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Certificate Header Title
            </label>
            <input
              type="text"
              value={certificateTitle}
              onChange={(e) => setCertificateTitle(e.target.value)}
              placeholder="e.g., Henley Air Flight Training [ATO 0184]"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Certificate Subtitle / Tagline
            </label>
            <input
              type="text"
              value={certificateTagline}
              onChange={(e) => setCertificateTagline(e.target.value)}
              placeholder="SACAA PPL(H) Ground Theory Readiness Clearance Certificate"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Authorized Signatory Name
            </label>
            <input
              type="text"
              value={signatoryName}
              onChange={(e) => setSignatoryName(e.target.value)}
              placeholder="e.g., Capt. J. Pretorius"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Signatory Title / Grade
            </label>
            <input
              type="text"
              value={signatoryTitle}
              onChange={(e) => setSignatoryTitle(e.target.value)}
              placeholder="e.g., Chief Flight Instructor (Grade I Helicopter)"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              SACAA Instructor License Number
            </label>
            <input
              type="text"
              value={signatoryLicense}
              onChange={(e) => setSignatoryLicense(e.target.value)}
              placeholder="e.g., CAA/PPLH-CFI/00941"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Custom Certificate Footer Note
            </label>
            <input
              type="text"
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              placeholder="e.g., Rand Airport, Hangar 4 • SACAA Approved Training Organization"
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
        </div>

        {/* Live Header Mini Preview */}
        <div
          className="p-4 rounded-xl bg-white border-2 text-center text-slate-900"
          style={{ borderColor: accentColor }}
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-center gap-1">
            <Sparkles className="w-3 h-3 text-cyan-500" />
            <span>Live Certificate Header Preview</span>
          </div>
          {logoDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoDataUrl}
              alt="Preview"
              className="max-h-12 mx-auto mb-2 object-contain"
            />
          )}
          <div className="text-base font-black uppercase" style={{ color: accentColor }}>
            {certificateTitle || "Approved Training Organization (ATO)"}
          </div>
          <div className="text-xs font-semibold text-slate-600">
            {certificateTagline || "SACAA PPL(H) Ground Theory Readiness Clearance Certificate"}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setLogoDataUrl("");
              setAccentColor("#1e1b4b");
              setFooterNote("");
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-indigo-950 font-black text-xs shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving Branding..." : "Save Certificate Branding"}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
