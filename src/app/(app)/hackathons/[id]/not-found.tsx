import Link from "next/link";

export default function HackathonNotFound() {
  return (
    <div className="mx-auto max-w-lg py-10 text-center">
      <h1 className="text-xl font-semibold text-ink-900">That workspace is not available</h1>
      <p className="muted mt-2">
        Either the hackathon no longer exists, or it was never matched to your profile. Records are
        scoped to your own account, so another student&apos;s workspace cannot be opened from here.
      </p>
      <div className="mt-5 flex justify-center gap-2">
        <Link href="/hackathons" className="btn-primary">
          Back to hackathon discovery
        </Link>
      </div>
    </div>
  );
}
