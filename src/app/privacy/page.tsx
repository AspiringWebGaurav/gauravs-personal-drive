import { buildMetadata } from "@/services/seo";
import { PoliciesView } from "@/components/policies/PoliciesView";

export const metadata = buildMetadata({
  path: "/privacy",
  title: "Privacy Policy",
  description:
    "How Gaurav Personal Drive protects your Google account data, file metadata, and privacy with zero ads or trackers.",
});

export default function PrivacyPage() {
  return <PoliciesView activeId="privacy" />;
}
