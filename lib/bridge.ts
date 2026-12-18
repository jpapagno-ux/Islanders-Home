import "server-only";

/**
 * Read-only sample reader for the Bridge Interactive RESO Web API (IDX).
 *
 * Scope: a private diagnostic only. Nothing read here is stored, cached or shown on
 * a public page. The token lives only in the Vercel environment:
 *   BRIDGE_SERVER_TOKEN  server token from the Bridge dashboard
 *   BRIDGE_DATASETS      comma-separated dataset codes exactly as Bridge shows them
 * Dataset codes are never guessed in code.
 */
const API = "https://api.bridgedataoutput.com/api/v2/OData";

export interface SampleListing {
  mlsNumber: string;
  address: string;
  city: string;
  price: number | null;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  status: string;
  office: string;
  agent: string;
  modified: string;
  feedTypes: string;
  photo: string;
  photoCount: number;
}

export interface DatasetSample {
  dataset: string;
  ok: boolean;
  /** Which query produced the rows, or the error returned. */
  note: string;
  listings: SampleListing[];
}

export function bridgeConfigured(): boolean {
  return Boolean(process.env.BRIDGE_SERVER_TOKEN && process.env.BRIDGE_DATASETS);
}

const s = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function toListing(r: Record<string, unknown>): SampleListing {
  const media = Array.isArray(r.Media) ? (r.Media as Record<string, unknown>[]) : [];
  return {
    mlsNumber: s(r.ListingId),
    address: s(r.UnparsedAddress) || [r.StreetNumber, r.StreetName, r.StreetSuffix].map(s).filter(Boolean).join(" "),
    city: s(r.City),
    price: n(r.ListPrice),
    beds: n(r.BedroomsTotal),
    baths: n(r.BathroomsTotalInteger) ?? n(r.BathroomsTotalDecimal),
    sqft: n(r.LivingArea),
    status: s(r.StandardStatus),
    office: s(r.ListOfficeName),
    agent: s(r.ListAgentFullName),
    modified: s(r.ModificationTimestamp),
    feedTypes: Array.isArray(r.FeedTypes) ? (r.FeedTypes as unknown[]).map(s).join(", ") : s(r.FeedTypes),
    photo: s(media[0]?.MediaURL),
    photoCount: media.length,
  };
}

async function query(dataset: string, filter: string): Promise<{ ok: boolean; status: number; rows: Record<string, unknown>[]; error: string }> {
  const url = new URL(`${API}/${encodeURIComponent(dataset)}/Property`);
  url.searchParams.set("$top", "5");
  url.searchParams.set("$filter", filter);
  url.searchParams.set("$orderby", "ModificationTimestamp desc");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.BRIDGE_SERVER_TOKEN}` }, cache: "no-store" });
  if (!res.ok) return { ok: false, status: res.status, rows: [], error: (await res.text().catch(() => "")).slice(0, 240) };
  const json = (await res.json().catch(() => ({}))) as { value?: Record<string, unknown>[] };
  return { ok: true, status: res.status, rows: json.value ?? [], error: "" };
}

/** Five recently changed active listings per dataset: waterfront first, any active listing as a fallback. */
export async function fetchBridgeSamples(): Promise<DatasetSample[]> {
  const datasets = (process.env.BRIDGE_DATASETS ?? "").split(",").map((d) => d.trim()).filter(Boolean);
  return Promise.all(
    datasets.map(async (dataset): Promise<DatasetSample> => {
      try {
        const tries: [string, string][] = [
          ["Active waterfront listings", "StandardStatus eq 'Active' and WaterfrontYN eq true"],
          ["Active listings (waterfront filter not accepted or empty)", "StandardStatus eq 'Active'"],
        ];
        let last = "";
        for (const [label, filter] of tries) {
          const r = await query(dataset, filter);
          if (r.ok && r.rows.length) return { dataset, ok: true, note: label, listings: r.rows.map(toListing) };
          last = r.ok ? `${label}: no rows returned` : `HTTP ${r.status} ${r.error}`;
        }
        return { dataset, ok: false, note: last, listings: [] };
      } catch (err) {
        return { dataset, ok: false, note: err instanceof Error ? err.message : "Request failed", listings: [] };
      }
    }),
  );
}
