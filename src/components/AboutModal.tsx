"use client";

import { X, Building2, MapPin, Phone, Mail, Globe } from "lucide-react";
import type { PublicSettings } from "@/lib/settings";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
  settings: PublicSettings;
}

export function AboutModal({ open, onClose, settings }: AboutModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
    >
      <div className="w-full max-w-lg rounded-md border border-[#E5E7EB] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#17234B] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-emerald-300" />
            <h2 id="about-modal-title" className="text-base font-semibold">
              {settings.companyName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="Close company information"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6 text-sm text-[#343A40]">
          <div className="flex items-center gap-4 border-b border-[#E5E7EB] pb-4">
            <img
              src="/brand/fal-logo.png"
              alt="Fashion Asia Limited Logo"
              className="h-16 w-16 object-contain"
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Unit / Division
              </p>
              <p className="text-base font-bold text-[#17234B]">{settings.divisionName}</p>
              <p className="text-xs text-gray-600">{settings.companyName}</p>
            </div>
          </div>

          <p className="leading-relaxed text-gray-600">
            The Digital Fabric Library digitizes our physical knit fabric swatch hanger collection,
            enabling international buyers, designers, and merchandisers to browse verified
            technical specifications and fabric photography.
          </p>

          <div className="space-y-2.5 rounded-md border border-[#E5E7EB] bg-[#F4F5F7] p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#17234B]" />
              <span>{settings.companyAddress}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#17234B]" />
              <span>{settings.companyPhone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#17234B]" />
              <a
                href={`mailto:${settings.companyEmail}`}
                className="text-[#17234B] hover:underline"
              >
                {settings.companyEmail}
              </a>
            </div>
            <div className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 shrink-0 text-[#17234B]" />
              <a
                href={settings.companyWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#17234B] hover:underline"
              >
                {settings.companyWebsite}
              </a>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-[#E5E7EB] bg-[#F4F5F7] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-[#17234B] px-4 py-1.5 text-sm font-medium text-white hover:bg-[#202B55]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
