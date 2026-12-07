import BackToWrapped from "@/components/wrapped/BackToWrapped";
import UnwrapForm from "@/components/wrapped/UnwrapForm";
import TrackView from "@/components/wrapped/TrackView";

export default function WrappedNotFound() {
  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-bg px-4 font-pixel uppercase text-warm">
      <TrackView event="not_found_viewed" />
      <div className="w-full max-w-md space-y-6 text-center">
        <p className="text-3xl text-cream">No such dev</p>
        <p className="text-sm text-muted normal-case">That GitHub username doesn&apos;t exist, or it&apos;s an organization. Try another.</p>
        <UnwrapForm where="not_found" />
        <BackToWrapped className="inline-block text-xs text-muted hover:text-cream">&larr; Wrapped</BackToWrapped>
      </div>
    </main>
  );
}
