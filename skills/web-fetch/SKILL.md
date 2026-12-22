---
name: web-fetch
description: "Fetch web pages, social posts, and academic paper PDFs reliably."
metadata:
  author: Matchy
  version: "2026.12.22"
  source: Hand-written at https://github.com/matchy233/skills
---

# Web Fetch

Prefer direct requests first. Use rewrites or fallbacks only when needed.

## Web Pages and Social Posts

1. Fetch directly when the URL or API is accessible (`curl`, `gh`, etc.).
2. Rewrite social post links before falling back:
   - `twitter.com` -> `fxtwitter.com` (add `fx` before `twitter.com`)
   - `x.com` -> `fixupx.com` (add `fixup` before `x.com`)
   - `bsky.app` -> `fxbsky.app` (add `fx` before `bsky.app`)
3. Fallback: try `https://r.jina.ai/<url>` only when direct fetch and rewrites fail or return unreadable output.
4. Use the Paseo browser only when login, interaction, or full reply threads are required.

## Academic Paper PDFs

1. Look up the PMCID via the Europe PMC REST search API with `DOI:"<doi>"`.
2. For any open-access paper with a PMCID, fetch from the PMC open-data S3 mirror:
   `https://pmc-oa-opendata.s3.amazonaws.com/PMCxxxxxxx.1/PMCxxxxxxx.1.pdf`
   (adjust the version suffix `.1` if a newer version exists).
3. Direct publisher PDF patterns that generally work without bot blocks:
   - BMC: `/counter/pdf/<doi>`
   - PLOS: `article/file?...&type=printable`
   - Nature: direct `.pdf` article links
4. Skip endpoints that routinely fail for scripted clients:
   - `europepmc.org/backend/ptpmcrender.fcgi` (403)
   - Legacy `ncbi.nlm.nih.gov/pmc/utils/oa/oa.fcgi` (404)
   - Direct PeerJ, OUP, and ASM PDF links (403)

### Validation and Bot-Check Stop Rule

- Always verify the downloaded bytes begin with `%PDF` before saving to the target folder.
- Never save HTML, XML, or text extractions as stand-ins for a PDF, and delete any failed download immediately.
- One plain download attempt per source is enough. If a publisher or repository returns a Cloudflare challenge, proof-of-work gate, anti-bot page, or paywall, stop immediately (never attempt to bypass challenges), give the user the DOI or PMC link and the target folder, and wait for them to download the PDF manually.
