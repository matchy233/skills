---
name: fetch-paper
description: "Download academic paper PDFs reliably: use the PMC open-data S3 mirror for OA papers with a PMCID, verify %PDF headers, and stop immediately on bot checks or paywalls instead of saving HTML/XML substitutes. Use for /fetch-paper or when retrieving academic papers."
metadata:
  author: Matchy
  version: "2026.12.14"
  source: Hand-written at https://github.com/matchy233/skills
---

# Fetch Paper

Reliable workflow for scripted academic PDF downloads.

## Open-Access Sources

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

## Validation and Bot-Check Stop Rule

- Always verify the downloaded bytes begin with `%PDF` before saving to the target folder.
- Never save HTML, XML, or text extractions as stand-ins for a PDF, and delete any failed download immediately.
- One plain download attempt per source is enough. If a publisher or repository returns a Cloudflare challenge, proof-of-work gate, anti-bot page, or paywall, stop immediately (never attempt to bypass challenges), give the user the DOI or PMC link and the target folder, and wait for them to download the PDF manually.
