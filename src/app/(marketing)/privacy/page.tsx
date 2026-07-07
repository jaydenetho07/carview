import type { Metadata } from "next";
import { BRAND_NAME, SUPPORT_EMAIL } from "@config/brand";

export const metadata: Metadata = { title: "Privacy policy" };

const EFFECTIVE_DATE = "7 July 2026";

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <h1 className="text-4xl text-primary">Privacy policy</h1>
      <p className="mt-2 text-sm text-secondary">
        Effective {EFFECTIVE_DATE}
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-secondary [&_h2]:text-lg [&_h2]:text-white">
        <section>
          <h2>1. Overview</h2>
          <p>
            This policy explains how {BRAND_NAME} collects, uses and protects
            personal information, consistent with the Australian Privacy
            Principles in the Privacy Act 1988 (Cth).
          </p>
        </section>

        <section>
          <h2>2. What we collect</h2>
          <p>
            Account details: your name, email address and password (stored as
            a hash by our authentication provider). Billing details: handled
            by Stripe; we never see or store full card numbers. Content: the
            vehicle photos you upload and the videos we generate. Usage data:
            basic logs needed to run and secure the service.
          </p>
        </section>

        <section>
          <h2>3. Number plates</h2>
          <p>
            Number plates can identify a vehicle&apos;s owner. Our workflow
            blurs plates in your photos before any rendering happens, and only
            blurred copies are sent to our rendering partners. Original photos
            stay in private storage accessible only to your account and our
            service infrastructure.
          </p>
        </section>

        <section>
          <h2>4. How we use information</h2>
          <p>
            To provide the service: generating videos, managing your
            subscription and quota, and sending service emails such as render
            notifications and payment alerts. We do not sell personal
            information. We do not use your photos to train AI models.
          </p>
        </section>

        <section>
          <h2>5. Third parties we rely on</h2>
          <p>
            Supabase (authentication, database and file storage), Stripe
            (payments), Resend (email delivery) and our video rendering
            partners (plate-blurred photos only). Some providers store data
            outside Australia; we choose providers with appropriate security
            practices and only share what the service needs.
          </p>
        </section>

        <section>
          <h2>6. Storage and security</h2>
          <p>
            Photos and videos are stored in private buckets and served only
            through short-lived signed links. Access to production systems is
            restricted and credentialed. No method of storage is completely
            secure, but we take reasonable steps to protect your information.
          </p>
        </section>

        <section>
          <h2>7. Retention and deletion</h2>
          <p>
            We keep your content while your account is active. If you close
            your account, we delete your photos and videos within 30 days,
            except where we must keep records to meet legal obligations.
          </p>
        </section>

        <section>
          <h2>8. Access and correction</h2>
          <p>
            You can access and update your account details in the app. For a
            copy of the personal information we hold about you, or to ask us
            to correct or delete it, email {SUPPORT_EMAIL}. If you have a
            privacy complaint, contact us first; you can also complain to the
            Office of the Australian Information Commissioner.
          </p>
        </section>

        <section>
          <h2>9. Contact</h2>
          <p>
            Privacy questions: {SUPPORT_EMAIL}
          </p>
        </section>
      </div>
    </div>
  );
}
