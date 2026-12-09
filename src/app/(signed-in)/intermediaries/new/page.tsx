"use client";

import { IntermediaryCreateForm } from "@/components/intermediaries/IntermediaryCreateForm";
import { Alert } from "@/components/ui/Alert";
import { INTERMEDIARIES_WRITE, useHasPermission } from "@/lib/permissions";

export default function NewIntermediaryPage() {
  const canRegister = useHasPermission(INTERMEDIARIES_WRITE);

  if (canRegister === null) return null;
  if (!canRegister) {
    return (
      <Alert tone="info">
        Only intermediary managers can register intermediaries. Ask an administrator for this role.
      </Alert>
    );
  }
  return <IntermediaryCreateForm />;
}
