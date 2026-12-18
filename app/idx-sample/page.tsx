import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bridgeConfigured, fetchBridgeSamples } from "@/lib/bridge";
import { PREVIEW } from "@/lib/content/mode";

export const metadata: Metadata = { title: "IDX sample (private)", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Private diagnostic: shows a handful of live listings straight from Bridge so the
 * owner can confirm what each dataset returns. Exists only while the site is in
 * preview behind sign-in. Nothing is stored. Not a public IDX display.
 */
export default async function Page() {
  if (!PREVIEW) notFound();
  const configured = bridgeConfigured();
  const samples = configured ? await fetchBridgeSamples() : [];
  return (
    <main>
      <section className="bg-sand">
        <div className="wrap py-[clamp(48px,7vw,96px)]">
          <div className="eyebrow">Private test · not a public page</div>
          <div className="rule" />
          <h1 className="display">IDX sample</h1>
          <p className="mt-5 max-w-[680px] text-[17px]">
            Five recently updated active listings from each connected MLS dataset, read live from Bridge. Nothing here is saved or shown to visitors.
          </p>
        </div>
      </section>

      {!configured && (
        <section className="wrap section">
          <p className="max-w-[680px] text-[17px]">
            Bridge is not connected yet. Add <code>BRIDGE_SERVER_TOKEN</code> and <code>BRIDGE_DATASETS</code> in Vercel, then reload this page.
          </p>
        </section>
      )}

      {samples.map((d) => (
        <section key={d.dataset} className="wrap section">
          <div className="eyebrow">Dataset: {d.dataset}</div>
          <div className="rule" />
          <p className="mb-6 text-[14px] text-mute">{d.ok ? d.note : `No listings read. ${d.note}`}</p>
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {d.listings.map((l) => (
              <article key={l.mlsNumber || l.address} className="border-t border-ocean/25 pt-4">
                {l.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.photo} alt="" loading="lazy" className="mb-3 aspect-[4/3] w-full object-cover" />
                )}
                <div className="font-serif text-[22px] leading-tight text-ocean">{l.address || "Address not provided"}</div>
                <div className="label mt-1 text-mute">{l.city}</div>
                <div className="mt-2 font-serif text-[22px]">{l.price !== null ? `$${l.price.toLocaleString("en-US")}` : "Price not provided"}</div>
                <div className="mt-1 text-[13px]">
                  {[l.beds !== null && `${l.beds} bd`, l.baths !== null && `${l.baths} ba`, l.sqft !== null && `${l.sqft.toLocaleString("en-US")} sq ft`].filter(Boolean).join(" · ")}
                </div>
                <dl className="mt-3 text-[12px] leading-relaxed text-mute">
                  <div>MLS # {l.mlsNumber || "—"} · {l.status || "—"}</div>
                  <div>Listing office: {l.office || "—"}</div>
                  <div>Listing agent: {l.agent || "—"}</div>
                  <div>Feed type: {l.feedTypes || "—"} · Photos: {l.photoCount}</div>
                  <div>Last changed: {l.modified || "—"}</div>
                </dl>
              </article>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
