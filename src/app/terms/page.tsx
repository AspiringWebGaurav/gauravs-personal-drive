import { buildMetadata } from "@/services/seo";
import { PoliciesView } from "@/components/policies/PoliciesView";

export const metadata = buildMetadata({
  path: "/terms",
  title: "Terms of Service",
  description:
    "Terms and conditions for using Gaurav Personal Drive and its private cloud storage console.",
});

export default function TermsPage() {
  return <PoliciesView activeId="terms" />;
}
