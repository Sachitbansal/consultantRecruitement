"use client";

import { useState } from "react";
import LeadForm, { type Field } from "@/components/LeadForm";
import { LEAD_REVENUE_BANDS } from "@/lib/scorecard";

const FIELDS: Field[] = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "company", label: "Company", type: "text", autoComplete: "organization" },
  { name: "role", label: "Role", type: "text", autoComplete: "organization-title" },
  { name: "revenue", label: "Revenue band", type: "select", options: LEAD_REVENUE_BANDS },
  { name: "email", label: "Work email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
];

/** The checklist form; on success it swaps to the thank-you and download link. */
export default function ChecklistForm() {
  const [download, setDownload] = useState<string | null | undefined>(undefined);

  if (download !== undefined) {
    return (
      <div className="done" role="status">
        <h3>Thank you. Your checklist is ready.</h3>
        {download ? (
          <p>
            <a className="btn dark" href={download}>
              Download the checklist (PDF)
            </a>
          </p>
        ) : (
          <p>
            We could not create your download link just now. We have your request and will email the
            checklist to you.
          </p>
        )}
        <p className="form-note">The download link works for 24 hours.</p>
        <p>
          Want us to walk through it with you?{" "}
          <a href="/contact/?i=promoter&src=checklist">Talk to GOP</a>.
        </p>
      </div>
    );
  }

  return (
    <LeadForm
      kind="checklist"
      fields={FIELDS}
      submitLabel="Get the checklist"
      onDone={(payload) => setDownload((payload.download as string | null) ?? null)}
    />
  );
}
