import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ProfileHeader from '../components/profile/ProfileHeader';
import SignatureCard from '../components/profile/SignatureCard';
import LanguageCard from '../components/settings/LanguageCard';
import DisplayNameCard from '../components/settings/DisplayNameCard';
import ContactVerification from '../components/ContactVerification';
import AsyncBoundary from '../components/AsyncBoundary';
import { Skeleton, SkeletonText } from '../components/ui/Loading';
import { useAsync } from '../hooks/useAsync';
import { getMyProfile, downloadIdCard } from '../api/profile';
import { signOut } from '../store/authStore';
import { useState } from 'react';

/**
 * Account page for the workspace roles (caretaker, admin) — which previously had none at all.
 *
 * Before this, only the tenant tree had a profile and only tenant settings had a language
 * picker, so a caretaker or admin could not see their own TripNest ID, verify contact details,
 * set a signature, change language, or download their member card. The whole surface existed;
 * it was simply unreachable from four of the five route trees.
 *
 * Deliberately composed from the SAME components the tenant and landlord pages use, rather
 * than a fourth copy — one signature implementation, one language picker, one contact
 * verification flow. `extras` is where a role adds what's genuinely specific to it.
 */
export default function WorkspaceAccountPage({
  roleLabel,
  blurb,
  extras,
}: {
  roleLabel: string;
  blurb: string;
  /** Role-specific content rendered above the shared cards. */
  extras?: React.ReactNode;
}) {
  const navigate = useNavigate();
  const state = useAsync(getMyProfile, []);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function getCard(tripNestId?: string | null) {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadIdCard(tripNestId);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Could not download your ID card.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">Account</h1>
        <p className="mt-1 text-sm text-muted">{blurb}</p>
      </div>

      {extras}

      <AsyncBoundary
        state={state}
        loadingMessage="Loading your account"
        skeleton={
          <Card className="p-6">
            <div className="flex items-center gap-4">
              <Skeleton circle className="h-16 w-16 shrink-0" />
              <div className="min-w-0 flex-1">
                <Skeleton className="mb-2 h-4 w-40" />
                <SkeletonText lines={2} />
              </div>
            </div>
          </Card>
        }
      >
        {(profile) => (
          <>
            <ProfileHeader
              name={profile.fullName}
              roleLabel={roleLabel}
              email={profile.email}
              tripNestId={profile.tripNestId}
              verified={profile.isVerified}
              photoPath={profile.profilePhotoPath}
            />

            <Card className="p-6">
              {/* The TripNest ID only exists once identity verification has passed, so its
                  absence is meaningful information rather than a blank field. */}
              <div className="rounded-xl border border-black/5 p-4">
                <p className="text-xs uppercase tracking-wide text-muted">TripNest ID</p>
                {profile.isVerified && profile.tripNestId ? (
                  <>
                    <p className="font-mono text-sm font-semibold text-ink">{profile.tripNestId}</p>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2"
                      disabled={downloading}
                      onClick={() => void getCard(profile.tripNestId)}
                    >
                      {downloading ? 'Preparing…' : 'Download ID card (PDF)'}
                    </Button>
                    {downloadError && (
                      <p role="alert" className="mt-1 text-xs text-rose-600">{downloadError}</p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted">
                    Issued once your identity is verified.{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/get-verified')}
                      className="font-semibold text-brand underline"
                    >
                      Verify now
                    </button>
                  </p>
                )}
              </div>
            </Card>

            {/* Email and phone are verified independently of each other and of identity. */}
            <Card className="space-y-4 p-6">
              <h2 className="text-base font-semibold text-ink">Contact details</h2>
              <ContactVerification kind="email" verified={profile.emailVerified} />
              <ContactVerification kind="phone" verified={profile.phoneVerified} />
            </Card>

            <DisplayNameCard />
            <SignatureCard />
            <LanguageCard />

            <Card className="p-6">
              <h2 className="mb-3 text-base font-semibold text-ink">Session</h2>
              <Button
                variant="ghost"
                onClick={() => { signOut(); navigate('/welcome'); }}
              >
                Log out
              </Button>
            </Card>
          </>
        )}
      </AsyncBoundary>
    </div>
  );
}
