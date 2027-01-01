import { buildMetadata } from "@/services/seo";
import { PoliciesView } from "@/components/policies/PoliciesView";

export const metadata = buildMetadata({
  path: "/policies",
  title: "Policies & Legal Center",
  description:
    "Terms of service, privacy policy, storage quota rules, and security standards for Gaurav Personal Drive.",
});

export default function PoliciesPage() {
  return <PoliciesView showAll />;
}
