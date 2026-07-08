import { LeadFinder } from "@/components/app/lead-finder";

export const metadata = { title: "Lead Finder" };

export default function LeadFinderPage() {
  return (
    <div>
      <h1 className="text-3xl text-primary">Lead Finder</h1>
      <p className="mt-2 max-w-xl text-sm text-secondary">
        Dealerships in any Australian suburb, scored by how likely they are to
        need listing videos. Save the good ones and work them to won.
      </p>
      <div className="mt-8">
        <LeadFinder />
      </div>
    </div>
  );
}
