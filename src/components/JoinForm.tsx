"use client";

import { useState } from "react";
import LeadForm, { type Field } from "@/components/LeadForm";
import { JOIN_AVAILABILITY, JOIN_TRACKS } from "@/lib/scorecard";

const FIELDS: Field[] = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "track", label: "Track", type: "select", options: JOIN_TRACKS },
  { name: "role", label: "Current role / organisation", type: "text", autoComplete: "organization-title" },
  { name: "linkedin", label: "LinkedIn URL", type: "url" },
  { name: "expertise", label: "Area of expertise", type: "text" },
  { name: "availability", label: "Availability", type: "select", options: JOIN_AVAILABILITY },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
];

export default function JoinForm() {
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div className="done" role="status">
        <h3>Thank you. Your application is in.</h3>
        <p>
          The GOP team reviews every application and will contact you if there is a fit. The next step
          is an introductory call.
        </p>
      </div>
    );
  }
  return <LeadForm kind="join" fields={FIELDS} submitLabel="Apply to join" onDone={() => setDone(true)} />;
}
